# Kepler Station (KSCC13) - Agent guide

Kepler Station Close Combat 13 (KSCC13 / Project Kepler Station / Airstrip 13) is a revival of the BungalowStation/TeguStation-derived `/tg/station` codebase, re-architected onto `valzargaming/civ13-core`, compatible with `valzargaming/byond-server-manager` (BSM), opt-in `Valgorithms/rigmesh`, and playable through `https://discord-app.valzargaming.com`.

## Toolchain pins

- `tools/byond/version.json` and `dependencies.sh` are the single source of truth for tool versions: BYOND (`516.1694`), `rust-g`, Bun, Node, SpacemanDMM, and SHA-256 hashes.
- Do **not** commit compiled artifacts (`.dmb`, `.rsc`), native binaries (`*.dll`, `*.so`), runtime logs/saves, or secret tokens (`config/config.local.txt`, `config/lifecycle-token.txt`, `config/lifecycle-revision.txt`, `config/rigmesh.json`).
- On Windows, never invoke bare `python` or `python3` (Microsoft Store alias stub shadows real installs); use `py -3`.

## Shared core (`core/`)

- `core/` is the shared core (`valzargaming/civ13-core`) as a git submodule. Populate it with `git submodule update --init`.
- **Never edit files inside `core/` in place.** Upstream generic changes/hooks to `valzargaming/civ13-core` first, then advance the submodule pointer here.
- `tgstation.dme` selectively includes only the `core/` modules currently in use. The core talks to Kepler through `/datum/core_hooks/kepler` (`code/modules/kepler/core_hooks.dm`).

## Design & reference rule

- All new KSCC13 gameplay systems live under `code/modules/kepler/` and are built natively against `civ13-core` primitives (hooks, traits, signals, repositories, rulesets, host lifecycle, agent API).
- Legacy Bungalow/Tegu code and Darkpack 13 / Crimson Grid mechanics (e.g., visible Masquerade stability -> Sociostatic Stability) are **design references**, not copy-paste tech.
- Design documentation lives in `docs/design/`:
  - `docs/design/kscc13-overview.md`
  - `docs/design/architecture-roadmap.md`
  - `docs/design/legacy-audit.md`

## Ecosystem contracts

- **Rigmesh (opt-in)**: Standalone builds never require a Rigmesh node. Loopback-only (`127.0.0.1`) RM01 build delegation and artifact sync live in `tools/build/rigmesh_build_sync.py`, `rigmesh/jobs.manifest.json`, and `config/rigmesh.example.json` (see `docs/rigmesh-integration.md`).
- **BYOND Server Manager (BSM)**:
  - Host lifecycle runs through `core/core/modules/host/host_lifecycle.dm` + `/datum/host_lifecycle/kepler` (`config/lifecycle-token.txt`, `config/lifecycle-revision.txt`, loopback `127.0.0.1` only).
  - `?status` returns BSM-compatible fields (`players`, `map_name`, `map_gamemode`, `game_id`, `round_duration_in_ticks`, `launcher_presence`) alongside legacy status fields.
  - Local host overrides belong in untracked `config/config.local.txt`.
- **Discord Activity (`discord-app.valzargaming.com`)**:
  - Uses `core/core/modules/agent/agent_api.dm` (`agent_control=1&swift=1`) with private, no-log routing in `code/datums/world_topic.dm` and `code/game/world.dm`.
  - Future `discord_watch` / `discord_play` actions authenticate every frame via Discord-linked `ckey`.

## Verification before pushing

- Build TGUI bundles (if `tgui/public/*.bundle.*` are missing).
- Compile with zero errors and zero warnings:
  - Windows: `& 'C:\Program Files (x86)\BYOND\bin\dm.exe' -max_errors 0 tgstation.dme`
  - Linux: `DreamMaker -max_errors 0 tgstation.dme`
- Run Rigmesh sync unit tests: `py -3 -m unittest tools/build/test_rigmesh_build_sync.py -v` (Linux: `python3 -m unittest ...`).
- Keep third-party GitHub Actions pinned to full commit SHAs with version comments.
