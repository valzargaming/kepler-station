# Kepler Station (KSCC13) Bug Sweep & Triage — 2026-12-25

Four parallel read-only audit subagents swept `D:\GitHub\kepler-station` (`310115bb3e`) across:
1. **KSCC13 Gameplay & Core Integration** (22 findings)
2. **BYOND 516.1694 Runtime, Maps & Tooling** (20 findings)
3. **TGUI 5.0.3 Frontend & DM UI Protocol** (16 findings)
4. **Legacy Modules & Security Hygiene** (15 findings)

*(Audio assets `ModularBungalow/project_kepler/Music/` and `among_Us_Drip_Theme.ogg` are intentionally preserved per owner direction.)*

## Fixed in PR #10 (`kepler-bug-triage-fixes`)

### P0 Critical
- `config/admins.txt`: commented out 6 hardcoded legacy Bungalow/TeguStation admins.
- `code/world.dm`, `code/game/world.dm`, `config/config.txt`: removed hardcoded BYOND hub password and commented out `HUB`.
- `code/datums/world_topic.dm`: fixed `COMMS_KEY` empty-string bypass (`"" == ""`).
- `code/modules/asset_cache/asset_list.dm`: guarded `rustg_dmi_strip_metadata()` with `kepler_rust_g_available()`, always populating `SPRSZ_STRIPPED` and deleting temp PNGs.
- `code/datums/map_config.dm`, `code/controllers/subsystem/mapping.dm`: stopped `LoadConfig()` from clobbering global `SSmaptype` across `config/maps.txt` (Romulus Facility now boots as `"kepler-ice"` instead of `"blacksite"`).
- `code/modules/tgui/tgui.dm`, `code/modules/tgui/tgui_window.dm`: aligned `ping/reply` / `pingReply` (prevents 4s zombie kill on reused pooled windows).
- `tgui/packages/tgui-panel/chat/middleware.js`: accepted Kepler DM's pre-parsed Array/Object `chat/message` payloads.
- `tgui/packages/tgui-panel/index.tsx`: unhid/enabled `browseroutput` behind `output` in Kepler's `skin.dmf`.
- `tgui/public/tgui.html`: enabled `isByond` when `window.cef_to_byond` is present regardless of `location.hostname` (fixes Discord Activity iframe bridge).
- `code/modules/kepler/dealernet/dealernet.dm`, `KeplerDealernet.tsx`: removed client-supplied `credits`, enforced server-side `/datum/bank_account` lookup/debit, non-zero price floor, and no self-purchases.
- `code/modules/kepler/outpost/reality_anchor.dm`: removed instant `+90/-25` toggle farming; gated `ui_act` on `!machine_stat && powered()`.
- `code/modules/kepler/outpost/nuclear_silo.dm`: validated override code against `expected_code` instead of any 6+ chars; gated `ui_act` on `!machine_stat && powered() && !launched`.
- `code/modules/unit_tests/kepler_m3.dm`: stopped `kepler_sociostatic` from `new`/`qdel`ing the global `SSsociostatic` subsystem; added `Recover()`.

