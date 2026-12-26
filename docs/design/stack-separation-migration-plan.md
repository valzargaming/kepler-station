# Stack Separation, Subprocess Isolation & Real-Time Serialization Plan (ReactPHP-First)

**Scope:** Architecture and strangler-fig migration plan for separating `kepler-station` (KSCC13), `Civ13`, and shared `civ13-core` runtime components out of the monolithic 32-bit BYOND `DreamDaemon` process into isolated **PHP 8.6 + ReactPHP + `rigmesh-*`** packages (`kepler/dm-vm`, `kepler/world-state`, `kepler/net-proto`, `kepler/game-server`), with out-of-process worker subprocesses (`proc-rustg`, `proc-http`, `proc-db`, `proc-snapshot`) and real-time full World + VM state serialization (`C13SNAP`/`C13SWAL`) for freeze-free checkpoints and live playtest cloning. Any CPU-bound kernel (or `dm-vm` itself) retains a clean wire-compatible **polyglot hot-kernel escape hatch** to `#![forbid(unsafe_code)]` Rust if profiling ever proves PHP 8.6 JIT hits a tick-budget wall.

**Relationship to existing design documents:**
- Extends [`architecture-roadmap.md`](./architecture-roadmap.md) beyond Milestone M5 (BYOND-bound `civ13-core` convergence) into Stack Separation Phases 0–5 without altering M0–M5 records.
- Preserves [`kscc13-overview.md`](./kscc13-overview.md) gameplay pillars (`SSsociostatic`, Dealernet, Reality Anchor, Battlecruiser ferry, Dynamic Director) as first-class deterministic state in the target VM/world model.
- Aligns with [`legacy-audit.md`](./legacy-audit.md) (19 `_maps/*.json` layouts including `romulusfacility.json`, TGUI 5/WebView2 target) and closes the optional `rust_g` guard backlog noted in [`bug-triage-2026-12-25.md`](./bug-triage-2026-12-25.md) (`dbcore.dm`, `http.dm`, `artstuff.dm`).

---

## 1. Grounded Current-Stack Audit

Every path, package, extension, and symbol below was verified against the local checkouts under `D:\GitHub` (`kepler-station`, `Civ13`, `byond-server-manager`, `byond-devtools`, `rigmesh*`, `DiscordPHP-Http`, `byond`) and the local PHP runtime.

### 1.1 Verified PHP 8.6 / ReactPHP / `rigmesh-*` Inventory
- **Runtime:** `PHP 8.6.1 (cli) (NTS Visual C++ 2026 x64)` with `Zend OPcache` (JIT-capable), `curl`, `json`, `PDO`, `pdo_mysql`, `pdo_sqlite`, `sockets`, `sodium`, and `sqlite3`, plus `Composer 2.11.4`.
- **Existing reusable PHP/ReactPHP libraries under `D:\GitHub`:**
  - `rigmesh-protocol` (`valgorithms/rigmesh-protocol`, PHP `^8.6`): pure PHP wire framing, codecs (`Framing\Frame`, `Framing\FrameCodec`), versioned DTOs, and privacy sanitizers.
  - `rigmesh-transport` (`valgorithms/rigmesh-transport`, PHP `^8.6`): `react/event-loop`, `react/socket`, `react/datagram`, `react/promise`, `ext-sodium`, and cross-OS process/signal/IPC transports.
  - `rigmesh-jobs` (`valgorithms/rigmesh-jobs`, PHP `^8.6`): `AllowlistedProcessRunner`, `CallableJobRunner`, `JobDispatcher`, `JobManager`, `JobManifestLoader`, `RunnerRegistry`, and `TcpRemoteJobForwarder`.
  - `rigmesh-byond` (`valgorithms/rigmesh-byond`): hermetic DreamMaker build cache, supervised `DreamDaemon` + multi-`DreamSeeker` filming sessions, disconnect auto-retry, and storyboard scheduling.
  - `valzargaming/byond` (`D:\GitHub\byond`): PHP client helper for BYOND server queries.
  - `discord-php/http` (`D:\GitHub\DiscordPHP-Http`): `react/http` + `react/promise` async HTTP client patterns.
  - `tools/sidecars/reactphp` *(scaffolded in Phase 1A)*: `valzargaming/kepler-sidecars` implementing `proc-db` (`SqliteObjectStore` + `ProcDbHandler`), `proc-http` (`ProcHttpHandler` with `sink` / `live` modes), `proc-rustg`, and `game-server` on `react/http` + `react/socket` + `PDO` SQLite WAL, orchestrated via `config/sidecars.example.json`, `Kepler\Sidecars\SidecarSupervisor`, and `bin/sidecars.php`.

