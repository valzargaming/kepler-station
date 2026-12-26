# Stack Separation, Subprocess Isolation & Real-Time Serialization Plan

**Scope:** Architecture and strangler-fig migration plan for separating `kepler-station` (KSCC13), `Civ13`, and shared `civ13-core` runtime components out of the monolithic 32-bit BYOND `DreamDaemon` process into isolated VM, world-state, networking, and server crates in dependency-free `#![forbid(unsafe_code)]` Rust, with out-of-process workers (`proc-rustg`, `proc-http`, `proc-db`) and real-time full World + VM state serialization (`C13SNAP`) for freeze-free checkpoints and live playtest cloning.

**Relationship to existing design documents:**
- Extends [`architecture-roadmap.md`](./architecture-roadmap.md) beyond Milestone M5 (BYOND-bound `civ13-core` convergence) into Stack Separation Phases 0–5 without altering M0–M5 records.
- Preserves [`kscc13-overview.md`](./kscc13-overview.md) gameplay pillars (`SSsociostatic`, Dealernet, Reality Anchor, Battlecruiser ferry, Dynamic Director) as first-class deterministic state in the target VM/world model.
- Aligns with [`legacy-audit.md`](./legacy-audit.md) (19 `_maps/*.json` layouts including `romulusfacility.json`, TGUI 5/WebView2 target) and closes the optional `rust_g` guard backlog noted in [`bug-triage-2026-12-25.md`](./bug-triage-2026-12-25.md) (`dbcore.dm`, `http.dm`, `artstuff.dm`).

---

## 1. Grounded Current-Stack Audit

Every path and symbol below was verified against the local checkouts of `D:\GitHub\kepler-station`, `D:\GitHub\Civ13`, `D:\GitHub\byond-server-manager`, `D:\GitHub\byond-devtools`, and `D:\GitHub\rigmesh*`.

### 1.1 Monolithic VM / World / Network Coupling
- **Runtime:** Single-threaded 32-bit BYOND `516.1694` `DreamDaemon` (`kepler-station/dependencies.sh`, `kepler-station/tgstation.dme`, `Civ13/civ13.dme`) executes DM bytecode, cooperative `sleep`/`spawn` fibers, world turf/atom memory, `/savefile` serialization, client view/HUD rendering, and `world/Topic` (`0x0083`) socket I/O inside one address space.
- **Core submodule boundary:** `kepler-station/core/core/modules/{host,agent,regions,persistence}` (`host_lifecycle.dm`, `agent_api.dm`, `region_directory.dm`, `unloaded_store.dm`) already abstracts lifecycle, Topic APIs, region metadata, and loopback storage behind `/datum/core_hooks` (`kepler-station/code/modules/kepler/core_hooks.dm`), while `code/modules/kepler/core_compat.dm` shims deferred `civ13-core` modules (`player_help.dm`, `rulesets.dm`, `lazy_ref.dm`).
- **32-bit memory & OS handle pressure:** `Civ13/code/modules/persistence/stream/save_stream.dm` and `level_stream.dm` document that BYOND keeps opened `/savefile` trees resident at ~6× file size and never returns that memory to the OS, while Windows `DreamDaemon` shares a 512-file CRT descriptor cap (`PERSISTENCE_STREAM_SCRATCH_FILE_CAP = 96`) and a per-user scratch savefile cache that collides across concurrent regions.

### 1.2 In-Process FFI Sites (`rust_g` v7.1.0)
`kepler-station/dependencies.sh` pins `RUST_G_VERSION=7.1.0`. Loading `rust_g.dll` / `librust_g.so` via `call_ext()` places third-party native code (HTTP/TLS `ureq`, MySQL `sql`, PNG/DMI manipulation, noise generation, Aho-Corasick, git rev-parse) directly inside the `DreamDaemon` process:

