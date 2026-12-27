# Contributing & Developer Links

Kepler Station (KSCC13) is an open-source revival of the BungalowStation / TeguStation codebase, re-architected onto the shared [`valzargaming/civ13-core`](https://github.com/valzargaming/civ13-core) engine layer and licensed under **GNU AGPL v3** (code) and **CC BY-SA 3.0** (assets).

## Key Repository Links

- **Primary Repository:** [valzargaming/kepler-station](https://github.com/valzargaming/kepler-station)
- **Shared Engine Core (`core/` submodule):** [valzargaming/civ13-core](https://github.com/valzargaming/civ13-core)
- **Server Launcher & Management:** [valzargaming/byond-server-manager](https://github.com/valzargaming/byond-server-manager)
- **Opt-In Distributed Build Mesh:** [Valgorithms/rigmesh](https://github.com/Valgorithms/rigmesh)
- **Browser / Discord Activity Client:** [`https://discord-app.valzargaming.com`](https://discord-app.valzargaming.com)

### In-Repo Design & Engineering Guides

- [`AGENTS.md`](https://github.com/valzargaming/kepler-station/blob/master/AGENTS.md) — Toolchain pins, `core/` submodule rules, ecosystem contracts, and verification checklist.
- [`docs/design/kscc13-overview.md`](https://github.com/valzargaming/kepler-station/blob/master/docs/design/kscc13-overview.md) — Core KSCC13 setting, roles, and Sociostatic Stability design.
- [`docs/design/architecture-roadmap.md`](https://github.com/valzargaming/kepler-station/blob/master/docs/design/architecture-roadmap.md) — Progressive `civ13-core` migration milestones (M0–M5).
- [`docs/rigmesh-integration.md`](https://github.com/valzargaming/kepler-station/blob/master/docs/rigmesh-integration.md) — Opt-in loopback RM01 build delegation and artifact sync.
- [`.agents/skills/kepler-dev-verification/SKILL.md`](https://github.com/valzargaming/kepler-station/blob/master/.agents/skills/kepler-dev-verification/SKILL.md) — TGUI 5, BYOND 516, live smoke, and unit-test verification playbook.

## Local Development Setup

### 1. Clone & Populate `core/` Submodule

```bash
git clone https://github.com/valzargaming/kepler-station.git
cd kepler-station
git submodule update --init
```

> Never edit files inside `core/` in place. Upstream shared engine changes to `valzargaming/civ13-core` first, then advance the submodule pointer in `kepler-station`.

### 2. Build & Typecheck TGUI 5.0.3 (`tgui/`)

Requires **Node 22** (Yarn `4.5.1` is bundled in `tgui/.yarn/releases/`):

```bash
cd tgui
node .yarn/releases/yarn-4.5.1.cjs install --immutable
node .yarn/releases/yarn-4.5.1.cjs tgui:tsc
node .yarn/releases/yarn-4.5.1.cjs tgui:build
```

### 3. Compile with BYOND `516.1694`

Zero errors and zero warnings are required before pushing:

```powershell
# Windows (PowerShell)
& 'C:\Program Files (x86)\BYOND\bin\dm.exe' -max_errors 0 tgstation.dme

# Linux
DreamMaker -max_errors 0 tgstation.dme
```

### 4. Live Loopback Smoke & Unit Tests

```powershell
py -3 tools/ci/live_ecosystem_smoke.py --dd 'C:\Program Files (x86)\BYOND\bin\dd.exe' --timeout 120
py -3 -m unittest tools/build/test_rigmesh_build_sync.py -v
```

## Editing & Building This Wiki

This wiki lives in `wiki/` and is built with **mdBook `0.4.52`** (no extra preprocessors required).

```bash
cd wiki
mdbook build        # outputs static HTML to wiki/book/
mdbook serve --open # live-reloading local preview
```

Changes merged into `master` under `wiki/` automatically build and publish via `.github/workflows/wiki.yml` to `https://valzargaming.github.io/kepler-station/wiki/`.
