# Dynamic Director & Outpost Modifiers

Instead of locking every round into a rigid single-antagonist gamemode, Kepler Station runs an adaptive **Dynamic Director** (`SSsociostatic.director`) shaped by live population, casualties, Sociostatic Stability, Reality Anchor dampening, and round **Outpost Modifiers**.

## How the Dynamic Director Scales Threats

Every 60 seconds, the Dynamic Director recomputes the round's threat profile:

- **Antagonist Count:** Scales from `(population + deaths / 2) / 8`, then adjusted by Stability:
  - **Absolute Control (`751–1000`):** `0.75x` antagonist count, biased toward **non-crew** external threats (`prefer_non_crew = TRUE`), with a larger antagonist budget (`150` base, climbing by `+25` per consecutive high-stability tick up to **`300`**).
  - **Contested / Strained (`251–750`):** `1.0x` count, standard budget (`100`).
  - **Critical Instability / Bleach (`0–250`):** `1.75x` count of lower-budget threats (`75` budget), plus eligibility for **Soldier reinforcement waves** when military strength drops below `20%`.
- **Occult Pressure:** Computed as `occult_modifier × (1.0 - reality_anchor_suppression)`. Raising the Reality Anchor to `100%` drives occult pressure to `0.0`, while letting it fall offline exposes the bunker to anomalies and veil-born threats.

## Outpost Modifiers

At round start, Airstrip 13 rolls an **Outpost Modifier** (analogous to station traits) that shifts environmental hazards, raider intensity, occult pressure, and economy for the entire round:

| Outpost Modifier | Description | Multipliers |
|---|---|---|
| **Heavy Ash Storm** (`ash_storm`) | Surface visibility drops while raiders use the storm for cover. | `Weather 2.0x`, `Raiders 1.3x` |
| **Depleted Armory** (`depleted_armory`) | Frontline requisitions drained the bunker's weapon reserves. | `Economy 0.85x` |
| **Veil Thinning** (`occult_surge`) | Heightened occult pressure requires higher Reality Anchor power. | `Occult 1.75x` |
| **Caravan Corridor** (`caravan_corridor`) | Passing traders boost outpost economy if protected from raiders. | `Economy 1.35x` |

<div class="callout callout-info">
  <p class="callout-title">Adapting to the Round Modifier</p>
  <p>Check the round's active Outpost Modifier early: during <strong>Veil Thinning</strong>, raise the Reality Anchor above 50% immediately; during <strong>Caravan Corridor</strong>, assign Enforcers or Soldiers to escort traders for a combined economy and Stability boost (<code>+55</code> per successful caravan trade vs. <code>-55</code> if a caravan is killed).</p>
</div>
