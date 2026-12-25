// Visible Sociostatic Stability defines for KSCC13 (Airstrip 13).
// Inspired by Darkpack 13 / Crimson Grid's visible Masquerade stability meter,
// implemented natively against civ13-core / Kepler Station subsystems and signals.

#define KEPLER_STABILITY_MIN 0
#define KEPLER_STABILITY_MAX 1000
#define KEPLER_STABILITY_DEFAULT 700
#define KEPLER_STABILITY_HALF 500

// Stability bands
#define KEPLER_BAND_BLEACH 0
#define KEPLER_BAND_LOW 1
#define KEPLER_BAND_STRAINED 2
#define KEPLER_BAND_CONTESTED 3
#define KEPLER_BAND_HIGH 4

// Thresholds
#define KEPLER_STABILITY_LOW_MAX 250
#define KEPLER_STABILITY_STRAINED_MAX 500
#define KEPLER_STABILITY_CONTESTED_MAX 750
#define KEPLER_STABILITY_TOTAL_WAR_FLOOR 251

// Bleach Protocol 5-minute victory countdown (deciseconds)
#define KEPLER_BLEACH_VICTORY_DURATION (5 MINUTES)
#define KEPLER_BLEACH_KILL_RECOVERY 50

// Low-stability modifiers
#define KEPLER_LOW_ECONOMY_MULT 3.0
#define KEPLER_LOW_PRICE_MULT 0.7
#define KEPLER_REINFORCEMENT_MIL_RATIO 0.2

// Loss trigger magnitudes (! .. !!!!!)
#define KEPLER_STAB_LOSS_MINOR -25        // !   Dead drop, unlawed synth, heretic lvl, anchor inactive, personnel kidnapped
#define KEPLER_STAB_LOSS_MODERATE -55     // !!  Caravan killed, soldier kidnapped
#define KEPLER_STAB_LOSS_MAJOR -90        // !!! Saboteur objective, heretic sacrifice
#define KEPLER_STAB_LOSS_SEVERE -150      // !!!!! Station goal/machinery disrupted, command kidnapped

// Gain trigger magnitudes (+ .. +++)
#define KEPLER_STAB_GAIN_MINOR 25         // +   Refugee integrated
#define KEPLER_STAB_GAIN_MODERATE 55      // ++  Caravan traded, Anti-Air defended attack
#define KEPLER_STAB_GAIN_MAJOR 90         // +++ IA objective, Reality Anchor active, machinery repaired/goal completed

// Trigger identifiers
#define KEPLER_TRIG_DEAD_DROP "dead_drop"
#define KEPLER_TRIG_SABOTEUR_OBJ "saboteur_objective"
#define KEPLER_TRIG_UNLAWED_SYNTH "unlawed_synth"
#define KEPLER_TRIG_HERETIC_LEVEL "heretic_level"
#define KEPLER_TRIG_HERETIC_SACRIFICE "heretic_sacrifice"
#define KEPLER_TRIG_CARAVAN_KILLED "caravan_killed"
#define KEPLER_TRIG_ANCHOR_INACTIVE "anchor_inactive"
#define KEPLER_TRIG_MACHINERY_DISRUPTED "machinery_disrupted"
#define KEPLER_TRIG_COMMAND_KIDNAPPED "command_kidnapped"
#define KEPLER_TRIG_SOLDIER_KIDNAPPED "soldier_kidnapped"
#define KEPLER_TRIG_PERSONNEL_KIDNAPPED "personnel_kidnapped"

#define KEPLER_TRIG_IA_OBJ "ia_objective"
#define KEPLER_TRIG_ANCHOR_ACTIVE "anchor_active"
#define KEPLER_TRIG_REFUGEE_INTEGRATED "refugee_integrated"
#define KEPLER_TRIG_MACHINERY_REPAIRED "machinery_repaired"
#define KEPLER_TRIG_CARAVAN_TRADED "caravan_traded"
#define KEPLER_TRIG_ANTIAIR_DEFENDED "antiair_defended"

// Signals
#define COMSIG_KEPLER_STABILITY_CHANGED "kepler_stability_changed"
#define COMSIG_KEPLER_BLEACH_PROTOCOL "kepler_bleach_protocol"

// Ledger visibility levels
#define KEPLER_LEDGER_PUBLIC "public"
#define KEPLER_LEDGER_COMMAND "command"
#define KEPLER_LEDGER_ADMIN "admin"

// Zone identifiers (shared by M4 machinery, Dealernet, and battlecruiser ferry)
#define KEPLER_ZONE_BATTLECRUISER "battlecruiser"
#define KEPLER_ZONE_BUNKER "bunker"
#define KEPLER_ZONE_SURFACE "surface"
#define KEPLER_ZONE_RUINS "ruins"

// Role quirk trait (Operational Mainframe Military Force)
#define TRAIT_KEPLER_CALLOUS "kepler_callous"

// Faction identifiers (shared by factions/, roles/, director/, and unit tests)
#define KEPLER_FACTION_ROMULUS "romulus_military"
#define KEPLER_FACTION_MAINFRAME_MIL "mainframe_military"
#define KEPLER_FACTION_BUNKER_CREW "bunker_crew"
#define KEPLER_FACTION_SOLARIAN "solarian_peacekeepers"
#define KEPLER_FACTION_OUTSIDERS "outsiders"

// Character origins
#define KEPLER_ORIGIN_SETTLER "settler"
#define KEPLER_ORIGIN_ORBITALIST "orbitalist"
#define KEPLER_ORIGIN_OFFWORLDER "offworlder"
