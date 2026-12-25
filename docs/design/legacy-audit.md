# Legacy Repository Audit (`valzargaming/kepler-station`)

Audit performed read-only against `master` (`ea5edbb6d1`, 2022-06-17).

## 1. Legacy Branches

### Already merged into `master` (pruned)
- `origin/DiscordStuff` (`ab05549af0`, 2022-02-03, behind 704) — deleted
- `origin/QM-hardsuit` (`dfab8fb934`, 2021-04-07, behind 2168) — deleted
- `origin/ambience` (`69682c8c68`, 2022-04-23, behind 97) — deleted
- `origin/my-repo-got-corrupted` (`46748273b6`, 2022-01-27, behind 767) — deleted
- `origin/revert-557-mobs` — deleted

### Unmerged branches

| Branch | Behind / Ahead | Date / Commit | Diff Stat | Status & Salvage Value |
|---|---|---|---|---|
| `origin/fuckextools` | 547 / 1 | 2022-02-15 `be8d7fdf75` | 13 files (+50/-157) | **High (concept applied in M1).** Removed extools hooks for BYOND 514+. |
| `origin/Overmap` | 1108 / 7 | 2021-10-27 `09b3654cba` | 36 files (+3,395/-840) | **Medium-high (reference only).** Contains 13 files in `code/modules/overmap/`, `subsystem/overmap.dm`, `_maps/shuttles/nts_falcon.dmm`, and `icons/overmap/`. |
| `origin/spaceship` | 2181 / 2 | 2021-04-06 `edf48ef789` | 3 files (+31) | **Low.** Small speedbike tweak. |
| `origin/tgui` | 159 / 7 | 2022-03-11 `525c05ff8e` | 487 files (+50,366/-7,113) | **Low / supersede.** Still Node 14 / Inferno 7.4.8; superseded by jumping directly to Node 22 / TGUI 5. |
| `origin/big-whiteship` | 2181 / 8 | 2021-04-06 `26200d28f3` | 2 files (+354) | **Low-medium.** Standalone `_maps/shuttles/whiteship_bonus.dmm` + icon. |
| `origin/blacksite` | 1019 / 12 | 2021-12-06 `80c41ab22d` | 32 files (+4,088/-1,419) | **Mostly superseded.** `master` already contains `ntblacksite.json` and `blacksite/` jobs. |
| `origin/Revs-overhaul-part-1` | 985 / 8 | 2021-12-27 `057ca96f1b` | 6 files (+112/-19) | **Low-medium.** Rev/marine antagonist tweaks (stale paths). |
| `origin/qolchanges` | 355 / 1 | 2022-02-21 `10c315ec6b` | 1 file (+2/-2) | **Trivial.** Science dept flag on syringe & dropper in `autolathe_designs.dm`. |
| `origin/live` | 0 / 1 | 2022-08-19 | config only | Sets `SERVERNAME Kepler Station`, `STATIONNAME Project Kepler`. |
| `origin/dmapi` / `origin/tgs-dmapi-update` | 689/9, 87/1 | 2022-02 / 2022-04 | TGS DMAPI | Obsolete (replacing TGS with BSM + `civ13-core`). |
| `origin/ellockers` | 100 / 5 | 2022-04-23 | 10 files (+201/-10) | Lockable closets (optional review). |
| `origin/remora-part-2-uwu` | 1022 / 8 | 2021-12-27 | 4 files | `master` already has `remorastation.json`. |

Ignorable: `origin/gh-pages`, `origin/BanNotice`, `origin/strings`, `origin/kiriechem2`, and `origin/revert-*`.

## 2. Audio Copyright Flags (Action Pending Owner Sign-Off)

