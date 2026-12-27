# Factions, Roles & Departments

Kepler Station organizes personnel into **5 factions** and **18 distinct KSCC13 roles** (`kepler-ice` job wiring landed in PR #44). Each role defines a default spawn zone, starting equipment kit, Solarian legal protection status, and optional whitelist requirement.

## Faction Overview

| Faction | Focus | Key Trait / Rule |
|---|---|---|
| **Romulus Federation Military** | Orbital strategic command & synthetic assets | Leads the theatre from orbit; `Commanding Officer` is whitelisted (`kepler_co`). |
| **Operational Mainframe Military Force** | Frontline combat, base defense & military police | Carries the **`Callous`** role quirk (`kepler_callous`) — unfazed by battlefield casualties. |
| **Operational Mainframe Bunker Crew** | Logistics, maintenance, engineering & surgery | Keeps Airstrip 13 powered, repaired, supplied, and medically operational. |
| **Solarian Government Peacekeepers** | Legal oversight, edicts, warrants & field investigation | **Whitelisted (`solarian`) & limited.** The Observer's authority is absolute. |
| **Outsiders** | Refugees, profiteers & hostile raiders | Spawn in the frozen `Ruins`. Dealers and Raiders are **not** protected by Solarian rights. |

---

## Complete Role Catalog (18 Roles)

### Romulus Federation Military (3)

| Role | Spawn Zone | Whitelist | Duties & Equivalents |
|---|---|---|---|
| **Commanding Officer** | Battlecruiser | `kepler_co` (Restricted) | Major/Colonel directing the operation remotely via orders and faxes. *(Maps from Captain)* |
| **MILNET AI** | Battlecruiser | Open | Strategic military AI spanning Battlecruiser and outpost; views non-SolGov personnel as disposable. *(Maps from AI)* |
| **Synthetic Support Unit** | Bunker | Open | Configurable generalist or specialist synthetic; **permitted in combat**. *(Maps from Cyborg)* |

### Operational Mainframe Military Force (6)
*Role Quirk: `Callous` — does not mind death.*

| Role | Spawn Zone | Whitelist | Duties & Equivalents |
|---|---|---|---|
| **Platoon Commander** | Bunker | Open | On-site Lieutenant Commander leading outpost crisis response. *(Maps from Site Commander)* |
| **Staff Officer** | Bunker | Open | Base management lieutenant overseeing Medical, Engineering, or Research. *(Maps from CE / CMO / RD / Lab Technician)* |
| **Platoon Sergeant (1Sgt)** | Bunker | Open | Executes commander orders and leads squads directly on the ground. |
| **Support Technician** | Bunker | Open | Combined **Medical + Engineering** combat specialist (may lean into either discipline). *(Maps from Engineer)* |
| **Soldier** | Battlecruiser | Open | Rank-and-file marine and expeditionary rifleman. *(Maps from Assistant)* |
| **Enforcer** | Bunker | Open | Military police with priority rifle allocation; maintains order, manages captives/refugees, and quells riots. *(Maps from Security Officer / Warden)* |

### Operational Mainframe Bunker Crew (4)

| Role | Spawn Zone | Whitelist | Duties & Equivalents |
|---|---|---|---|
| **Rear Echelon Officer** | Bunker | Open | Manages non-military personnel, logistics, and pre-war outpost upkeep. *(Maps from HoP / Site Administrator)* |
| **Rear Echelon Technician** | Bunker | Open | Supply procurement, cargo operations, and **Dealernet** coordination. *(Maps from Quartermaster / Cargo Technician)* |
| **Bunker Technician** | Bunker | Open | Pre-war maintenance, repairs, cleaning, and expedition engineering. *(Maps from Station Engineer / Atmos Tech / Bunker Crew)* |
| **Doctor** | Bunker | Open | Fleet or local surgeon treating trauma and keeping survivors alive. *(Maps from Medical Doctor / Paramedic / Medical Technician)* |

### Solarian Government Peacekeepers (4)

| Role | Spawn Zone | Whitelist | Duties & Equivalents |
|---|---|---|---|
| **Solarian Observer** | Battlecruiser | `solarian` (Restricted) | Non-combatant Solarian liaison whose legal authority is absolute. *(Maps from NT Remnant Commander)* |
| **Peacemaker** | Battlecruiser | `solarian` (Restricted) | Solarian troopers executing edicts and warrants under the Observer. *(Maps from NT Remnant Cadet)* |
| **Investigator** | Battlecruiser | `solarian` (Restricted) | Impartial armed field investigator and bounty hunter; may clash with Romulus command. *(Maps from NT Remnant Corporal)* |
| **Solarian Synthetic** | Battlecruiser | `solarian` (Restricted) | Synthetic assistant supporting the Observer and outpost staff. *(Maps from NT Remnant Auxiliary)* |

### Outsiders (3)

| Role | Spawn Zone | Solarian Rights | Duties & Equivalents |
|---|---|---|---|
| **Refugee** | Ruins | **Protected** | Desperate survivor seeking shelter outside the bunker; not inherently hostile, though desperation can drive theft or violence. Integrating refugees raises Stability (`+25`). *(Maps from Nomad)* |
| **Dealer / Scavenger** | Ruins | **Unprotected** | Independent profiteer looting, crafting, and trading on Dealernet. |
| **Raider** | Ruins | **Unprotected** | Hostile humanoid insurgent raiding Airstrip 13 and its surface machinery. *(Maps from Outpost Leader / Syndicate roles)* |

<div class="callout callout-info">
  <p class="callout-title">Whitelist Behavior on Dev &amp; Playtest Servers</p>
  <p>Whitelisted roles check <code>config/kepler_whitelists.txt</code> by tag (<code>kepler_co</code> or <code>solarian</code>). On unconfigured development or local playtest servers where that file does not exist, restricted roles remain open for testing.</p>
</div>
