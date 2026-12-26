---
name: kepler-dev-verification
description: Verify Kepler Station (KSCC13) TGUI 5.0.3 bundles, BYOND 516.1694 builds, live loopback smoke checks, focused unit tests, and civ13-core convergence boundaries. Use for changes inside valzargaming/kepler-station.
---

# Kepler Station (KSCC13) Development Verification

Read [AGENTS.md](../../../AGENTS.md) and `.github/workflows/ci_suite.yml` before editing. Keep third-party Actions pinned to full commit SHAs with version comments.

## TGUI 5.0.3 (React 19 / SWC / Yarn 4.5.1 / WebView2)

From `tgui/`:

```powershell
node .yarn/releases/yarn-4.5.1.cjs install --immutable
node .yarn/releases/yarn-4.5.1.cjs tgui:tsc
node .yarn/releases/yarn-4.5.1.cjs tgui:build
```

- Bundles emit to `tgui/public/` (`tgui.bundle.{js,css}`, `tgui-panel.bundle.{js,css}`, `tgui-say.bundle.{js,css}`). No `NODE_OPTIONS`, `--openssl-legacy-provider`, `node-compat.cjs`, or `tgui_common` bundle is used.
- `tgui/public/tgui.html` must stay Blink/WebView2-compatible (BYOND 516 aborts `Byond.call()` on legacy Trident-only checks); `window.update` feeds `Byond.subscribe` to match `code/modules/tgui/tgui_window.dm`.
- `tgui/packages/tgui/routes.tsx` accepts both string `config.interface` (Kepler DM) and object `config.interface.name` (TGUI 5), rendering `RoutingError` if an interface or its named export is missing.
- All 219 interfaces are natively ported to TGUI 5 under `tgui/packages/tgui/interfaces/`; the legacy TGUI 3/4 bridge (`interfaces_legacy/` and `legacyCompat/`) has been retired.
- `tgui-core` 6.1.5 `Input` uses `onChange={(value) => ...}` (single argument, not `(_e, value)`).
- `tgfont` assets live under `tgui/packages/tgfont/static/` (not `dist/`).

## BYOND 516.1694 Compile & Runtime Smoke

- Standard compile: `& 'C:\Program Files (x86)\BYOND\bin\dm.exe' -max_errors 0 tgstation.dme` (Linux: `DreamMaker -max_errors 0 tgstation.dme`).
- Also verify `#define CIBUILDING` via a temporary UTF-8-**no-BOM** `.dme` wrapper (never `.mdme`, which fails `skin.dmf`), and remove temporary `.dme`/`.dmb`/`.rsc` files afterward.
- Live loopback smoke check (BSM `?status`, `host_lifecycle` `ready: true`, `agent_api` `swift=1` >= 4200 B, graceful `save_shutdown`):
  ```powershell
  py -3 tools/ci/live_ecosystem_smoke.py --dd 'C:\Program Files (x86)\BYOND\bin\dd.exe' --timeout 120
  ```
- Never spawn `dd.exe` with an unread `stdout=subprocess.PIPE` on Windows (4 KB pipe deadlock freezes single-threaded BYOND and causes `WinError 10061` / topic timeouts). `live_ecosystem_smoke.py` uses `tempfile.TemporaryFile`.
- `call_ext(RUST_G, ...)` is required on BYOND 516; optional `rust_g` calls (`WRITE_LOG`, `rustg_git_*`, `rustg_cnoise_generate`, `rustg_log_close_all`) guard on `kepler_rust_g_available()` so DLL-free smoke runs boot cleanly.
- Compiled DM `/client/script` stylesheets (`interface/stylesheet.dm`) must not contain CSS `animation:` or `@keyframes`.

## Kepler Unit Tests in `dd.exe`

The 8 KSCC13 unit tests are `kepler_sociostatic`, `kepler_factions`, `kepler_core_api`, `kepler_character_and_skills`, `kepler_outpost_machinery`, `kepler_dealernet_and_director`, `kepler_gameplay_integration`, and `kepler_core_convergence` (under `code/modules/unit_tests/`).

- Global `/proc/RunUnitTests()` cannot be redefined; focus them with a temporary `/datum/unit_test/kepler_all_runner` subtype setting `focus = TRUE` inside a UTF-8-no-BOM `.dme` defining `CIBUILDING`, `UNIT_TESTS`, and `LOWMEMORYMODE`.
- Save/restore `SSsociostatic` state (`stability`, `total_war_active`, `bleach_protocol_active`, `bleach_end_time`) when testing nuclear launch or low-stability spawn redirects.
- Newly instantiated `/obj/machinery` in nullspace has `machine_stat |= NOPOWER`; call `set_machine_stat(NONE)` when testing powered behavior, and test unpowered rejection separately.
- Base `/datum/proc/ui_act()` returns `TRUE` when `!ui`; pass a `/datum/tgui` with `status = UI_INTERACTIVE` and set `usr` when testing `ui_act()` rejection paths.

## `civ13-core` Convergence Boundaries

- Never edit files inside `core/`. Put integration shims in `code/modules/kepler/core_compat.dm` or `code/modules/kepler/core_hooks.dm`.
- Currently converged: `hooks.dm`, `host_countdown.dm`, `host_lifecycle.dm`, `discord_{bridge,link,tickets,voice}.dm`, `region_directory.dm`, `agent_{api,jobs}.dm`, `markdown.dm`, `repository.dm` (fail-safe `lazy_ref` shims), `chat_translate.dm`, and `unloaded_store.dm`.
- Deferred (see `docs/design/architecture-roadmap.md`): `player_help.dm` and `rulesets.dm` require `civ13-core`'s `/datum/subsystem` (vs `/tg/` `/datum/controller/subsystem`); `lazy_ref.dm` requires `storey_of`, `COMSIG_QDELETED`, `lazy_fields.dm`, and upstream spacing fixes for `returnLAZY_REF_*`.

## Preserved Assets & Hygiene

- Do **not** delete `ModularBungalow/project_kepler/Music/` (17 tracks) or `ModularBungalow/zbungalowsounds/ruins/among_Us_Drip_Theme.ogg` unless explicitly requested.
- Do not commit `.dmb`, `.rsc`, `data/logs/`, or secret files (`config/lifecycle-token.txt`, `config/lifecycle-revision.txt`, `config/agent-control.txt`, `config/discord_links.txt`).
- On Windows PowerShell, pass `--body-file <path>` to `gh pr create` instead of double-quoted markdown with backticks.
