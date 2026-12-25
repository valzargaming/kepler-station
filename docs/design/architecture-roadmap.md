# KSCC13 Architecture & Revival Roadmap

## 1. Migration Strategy

**Progressive strangler-fig migration** onto `valzargaming/civ13-core` (validated by baseline BYOND `516.1694` compile yielding only 28 errors / 2 warnings before fixes):
1. Stabilize the existing Bungalow/Tegu/Kepler codebase on BYOND `516.1694` with modern SHA-pinned CI.
2. Mount `civ13-core` as `core/` submodule and build all new KSCC13 systems natively under `code/modules/kepler/`.
3. Converge core engine layers (`core_base.dme` -> `core_timers.dme` -> full `core.dme`) as legacy `/tg/` subsystems are pruned or replaced.

## 2. Milestones (Q2 2028 Horizon)

| Milestone | Scope | Exit Gate |
|---|---|---|
| **M0 — Repo Hygiene & Audit** | Remove committed `.dll`s & TGS/GitLab configs; add `AGENTS.md` and `docs/design/`; complete branch, audio copyright, map, and TGUI audits. | Docs merged, working tree clean. |
| **M1 — BYOND 516.1694 Green Build** | Pin `516.1694` (`tools/byond/version.json`, `dependencies.sh`), strip extools, fix 513->516 errors, build TGUI bundles, modernize SHA-pinned CI. | `dm.exe -max_errors 0 tgstation.dme` -> `0 errors, 0 warnings` on Linux + Windows. |
| **M2 — `civ13-core` + BSM + `rigmesh` Foundation** | Mount `core/` submodule; wire `/datum/core_hooks/kepler`, `host_lifecycle`, `host_countdown`, `agent_api` (`swift=1`), and BSM `?status` fields; add opt-in `rigmesh` manifest + loopback sync script + unit tests. | Clean compile, offline RM01 mock tests PASS, CI green. |
| **M3 — Vertical Slice 1 (Playable Outpost + Battlecruiser + Stability v1 + Discord Activity)** | Curate Airstrip 13 (`RomulusFacility`) + Battlecruiser + ferry; ship v1 **Visible Sociostatic Stability** (0-1000 gauge, HUD widget, stat panel, band alerts); prune jobs to 5 KSCC13 factions; land BSM multi-game support & `discord-app.valzargaming.com` multi-game + TGUI bridge. | End-to-end session via DreamSeeker (BSM) and `discord-app.valzargaming.com`. |
| **M4 — Core KSCC13 Gameplay Loop** | Complete Bleach Protocol, Dynamic Director (`rulesets.dm`), Outpost Modifiers, Reality Stabilization Field Generator, Drill Site, Anti-Air, Nuclear Silo, Dealernet Dead Drops, and Species/Origins/Quirks/Soft Skills. | `/datum/unit_test` coverage + `rigmesh-byond` QA capture run. |
| **M5 — Deep Core Convergence & Multi-Region Scaling** | Full `core.dme` convergence; optional Battlecruiser (`ORBIT`) <-> Airstrip 13 split via `civ13-core` `regions` + `transfer_agent` over Rigmesh AEAD TCP tunnels + `unloaded_store`; balance & launch prep. | Full `core.dme` green, multi-region transfer tests, multi-PC soak test. |

## 3. Ecosystem Integration Contracts