### 1.2 Monolithic VM / World / Network Coupling
- **Runtime:** Single-threaded 32-bit BYOND `516.1694` `DreamDaemon` (`kepler-station/dependencies.sh`, `kepler-station/tgstation.dme`, `Civ13/civ13.dme`) executes DM bytecode, cooperative `sleep`/`spawn` fibers, world turf/atom memory, `/savefile` serialization, client view/HUD rendering, and `world/Topic` (`0x0083`) socket I/O inside one address space.
- **Core submodule boundary:** `kepler-station/core/core/modules/{host,agent,regions,persistence}` (`host_lifecycle.dm`, `agent_api.dm`, `region_directory.dm`, `unloaded_store.dm`) already abstracts lifecycle, Topic APIs, region metadata, and loopback storage behind `/datum/core_hooks` (`kepler-station/code/modules/kepler/core_hooks.dm`), while `code/modules/kepler/core_compat.dm` shims deferred `civ13-core` modules (`player_help.dm`, `rulesets.dm`, `lazy_ref.dm`).
- **32-bit memory & OS handle pressure:** `Civ13/code/modules/persistence/stream/save_stream.dm` and `level_stream.dm` document that BYOND keeps opened `/savefile` trees resident at ~6× file size and never returns that memory to the OS, while Windows `DreamDaemon` shares a 512-file CRT descriptor cap (`PERSISTENCE_STREAM_SCRATCH_FILE_CAP = 96`) and a per-user scratch savefile cache that collides across concurrent regions.