### P1 High & Selected P2/P3
- `code/__HELPERS/_logging.dm`: added `~/.byond/bin/librust_g.so` detection on Linux.
- `code/__DEFINES/spaceman_dmm.dm`: switched `auxtools` calls to `call_ext()`.
- `code/datums/helper_datums/getrev.dm`, `code/datums/mapgen/JungleGenerator.dm`: guarded remaining boot/mapgen `rustg_*` calls; clamped noise to `[0, 1]`.
- `code/datums/world_topic.dm`: gated `whoIs`/`getAdmins` behind `require_comms_key = TRUE` (returning ckey lists), validated `pr_announce` JSON, null-guarded `?status`.
- `code/modules/mob/dead/observer/observer.dm`: fixed `ghost.mind?.current` and `mind?.current` null derefs.
- `code/modules/mob/living/simple_animal/hostile/zombie.dm`: added post-sleep `QDELETED(src)` check, `Destroy()` cleanup, and `if(corpse)` guard in `drop_loot()`.
- `_maps/romulusfacility.json`, `_maps/remusfacility.json`: removed bogus `"Up": 1` on single-Z maps.
- `config/`: removed unknown `VOTE_AUTOTRANSFER_ENABLED`, fixed `Asteroidbelt.dmm` casing, commented out missing awaymission `.dmm` paths and plaintext HTTP `EXTERNAL_RSC_URLS`, replaced TeguStation/KirieStation defaults.
- `.github/workflows/`: deleted 5 obsolete `ubuntu-20.04` / unpinned upstream `tgstation` workflows.
- `ModularBungalow/project_kepler/`: fixed global backpack capacity overwrite (`marsoc/ComponentInitialize`), `"Assault Kit"` voucher match, and `box/security_sar/PopulateContents`.
- `tgui/`: fixed `LegacyFallback`/`RoutingError` stability, one-shot `loadIconRefMap()`, `tgui.html` `errorMessage +=` typo, `tgui_window.dm` `<!-- tgui:inline-html -->` & `[tgui:strictMode]`, WebView2 chatlog download, `KeplerFerry` `<NoticeBox info>`, `backend.ts` `config.interface` union type, dropped unused `tgui-say` entry, and ported `AlertModal.tsx` & `ListInput.tsx`.
- `code/modules/kepler/`: filtered Dealernet private messages & hid drop coords from non-buyers, capped messages/listings, removed redundant `html_encode()`, cleared `BROKEN` in `drill_site.repair_online()`, switched `core_hooks.http_request()` to async polling, overrode `host_lifecycle.stop_world()` cleanly, fixed `regions_persistence.dm` `configure()` + `unloaded_store_loopback_url_valid()`, fixed whitespace parsing in `kepler_role_whitelisted()`, fixed `SSsociostatic` wall display `set_message()`/`update()`, `MOUSE_OPACITY_OPAQUE`, `bypass_floor`, nuclear strike debt clear, and `kepler_m4.dm` state restore.
- `tools/ci/live_ecosystem_smoke.py` & `tools/rigmesh/kepler_qa_probe.dm`: enforced all smoke booleans, `fdel()` before `text2file()`, derived top-level `ok`, cleared `NOPOWER` on `reality_anchor`.

