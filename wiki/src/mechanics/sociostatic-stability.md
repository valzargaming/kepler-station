# Sociostatic Stability & Bleach Protocol

**Sociostatic Stability** is the central pillar of Kepler Station (KSCC13). Always visible to every player, it measures the total control the Romulus military maintains over Airstrip 13 on a **`0–1000`** scale (rounds begin at **`700`** — `CONTESTED`).

## Stability Bands

| Score Range | Band | Gameplay Effects |
|---|---|---|
| `751–1000` | <span class="band-badge band-high">ABSOLUTE CONTROL</span> | Outpost spawns open. Fewer antagonists (`0.75x`), but higher budget (`150`–`300`) and biased toward non-crew threats. No reinforcement wave. |
| `501–750` | <span class="band-badge band-contested">CONTESTED</span> | Nominal dynamic pressure, standard economy (`1.0x`), standard antagonist count and budget (`100`). |
| `251–500` | <span class="band-badge band-strained">STRAINED</span> | Deterioration alerts broadcast over MILNET; elevated external pressure. *(Also the floor while **Total War** is active: `251`.)* |
| `1–250` | <span class="band-badge band-low">CRITICAL INSTABILITY</span> | **Outpost late-joins locked** (redirected to Battlecruiser). Equipment costs drop (`0.7x`). **+200% economy/research gain (`3.0x`)**. More antagonists (`1.75x`, budget `75`), worse events, hostile fauna. **Soldier reinforcement wave** triggers if active military `< 20%` or `0`. |
| `0` | <span class="band-badge band-bleach">BLEACH PROTOCOL</span> | **`SOCIOSTATIC IMBALANCE DETECTED`**. Triggers a **5-minute victory countdown**. Non-Romulus kills restore **`+50` Stability** until half threshold (`500`). Romulus military receive HUD kill-order markers over antagonists; Solarian Peacekeepers are advised to evacuate/shelter. |

<div class="callout callout-danger">
  <p class="callout-title">Bleach Protocol &amp; Strategic Overrides</p>
  <ul>
    <li><strong>Total War:</strong> When the enemy declares Total War, Stability cannot drop below <code>251</code> (preventing Low/Bleach collapse).</li>
    <li><strong>Nuclear Launch:</strong> Overriding Sazhin's lock and launching the Second-Strike Silo immediately sets Stability to <strong><code>1000</code></strong>.</li>
    <li><strong>Nuclear Strike on Outpost:</strong> An enemy nuclear strike on Airstrip 13 instantly drops Stability to <strong><code>0</code></strong> (Bleach Protocol).</li>
  </ul>
</div>

## Stability Triggers

### Loss Triggers

| Severity | Delta | Causes |
|---|---:|---|
| **Minor (`!`)** | `-25` | Dealernet Dead Drop purchased/delivered, Unlawed Synthetic, Heretic level-up, Reality Anchor inactive, Personnel kidnapped |
| **Moderate (`!!`)** | `-55` | Caravan killed, Soldier kidnapped |
| **Major (`!!!`)** | `-90` | Enemy Saboteur objective completed, Heretic sacrifice |
| **Severe (`!!!!!`)** | `-150` | Station goal or strategic machinery disrupted (Drill Site / Anti-Air), Command kidnapped |
| **Passive Drift** | `-2 / tick` | Reality Stabilization Field Generator offline |

*Note: Instability caused by Dealernet smuggling bundles is tracked as recoverable debt and gradually heals by `+5` per subsystem tick while Bleach Protocol is not active.*

### Gain Triggers

| Severity | Delta | Causes |
|---|---:|---|
| **Minor (`+`)** | `+25` | Refugee successfully integrated into the outpost |
| **Moderate (`++`)** | `+55` | Caravan trade completed, Anti-Air Battery intercepts an aerial attack |
| **Major (`+++`)** | `+90` | Internal Affairs objective completed, Reality Anchor sustained/restored, Station goal or strategic machinery repaired |
| **Bleach Recovery** | `+50` | Non-Romulus hostile eliminated during Bleach Protocol (up to `500`) |

## Where to Read Live Stability

Sociostatic Stability is surfaced in four synchronized places so no player is ever blindsided:

1. **Player HUD Widget:** Compact top-left HUD readout (`WEST+1,NORTH-1`) visible in both Dream Seeker and `discord-app.valzargaming.com`. Clicking it prints the full status summary, spawn-lock state, and economy multiplier in chat.
2. **Stat Panel:** Displays `Sociostatic Stability: [BAND] [value]/1000`, recent delta trend, and Reality Anchor state.
3. **MILNET Wall Displays:** In-world `MILNET sociostatic monitor` screens inside the bunker and battlecruiser; examining them shows late-join status, economy bonus, and gear cost multiplier.
4. **External Telemetry:** Exported via `?status` and `agent_api` for BSM and Discord Activity briefings.
