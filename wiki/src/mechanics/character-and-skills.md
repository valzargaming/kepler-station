# Character Creation, Origins & Soft Skills

KSCC13 encourages flavorful, asymmetrical characters with real strengths and trade-offs—without ever hard-locking you out of attempting an action.

## Origins

Every operative selects one of three **Origins** (defaulting to **Settler**), granting skill modifiers, a bonus trait, and a malus trait:

| Origin | Lore | Skill Modifiers | Bonus Trait | Malus Trait |
|---|---|---|---|---|
| **Settler** | Raised on IDH's frozen, ash-choked surface. | `Engineering +1`, `Logistics +1`, `Occult Lore -1` | `kepler_cold_adapted` | `kepler_lowg_clumsy` |
| **Orbitalist** | Born aboard Romulus battlecruisers and orbital docks. | `Firearms +1`, `Medical +1`, `Melee -1` | `kepler_zero_g_trained` | `kepler_ash_sensitive` |
| **Offworlder** | Transferred from another theatre of war. | `Occult Lore +1`, `Melee +1`, `Logistics -1` | `kepler_broad_training` | `kepler_outsider_stigma` |

## Backgrounds / Castes

You may optionally pair your Origin with a **Background** for sharper specialization and combat multipliers:

| Background | Description | Skill Modifiers | Special Multipliers |
|---|---|---|---|
| **Federation Warrior Caste** | Bred and drilled for close combat; poor at bureaucracy. | `Melee +2`, `Firearms +1`, `Logistics -2`, `Medical -1` | `1.25x` Melee damage |
| **Filtered Genepool Reject** | Relegated to mines and bunker repairs; tough and resourceful. | `Engineering +2`, `Logistics +1`, `Firearms -1`, `Occult Lore -1` | Standard (`1.0x`) |
| **Homeworld Blade Champion** | Unmatched close-quarters duelist, but dangerously flammable. | `Melee +3`, `Medical -1` | `1.35x` Melee, **`2.0x` Flammability** |

## Bounded Custom Species

KSCC13 supports bounded custom species authoring with a **0-point balance budget** and a maximum of **6 traits** (`KEPLER_CUSTOM_SPECIES_MAX_TRAITS`). Positive traits cost points; you must pair them with vulnerabilities (negative point cost) so total points are `<= 0`.

| Trait | Cost | Effect |
|---|---:|---|
| **Predator Reflexes** (`apex_melee`) | `+3` | Exceptional close-combat speed and strike control. |
| **Subzero Hide** (`cold_resilience`) | `+2` | Thrives in Airstrip 13's nuclear winter. |
| **Industrial Metabolism** (`iron_gut`) | `+1` | Handles low-grade bunker rations and toxins better. |
| **Veil-Touched** (`occult_sensitivity`) | `-1` | Suffers harsher effects when the Reality Anchor is offline. |
| **Hollow Frame** (`fragile_bones`) | `-2` | More prone to blunt trauma and fractures. |
| **Combustible Physiology** (`hyper_flammable`) | `-3` | Ignites rapidly and takes heavy burn damage from fire. |

---

## Soft Skill System

All characters have **6 core skills**, each rated from **`0` to `5`** (baseline default **`2`** before Origin and Background modifiers):

- `medical`
- `engineering`
- `firearms`
- `melee`
- `logistics`
- `occult_lore`

<div class="callout callout-tip">
  <p class="callout-title">Soft Locks Only &mdash; Never Hard-Blocked</p>
  <p><code>can_attempt()</code> is always true at every skill level, including <code>0</code>. Low skill makes tasks slower, lower-yield, and more prone to mishaps—so an untrained Soldier can still attempt emergency field triage or patch a generator in a crisis, just less reliably than a Doctor or Bunker Technician.</p>
</div>

### Scaling Curve by Skill Level

| Level | Action Delay Multiplier | Output Quality / Yield | Failure / Mishap Chance |
|---:|---:|---:|---:|
| **0** | `1.60x` (slowest) | `0.60x` | `35%` |
| **1** | `1.40x` | `0.75x` | `28%` |
| **2** *(Default)* | `1.20x` | `0.90x` | `21%` |
| **3** | `1.00x` | `1.05x` | `14%` |
| **4** | `0.80x` | `1.20x` | `7%` |
| **5** *(Master)* | `0.60x` (fastest) | `1.35x` | `0%` |
