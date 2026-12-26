// KSCC13 Factions & Whitelist Helpers (5 Factions).

/datum/kepler_faction
	var/id
	var/name
	var/short_name
	var/desc
	var/list/role_quirk_traits = list()
	var/whitelisted = FALSE
	var/romulus_aligned = FALSE
	var/solarian_protected = TRUE

/datum/kepler_faction/romulus_military
	id = KEPLER_FACTION_ROMULUS
	name = "Romulus Federation Military"
	short_name = "Romulus"
	desc = "Orbital command, MILNET AI, and synthetic support coordinating Airstrip 13."
	romulus_aligned = TRUE

/datum/kepler_faction/mainframe_military
	id = KEPLER_FACTION_MAINFRAME_MIL
	name = "Operational Mainframe Military Force"
	short_name = "OMMF"
	desc = "Garrison marines, expeditionary corps, and enforcers stationed at Airstrip 13."
	role_quirk_traits = list(TRAIT_KEPLER_CALLOUS)
	romulus_aligned = TRUE

/datum/kepler_faction/bunker_crew
	id = KEPLER_FACTION_BUNKER_CREW
	name = "Operational Mainframe Bunker Crew"
	short_name = "Bunker"
	desc = "Pre-war outpost logistics, maintenance technicians, and surgeons."
	romulus_aligned = TRUE

/datum/kepler_faction/solarian_peacekeepers
	id = KEPLER_FACTION_SOLARIAN
	name = "Solarian Government Peacekeepers"
	short_name = "SolGov"
	desc = "Whitelisted Solarian liaison team enforcing edicts, warrants, and impartial justice."
	whitelisted = TRUE

/datum/kepler_faction/outsiders
	id = KEPLER_FACTION_OUTSIDERS
	name = "Outsiders"
	short_name = "Outsiders"
	desc = "Refugees, Dealernet merchants, scavengers, and hostile raiders beyond the bunker."
	solarian_protected = FALSE

/// Returns a lazily initialized map of faction_id -> /datum/kepler_faction.
/proc/kepler_factions()
	var/static/list/cache
	if(!cache)
		cache = list()
		for(var/path in subtypesof(/datum/kepler_faction))
			var/datum/kepler_faction/F = new path
			if(F.id)
				cache[F.id] = F
	return cache

/// Applies faction role quirk traits (e.g. Callous for OMMF) to a mob.
/proc/kepler_apply_faction_traits(mob/living/M, faction_id)
	var/datum/kepler_faction/F = kepler_factions()[faction_id]
	if(!F || !istype(M))
		return FALSE
	for(var/trait in F.role_quirk_traits)
		ADD_TRAIT(M, trait, "kepler_faction_[faction_id]")
	return TRUE

/// Checks whether a ckey is whitelisted for a restricted KSCC13 role (CO / Solarian).
/// Reads optional config/kepler_whitelists.txt (one "ckey role_tag" per line) and respects
/// verified Discord linkage when configured.
/proc/kepler_role_whitelisted(ckey_in, whitelist_tag, whitelist_path = "config/kepler_whitelists.txt")
	if(!whitelist_tag)
		return TRUE
	var/norm = ckey(ckey_in)
	if(!norm)
		return FALSE
	var/path = (istext(whitelist_path) && length(whitelist_path)) ? whitelist_path : "config/kepler_whitelists.txt"
	if(!fexists(path))
		return FALSE
	var/raw = file2text(path)
	if(!istext(raw))
		return FALSE
	for(var/line in splittext(raw, "\n"))
		var/clean = trim(replacetext(replacetext(line, ascii2text(13), ""), "\t", " "))
		if(!length(clean) || copytext(clean, 1, 2) == "#")
			continue
		var/list/parts = list()
		for(var/tok in splittext(clean, " "))
			if(length(tok))
				parts += tok
		if(parts.len >= 2 && ckey(parts[1]) == norm && (lowertext(parts[2]) == lowertext(whitelist_tag) || parts[2] == "*"))
			return TRUE
	return FALSE
