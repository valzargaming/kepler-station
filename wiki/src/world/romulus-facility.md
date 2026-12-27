# Romulus Facility Guide

**Romulus Facility** (`RomulusFacility.dmm`) is the primary Airstrip 13 map for Kepler Station (KSCC13). Legacy `/tg/` station maps were pruned so development and gameplay focus directly on Airstrip 13's frozen military bunker and surrounding wasteland.

## Map Profile

| Property | Value |
|---|---|
| **Map Name** | Romulus Facility (`romulusfacility.json`) |
| **Dimensions** | `255 × 300` tiles |
| **Map Type** | `kepler-ice` |
| **Environment Traits** | `Station`, `Mining`, `Gravity`, `Ice Ruins`, `Weather_Coldsnow` |
| **Base Turf** | Subzero snow/icemoon asteroid plating |
| **Shuttles** | Emergency (`emergency_packed`), Ferry (`ferry_fancy`), Cargo (`cargo_delta`), Whiteship (`whiteship_delta`) |

<div class="callout callout-info">
  <p class="callout-title">Pure-DM Mapgen &amp; HUD Fixes (PR #63)</p>
  <p>Romulus Facility uses pure-DM mapgen fallbacks so surface terrain and ice ruins generate cleanly without ungenerated <code>genturf</code> voids even in DLL-free/minimal server setups, paired with sharp HUD maptext rendering for the Sociostatic Stability display.</p>
</div>

## Operational Zones

Airstrip 13 is divided into four functional zones that govern spawning, immersion standards, machinery placement, and Dealernet rules:

| Zone ID | Location | Immersion Rule | Role in the Round |
|---|---|---|---|
| `battlecruiser` | **Orbital Battlecruiser** | Relaxed Hub | Starting point for Commanding Officer, MILNET AI, Soldiers, and Solarian Peacekeepers. Also serves as the fallback spawn zone when outpost late-joins are locked. |
| `bunker` | **Underground Bunker** | Immersion-First | Fortified shelter housing Command, Medical, Engineering, Enforcers, Bunker Crew, MILNET monitors, and secure infrastructure. |
| `surface` | **Surface Airstrip** | Immersion-First | Exposed nuclear-winter apron containing the shuttle ferry landing zone, surface defense lines, and access to the Anti-Air Battery and Drill Site. |
| `ruins` | **Frozen Ruins** | Immersion-First | Uncontrolled outer perimeter where Refugees, Dealers/Scavengers, and Raiders spawn, loot, trade dead drops, and stage assaults. |

## Moving Between Orbit and Surface

The **Battlecruiser Shuttle Ferry** links the Orbital Battlecruiser and the Airstrip 13 Surface:
- Use the **Battlecruiser Shuttle Ferry Console** (`KeplerFerry` TGUI 5 interface) to initiate a launch.
- Standard transit takes **15 seconds** each way.
- When **Sociostatic Stability** drops into **Critical Instability (`1–250`)** or **Bleach Protocol (`0`)**, direct outpost late-joins are **locked**—all incoming bunker/surface personnel are redirected to the Battlecruiser and must deploy via the shuttle ferry.

## Surviving the Nuclear Winter

1. **Dress for `Weather_Coldsnow`:** Stepping onto the surface without cold-weather gear or the `Subzero Hide` / `Settler` cold adaptation rapidly saps body temperature.
2. **Watch for Heavy Ash Storms:** When the `Heavy Ash Storm` Outpost Modifier is active, surface weather intensifies (`2.0x`) and raider pressure rises (`1.3x`) under low visibility.
3. **Defend Surface Assets:** The **Drill Site** and **Anti-Air Battery** are attackable outside the deepest bunker layers. Losing them drops Sociostatic Stability (`-150` on machinery disruption) until Bunker or Support Technicians repair them.
4. **Track Perimeter Entries:** Use `2.5D Tilted View` (`Toggle 2.5D Tilted View` in `OOC`) to read wall cover, doors, stairs, and ladders clearly during close-quarters bunker defense.
