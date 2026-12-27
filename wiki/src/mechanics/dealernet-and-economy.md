# Dealernet, Dead Drops & Economy

Supply chains on IDH are fractured. Alongside official military logistics, Airstrip 13 and the surrounding ruins are wired into **Dealernet**—an encrypted black-and-grey marketplace accessed from **Dealernet Dead-Drop Terminals** (`KeplerDealernet` TGUI 5 interface).

## Buying & Listing Gear

Any operative with credits on their personal bank account can browse or post listings at a powered Dealernet terminal:

- **Anti-Laundering Pricing:** Every listing's final price is strictly `base_value + vendor_price`, preventing cross-map credit laundering or zero-cost exploits.
- **No Self-Purchase:** Sellers cannot buy their own listings.
- **Listing Cap:** Up to `64` active listings on the network at once.

### How Dead-Drop Retrieval Works

1. When you purchase a listing, credits are deducted immediately from your bank account.
2. The package spawns at a **randomized coordinate within `±25` tiles** of the terminal.
3. The terminal gives the buyer a **rough compass direction hint** (`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`, or `NEARBY`) and drop coordinates.
4. **Anti-Theft Window:** Until the buyer retrieves the drop for the first time, other players **cannot** access it. Once retrieved, it becomes ordinary lootable gear.
5. **Stability Cost:** Every dead-drop purchase nudges Sociostatic Stability down by **`-25`** (`DEAD_DROP`).

## Private Dealernet Messaging

Dealernet terminals include an encrypted direct-message channel (up to 200 characters per message, rolling buffer of 100 messages). Rear Echelon Technicians and Outsider Dealers use this channel to negotiate contraband, salvage swaps, and **Supply Dead Drop** contracts out of earshot of MILNET.

## Supply Dead Drop Smuggling Contracts

Rear Echelon Technicians can coordinate smuggling bundles with Dealers in the ruins:

- **Non-Secure Coordinates Only:** Supply contracts **cannot** be placed inside secure military areas.
- **Delivery:** Dropping the bundle within `1` tile of the contracted `(x, y)` coordinates completes the contract and teleports the goods out.
- **Payout & Recoverable Instability:** Completing a standard contract pays **`250` credits** and applies a minor Sociostatic Stability hit (`-25`), which is logged as **recoverable smuggling debt**—gradually healing back at `+5` per subsystem tick once smuggling slows down.

<div class="callout callout-tip">
  <p class="callout-title">Crisis Economy Surge</p>
  <p>When Sociostatic Stability falls into <strong>Critical Instability (<code>1–250</code>)</strong>, outpost equipment becomes <strong>30% cheaper (<code>0.7x</code>)</strong> and cargo/research/drill point generation surges by <strong>+200% (<code>3.0x</code>)</strong>—giving desperate defenders a fighting chance to re-arm.</p>
</div>
