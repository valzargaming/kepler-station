# Outpost Systems & Strategic Machinery

Holding Airstrip 13 requires balancing power, defense, economy, and occult containment across five signature KSCC13 installations.

## 1. Reality Stabilization Field Generator (Reality Anchor)

Replaces the traditional Gravity Generator in KSCC13. Controlled via the **`KeplerRealityAnchor`** TGUI 5 console.

- **Tunable Power (`0%`–`100%`, default `50%`):** Directly trades off **occult/magic suppression** against **economy and research speed**.
- **Magic Dampening:** Linear with power (`0%` power = `0%` dampening, `100%` power = `100%` dampening). Also suppresses occult event pressure in the Dynamic Director.
- **Economy & Research Rate:** Scales from **`100%` (`1.0x`)** at `0%` power down to **`15%` (`0.15x`)** at `100%` power.
- **Offline Penalty:** If unpowered, broken, or set to `0%`, `SSsociostatic` marks the Reality Anchor inactive and applies a steady **`-2` Stability drift** per cycle.

| Power Setting | Magic Dampening | Econ / Research Rate | Strategic Use |
|---:|---:|---:|---|
| `0%` (Offline) | `0%` | `100%` | Maximum economy, but bleeds Stability (`-2/tick`) and leaves the outpost exposed to occult anomalies. |
| `50%` (Default) | `50%` | `58%` | Balanced baseline for early-round logistics and containment. |
| `75%` | `75%` | `36%` | Strong suppression during `Veil Thinning` Outpost Modifiers or heretic activity. |
| `100%` | `100%` | `15%` | Emergency lockdown against severe occult assaults; severely throttles cargo & research. |

## 2. Industrial Resource Drill (`Drill Site`)

A powered, attackable surface extractor (`400` max integrity) that mines ore and salvage from the frozen crust.

- Click to toggle drilling once powered and intact.
- Produces **`10` materials per cycle**, multiplied by the current Sociostatic Stability economy multiplier (up to **`30` materials/cycle** during Critical Instability's `3.0x` surge).
- **Attackable Target:** If raiders disrupt the drill, drilling halts and Sociostatic Stability drops by **`-150`** (`MACHINERY_DISRUPTED`). Repairing it back online restores integrity and awards **`+90`** Stability (`MACHINERY_REPAIRED`).

## 3. Anti-Air Defense Battery

Automated surface battery (`350` max integrity) protecting Airstrip 13 from hostile aerial incursions and strikes.

- **Successful Intercept (Armed & Intact):** Blocks the raid and raises Sociostatic Stability by **`+55`** (`ANTIAIR_DEFENDED`).
- **Failed Defense (Offline or Destroyed):** Triggers **`-150`** Stability (`MACHINERY_DISRUPTED`). Keep Bunker Technicians assigned to perimeter upkeep.

## 4. Second-Strike Nuclear Silo

Controlled via the **`KeplerNuclearSilo`** TGUI 5 console.

<div class="callout callout-warning">
  <p class="callout-title">Sazhin Lock Active by Default</p>
  <p>Series Inductor Rory William Sazhin's standing order forbids retaliatory launch. The silo console starts locked (<code>sazhin_lock = TRUE</code>) and requires an authorized override code before launch can be executed. Launching immediately resets Sociostatic Stability to <strong><code>1000</code></strong>, at the price of exposing Airstrip 13's position.</p>
</div>

## 5. Battlecruiser Shuttle Ferry Console

Controlled via the **`KeplerFerry`** TGUI 5 console.

- Dispatches the shuttle ferry between the **Orbital Battlecruiser** and **Airstrip 13 Surface** (`15 seconds` transit time).
- Displays current zone, destination, ETA countdown, zone immersion level, trip count, and whether outpost late-join spawns are currently open or locked by Sociostatic Stability.
