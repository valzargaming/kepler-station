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
  - `discord_watch` / `discord_play` actions (`code/modules/kepler/discord_activity.dm`) authenticate every frame via Discord-linked `ckey`.

## Agent skills

- Repository-specific verification guide: `.agents/skills/kepler-dev-verification/SKILL.md` (TGUI 5.0.3 build/typecheck, BYOND 516 runtime traps, `live_ecosystem_smoke.py`, focused `/datum/unit_test` runs, and `civ13-core` convergence boundaries).
- Player wiki maintenance: `.agents/skills/kepler-wiki-maintenance/SKILL.md` (update `wiki/src/` and `wiki/src/SUMMARY.md` in the same PR whenever player-visible gameplay, Romulus Facility, factions/roles, TGUI 5, 2.5D `free_view` controls, Sociostatic Stability/Bleach Protocol, Dealernet, Dynamic Director, or how-to-play/Discord Activity flows change; verify with `mdbook build wiki`, internal HTML link check, and `node --check wiki/scripts/nav-additions.js`).

## Verification before pushing

- Build and typecheck TGUI 5.0.3 bundles (in `tgui/`):
  - `node .yarn/releases/yarn-4.5.1.cjs install --immutable`
  - `node .yarn/releases/yarn-4.5.1.cjs tgui:tsc`
  - `node .yarn/releases/yarn-4.5.1.cjs tgui:build`
- Compile with zero errors and zero warnings (standard and `CIBUILDING`):
  - Windows: `& 'C:\Program Files (x86)\BYOND\bin\dm.exe' -max_errors 0 tgstation.dme`
  - Linux: `DreamMaker -max_errors 0 tgstation.dme`
- Live loopback smoke check (when runtime/ecosystem contracts change):
  - `py -3 tools/ci/live_ecosystem_smoke.py --dd 'C:\Program Files (x86)\BYOND\bin\dd.exe' --timeout 120`
- Run Rigmesh sync unit tests: `py -3 -m unittest tools/build/test_rigmesh_build_sync.py -v` (Linux: `python3 -m unittest ...`).
- Keep third-party GitHub Actions pinned to full commit SHAs with version comments.