### `ModularBungalow/project_kepler/Music/` (17 files, 63.9 MiB / 67.05 MB)
**Zero code references** anywhere in `.dm`/`.dme`/`.json`/`.txt`/`.yml` (added in PR #739). Recommended for removal before public hosting/releases.

| File | Size | Risk / Likely Origin |
|---|---:|---|
| `Break The Rules.mp3` | 14,778.2 KB | **Copyrighted** — *PAYDAY 2* |
| `New Scav War music Decaying Winter.mp3` | 10,246.5 KB | **Copyrighted / high risk** — *Decaying Winter* rip |
| `Tanc a lelek.mp3` | 6,246.0 KB | **Copyrighted** — *Highfleet* OST |
| `Isle Eight.mp3` | 5,094.5 KB | **Unverified OST/rip** |
| `Stalker Clearsky Combat Song 3.mp3` | 4,903.5 KB | **Copyrighted** — *S.T.A.L.K.E.R.: Clear Sky* |
| `Razormind.mp3` | 4,399.5 KB | **Copyrighted** — *PAYDAY 2* |
| `Threat Alert.mp3` | 4,064.8 KB | **Unverified OST/rip** |
| `Hardtime.mp3` | 3,924.8 KB | **Unverified OST/rip** |
| `Incident 1000A.ogg` | 2,669.1 KB | **Unverified OST/rip** |
| `MF SIMPSON.mp3` | 2,221.7 KB | **Unverified OST/rip** |
| `Infiltrator A.mp3` | 2,056.5 KB | **Unverified OST/rip** |
| `Bust.mp3` | 1,662.6 KB | **Unverified OST/rip** |
| `defeated theme.mp3` | 1,350.2 KB | **Unverified OST/rip** |
| `An Illusion of Time.ogg` | 1,039.7 KB | **Unverified OST/rip** |
| `Valiant Hero Ockeroid.mp3` | 646.5 KB | **Copyrighted / attribution-restricted** — *Henry Stickmin* / Ockeroid |
| `Horde sound effect.mp3` | 92.7 KB | Unlicensed/unverified SFX |
| `neutral_hopeful1.ogg` | 81.6 KB | Unlicensed/unverified ambient cue |

### Other Audio Flags
- **Active reference:** `ModularBungalow/zbungalowsounds/ruins/among_Us_Drip_Theme.ogg` (888.7 KB) — referenced in `ModularBungalow/bungalow_areas.dm:6`.
- **Inherited `/tg/` `.ogg` tracks worth checking:** `sound/title0.ogg` (1,629 KB), `title1.ogg` (782 KB), `title2.ogg` (1,197 KB — history mentions `Robocop.mp3`), `title3.ogg` (2,728 KB), `aurora_caelus.ogg` (1,463 KB), `sound/misc/highlander*.ogg` (451-1,123 KB). No `.mp3`/`.flac`/`.m4a` exist under `sound/`.

## 3. Map Roster (`_maps/*.json` — 19 files)

- **Kepler / custom facilities & ships (11):**
  - `romulusfacility.json` — Romulus Facility (`255x300`, 924 KB; `kepler-ice`, Mining/Station/Ice Ruins/Weather_Coldsnow) — **Primary Airstrip 13 starting base**
  - `remusfacility.json` — Remus Facility (`255x255`, 319 KB; Jungle Ruins)
  - `ntblacksite.json` — NT Blacksite (`255x255`, 2,324 KB)
  - `andromedastation.json` — CSSS Andromeda (`255x255`, 415 KB)
  - `galaxystation.json` — NTRV Galaxy (2-level multi-Z, 736 + 578 KB)
  - `remorastation.json` — NTSS Remora (`255x255`, 936 KB)
  - `ministation.json` — Battlestation Mini (`255x255`, 588 KB)
  - `casiostation.json`, `chimerastation.json`, `fermistation.json`, `talistation.json`
- **Classic `/tg/` station maps (6, pruned in PR #5):** `boxstation`, `deltastation`, `kilostation`, `metastation`, `packedstation`, `pubbystation` (both JSON configs and `_maps/map_files/*` removed; default `/datum/map_config` switched to `romulusfacility`).
- **Debug maps (2):** `runtimestation.json` (`90x90`), `multiz_debug.json` (`52x52`).
- **Config bugs noted:** `config/maps.txt` lists missing `icebox` and wrong-case `TaliStation` (vs `talistation.json`). No `syndicatestation.json` exists despite `master` HEAD commit title.

## 4. TGUI Upgrade Path (Node 12 -> Node 22 / TGUI 5)

| Dimension | `kepler-station` (`master`) | `Pocket-Stronghold-13` (reference) |
|---|---|---|
| TGUI / Framework | `4.3.0` / Inferno `^7.4.8` | `5.0.3` / React `^19.2.7` + `tgui-core` `^6.1.5` |
| Node / Package mgr | `12.20.0` (`@types/node ^14`) / Yarn `2.4.1` | `^22.9.0` / Yarn `4.5.1` |
| Transpiler | Babel `^7.13.15` + `core-js@3.10` | SWC (`@swc/core`, `swc-loader`, `@swc/jest`) |
| Bundler | Webpack `^5.33.2`, `webpack-cli ^4.6.0` | Webpack `^5.96.1`, `webpack-cli ^5.1.4` |
| Browser target | `['web', 'es3', 'browserslist:ie 8']` | `['web', 'browserslist:edge >= 123']` (BYOND 516 WebView2) |
| TS / ESLint / Jest / Sass | `4.2.4` / `7.24` / `26.6` / `1.32.8` | `5.6.3` / `8.57` / `29.7` / `1.80.6` |

*Note:* Upgrading to TGUI 5 / React 19 / SWC / WebView2 is planned as a dedicated PR before or during M3 (alongside the `discord-app.valzargaming.com` TGUI window bridge).