### 1.3 In-Process FFI Sites (`rust_g` v7.1.0)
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
| `kepler-station` | `code/controllers/subsystem/dbcore.dm` (`Connect`, `Disconnect`, `IsConnected`, `run_query`) | `rustg_sql_connect_pool`, `rustg_sql_disconnect_pool`, `rustg_sql_connected`, `rustg_sql_query_async`, `rustg_sql_check_query`, `rustg_sql_query_blocking` | Guarded by `kepler_rust_g_available()` (fail-closed) |
| `kepler-station` | `code/datums/http.dm` (`execute_blocking`, `begin_async`) | `rustg_http_request_blocking`, `rustg_http_request_async`, `rustg_http_check_request` | Guarded by `kepler_rust_g_available()` (fail-closed) |
| `kepler-station` | `code/game/objects/structures/artstuff.dm` (`generate_proper_overlay`, `save_persistent`) | `rustg_dmi_create_png` (lines 152, 386) | Guarded by `kepler_rust_g_available()` (fail-closed) |
| `kepler-station` | `code/modules/asset_cache/asset_list.dm` (`ensure_stripped`) | `rustg_dmi_strip_metadata` (line 139) | Guarded by `kepler_rust_g_available()` (PR #10) |
| `kepler-station` | `code/datums/mapgen/JungleGenerator.dm`, `CaveGenerator.dm` | `rustg_noise_get_at_coordinates`, `rustg_cnoise_generate` | Guarded by `kepler_rust_g_available()` |
| `kepler-station` | `code/datums/helper_datums/getrev.dm` | `rustg_git_revparse`, `rustg_git_commit_date` | Guarded by `kepler_rust_g_available()` |

### 1.4 Blocking `world.Export()` Sites
Synchronous `world.Export()` stalls the single VM/game thread for the duration of DNS/TCP/HTTP or peer `Topic` round-trips (and as `tdm_link.dm:90` notes, stalls indefinitely until a frozen peer thaws):
- **`Civ13`:** `code/modules/webhooks/webhooks.dm` (lines 186, 195 fallback), `code/modules/webhooks/game_ready.dm` (line 208), `code/modules/tdm_barracks/tdm_link.dm` (line 97).
- **`kepler-station`:** `code/controllers/subsystem/redbot.dm` (lines 11, 27), `code/modules/tgs/v5/api.dm` (line 245), `code/modules/admin/ipintel.dm` (line 87), `code/modules/admin/verbs/adminhelp.dm` (line 634), `code/modules/client/client_procs.dm` (lines 647, 672 BYOND member check).

### 1.5 SQLite, `/database`, and Flat-File `SQL/` Sites
- **Loopback SQLite Transfer Storage (`Civ13` + `byond-server-manager`):** `Civ13/tools/transfer_storage/{region.py, agent.py, coordinator.py}` and `byond-server-manager/tools/server-management/TRANSFER-STORAGE-SQLITE.md` already prove out-of-process SQLite (`<region>/transfers.sqlite`, `coordinator.sqlite`, `journal_mode=WAL`, `synchronous=FULL`, `BEGIN IMMEDIATE`) over loopback HTTP (`127.0.0.1`, `X-Transfer-Token`) because `rust_g` SQL is MySQL-only.
- **Unloaded Object Store Client (`kepler-station` + `civ13-core`):** `core/core/modules/persistence/unloaded_store.dm` and `code/modules/kepler/regions_persistence.dm` implement a strict `127.0.0.1` HTTP JSON client (`X-Storage-Token`, `^[a-z0-9_./-]{1,128}$` key validation, 128 KiB default / 4 MiB hard cap). Phase 0 delivered the stdlib Python reference `tools/storage/unloaded_store_gateway.py`; Phase 1A adds the production-target ReactPHP equivalent in `tools/sidecars/reactphp/`.
- **Legacy Flat-File `SQL/*.txt` (`Civ13`):** `code/modules/admin/verbs/quickBan.dm` (`SQL/playerlogs.txt`), `code/datums/vote.dm` (`SQL/gamedata.txt`), `code/modules/client/team_ooc.dm` (`SQL/discord2team.txt`), `code/modules/client/preferencesSQLite/preferences_saving&loading&del.dm` (`SQL/charprefs.txt`), `code/modules/collectibles/structures.dm` (`SQL/collectibles.txt`), `code/modules/accounts/discord_accounts.dm` (`SQL/approved.txt`), `code/game/mob/player_help.dm` (`SQL/player-help/`).
- **Native `/database` reference:** `kepler-station/code/__HELPERS/jatum.dm:113` explicitly rejects BYOND's native `/database` type in JATUM PoD serialization (`istype(value, /database)`).

### 1.6 Existing Out-of-Process & Decoupling Precedents
Five production subsystems across our repositories already establish the exact patterns we generalize:
1. **`savestream` (`Civ13/tools/savestream/src/{savestream_format.h, savestream_shim.c, savestream_helper.c}` + `code/modules/persistence/stream/{save_stream.dm, level_stream.dm}` + `code/_helpers/async_files.dm`):** Offloads 64-bit tree indexing and async disk I/O out of 32-bit `DreamDaemon` over a length-prefixed pipe (`u8 op, u32 len, payload` request; `u32 len, payload` reply) into `C13STRM` / `C13SIDX` binary streams.
2. **Discord Activity Bridge (`Civ13/tools/discord_activity/{server.mjs, topic.mjs, public/scene.js, public/play.js}` + `Civ13/code/modules/agent_control/{agent_discord_watch.dm, agent_discord_play.dm}` + `kepler-station/code/modules/kepler/{agent_api.dm, discord_activity.dm}`):** Proves that rendering, appearance interning, delta viewport updates, and input dispatch can operate cleanly over an external wire protocol (`0x0083` loopback Topic, `swift=1`, delta icon/appearance caches) decoupled from DreamSeeker.
3. **Host & Shard Supervision (`Civ13/scripts/shard-group/shard_group.py` + `Civ13/scripts/gaia-host/gaia_host.py`):** Provides process lifecycle management, watchdog restarts, idle freeze/thaw, and loopback multi-region/transfer-agent coordination.
4. **Pure Engine vs. I/O Adapters (`byond-devtools/docs/architecture.md`):** Demonstrates keeping domain logic (`src/dmm.js`, `src/edit.js`, `src/diff.js`) pure and side-effect-free with bounded sizes, Copy-on-Write edits, symlink refusal, and strict truth-layer separation behind explicit I/O adapters (`src/project.js`, `src/mcp.js`).
5. **Rigmesh Distributed Control (`rigmesh-protocol`, `rigmesh-transport`, `rigmesh-jobs`, `rigmesh-byond`):** Provides framed PHP 8.6 protocol DTOs, ReactPHP transports, allowlisted process/TCP job supervision, and hermetic build/session control—eliminating the need to stand up a new language toolchain for the core control plane.

### 1.7 Current Persistence Limits
`Civ13/code/modules/persistence/{durable_world.dm, occupied_checkpoint.dm, durable_timers.dm}` exposes the hard ceiling of BYOND-level persistence:
- **Disruptive stalls:** `occupied_checkpoint.dm` fires every 4 hours (`PERSISTENCE_CHECKPOINT_TARGET = 144000`), broadcasts a 2-minute player warning (`PERSISTENCE_CHECKPOINT_WARNING = 1200`), and freezes simulation while `ticker.savemap()` writes `/savefile` levels.
- **No live VM state:** `capture_durable_world()` captures schema-validated map fields, environment scalars, area topology, 32×32 faction symbol pixels, and `datum/durable_timer_queue` (allowlisted callback names + remaining delay). **Live VM fiber stacks, sleeping `proc` frames, local registers, arbitrary `addtimer` closures, open TGUI/network sessions, and PRNG state are completely lost on restart or handover.**

---

## 2. Target ReactPHP-First Modular Architecture

### 2.1 Package Layout & Core Principles
The separated runtime runs on **PHP 8.6 (64-bit NTS + OPcache/JIT) + ReactPHP + `rigmesh-*`**, divided into four strictly decoupled Composer packages with zero circular dependencies and explicit interfaces:

```
                     +-------------------------------------+
                     |         kepler/game-server          |
                     |  react/event-loop fixed tick loop   |
                     |  rigmesh-jobs SubprocessSupervisor  |
                     |  SnapshotCoordinator, PlaytestHost  |
                     +---------+---------+---------+-------+
                               |         |         |
           +-------------------+         |         +-------------------+
           v                             v                             v
+---------------------+       +----------------------+      +----------------------+
|    kepler/dm-vm     |       |  kepler/world-state  |      |   kepler/net-proto   |
| Explicit DTO Frames |------>| Flat EntityId Arena  |      | 0x0083 Topic Codec   |
| (NO native Fiber!)  | iface | Packed Turf Buffers  |      | Activity Delta / WS  |
| SplMinHeap Timers   |       | Interned Appearances |      | Viewport Culler      |
| Deterministic RNG   |       | DirtyEpoch Page Maps |      | hash_equals Auth     |
| HostEffectsInterface|       +----------------------+      +----------------------+
+---------------------+
           |
           |  typed HostEffects commands / React\Promise completions
           v
+----------------------------------------------------------------------------------+
|         Subprocess Isolation Boundary (OS Pipes / Authenticated 127.0.0.1)       |
| [proc-rustg] (pipe) | [proc-http] (loopback) | [proc-db] (loop) | [proc-snapshot]|
+----------------------------------------------------------------------------------+
```

**Why ReactPHP-first works here:**
- Reuses existing, maintained team packages (`rigmesh-protocol`, `rigmesh-transport`, `rigmesh-jobs`, `rigmesh-byond`, `DiscordPHP-Http`, `valzargaming/byond`) and the already-installed 64-bit PHP 8.6.1 + OPcache/JIT toolchain.
- Keeps third-party native extensions (`rust_g`, TLS/HTTP, SQLite/MySQL) out of the game loop via supervised worker processes (`proc-rustg`, `proc-http`, `proc-db`, `proc-snapshot`).
- Preserves the **exact same wire contracts** (`C13SNAP`/`C13SWAL`, `rigmesh-protocol` frames, loopback `X-Storage-Token`/`X-Service-Token` HTTP) so any single component can later be rewritten in Rust with zero churn to the rest of the stack.

### 2.2 `kepler/dm-vm` — Pure Deterministic Serializable DM VM
- **Zero I/O:** No filesystem, network, process, `time()`, or native `ext-*` FFI calls inside the VM. Wall-clock and tick progression arrive strictly as arguments to `Vm::stepTick(int $tickId, int $wallClockMs)`.
- **Explicit DTO Fiber Stacks (NO native PHP `Fiber` objects):**
  - Native PHP `\Fiber` instances hold opaque C stack state and **cannot be serialized**. All DM cooperative fibers are therefore represented as plain serializable PHP DTOs:
    - `FiberState`: `READY`, `SLEEPING`, `WAITING_EFFECT`, `EXITED`
    - `CallFrame`: `int $procId`, `int $pc`, `int $selfRef`, `int $usrRef`, `array $args`, `array $locals`, `bool $waitfor`
    - `FiberRecord`: `int $id`, `FiberState $state`, `array $stack` (`CallFrame[]`), `?int $wakeTick`, `?int $seq`, `?int $effectId`
  - **Deterministic scheduler:** Within tick `T`, ready fibers run in strict `($wakeTick, $seq)` / spawn order up to a per-tick instruction budget (`TICK_CHECK`).
- **Timer Heap:** `SplMinHeap` ordered strictly by `[$wakeTick, $seq]` where `$seq` is a monotonically increasing `int` stored in VM state.
- **Heap & References:** `HeapArena` stores VM-owned lists, non-spatial datums, callbacks, and interned strings using generational integer handles (`$index`, `$gen`), cleanly separated from spatial `EntityId`s.
- **Signals & PRNG:** `SignalTable` stores ordered `(targetRef, signalId, handlerProc)` registrations; a pure-PHP deterministic PRNG (e.g., PCG64 or ChaCha12 using `int` arithmetic) owns all `rand()`/`prob()`/`pick()` entropy and serializes directly into `VM_RNG`.
- **Interfaces:**
```php
interface WorldAccessInterface
{
    public function spawnEntity(int $typeId, int $locRef): int;
    public function destroyEntity(int $entityId): void;
    public function moveEntity(int $entityId, int $destRef): void;
    public function getVar(int $entityId, int $varId): mixed;
    public function setVar(int $entityId, int $varId, mixed $value): void;
    /** @return list<int> */
    public function queryView(int $x, int $y, int $z, int $radius): array;
}

interface HostEffectsInterface
{
    public function emitChat(int $audienceRef, string $message): void;
    public function submitRustg(string $op, string $payload): int;
    public function submitHttp(array $request): int;
    public function submitDb(array $request): int;
    public function pollEffect(int $effectId): ?EffectResult;
}
```

### 2.3 `kepler/world-state` — Flat Integer-ID Arenas & Avoiding GC Pauses
- **No Cyclic Object Graphs:** In PHP, naive object graphs (`$atom->loc <-> $turf->contents`) bloat memory and trigger costly `gc_collect_cycles()` stop-the-world scans (50–200 ms on 100k+ atoms). `world-state` enforces:
  - Entities live in flat **integer-indexed page arrays** (`$pages[$pageId][$slot]`) addressed by packed generational `EntityId` integers (`($gen << 24) | $index`, 64-bit safe).
  - Cross-references (`loc`, `contents`, `pulling`, `buckled`) store **integers only**—zero PHP object cycles, near-zero `gc_collect_cycles()` pressure.
- **Packed Binary Turf Buffers:** Dense z-level turf grids (e.g., 255×300×3 ≈ 230k turfs) are divided into 16×16 spatial chunks stored as compact fixed-width binary strings (`pack`/`unpack`) rather than 230k PHP arrays/objects.
- **Interned Appearances & Icons:** `IconTable` and `AppearanceTable` deduplicate visual tuples into compact integer `AppearanceId`s—matching the O(1) appearance cache model already live in `discord_activity.dm` and `Civ13/tools/discord_activity/public/scene.js`.
- **Zend Copy-on-Write Dirty-Epoch Pages:** Each 4,096-slot page array tracks `dirtyEpoch: int`. Capturing a page reference for snapshotting is an **O(1) zval refcount bump**; Zend's built-in Copy-on-Write automatically clones a page only when the simulation mutates it during streaming.

### 2.4 `kepler/net-proto` — Wire Codecs & Viewport Culling
- **Pure PHP 8.6 Codecs:**
  - `TopicCodec`: Big-endian `0x0083` packet framing matching `Civ13/tools/discord_activity/topic.mjs` and `kepler-station/tools/ci/live_ecosystem_smoke.py` (`swift=1` compatible).
  - `ActivityCodec`: Delta `watch`/`play` JSON frames matching `discord_activity.dm` and `agent_discord_play.dm`.
  - `WsFrameCodec`: Non-blocking RFC 6455 WebSocket upgrade and bounded frame parser over `react/socket` (or `rigmesh-transport`).
  - `RigmeshFraming`: Reuses `Valgorithms\Rigmesh\Protocol\Framing\FrameCodec` for internal IPC envelopes.
- **Constant-Time Auth:** Built-in `hash_equals()` for all session, agent, storage, and service tokens.

### 2.5 `kepler/game-server` — Event Loop, Supervisor & Coordinator
- **Tick Loop:** Driven by `React\EventLoop\Loop::addPeriodicTimer(0.05, ...)` (20 Hz fixed tick). Each tick drains validated `net-proto` inputs, resolves completed `HostEffects` promises from subprocesses, advances `dm-vm`, flushes delta frames to viewers, and hands dirty page slices to `proc-snapshot`.
- **Subprocess Supervisor:** Built on `rigmesh-jobs` (`AllowlistedProcessRunner`, `JobManager`) and `react/child-process` to manage `proc-rustg`, `proc-http`, `proc-db`, and `proc-snapshot` with timeouts, bounded queues, and exponential backoff restarts.

### 2.6 Polyglot Hot-Kernel Escape Hatch (Optional Safe Rust)
Because `dm-vm`, `world-state`, `net-proto`, and every sidecar communicate strictly through versioned wire contracts (`C13SNAP`/`C13SWAL`, `rigmesh-protocol` frames, loopback HTTP JSON), any component that profiles hot under high player counts (e.g., LINDA/ZAS atmos, lighting propagation, or the `dm-vm` bytecode inner loop) can be swapped out for a `#![forbid(unsafe_code)]` Rust binary **behind the exact same IPC contract** without rewriting Discord Activity, supervision, networking, or persistence.

---

## 3. Subprocess Isolation Architecture

Third-party extensions and blocking libraries never run inside the `game-server` tick loop. They execute in four isolated worker processes:

| Subprocess | Runtime & Transport | Precedent / Implementation | Responsibilities |
|---|---|---|---|
| **`proc-rustg`** | Stdin/stdout framed binary pipe (`react/child-process` + `rigmesh-jobs`) | `Civ13/tools/savestream/src/savestream_format.h` (`u32le len + u8 op + u64le req_id + payload`) | `cnoise_generate`, `noise_get_at_coordinates`, `dmi_create_png`, `dmi_strip_metadata`, `dmi_resize_png`, `acreplace` (`dictionary.dm`), `git_revparse` |
| **`proc-http`** | Loopback HTTP/JSON (`127.0.0.1`, `X-Service-Token`) | `tools/sidecars/reactphp/bin/proc-http.php` (`Kepler\Sidecars\ProcHttpHandler`, `live` & `sink` modes) | All `rustg_http_*` & blocking `world.Export()` sites (`webhooks.dm`, `game_ready.dm`, `redbot.dm`, `ipintel.dm`, `adminhelp.dm`, `client_procs.dm`, `tgs/v5/api.dm`, `tdm_link.dm`) |
| **`proc-db`** | Loopback HTTP/JSON (`127.0.0.1`, `X-Storage-Token`) | `tools/sidecars/reactphp/bin/proc-db.php` (`Kepler\Sidecars\ProcDbHandler` + `SqliteObjectStore`, parity with `tools/storage/unloaded_store_gateway.py`) | KV `unloaded_store` (PDO SQLite WAL), `transfer_storage`, SQL query pools (`dbcore.dm`), and migrated flat-file `SQL/*.txt` tables |
| **`proc-snapshot`** | Stdin/stdout non-blocking framed pipe (`react/child-process`) | Replaces native writer thread on NTS PHP 8.6 | Receives latched dirty pages + root tables, writes `C13SWAL` sequentially, compacts `C13SNAP`, runs CRC verification & atomic rename on a separate CPU core |

### 3.1 `proc-rustg` Framed Pipe Wire Format
- **Request frame:** `[u32le total_len][u8 op][u64le req_id][payload bytes]`
- **Reply frame:** `[u32le total_len][u8 status][u64le req_id][payload bytes]` (`status`: `0 = OK`, `1 = ERR_INVALID`, `2 = ERR_LIMIT`, `3 = ERR_WORKER`)
- Multiplexing by `req_id` allows non-blocking pipelining of compute jobs (e.g., painting PNG exports, map noise) with strict frame caps (`MAX_PIPE_FRAME = 16 MiB`).

### 3.2 Mandatory Security & Failure Invariants
Every subprocess boundary enforces all six invariants:
1. **Strict Loopback Binding (`127.0.0.1`):** `proc-http` and `proc-db` refuse non-`127.0.0.1` bind hosts at startup and reject requests where `REMOTE_ADDR !== '127.0.0.1'` (`403`).
2. **Constant-Time Token Authentication:** Startup loads a `>= 32`-character secret token from a non-symlink regular file (`<= 4096` bytes, never logged) and compares `X-Storage-Token` / `X-Service-Token` via `hash_equals()` (PHP) / `hmac.compare_digest()` (Python). Missing or invalid tokens fail closed (`401`).
3. **Bounded Payloads Before Allocation:** Pipe readers and HTTP handlers validate `total_len` / `Content-Length` against configured caps (`DEFAULT_MAX_PAYLOAD_BYTES = 131_072`, `HARD_MAX_PAYLOAD_BYTES = 4_194_304` for object store; `16 MiB` ceiling for `proc-rustg`) **before** buffering request bodies (`413 payload_too_large`).
4. **Path Traversal & Symlink Refusal:** Store keys are URL-decoded before checking `^[a-z0-9_./-]{1,128}$` and rejecting `..`, leading `/`, or `\`. All file-backed paths (`db_path`, `token_file`, `outbox`, backup targets, SQLite `-wal`/`-shm`/`-journal` sidecars) refuse symlinks along every path component.
5. **Crash Supervision & Exponential Backoff:** Worker exits fail all in-flight `req_id`s with `WorkerRestarted`, trigger capped exponential backoff restarts (`100 ms -> 30 s` + jitter), and open a circuit breaker after repeated crashes while `game-server` keeps ticking safely.
6. **Idempotent Generation Reconciliation:** Persistent writes follow `TRANSFER-STORAGE-SQLITE.md`'s two-phase contract: effects enter `proc-db` as `tentative`, are embedded with `ledger_seq` + `generation` in the world snapshot, and transition to `confirmed` only after `proc-snapshot` commits the durable epoch.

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
| Section TURF_PAGES:  Z-level chunked packed binary TurfCell pages       |
| Section ENTITIES:    EntityArena pages (EntityId{idx,gen}, type, vars,  |
|                      integer loc/contents links, spatial chunk tags)    |
| Section VM_HEAP:     HeapArena pages (list, datum, closure, refcounts)  |
| Section VM_FIBERS:   Active/sleeping FiberRecord DTO stacks (CallFrame, |
|                      pc, locals, args, self/usr handles, waitfor)       |
| Section VM_TIMERS:   Sorted (wake_tick, seq, TimerTarget) entries       |
| Section VM_SIGNALS:  SignalTable registrations                          |
| Section VM_RNG:      DeterministicRng state (key, counter, stream)      |
| Section EFFECTS_IO:  Pending/completed HostEffects slots (id, kind,     |
|                      generation, idempotency_key)                       |
+-------------------------------------------------------------------------+
| Trailer:  u64 dir_offset | u64 dir_hash | "C13SEND\0"                   |
+-------------------------------------------------------------------------+
```

- **Streaming WAL (`C13SWAL`):** Between base compactions, each checkpoint epoch `E` appends dirty-page records (`[u64 epoch][u64 tick][u32 section_tag][u32 page_id][u32 payload_len][bytes][u64 crc]`) plus an epoch commit marker (`COMMIT_EPOCH(E, ledger_seq, vm_rng_hash)`).

### 4.2 Freeze-Free CoW Streaming on NTS PHP 8.6
Because PHP 8.6 NTS has no shared-memory threads, background disk I/O runs in `proc-snapshot`:
1. **O(1) Zend CoW Page Latch (< 0.1 ms):** At checkpoint start `tick = T`, `game-server` copies references to dirty page arrays into a snapshot queue (zero deep copy thanks to Zend refcounted Copy-on-Write arrays), captures the small bounded root tables (`VM_FIBERS`, `VM_TIMERS`, `VM_RNG`, `WORLD_META`), and increments `activeEpoch`.
2. **Non-Blocking Sliced Pipe Writes:** Between simulation ticks, `game-server` serializes and writes queued dirty pages in small bounded chunks (e.g., 1–2 pages per tick, yielding immediately if the pipe write buffer fills) to `proc-snapshot` via `react/child-process`. Untouched pages (>95% of a 255×300 map) incur zero copy or write cost.
3. **Separate-Core Persistence & Compaction:** `proc-snapshot` writes `C13SWAL` sequentially, commits the epoch marker, notifies `proc-db` (`report_save(generation, effects, ledger_seq)`), and compacts base `C13SNAP` + WAL tail in a temp file before atomic rename—zero tick freeze in `game-server`.

### 4.3 Live Playtesting & Hot-Migration Cloning Workflow
1. **Freeze-Free Clone Capture:** Operator runs `snapshot_clone`. At tick `T`, `proc-snapshot` emits a consistent `C13SNAP` bundle and `proc-db` runs `SqliteObjectStore::backupTo()` (`VACUUM INTO`) into `playtests/<id>/state.sqlite` without stopping production ticks.
2. **Sandboxed Subprocess Wiring:** The clone launches with:
   - `proc-db --db playtests/<id>/state.sqlite`: Writable isolated copy; zero writes touch production DBs.
   - `proc-http --mode sink --outbox playtests/<id>/http_outbox.jsonl`: Records outbound webhooks (`webhooks.dm`, `redbot.dm`, Discord notices, `adminhelp`) to NDJSON and returns stubbed `200` responses so live playtests never spam production Discord channels or external APIs.
   - `proc-rustg` & `proc-snapshot`: Dedicated local child pipes.
   - In-flight `EFFECTS_IO` HTTP jobs from tick `T` resolve deterministically as `PlaytestStubbed` on hydrate.
3. **Attach & Replay:** Developers, QA probes (`tools/rigmesh/kepler_qa_probe.dm` / `rigmesh-byond`), or `discord_activity` clients connect to the clone's loopback port at exact mid-round state—with live `SSsociostatic` gauges, Reality Anchor power, Dealernet dead drops, sleeping `CallFrame` fibers, and timers intact.

---

## 5. Phased Strangler-Fig Migration Roadmap

| Phase | Target | Concrete Work Items | Exit Criteria & Verification |
|---|---|---|---|
| **Phase 0** *(Completed — PR #21)* | Harden BYOND boundary & establish Python reference `proc-db` | Fail-closed `kepler_rust_g_available()` guards in `dbcore.dm`, `http.dm`, `artstuff.dm`; stdlib loopback `tools/storage/unloaded_store_gateway.py` + `test_unloaded_store_gateway.py`; convergence tests in `kepler_core_convergence.dm`. | `test_unloaded_store_gateway.py` (3/3), `dm.exe -max_errors 0 tgstation.dme`, `live_ecosystem_smoke.py`, and `dd.exe` `kepler_core_convergence` all pass. |
| **Phase 1A** *(This PR)* | ReactPHP `proc-db` & `proc-http` sidecars | Scaffold `tools/sidecars/reactphp/` (`valzargaming/kepler-sidecars`) on PHP 8.6 + `react/http` + `react/socket` + PDO SQLite WAL implementing `Security`, `SqliteObjectStore` (`backupTo`), `ProcDbHandler` (parity with `unloaded_store_gateway.py`), `ProcHttpHandler` (`sink` & `live` modes), CLI entrypoints `bin/proc-db.php` & `bin/proc-http.php`, and PHPUnit unit + loopback TCP smoke tests. | `composer install` and `phpunit --testdox` pass 100% on PHP 8.6.1; `proc-http --mode sink` logs NDJSON outbox with zero outbound traffic; existing Python tests pass unchanged. |
| **Phase 1B** *(BYOND Sidecar Cutover)* | Eliminate in-process `rust_g` & blocking `world.Export()` | Route `http.dm`, `redbot.dm`, `ipintel.dm`, `adminhelp.dm`, `client_procs.dm`, `tgs/v5/api.dm`, `Civ13/webhooks.dm`, `game_ready.dm`, and `tdm_link.dm` through `proc-http`; migrate `dbcore.dm` & `Civ13/SQL/*.txt` onto `proc-db`; wrap `rust-g` ops behind `proc-rustg` via `rigmesh-jobs` `AllowlistedProcessRunner`. | Zero unguarded `world.Export()` or `rustg_sql_*` / `rustg_http_*` in `kepler-station`; `proc-http` sink mode verified in `live_ecosystem_smoke.py`. |
| **Phase 2** *(`kepler/net-proto` & `kepler/world-state`)* | Decouple network & flat-arena world state | Implement `kepler/world-state` (integer `EntityId` page arrays, packed binary turf chunks, `AppearanceTable`, Zend CoW `dirtyEpoch`) and `kepler/net-proto` (`0x0083` Topic, Discord Activity deltas, RFC 6455 WS) reusing `rigmesh-protocol`; stream BYOND runtime mutations in shadow mode into `world-state` and emit `WORLD_META`/`TURF_PAGES`/`ENTITIES`/`ICONS_APP` via `proc-snapshot`. | PHPUnit tests pass with zero object cycles (`gc_collect_cycles() === 0`); `discord_activity` renders identically from `net-proto` frames vs. `discord_activity.dm`; `C13SNAP` world round-trip matches `byond-devtools` fixtures cell-for-cell. |
| **Phase 3** *(`kepler/dm-vm`)* | Serializable explicit-frame DM VM | Implement `kepler/dm-vm` (explicit `CallFrame` DTO stacks—no native PHP `Fiber`s—`SplMinHeap` timers, `SignalTable`, deterministic PRNG, `HostEffectsInterface`) + `VM_*` sections of `C13SNAP`; lower `core/` + KSCC13 (`SSsociostatic`, Dealernet, Reality Anchor, Battlecruiser ferry) into IR and run dual-execution parity tests against `dd.exe`. | `kepler_core_convergence`, `kepler_m3`, and `kepler_m4` pass identically in `dm-vm`; `C13SNAP` save/restore mid-sleep preserves live fibers, timers, and PRNG bit-for-bit. |
| **Phase 4** *(`kepler/game-server` Cutover & Cloning)* | Replace `DreamDaemon` on opt-in shards | Run `kepler/game-server` (`react/event-loop` 20 Hz + `rigmesh-jobs` supervisor + `proc-snapshot` + `proc-db` + `proc-http` + `proc-rustg`) under `shard_group.py` / `rigmesh-byond`; benchmark tick p99 and GC pause times on 255×300 maps. | Occupied checkpoints run with `< 2 ms` tick jitter (no 2-minute freeze warning); live playtest clone boots mid-round in `< 5 s`. If profiling reveals a CPU-bound kernel (atmos/lighting/VM loop), trigger the Section 2.6 Rust hot-kernel swap for that single component. |
| **Phase 5** *(Decommission Legacy 32-bit BYOND)* | Retire `DreamDaemon`, `savestream_shim.c`, and `SQL/*.txt` | Migrate remaining `Civ13` / `kepler-station` worlds onto `kepler/game-server`; retire 32-bit `call_ext` shims, legacy `/savefile` chunking, and flat-file `SQL/*.txt`; unify `byond-server-manager`, `discord_activity`, and `rigmesh` directly onto `net-proto` & `C13SNAP`. | Production regions run on PHP 8.6 + ReactPHP + isolated subprocesses (plus any profiled Rust hot kernels); zero `DreamDaemon` runtime dependency in deployment manifests. |
