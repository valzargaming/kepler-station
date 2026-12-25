// KSCC13 Role Catalog (18 Roles across the 5 factions).

/datum/kepler_role
	var/id
	var/title
	var/faction_id
	var/spawn_zone = KEPLER_ZONE_BUNKER
	var/whitelist_tag = null
	var/restricted = FALSE
	var/solarian_protected = TRUE
	var/kit_tag = "standard"
	var/desc = ""

// --- Romulus Federation Military (3) ---
/datum/kepler_role/commanding_officer
	id = "commanding_officer"
	title = "Commanding Officer"
	faction_id = KEPLER_FACTION_ROMULUS
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	whitelist_tag = "kepler_co"
	restricted = TRUE
	kit_tag = "commander"
	desc = "Major/Colonel commanding remotely from the orbital battlecruiser via orders and fax."

/datum/kepler_role/milnet_ai
	id = "milnet_ai"
	title = "MILNET AI"
	faction_id = KEPLER_FACTION_ROMULUS
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	kit_tag = "ai"
	desc = "Military AI spanning battlecruiser and outpost; views non-SolGov personnel as disposable."

/datum/kepler_role/synthetic_support
	id = "synthetic_support"
	title = "Synthetic Support Unit"
	faction_id = KEPLER_FACTION_ROMULUS
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "synth"
	desc = "Generalist or specialist synthetic support; combat-permitted."

// --- Operational Mainframe Military Force (6) ---
/datum/kepler_role/platoon_commander
	id = "platoon_commander"
	title = "Platoon Commander"
	faction_id = KEPLER_FACTION_MAINFRAME_MIL
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "commander"
	desc = "On-site Lieutenant Commander leading outpost crisis response."

/datum/kepler_role/staff_officer
	id = "staff_officer"
	title = "Staff Officer"
	faction_id = KEPLER_FACTION_MAINFRAME_MIL
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "officer"
	desc = "Base management lieutenant covering medical, engineering, or research oversight."

/datum/kepler_role/platoon_sergeant
	id = "platoon_sergeant"
	title = "Platoon Sergeant"
	faction_id = KEPLER_FACTION_MAINFRAME_MIL
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "sgt"
	desc = "First Sergeant executing commander orders and herding the platoon."

/datum/kepler_role/support_technician
	id = "support_technician"
	title = "Support Technician"
	faction_id = KEPLER_FACTION_MAINFRAME_MIL
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "med_eng"
	desc = "Combined medical and engineering specialist."

/datum/kepler_role/soldier
	id = "soldier"
	title = "Soldier"
	faction_id = KEPLER_FACTION_MAINFRAME_MIL
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	kit_tag = "soldier"
	desc = "Marine or expeditionary corps rifleman."

/datum/kepler_role/enforcer
	id = "enforcer"
	title = "Enforcer"
	faction_id = KEPLER_FACTION_MAINFRAME_MIL
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "enforcer"
	desc = "Military police prioritized for full rifles; maintains order and oversees captives."

// --- Operational Mainframe Bunker Crew (4) ---
/datum/kepler_role/rear_echelon_officer
	id = "rear_echelon_officer"
	title = "Rear Echelon Officer"
	faction_id = KEPLER_FACTION_BUNKER_CREW
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "logistics_officer"
	desc = "Manages non-military personnel, logistics, and outpost upkeep."

/datum/kepler_role/rear_echelon_tech
	id = "rear_echelon_tech"
	title = "Rear Echelon Technician"
	faction_id = KEPLER_FACTION_BUNKER_CREW
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "logistics"
	desc = "Procures supplies via cargo and Dealernet dead drops."

/datum/kepler_role/bunker_technician
	id = "bunker_technician"
	title = "Bunker Technician"
	faction_id = KEPLER_FACTION_BUNKER_CREW
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "bunker_eng"
	desc = "Pre-war maintenance, repairs, and expedition engineering."

/datum/kepler_role/doctor
	id = "doctor"
	title = "Doctor"
	faction_id = KEPLER_FACTION_BUNKER_CREW
	spawn_zone = KEPLER_ZONE_BUNKER
	kit_tag = "medical"
	desc = "Fleet or local surgeon treating casualties at Airstrip 13."

// --- Solarian Government Peacekeepers (4) ---
/datum/kepler_role/sol_observer
	id = "sol_observer"
	title = "Solarian Observer"
	faction_id = KEPLER_FACTION_SOLARIAN
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	whitelist_tag = "solarian"
	restricted = TRUE
	kit_tag = "sol_observer"
	desc = "Non-combatant Sol liaison; authority is absolute."

/datum/kepler_role/sol_peacemaker
	id = "sol_peacemaker"
	title = "Peacemaker"
	faction_id = KEPLER_FACTION_SOLARIAN
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	whitelist_tag = "solarian"
	restricted = TRUE
	kit_tag = "sol_peacemaker"
	desc = "Solarian soldier executing edicts and warrants under the Observer."

/datum/kepler_role/sol_investigator
	id = "sol_investigator"
	title = "Investigator"
	faction_id = KEPLER_FACTION_SOLARIAN
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	whitelist_tag = "solarian"
	restricted = TRUE
	kit_tag = "sol_investigator"
	desc = "Impartial armed investigator and field bounty hunter."

/datum/kepler_role/sol_synthetic
	id = "sol_synthetic"
	title = "Solarian Synthetic"
	faction_id = KEPLER_FACTION_SOLARIAN
	spawn_zone = KEPLER_ZONE_BATTLECRUISER
	whitelist_tag = "solarian"
	restricted = TRUE
	kit_tag = "synth"
	desc = "Synthetic assistant serving the Solarian Observer and staff."

// --- Outsiders (3) ---
/datum/kepler_role/refugee
	id = "refugee"
	title = "Refugee"
	faction_id = KEPLER_FACTION_OUTSIDERS
	spawn_zone = KEPLER_ZONE_RUINS
	solarian_protected = TRUE
	kit_tag = "refugee"
	desc = "Desperate survivor seeking shelter outside the bunker."

/datum/kepler_role/dealer
	id = "dealer"
	title = "Dealer / Scavenger"
	faction_id = KEPLER_FACTION_OUTSIDERS
	spawn_zone = KEPLER_ZONE_RUINS
	solarian_protected = FALSE
	kit_tag = "dealer"
	desc = "Independent profiteer looting, crafting, and trading on Dealernet."

/datum/kepler_role/raider
	id = "raider"
	title = "Raider"
	faction_id = KEPLER_FACTION_OUTSIDERS
	spawn_zone = KEPLER_ZONE_RUINS
	solarian_protected = FALSE
	kit_tag = "raider"
	desc = "Hostile humanoid raider targeting Airstrip 13."

/// Returns a lazily initialized map of role_id -> /datum/kepler_role.
/proc/kepler_roles()
	var/static/list/cache
	if(!cache)
		cache = list()
		for(var/path in subtypesof(/datum/kepler_role))
			var/datum/kepler_role/R = new path
			if(R.id)
				cache[R.id] = R
	return cache

/proc/kepler_roles_for_faction(faction_id)
	var/list/out = list()
	var/list/all_roles = kepler_roles()
	for(var/id in all_roles)
		var/datum/kepler_role/R = all_roles[id]
		if(R.faction_id == faction_id)
			out += R
	return out