| Repo | Verified File & Symbol | FFI Calls | Current Guarding |
|---|---|---|---|
| `Civ13` | `code/__defines/_rust_g.dm` (`RUSTG_CALL`, `__detect_rust_g()`) | Wrapper macros for `call_ext(RUST_G, ...)` | No global availability probe in macro layer |
| `Civ13` | `code/datums/http.dm` (`/datum/http_request`) | `rustg_http_request_blocking`, `rustg_http_request_async`, `rustg_http_check_request` | Unguarded `call_ext` |
| `Civ13` | `code/_helpers/dictionary.dm` | `rustg_setup_acreplace`, `rustg_acreplace` | Falls back to BYOND regex per table |
| `Civ13` | `code/modules/webhooks/webhooks.dm` | `rustg_http_request_async` | Falls back to blocking `world.Export()` |
| `Civ13` | `code/game/mob/groups/faction_symbol.dm` | `rustg_dmi_create_png` | Unguarded `call_ext` |
| `kepler-station` | `code/__DEFINES/rust_g.dm` | `call_ext(RUST_G, ...)` macros | Macro-only |
| `kepler-station` | `code/__HELPERS/_logging.dm` (`kepler_rust_g_available()`, `kepler_write_log()`) | `rustg_log_write`, `rustg_log_close_all` | Guarded; falls back to `text2file()` |
| `kepler-station` | `code/controllers/subsystem/dbcore.dm` (`Connect`, `Disconnect`, `IsConnected`, `run_query`) | `rustg_sql_connect_pool`, `rustg_sql_disconnect_pool`, `rustg_sql_connected`, `rustg_sql_query_async`, `rustg_sql_check_query`, `rustg_sql_query_blocking` | Previously unguarded; fail-closed guards targeted in M3 |
| `kepler-station` | `code/datums/http.dm` (`execute_blocking`, `begin_async`) | `rustg_http_request_blocking`, `rustg_http_request_async`, `rustg_http_check_request` | Previously unguarded; fail-closed guards targeted in M3 |
| `kepler-station` | `code/game/objects/structures/artstuff.dm` (`generate_proper_overlay`, `save_persistent`) | `rustg_dmi_create_png` (lines 152, 386) | Previously unguarded; fail-closed guards targeted in M3 |
| `kepler-station` | `code/modules/asset_cache/asset_list.dm` (`ensure_stripped`) | `rustg_dmi_strip_metadata` (line 139) | Guarded by `kepler_rust_g_available()` (PR #10) |
| `kepler-station` | `code/datums/mapgen/JungleGenerator.dm`, `CaveGenerator.dm` | `rustg_noise_get_at_coordinates`, `rustg_cnoise_generate` | Guarded by `kepler_rust_g_available()` |
| `kepler-station` | `code/datums/helper_datums/getrev.dm` | `rustg_git_revparse`, `rustg_git_commit_date` | Guarded by `kepler_rust_g_available()` |

### 1.3 Blocking `world.Export()` Sites
Synchronous `world.Export()` stalls the single VM/game thread for the duration of DNS/TCP/HTTP or peer `Topic` round-trips (and as `tdm_link.dm:90` notes, stalls indefinitely until a frozen peer thaws):
- **`Civ13`:** `code/modules/webhooks/webhooks.dm` (lines 186, 195 fallback), `code/modules/webhooks/game_ready.dm` (line 208), `code/modules/tdm_barracks/tdm_link.dm` (line 97).
- **`kepler-station`:** `code/controllers/subsystem/redbot.dm` (lines 11, 27), `code/modules/tgs/v5/api.dm` (line 245), `code/modules/admin/ipintel.dm` (line 87), `code/modules/admin/verbs/adminhelp.dm` (line 634), `code/modules/client/client_procs.dm` (lines 647, 672 BYOND member check).

### 1.4 SQLite, `/database`, and Flat-File `SQL/` Sites
- **Loopback SQLite Transfer Storage (`Civ13` + `byond-server-manager`):** `Civ13/tools/transfer_storage/{region.py, agent.py, coordinator.py}` and `byond-server-manager/tools/server-management/TRANSFER-STORAGE-SQLITE.md` already prove out-of-process SQLite (`<region>/transfers.sqlite`, `coordinator.sqlite`, `journal_mode=WAL`, `synchronous=FULL`, `BEGIN IMMEDIATE`) over loopback HTTP (`127.0.0.1`, `X-Transfer-Token`) because `rust_g` SQL is MySQL-only.
- **Unloaded Object Store Client (`kepler-station` + `civ13-core`):** `core/core/modules/persistence/unloaded_store.dm` and `code/modules/kepler/regions_persistence.dm` implement a strict `127.0.0.1` HTTP JSON client (`X-Storage-Token`, `^[a-z0-9_./-]{1,128}$` key validation, 128 KiB default / 4 MiB hard cap). Milestone M3 adds the matching stdlib Python service `tools/storage/unloaded_store_gateway.py`.
- **Legacy Flat-File `SQL/*.txt` (`Civ13`):** `code/modules/admin/verbs/quickBan.dm` (`SQL/playerlogs.txt`), `code/datums/vote.dm` (`SQL/gamedata.txt`), `code/modules/client/team_ooc.dm` (`SQL/discord2team.txt`), `code/modules/client/preferencesSQLite/preferences_saving&loading&del.dm` (`SQL/charprefs.txt`), `code/modules/collectibles/structures.dm` (`SQL/collectibles.txt`), `code/modules/accounts/discord_accounts.dm` (`SQL/approved.txt`), `code/game/mob/player_help.dm` (`SQL/player-help/`).
- **Native `/database` reference:** `kepler-station/code/__HELPERS/jatum.dm:113` explicitly rejects BYOND's native `/database` type in JATUM PoD serialization (`istype(value, /database)`).

### 1.5 Existing Out-of-Process & Decoupling Precedents
Five production subsystems across our repositories already establish the exact patterns we generalize:
1. **`savestream` (`Civ13/tools/savestream/src/{savestream_format.h, savestream_shim.c, savestream_helper.c}` + `code/modules/persistence/stream/{save_stream.dm, level_stream.dm}` + `code/_helpers/async_files.dm`):** Offloads 64-bit tree indexing and async disk I/O out of 32-bit `DreamDaemon` over a length-prefixed pipe (`u8 op, u32 len, payload` request; `u32 len, payload` reply) into `C13STRM` / `C13SIDX` binary streams. Also documents why `async_files.dm` was built after a 3-file synchronous disk read froze the gateway for 37 seconds.
2. **Discord Activity Bridge (`Civ13/tools/discord_activity/{server.mjs, topic.mjs, public/scene.js, public/play.js}` + `Civ13/code/modules/agent_control/{agent_discord_watch.dm, agent_discord_play.dm}` + `kepler-station/code/modules/kepler/{agent_api.dm, discord_activity.dm}`):** Proves that rendering, appearance interning, delta viewport updates, and input dispatch can operate cleanly over an external wire protocol (`0x0083` loopback Topic, `swift=1`, delta icon/appearance caches) decoupled from DreamSeeker.
3. **Host & Shard Supervision (`Civ13/scripts/shard-group/shard_group.py` + `Civ13/scripts/gaia-host/gaia_host.py`):** Provides process lifecycle management, watchdog restarts, idle freeze/thaw, and loopback multi-region/transfer-agent coordination.
4. **Pure Engine vs. I/O Adapters (`byond-devtools/docs/architecture.md`):** Demonstrates keeping domain logic (`src/dmm.js`, `src/edit.js`, `src/diff.js`) pure and side-effect-free with bounded sizes, Copy-on-Write edits, symlink refusal, and strict truth-layer separation (authored source vs. initialized runtime world vs. saved world) behind explicit I/O adapters (`src/project.js`, `src/mcp.js`).
5. **Rigmesh Distributed Control (`rigmesh-protocol`, `rigmesh-jobs`, `rigmesh-byond`):** Provides framed protocol DTOs (`rigmesh-protocol/src/{Dto,Enum,Framing,Privacy}`), allowlisted process/TCP job forwarding (`rigmesh-jobs/src/{JobDispatcher,AllowlistedProcessRunner,TcpRemoteJobForwarder}`), and hermetic build/session supervision (`rigmesh-byond/src/{HermeticBuilder,DreamSessionSupervisor,BuildKey}`).

### 1.6 Current Persistence Limits
`Civ13/code/modules/persistence/{durable_world.dm, occupied_checkpoint.dm, durable_timers.dm}` exposes the hard ceiling of BYOND-level persistence:
- **Disruptive stalls:** `occupied_checkpoint.dm` fires every 4 hours (`PERSISTENCE_CHECKPOINT_TARGET = 144000`), broadcasts a 2-minute player warning (`PERSISTENCE_CHECKPOINT_WARNING = 1200`), and freezes simulation while `ticker.savemap()` writes `/savefile` levels.
- **No live VM state:** `capture_durable_world()` captures schema-validated map fields, environment scalars, area topology, 32×32 faction symbol pixels, and `datum/durable_timer_queue` (allowlisted callback names + remaining delay). **Live VM fiber stacks, sleeping `proc` frames, local registers, arbitrary `addtimer` closures, open TGUI/network sessions, and PRNG state are completely lost on restart or handover.**

---

## 2. Target Safe-Rust Workspace Architecture

### 2.1 Workspace Constraints & Crate Graph
All new core engine crates live in a Cargo workspace (e.g., `engine/Cargo.toml`) compiled with:
- **`#![forbid(unsafe_code)]`** at every crate root (`lib.rs`).
- **Zero external dependencies (`std`-only):** `[dependencies]` in each core crate contains only sibling workspace crates—no `tokio`, `serde`, `reqwest`, `sqlx`, `openssl`, `libc`, or C build scripts. All OS/network/database/crypto libraries stay outside the core workspace in isolated subprocesses.
- *(Toolchain note: `cargo`/`rustc` are not installed on the current Windows verification host; Phase 1 provisions pinned `rustc`/`cargo` in CI and developer setups before compiling these crates.)*

```
                     +-----------------------------------+
                     |        crates/game-server         |
                     |  TickLoop, SessionMgr, SnapshotCo |
                     |  PlaytestHarness, SubprocSupervis |
                     +--------+---------+--------+-------+
                              |         |        |
          +-------------------+         |        +------------------+
          v                             v                           v
+-------------------+        +--------------------+      +--------------------+
|   crates/dm-vm    |        | crates/world-state |      |  crates/net-proto  |
| Bytecode/IR VM    |------->| Generational Arena |      | 0x0083 Topic Codec |
| Fiber Scheduler   | trait  | ZLevel Turf Grid   |      | Activity Delta/WS  |
| (wake_tick, seq)  | access | Interned Appear.   |      | Viewport Culler    |
| Deterministic RNG |        | DirtyEpoch Bitmaps |      | Input & Auth Check |
| HostEffects trait |        +--------------------+      +--------------------+
+-------------------+
          |
          |  typed HostEffects commands / completions (no fs/net/ffi inside core)
          v
+-------------------------------------------------------------------------------+
|                     Subprocess Isolation Boundary (OS Pipes / 127.0.0.1)      |
|   [proc-rustg] (framed pipe)  |  [proc-http] (loopback)  |  [proc-db] (loop)  |
+-------------------------------------------------------------------------------+
```

### 2.2 `crates/dm-vm` — Pure Deterministic DM Virtual Machine
- **Zero I/O:** No `std::fs`, `std::net`, `std::process`, `std::time::SystemTime`, or FFI. Wall-clock and monotonic tick progression enter strictly via tick arguments passed to `Vm::step_tick(tick_id, wall_clock_ms)`.
- **VM & Fiber Execution Model:**
  - `FiberId(u64)` + `Fiber { id, state: FiberState, stack: Vec<CallFrame>, wakeup: Option<WakeCondition> }`.
  - `CallFrame { proc_id: ProcId, pc: u32, self_ref: Value, usr_ref: Value, args: Vec<Value>, locals: Vec<Value>, waitfor: bool }`.
  - `FiberState`: `Ready`, `Sleeping { wake_tick: u64, seq: u64 }`, `WaitingEffect { effect_id: u64 }`, `Exited`.
  - **Deterministic cooperative scheduler:** Within tick `T`, ready fibers run in deterministic `(wake_tick, seq)` / spawn order up to a per-tick instruction budget (`TICK_CHECK`), ensuring identical execution across platforms and replays.
- **Timer Heap:** `BinaryHeap<Reverse<TimerEntry>>` keyed strictly by `(wake_tick: u64, seq: u64)` where `seq` is a monotonically increasing `u64` counter stored in VM state. Zero hash-map iteration nondeterminism.
- **Heap & References:** `HeapArena` stores VM-owned `list`, `datum` (non-spatial datums), closures/callbacks, and immutable interned strings using generational handles (`HeapId { index: u32, gen: u32 }`), cleanly separating VM heap objects from spatial `EntityId`s.
- **Signals & PRNG:** `SignalTable` stores ordered `(target_ref, signal_id, handler_proc)` bindings; `DeterministicRng` (ChaCha12 or PCG64 in pure `std`) owns all `rand()` / `prob()` / `pick()` entropy and serializes directly into `VmSnapshot`.
- **`HostEffects` Trait Boundary:**
```rust
pub trait WorldAccess {
    fn spawn_entity(&mut self, type_id: TypeId, loc: Location) -> Result<EntityId, VmError>;
    fn destroy_entity(&mut self, id: EntityId) -> Result<(), VmError>;
    fn move_entity(&mut self, id: EntityId, dest: Location) -> Result<(), VmError>;
    fn get_var(&self, id: EntityId, var: VarId) -> Result<Value, VmError>;
    fn set_var(&mut self, id: EntityId, var: VarId, val: Value) -> Result<(), VmError>;
    fn query_view(&self, center: TurfCoord, radius: u8) -> Vec<EntityId>;
}

pub trait HostEffects {
    fn emit_chat(&mut self, target: Audience, msg: ChatMessage);
    fn submit_rustg(&mut self, op: RustgOp) -> EffectId;
    fn submit_http(&mut self, req: HttpRequest) -> EffectId;
    fn submit_db(&mut self, req: DbRequest) -> EffectId;
    fn poll_effect(&mut self, id: EffectId) -> EffectPoll; // Pending | Ready(EffectResult)
}
```

### 2.3 `crates/world-state` — Spatial Ownership & Dirty-Epoch Arenas
- **Generational Entity Arena:** `EntityArena<T>` indexed by `EntityId { index: u32, gen: u32 }`. Eliminates BYOND `ref` recycling ambiguity (`QDELETED` stale references fail deterministically on generation mismatch).
- **Z-Level Turf Grid:** `Vec<ZLevelGrid>` where each z-level stores a dense contiguous row-major `Vec<TurfCell>` (`maxx * maxy`), partitioned into logical spatial chunks (e.g., 16×16 turfs) and fixed CoW memory pages (e.g., 4,096 entities/turfs per page).
- **Interned Appearances & Icons:** `IconTable` and `AppearanceTable` deduplicate `(icon_id, icon_state, dir, color, layer, plane, overlays, underlays)` into compact `u32` `AppearanceId`s—directly matching the O(1) appearance cache model already validated in `kepler-station/code/modules/kepler/discord_activity.dm` and `Civ13/tools/discord_activity/public/scene.js`.
- **Spatial Index:** Per-chunk intrusive or compact sorted `Vec<EntityId>` occupancy lists updated atomically in `WorldAccess::move_entity`, making `range()` / `view()` queries O(visible chunks) without global scans.
- **Dirty-Epoch Bitmaps:** Every page in `EntityArena`, `ZLevelGrid`, `AppearanceTable`, and `DurableMeta` tracks `dirty_epoch: u64` plus a per-tick/per-checkpoint `DirtyBitmap`. Both `net-proto` viewport delta streaming and `game-server` CoW snapshotting read only pages modified since the consumer's last acknowledged epoch.

### 2.4 `crates/net-proto` — Wire Codecs & Viewport Culling
- **Pure Codec Modules (`std`-only):**
  - `TopicCodec`: Big-endian `0x0083` packet framing (`u16 magic`, `u16 len`, payload) matching `Civ13/tools/discord_activity/topic.mjs` and `kepler-station/tools/ci/live_ecosystem_smoke.py`, including `swift=1` (>= 4200-byte padding compatibility).
  - `ActivityCodec`: Delta `watch` / `play` JSON frame encoding (`icons`, `appearances`, `cells`, `screen`, `lines`, `open`, `pages`) matching `discord_activity.dm` and `agent_discord_play.dm`.
  - `WsFrameCodec`: Pure `std` RFC 6455 WebSocket upgrade (SHA-1 + Base64 in safe Rust) and bounded binary/text frame parser for browser/TGUI/DreamSeeker-replacement clients.
- **Viewport Culler & Input Validator:** Converts `world-state` dirty chunks + `AppearanceId`s into per-viewer deltas bounded by `MAX_FRAME_BYTES`, `MAX_ICONS`, `MAX_APPEARANCES`, and validates incoming client actions (`walk`, `click`, `double`, `drag`, `say`, `ui_act`) against schema & rate limits before enqueuing them for `dm-vm`.
- **Constant-Time Auth:** Pure `std` byte-by-byte XOR fold `ct_eq(a: &[u8], b: &[u8]) -> bool` for session/agent tokens.

### 2.5 `crates/game-server` — Coordinator, Supervisor & Harness
- **Tick Loop (`ServerTickLoop`):** Drives fixed simulation ticks (`tick_lag`, e.g., 50 ms / 20 Hz), ingests validated commands from `net-proto`, delivers completed `HostEffects` responses from `SubprocessSupervisor`, advances `dm-vm`, collects `world-state` dirty epochs, flushes `net-proto` viewer frames, and triggers CoW WAL page emission.
- **Subprocess Supervisor (`SubprocessSupervisor`):** Spawns and monitors `proc-rustg`, `proc-http`, and `proc-db` via `std::process::Command`, routes bounded requests, enforces timeouts, tracks crash counters, and performs exponential backoff + jitter restarts.
- **Snapshot & Playtest Coordinator (`SnapshotCoordinator`, `PlaytestCloneHarness`):** Coordinates freeze-free `C13SNAP` WAL emission, compaction, restore verification, and isolated live-playtest spawning (Section 4).

---

## 3. Subprocess Isolation Architecture

Third-party libraries (`rust_g` crates, TLS/HTTP stacks, SQLite/MySQL drivers) never link into `game-server`, `dm-vm`, `world-state`, or `net-proto`. They execute in three purpose-built worker processes:

### 3.1 Process Roles & Protocols

| Subprocess | Transport & Framing | Precedent | Migrated Capabilities |
|---|---|---|---|
| **`proc-rustg`** | Stdin/stdout framed binary pipe (`u32 len + u8 op + u64 req_id + payload`) | `Civ13/tools/savestream/src/savestream_format.h` (`u8 op, u32 len` extended with `req_id` for async multiplexing) | `cnoise_generate`, `noise_get_at_coordinates`, `dmi_create_png`, `dmi_strip_metadata`, `dmi_resize_png`, `acreplace` (`dictionary.dm`), `git_revparse` |
| **`proc-http`** | Loopback authenticated HTTP/JSON (`127.0.0.1`, `X-Service-Token`) | `kepler-station/code/datums/http.dm` async job IDs + `core_hooks.dm` | All `rustg_http_*` & blocking `world.Export()` sites (`webhooks.dm`, `game_ready.dm`, `redbot.dm`, `ipintel.dm`, `adminhelp.dm`, `client_procs.dm`, `tgs/v5/api.dm`, `tdm_link.dm`) |
| **`proc-db`** | Loopback authenticated HTTP/JSON (`127.0.0.1`, `X-Storage-Token`) | `Civ13/tools/transfer_storage/agent.py` + `unloaded_store.dm` + M3 `unloaded_store_gateway.py` | KV `unloaded_store` (`SQLite WAL`), `transfer_storage`, SQLite/MySQL query pools (`dbcore.dm`), and migrated flat-file `SQL/*.txt` tables |

#### `proc-rustg` Framed Pipe Wire Format
Extending `savestream_format.h`'s request/reply pipe:
- **Request frame:** `[u32le total_len][u8 op][u64le req_id][payload bytes]`
- **Reply frame:** `[u32le total_len][u8 status][u64le req_id][payload bytes]` (`status`: `0 = OK`, `1 = ERR_INVALID`, `2 = ERR_LIMIT`, `3 = ERR_WORKER`)
- Including `req_id` in both directions lets `game-server` pipeline non-blocking compute jobs (e.g., painting PNG generation or map noise) without head-of-line blocking, while preserving simple 1:1 pipe framing and strict frame-size caps (`MAX_PIPE_FRAME = 16 MiB`).

### 3.2 Mandatory Security & Failure Invariants
Every subprocess boundary enforces all six invariants:
1. **Strict Loopback Binding (`127.0.0.1`):** `proc-http` and `proc-db` refuse non-`127.0.0.1` bind flags at startup and reject connections whose peer address `!= 127.0.0.1` (matching `agent.py` and `unloaded_store_gateway.py`).
2. **Constant-Time Token Authentication:** Startup generates or loads a `>= 32`-character secret token (`0600` / ACL-restricted file, never logged) and validates `X-Storage-Token` / `X-Service-Token` using `hmac.compare_digest` (Python) or `ct_eq` (Rust). Missing or invalid tokens fail closed (`401`).
3. **Bounded Payloads Before Allocation:** Pipe readers and HTTP handlers validate `total_len` / `Content-Length` against configured caps (`DEFAULT_MAX_BYTES = 131_072`, `HARD_MAX_BYTES = 4_194_304` for object store; `16 MiB` hard ceiling for `proc-rustg`) **before** allocating or reading body bytes (`413 payload_too_large`).
4. **Path Traversal & Symlink Refusal:** Store keys are URL-decoded before checking `^[a-z0-9_./-]{1,128}$` and rejecting `..`, leading `/`, or `\`. File-backed paths (`db_path`, `token_file`, PNG output paths) reject symlinks (`Path.is_symlink()` / `symlink_metadata`) and escape outside allowed data roots (matching `byond-devtools/docs/architecture.md`).
5. **Crash Supervision & Exponential Backoff:** `SubprocessSupervisor` treats worker exits as isolated faults, immediately fails all in-flight `req_id`s with `EffectResult::WorkerRestarted`, and respawns with capped exponential backoff (`100 ms -> 200 ms -> ... -> 30 s` + jitter). If a worker exceeds `N` crashes in `W` seconds, a circuit breaker opens while `game-server` continues ticking cleanly (fail-closed, zero crash propagation).
6. **Idempotent Generation Reconciliation:** Persistent writes follow `TRANSFER-STORAGE-SQLITE.md`'s two-phase contract: world effects enter `proc-db` as `tentative`, are embedded with `ledger_seq` + `generation` in the world snapshot, and transition to `confirmed` only after the snapshot WAL/checkpoint is durable on disk. Restoring an older backup triggers `hold_reason = rollback` and blocks unsafe mutation until reconciled.

---

## 4. Real-Time Full World + VM State Serialization (`C13SNAP`) & Live Playtesting

### 4.1 Binary Snapshot & WAL Format (`C13SNAP` / `C13SWAL`)
Replacing BYOND's partial `durable_world.dm` metadata + multi-minute blocking `/savefile` export, `C13SNAP` captures the complete deterministic machine state:

```
+-------------------------------------------------------------------------+
| C13SNAP Base Container (little-endian, self-verifying)                  |
+-------------------------------------------------------------------------+
| Header:   "C13SNAP\0" | u32 version(1) | u32 flags | u64 tick | u64 gen |
| Directory: u32 section_count | [u32 tag, u64 offset, u64 len, u64 hash] |
+-------------------------------------------------------------------------+
| Section WORLD_META:  maxx, maxy, maxz, round_id, ledger_seq, transfer   |
|                      effects, durability generation, wall_clock_anchor  |
| Section ICONS_APP:   IconTable + AppearanceTable + StringInterner       |
| Section TURF_PAGES:  Z-level chunked TurfCell pages (LZ/RLE optional)   |
| Section ENTITIES:    EntityArena pages (EntityId{idx,gen}, type, vars,  |
|                      loc/contents links, spatial chunk tags)            |
| Section VM_HEAP:     HeapArena pages (list, datum, closure, refcounts)  |
| Section VM_FIBERS:   Active/sleeping Fiber stacks (CallFrame[], pc,     |
|                      locals, args, self/usr EntityId/HeapId, waitfor)   |
| Section VM_TIMERS:   Sorted (wake_tick, seq, TimerTarget) entries       |
| Section VM_SIGNALS:  SignalTable registrations                          |
| Section VM_RNG:      DeterministicRng state (key, counter, stream)      |
| Section EFFECTS_IO:  Pending/completed HostEffects slots (id, kind,     |
|                      generation, idempotency_key)                       |
+-------------------------------------------------------------------------+
| Trailer:  u64 dir_offset | u64 dir_hash | "C13SEND\0"                   |
+-------------------------------------------------------------------------+
```

- **Streaming WAL (`C13SWAL`):** Between full base compactions, each checkpoint epoch `E` appends dirty-page records (`[u64 epoch][u64 tick][u32 section_tag][u32 page_id][u32 payload_len][bytes][u64 crc]`) plus an epoch commit marker (`COMMIT_EPOCH(E, ledger_seq, vm_rng_hash)`). An incomplete epoch without a commit marker is ignored cleanly on recovery.

### 4.2 Freeze-Free Real-Time CoW Streaming
Unlike `Civ13/code/modules/persistence/occupied_checkpoint.dm` (which warns players 2 minutes ahead and freezes the world for minutes), `game-server` achieves **zero tick-freeze checkpoints**:
1. **Logical Page Partitioning:** `EntityArena`, `ZLevelGrid`, and `HeapArena` divide storage into fixed 4,096-slot logical pages. Each page carries `(epoch_written: u64, cow_copied: bool)` inside `DirtyEpoch`.
2. **Epoch Latch (< 0.1 ms):** At checkpoint start `tick = T`, the tick loop freezes no fibers. It records `snapshot_tick = T`, snapshots small bounded root tables (`VM_FIBERS`, `VM_TIMERS`, `VM_RNG`, `WORLD_META` — typically a few MiB), increments `active_epoch += 1`, and clears `cow_copied` flags.
3. **Copy-on-Write During Normal Ticks:** Whenever `dm-vm` or `world-state` mutates a slot on a page whose `cow_copied == false` while background serialization of `active_epoch - 1` is still running, the pre-mutation page is cloned once into a bounded shadow buffer before applying the write. Untouched pages (typically >95% of a 255×300 map like `romulusfacility.json`) incur zero copy overhead.
4. **Background WAL Writer & Async Compaction:** A dedicated writer thread drains shadowed + clean dirty pages from `active_epoch - 1` to disk sequentially (`C13SWAL`), commits the epoch marker, notifies `proc-db` (`report_save(generation, effects, ledger_seq)`), and compacts base `C13SNAP` + WAL tail asynchronously in a fresh temp file before atomic rename.

### 4.3 Live Playtesting & Hot-Migration Cloning Workflow
Full `C13SNAP` + subprocess isolation makes mid-round production playtesting safe and reproducible:
1. **Freeze-Free Clone Capture:** Operator runs `snapshot_clone` on production `game-server`. At tick `T`, the server emits a consistent `C13SNAP` bundle + calls `proc-db` `BACKUP` (SQLite online backup / WAL checkpoint) into a staged clone directory (`playtests/<id>/`). Production ticks never pause.
2. **Sandboxed Subprocess Wiring:** The `PlaytestCloneHarness` spawns an isolated instance with:
   - `proc-db --db playtests/<id>/state.sqlite`: Writable isolated copy of the production SQLite state; zero writes can touch production DBs.
   - `proc-http --mode sink --record playtests/<id>/http_outbox.jsonl`: Sinks outbound webhooks (`webhooks.dm`, `redbot.dm`, Discord notices, `adminhelp`) and stubs external endpoints so live playtesting cannot spam production Discord channels or mutate external APIs.
   - `proc-rustg`: Dedicated local worker pipe.
   - In-flight `EFFECTS_IO` entries from tick `T` that targeted external HTTP are marked `Err(PlaytestStubbed)` deterministically on hydrate.
3. **Attach & Replay:** Developers, QA probes (`tools/rigmesh/kepler_qa_probe.dm` / `rigmesh-byond`), or `discord_activity` clients connect to the clone's isolated loopback port at exact mid-round state—with all active `SSsociostatic` gauges, Reality Anchor power, Dealernet dead drops, sleeping fibers, and pending timers intact—and can step or deterministically replay from tick `T` using recorded input logs + `VM_RNG`.

---

## 5. Phased Strangler-Fig Migration Roadmap

This roadmap connects directly to `kepler-station`'s completed M0–M5 (`architecture-roadmap.md`) and Milestone M3 deliverables:

| Phase | Target | Concrete Work Items | Exit Criteria & Verification |
|---|---|---|---|
| **Phase 0** *(Completed / M3 Baseline)* | Harden BYOND boundary & establish first `proc-db` gateway | Add fail-closed `kepler_rust_g_available()` guards in `dbcore.dm`, `http.dm`, `artstuff.dm` (closing `bug-triage-2026-12-25.md` backlog); implement stdlib loopback `tools/storage/unloaded_store_gateway.py` + `test_unloaded_store_gateway.py`; add round-trip & error tests in `kepler_core_convergence.dm`. | `test_unloaded_store_gateway.py` passes; `dm.exe -max_errors 0 tgstation.dme` yields `0 errors, 0 warnings`; `live_ecosystem_smoke.py` & `dd.exe` `kepler_core_convergence` pass. |
| **Phase 1** *(Out-of-Process Sidecars on BYOND 516.1694)* | Eliminate in-process `rust_g` & blocking `world.Export()` | Route `http.dm`, `redbot.dm`, `ipintel.dm`, `adminhelp.dm`, `client_procs.dm`, `tgs/v5/api.dm`, `Civ13/webhooks.dm`, `game_ready.dm`, and `tdm_link.dm` through `proc-http`; extend `proc-db` (`unloaded_store_gateway.py` + `transfer_storage/agent.py`) to cover `dbcore.dm` queries and `Civ13/SQL/*.txt` tables; move `artstuff.dm`, `asset_list.dm`, `JungleGenerator.dm`, `CaveGenerator.dm`, `dictionary.dm` onto `proc-rustg` (extending `savestream_shim.c` / `helper.c`); provision `rustc`/`cargo` and scaffold `crates/{dm-vm,world-state,net-proto,game-server}` with `#![forbid(unsafe_code)]`. | Zero unguarded `world.Export()` or `rustg_sql_*` / `rustg_http_*` in `kepler-station`; `cargo check --workspace` passes with `#![forbid(unsafe_code)]` and zero third-party crates; `proc-http` sink mode verified in smoke tests. |
| **Phase 2** *(`net-proto` & `world-state` Shadow Mirroring)* | Decouple network & spatial state representation | Implement `crates/world-state` (`EntityArena`, `ZLevelGrid`, `AppearanceTable`, `DirtyEpoch` bitmaps) and `crates/net-proto` (`0x0083` Topic, Discord Activity delta frames, RFC 6455 WebSocket); stream BYOND runtime mutations in shadow mode into `world-state` and write `WORLD_META`/`TURF_PAGES`/`ENTITIES`/`ICONS_APP` sections of `C13SNAP`. | `cargo test -p world-state -p net-proto` passes; `discord_activity` (`activity.test.mjs`, `touch_controls.test.mjs`) renders identically from `net-proto` frames vs. `discord_activity.dm`; `C13SNAP` world round-trip matches `byond-devtools` `native-initialized-world` fixtures cell-for-cell. |
| **Phase 3** *(`dm-vm` Deterministic Core & Parity Harness)* | Isolate DM bytecode/fiber execution & full `VmSnapshot` | Implement `crates/dm-vm` (bytecode/IR interpreter, cooperative fiber scheduler, `(wake_tick, seq)` timer heap, `SignalTable`, `DeterministicRng`, `HostEffects` trait) plus `VM_*` sections of `C13SNAP`; compile/lower `core/` + KSCC13 (`SSsociostatic`, Dealernet, Reality Anchor, Battlecruiser ferry) into `dm-vm` IR and run dual-execution parity tests against `dd.exe`. | `kepler_core_convergence`, `kepler_m3`, and `kepler_m4` scenarios pass identically inside `dm-vm`; `C13SNAP` save/restore mid-sleep preserves live fibers, timers, and PRNG outputs bit-for-bit across deterministic replays. |
| **Phase 4** *(`game-server` Cutover & Live Playtest Cloning)* | Replace `DreamDaemon` runtime on opt-in shards | Run `crates/game-server` with `SubprocessSupervisor` (`proc-rustg`, `proc-http`, `proc-db`), CoW `C13SWAL` checkpoints, and `PlaytestCloneHarness` under `shard_group.py` / `rigmesh-byond` orchestration; run `live_ecosystem_smoke.py` and `kepler_qa_probe.dm` against native `game-server`. | 4-hour occupied checkpoints complete with `< 1 ms` tick jitter (no 2-minute freeze warning); live playtest clone boots mid-round with sandboxed DB & sinked HTTP in `< 5 s`. |
| **Phase 5** *(Decommission Legacy 32-bit BYOND Runtime)* | Retire `DreamDaemon`, `savestream_shim.c`, and `SQL/*.txt` | Migrate remaining `Civ13` / `kepler-station` game worlds onto `game-server`; remove `savestream_shim.c` 32-bit `call_ext` bridge, legacy `/savefile` chunking, and flat-file `SQL/*.txt` readers; unify `byond-server-manager`, `discord_activity`, and `rigmesh` directly onto `net-proto` & `C13SNAP`. | Production regions run 100% on `#![forbid(unsafe_code)]` Rust core + isolated subprocesses; zero `DreamDaemon` runtime dependency in deployment manifests. |