## Completed in PR #11 (`kepler-discord-play-full`) & Follow-ups (#12–#30)
- `code/modules/kepler/discord_activity.dm`: resolved all 5 `scene.js`/`play.js` wire-schema mismatches (`region`, `flat = 1`, `overlays`/`underlays`, `screen` tuples, `commands`/`menu`), Catch-22 mob lookup, Discord-only spawn lobby, `walk`/`emote`/`click`/chat/`tgui` forwarding, `KEPLER_WATCH_RATE = 25`, multi-part frame validation, `WEAKREF` watch reaping, `config.directory` resolution, `away_mob()` override, and Discord Activity origin/background/faction join flow (#30).

## Completed P2/P3 & Deferred Backlog Fixes (PRs #35–#43 + Final Cleanup)
- **PR #35 (Roundstart & Map Runtimes — Backlog D)**: fixed pre-existing `RomulusFacility.dmm`, `master.dm`, `tanks.dm`, `turfs/open/_open.dm`, `stickyban.dm`, `portable_atmospherics.dm`, and `explorer_drone/adventure.dm` roundstart/map runtimes; added `kepler_roundstart_runtimes.dm` regression suite.
- **PR #36 (TGUI 5 Batch 1)**: ported `Apc`, `AirAlarm`, `Vending`, `Canister`, and `CrewConsole` interfaces natively to TGUI 5.
- **PR #38 (TGUI 5 Batch 2)**: ported `Wires`, `Radio`, `Cryo`, `SolarControl`, `ShuttleConsole`, and `ChemDispenser`, and fixed settings reducer mutation.
- **PR #39 (KSCC13 Gameplay Systems)**: registered `cmd_admin_adjust_sociostatic` in `GLOB.admin_verbs_admin`, wired `SSsociostatic` dynamic director & outpost modifiers tick/export, implemented timed `battlecruiser_ferry` transit lifecycle, and added corpse skillchip null-guard.
- **PR #40 & PR #41 (TGUI 5 Legacy Compat & Batch 3)**: enabled `legacyCompat` bridge for archived menus and ported `Tank`, `PowerMonitor`, `Cargo`, `CommunicationsConsole`, `AtmosAlertConsole`, `AtmosControlConsole`, `Sleeper`, `Smes`, `BankMachine`, `OperatingComputer`, `Pandemic`, `NtosCargo`, and `NtosPowerMonitor`.
- **PR #42 (Remaining P2/P3 Triage Backlog)**:
  - `tgui-panel`: fixed FA6->FA5 icon names, WebView2-safe CSS custom property `--highlight-color`, `highlightSettingById` reducer bugs, and `adminMusicVolume` sync to DM.
  - `html/statbrowser.html`: fixed `keydown`/`keyup` event & repeat handling, `remove_interviews`/`draw_interviews` guards, `checkStatusTab` reverse iteration, `iconError` retry, dwarf theme, and font/tab hooks.
  - `tools/build/build.js`: updated build runner for TGUI 5 (`tgfont/static`, `tgui:tsc` + `tgui:build`, UTF-8-no-BOM `.dme` wrapper cleanup).
  - Ruins, mapping & `rust_g` guards: fixed `bungalow_ruins.dm` paths and duplicate `oldshuttle` type, `space.dm` casing, `techcult.dm` parent path, `fexists()` guards for missing `vrhub.dmm` and `mission_ice.dmm`, and verified `rust_g`-absent guards across `dbcore.dm`, `http.dm`, and `artstuff.dm`.
  - `ModularBungalow/` & `ModularTegustation/`: fixed `keplerundersec` `worn_icon_state`, `halloween_costumes` round-event runtime/duplicate outfit bugs, reagent container volume overflows, nullspace spawns, copy-paste duplicate procs, and 21 case-mismatched asset paths.
- **PR #43 (Romulus Facility KSCC13 Machinery Placements)**: mapped `reality_anchor`, `drill_site`, bunker + exterior `dealernet_terminal`, `ferry_console`, `nuclear_silo`, `anti_air`, and 4 wall-mounted `kepler_stability` status displays onto `_maps/map_files/RomulusFacility/RomulusFacility.dmm` with live world verification in `kepler_gameplay.dm`.
- **Final Cleanup (`kepler-deferred-modular-and-comms-cleanup`)**: resolved Halloween costume missing sprite fallbacks, remaining `ModularBungalow/` & `ModularTegustation/` duplicate types/procs (`ammoboxes.dm`, `head_weapons.dm`, `pistol_and_revolvers.dm`, `Cloning/machine.dm`, etc.), and `code/game/machinery/computer/communications.dm` `setState` handling.
- **Final Cleanup (`kepler-ice-jobs-wiring`)**: mapped all 18 `kepler-ice` jobs in `kepler_role_id_for_rank()`, added `kepler_job_whitelist_allowed()` (with optional `whitelist_path` in `kepler_role_whitelisted()`), `kepler_preferred_origin()`, and `kepler_preferred_background()`, enforced whitelist checks across `SSjob` (`AssignRole`, `FindOccupationCandidates`, `GiveRandomJob`, `DivideOccupations`) and `new_player.IsJobUnavailable()`, and wired preserved origin/background + Critical Instability late-join MILNET spawn-zone notices in `SSjob.EquipRank()` with unit tests in `kepler_gameplay.dm`.

## Remaining Future Work
- **TGUI 5 Legacy Interfaces**: remaining archived legacy interfaces under `tgui/packages/tgui/interfaces_legacy/` beyond Batch 3 (currently served via the PR #40 `legacyCompat` bridge; port incrementally as needed).
- **Optional Art Polish**: bespoke DMI sprite replacements for the 7 fallback Halloween costumes (functional fallbacks are in place; no missing-sprite runtime errors remain).
