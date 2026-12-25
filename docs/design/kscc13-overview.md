# KSCC13 (Project Kepler Station) — Design Overview

**Also known as:** Kepler Station Close Combat 13 (`KSCC13`), Airstrip 13.
**Target launch horizon:** Q2 2028 (revival of the legacy BungalowStation/TeguStation-based codebase).

## 1. Setting & Tone

KSCC13 takes place in the **IDH (Industrial District Heathen)** expanded universe: a harsh, industrialized alien planet locked in a nuclear winter. Debris blocks sunlight across a permanently dark, cold surface dotted with ruins, bandits, raiders, and hostile forces. The era is defined by **science and martial power overcoming outdated arcane magic and occult threats** from beyond the veil of sanity.

- **Location:** **Airstrip 13**, a low-priority hardened military outpost that survived a recent nuclear attack. Most survivors evacuated into the **underground bunker** below the airstrip.
- **Orbital Battlecruiser:** Remains in orbit, unable to land. Players spawn either at the outpost or aboard the battlecruiser, socialize/pre-plan in a slightly laxer-immersion hub, and take a **shuttle ferry** down to the airstrip.
- **Chain of command:** Unreliable and under-resourced; conflicting orders arrive from orbit. Series Inductor **Rory William Sazhin** has forbidden launching a retaliatory nuclear strike from the outpost to avoid revealing its position.
- **Immersion-first (not heavy RP):** Players do not need elaborate roleplay backstories or encyclopedic mastery of their job, but must treat the setting seriously ("no netspeaking"), obey reasonable orders (defying only when following would cause greater harm), and be good sports. Whitelisted roles carry higher roleplay quality expectations.

## 2. Character Design

- **Species & bounded custom species:** Multiple species with racial traits and species-specific quirks, plus limited custom-species authoring within defined bounds.
- **Origins & backgrounds:** `Settler`, `Orbitalist`, and `Offworlder` origins plus flavorful backgrounds/castes that apply both bonuses and maluses (e.g., an elite melee fighter who is unusually flammable).
- **Soft skill system:** Skills modify speed, efficiency, quality, and failure risk rather than hard-locking mechanics away from unskilled players.

## 3. Factions & Roles (5 Factions / 18 Roles)

### Romulus Federation Military
- **Commanding Officer (Restricted):** Major/Colonel, usually coordinates remotely from the battlecruiser via orders and faxes.
- **MILNET AI:** Military AI spanning ship and outpost; issues commands and passive resource production. Views non-Solgov personnel as disposable.
- **Synthetic Support Unit:** Configurable generalist or specialist synthetic; not barred from combat.

### Operational Mainframe Military Force *(Role Quirk: `Callous` — does not mind death)*
- **Platoon Commander:** On-site crisis leader (Lieutenant Commander).
- **Staff Officers:** Base management lieutenants (CMO/CE/RD equivalents).
- **Platoon Sergeant (1Sgt):** Executes commander orders and manages troops directly.
- **Support Technician:** Combined Medical + Engineering role (player may specialize).
- **Soldiers:** Rank-and-file marines and expeditionary corps.
- **Enforcers:** Military police with priority rifle allocation; maintain order, manage captives/refugees, quell riots.

### Operational Mainframe Bunker Crew
- **Rear Echelon Officer:** Logistics, non-military personnel, and pre-war outpost upkeep.
- **Rear Echelon Technician:** Supply procurement and Dealernet coordination.
- **Bunker Technician:** Pre-war maintenance, cleaning, repairs, and expedition engineering.
- **Doctor:** Fleet or local surgeon keeping survivors alive.

### Solarian Government Peacekeepers *(Whitelisted & Limited)*
- **Observer:** Non-combatant Sol liaison; authority is absolute.
- **Peacemaker:** Sol soldiers executing warrants and edicts.
- **Investigators:** Impartial field investigators and bounty hunters; armed, may clash with Romulus command.
- **Solarian Synthetic:** Assists the Observer and outpost staff.

### Outsiders
- **Refugee:** Desperate survivor seeking shelter (not inherently antagonistic, though may steal/fight).
- **Dealers / Scavengers:** Independent profiteers mining, looting, crafting, and trading via Dealernet (not protected by Solarian rights).
- **Raiders:** Common hostile humanoid forces raiding the outpost.