### `valzargaming/byond-server-manager` (BSM)
*Constraints:* Never rename `%LOCALAPPDATA%\Civ13`, preserve `host.json` `schema: 1`, never locate host scripts relative to the launcher, and mirror launcher changes to `Civ13/Civ13` until its launcher-removal PR lands.
- `tools/launcher/native/ServerCatalog.cs`: Parameterize game descriptors (`GameId`, `DisplayName`, `Providers`, `CandidatePorts`, `GatePort`, `QueryPrefix`, `PresenceLabel`) keeping Civ13 defaults (`1714`/`1715`, `civ13.com`, `play.valzargaming.com`).
- `tools/launcher/native/GamePresence.cs`: Parameterize `PollId` salt (`"civ13-presence:"`), topic prefix (`"?civ13_presence="`), and `Lines` title (`"Playing " + gameName`).
- `tools/launcher/native/LocalHosting.cs`: Keep `schema: 1` `games` array parsing (`{id, name, enabled, game_directory, world, port, group?}`); add explicit game-aware host dispatch so non-Civ13 games can be started deliberately without changing legacy `LocalHosting.Run` behavior.
- `tools/launcher/native/HostSettings.cs`: Guard Civ13-only overlay keys (`NoStartKinds`, `DefaultServerName`, `Generated`) behind game profile.
- `tools/server-management/Core/InstanceManifest.cs`: Expand `Backend` allow-list (`"civ13-byond"`, `"kepler-station-byond"`) while preserving `civ13.instance.v1` and `civ13.catalog.v1` schemas.

### `https://discord-app.valzargaming.com` (`Civ13/tools/discord_activity`)
- **Multi-game config (`server.mjs`):** Accept optional `games: { <id>: { name, group_root, token_file?, tgui_dir, tgui_regex, slots?, features: { planners?, live?, play? } } }`; wrap legacy `group_root` as `civ13` when omitted.
- **Namespace isolation:** One `Game` client (token + `launcher-host-status.json`) per game; scope `app.pictures` by `${gameId}/${land}/${name}` and `Viewer` by `(user, gameId)`.
- **TGUI bridge:** Replace hard-coded `civ13-tgui` asset regex/dir with per-game config (`tgui/public` for Kepler); preserve CSP rewriting (`pageForFrame`, `type="text/game"`, `page-shim.js`, `game-page.js`), sandboxed iframe `postMessage` (`receiveUpdateData`, `cef_to_byond`), and `swift=1` padding to 4200 bytes.
- **Feature-gated UI:** Hide Civ13-only `#tab-plan` when `features.planners` is false; hide `#slot` dropdown for non-slot round games; expose game picker when >1 game is configured.
- **DM side (`code/modules/kepler/`):** Build `discord_watch` / `discord_play` actions on top of `civ13-core` `agent_api.dm`, authenticating via `discord_link` on every frame.

### `Valgorithms/rigmesh`
- Opt-in only; standalone servers and builds never require a Rigmesh node.
- See `docs/rigmesh-integration.md`, `config/rigmesh.example.json`, and `rigmesh/jobs.manifest.json`.

## 4. Reference-Informed Feature Tracker (Design Inspiration Only)

| Source Reference | Feature / Feel | Native KSCC13 Implementation Target |
|---|---|---|
| Darkpack 13 / Crimson Grid (`SSmasquerade`) | Always-visible global stability meter, band alerts, stat panel line, breach assault | `code/modules/kepler/stability/` (`SSsociostatic` + HUD widget + stat panel + MILNET alerts + Bleach Protocol) |
| Darkpack 13 / Crimson Grid (zones) | Safe/controlled vs uncontrolled areas | Airstrip 13 Bunker / Outpost vs Surface Ruins / Orbital Battlecruiser (Dead Drops, Reality Anchor, immersion rules) |
| Darkpack 13 / Crimson Grid (contracts/warrants) | Contract/warrant target tracking | Solarian Peacekeeper warrants, Investigator bounties, Enforcer detainee tracking, Bleach Protocol kill orders |
| Legacy Bungalow/Tegu (`origin/Overmap`) | Multi-location space/orbital map prototype | Reference only if Battlecruiser/expeditions split into linked regions via `civ13-core` `regions` (M5) |
| Legacy Bungalow/Tegu (`project_kepler/`) | Existing equipment voucher machine, kits, clothing, `RomulusFacility.dmm` | Retained & refactored progressively onto KSCC13 factions/roles (M3-M4) |
