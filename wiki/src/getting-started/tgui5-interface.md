# TGUI 5 Interface Guide

Kepler Station's in-game computer consoles, medical scanners, engineering monitors, and KSCC13 tactical terminals run on **TGUI 5.0.3** (powered by React 19, SWC, and WebView2).

<div class="callout callout-tip">
  <p class="callout-title">100% Native TGUI 5 Milestone (PRs #52&ndash;#62)</p>
  <p>All <strong>219 interfaces</strong> across the codebase have been natively ported to TGUI 5 under <code>tgui/packages/tgui/interfaces/</code>, and the obsolete TGUI 3/4 compatibility bridge has been completely retired. Every console uses the modern WebView2 pipeline with faster updates and zero legacy IE/Trident hacks.</p>
</div>

## KSCC13 Tactical Consoles

In addition to standard station engineering, medical, atmos, cargo, robotics, and NTOS interfaces, Kepler Station features dedicated TGUI 5 terminals for Airstrip 13's core systems:

| TGUI Interface | In-World Machine | Primary Functions |
|---|---|---|
| `KeplerRealityAnchor` | Reality Stabilization Field Generator | Adjust power (`0%`–`100%`), toggle active state, inspect magic dampening vs. economy/research rate, and view live Sociostatic Stability band. |
| `KeplerDealernet` | Dealernet Dead-Drop Terminal | Browse & purchase listings, create new listings with anti-laundering pricing, retrieve purchased drops using rough compass hints, and send private messages. |
| `KeplerFerry` | Battlecruiser Shuttle Ferry Console | Launch the 15-second shuttle transit between the Orbital Battlecruiser and Airstrip 13 Surface, check immersion zone rules, and see whether outpost late-joins are open or locked. |
| `KeplerNuclearSilo` | Second-Strike Nuclear Silo Console | View Sazhin's standing non-launch lock, enter the override authorization code, monitor Total War / Stability state, and trigger launch if unlocked. |

## Standard Station Suites Covered

All major department UI suites are available natively in TGUI 5:

- **Command & Comms:** Communications Console, ID Card Computer, Crew Manifest, Requests Console, Law/AI Upload.
- **Engineering & Atmos:** Power Monitor, SMES, APC, RBMK/Reactor & Gas/Atmos Monitors, Air Alarms, Fabricators, Telecomms.
- **Medical & Science:** Sleeper, Cryo, Operating Computer, Pandemic, DNA Console, Chem Dispenser/Master, Nanite Suite, Exodrone & Exoscanner, Probing Console.
- **Logistics & Security:** Cargo Console, Bank Machine, Vending Machines, Security Records, Brig/Gulag Timers, Launchpad.
- **Personal & NTOS:** PDA / Modular Computer NTOS apps, TGUI Chat Panel (`tgui-panel`), and TGUI Say input (`tgui-say`).

## Playing via Dream Seeker vs. Discord Activity

- **Dream Seeker (BYOND 516):** Uses Microsoft Edge **WebView2** (Blink/Chromium) to render `tgui/public/tgui.html` and the compiled `tgui`, `tgui-panel`, and `tgui-say` bundles.
- **Discord Activity (`discord-app.valzargaming.com`):** Streams virtual TGUI windows through a sandboxed iframe bridge (`receiveUpdateData` / `cef_to_byond`), giving browser and Discord players access to the same TGUI 5 consoles.

## Troubleshooting TGUI Windows

- **Blank or unstyled window on Windows:** Verify that the **Microsoft Edge WebView2 Runtime** is installed and up to date, and that you are running **BYOND 516** (`516.1694` or compatible 516 build).
- **Window stuck off-screen or unresponsive:** Close the window and re-interact with the console, or use the BYOND client UI reset / reconnect if a network hiccup interrupted initial asset delivery.
- **UI input ignored:** Most KSCC13 consoles enforce adjacency (`Adjacent(usr)`) and power checks (`powered()`). Step next to the terminal and verify the room's APC is powered before clicking controls.