## 4. Core Differentiating Systems

### Dynamic Director & Outpost Modifiers
No rigid traditional gamemodes. Events scale dynamically from population count, deaths, and **Sociostatic Stability**, shaped by round **Outpost Modifiers** (analogous to station traits).

### Visible Sociostatic Stability (Core Pillar)
Inspired by Darkpack 13 / Crimson Grid's always-visible Masquerade stability meter, **Sociostatic Stability** represents the total control the military maintains over the outpost and surrounding zone.

- **Scale & bands (`0–1000`):**
  - `751–1000` — **`ABSOLUTE CONTROL` (High):** Outpost spawns open; fewer, higher-budget non-crew antagonists; no reinforcement wave.
  - `501–750` — **`CONTESTED` (Nominal):** Baseline dynamic pressure and economy.
  - `251–500` — **`STRAINED` (Warning):** Deterioration alerts and elevated external pressure.
  - `1–250` — **`CRITICAL INSTABILITY` (Low):** Outpost spawning/late-joining locked; cheaper equipment; **+200% cargo and research point gain**; more (less-elite) antagonists, bad events, and hostile fauna; soldier reinforcement wave triggers if active military `< 20%` or `0`.
  - `0` — **`SOCIOSTATIC IMBALANCE DETECTED` (Bleach Protocol):** 5-minute victory timer; all non-Romulus deaths raise stability until at least half threshold (`500`); Romulus military receive HUD kill-order markers over antagonists; Solarian Peacekeepers are advised to evacuate/shelter pending reinforcement.
- **Modifiers & overrides:**
  - `Total War` declared by the enemy prevents stability from dropping into Low.
  - Nuclear launch = instant `1000` (Stability). Nuclear strike on outpost = instant `0` (Instability).
  - Smuggling instability recovers gradually over time.
- **Loss triggers:** Dead Drop delivery/usage (`!`), Enemy Saboteur objectives (`!!!`), Unlawed Synthetic (`!`), Heretic level-up (`!`), Heretic sacrifice (`!!!`), Caravan killed (`!!`), Reality Anchor inactive (`!`), Station goal/machinery disrupted (`!!!!!`), Command kidnapped (`!!!!!`), Soldier kidnapped (`!!`), Personnel kidnapped (`!`), Nuclear strike (instant).
- **Gain triggers:** Internal Affairs objectives (`+++`), Reality Anchor active (`+++`), Refugee integrated (`+`), Station goal/machinery completed/repaired (`+++`), Caravan trading (`++`), Anti-Air defends attack (`++`), Nuclear launch (instant).
- **Visibility surfaces (must be immediately legible everywhere):**
  1. Compact **player HUD widget** (band color + bar + active lock/protocol icon) — visible in DreamSeeker and `discord-app.valzargaming.com`.
  2. **Stat Panel readout**: `Sociostatic Stability: [BAND] [value]/1000` + trend + Reality Anchor state.
  3. **In-world displays & audio cues**: Bunker/MILNET/Battlecruiser monitors and band-transition announcements/alarms.
  4. **External telemetry**: `?status` JSON / `agent_api` `status` for BSM, Civilizationbot, and Discord Activity briefings.

### Outpost Strategic Systems
- **Reality Stabilization Field Generator:** Replaces the Gravity Generator. Tunable power reduces anomalous events, magic effectiveness, and hostile occult spawns, at the direct cost of throttling research and cargo point generation.
- **Drill Site:** Powered, attackable surface/ruins resource extractor.
- **Anti-Air System:** Defends Airstrip 13 from incoming raids/strikes (raises Stability on defense).
- **Second-Strike Nuclear Silo:** Locked under Sazhin's standing order; launching yields instant Stability at immense strategic risk.

### Cargo Dead Drop & Dealernet
- Terminals across the outpost and ruins allow buying gear with personal money.
- Pricing uses `base_value + vendor_price` to prevent cross-map laundering.
- Purchases spawn at a randomized coordinate with a rough direction hint; protected from theft until retrieved, lootable thereafter.
- Private **Dealernet** channel links Rear Echelon Technicians and Dealers, supporting **Supply Dead Drop** smuggling bundles (placed at a non-secure outpost coordinate -> teleported out -> payout + recoverable Sociostatic instability).
