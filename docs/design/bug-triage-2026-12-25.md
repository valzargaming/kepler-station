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

## Targeted for PR #11 (`kepler-discord-play-full`)
- `code/modules/kepler/discord_activity.dm`: all 5 `scene.js`/`play.js` wire-schema mismatches (`region`, `flat = 1`, `overlays`/`underlays`, `screen` tuples, `commands`/`menu`), Catch-22 mob lookup, Discord-only spawn lobby, `walk`/`emote`/`click`/chat/`tgui` forwarding, `KEPLER_WATCH_RATE = 25`, multi-part frame validation, `WEAKREF` watch reaping, `config.directory` resolution, and `away_mob()` override.

## Remaining Backlog (P2/P3)
- `ModularBungalow/ruins/bungalow_ruins.dm`: broken ruin `.dmm` paths and duplicate `oldshuttle` type.
- `ModularBungalow/` & `ModularTegustation/`: copy-paste duplicate types/procs (`bungalow_beacon.dm`, `ammoboxes.dm`, `head_weapons.dm`, `pistol_and_revolvers.dm`, `melee_weapons.dm`, `healing.dm`, `Cloning/machine.dm`, `medborg_holobed.dm`, `resindoor.dm`), reagent container volume overflows (`items.dm`), nullspace item/mob spawns, missing DMI icon states (`keplerundersec` vs `keplerrundersec`, `halloween_costumes.dm`), and 21 case-mismatched paths.
- `code/controllers/subsystem/mapping.dm`: missing `vrhub.dmm` and `mission_ice.dmm`.
- `code/controllers/subsystem/dbcore.dm`, `code/datums/http.dm`, `code/game/objects/structures/artstuff.dm`: optional `rust_g` guards when those features are invoked without `rust_g`.
- `code/modules/kepler/`: map placements for KSCC13 machinery, `job.dm` whitelist/origin/spawn-zone full wiring for all 18 `kepler-ice` jobs, `cmd_admin_adjust_sociostatic` verb registration, `dynamic_director` / `outpost_modifiers` subsystem tick, and `battlecruiser_ferry` real transit timer.
- `tgui-panel`: FA6->FA5 icon names, `--highlight-color`, `highlightSettingById` reducer bug, admin music volume sync, `statbrowser.html` compatibility, and `tools/build/build.js` + `rigmesh/jobs.manifest.json` TGUI 5 update.
