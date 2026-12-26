// KSCC13 Character, Role & Spawn-Zone Integration Bridge.
// Connects faction traits, origins, backgrounds, soft skills, whitelist enforcement,
// and Sociostatic Stability outpost spawn locking into /mob/living and job assignment.

/mob/living
	var/datum/kepler_skill_set/kepler_skills = null
	var/kepler_role_id = null
	var/kepler_faction_id = null
	var/kepler_origin_id = null
	var/kepler_background_id = null
	var/kepler_flammable_mult = 1.0
	var/kepler_melee_mult = 1.0

/// Maps a standard /tg/ or kepler-ice job title to its closest KSCC13 role id when applicable.
/proc/kepler_role_id_for_rank(rank)
	if(!istext(rank))
		return null
	var/list/all_roles = kepler_roles()
	var/lower_rank = lowertext(rank)
	if(lower_rank in all_roles)
		return lower_rank
	switch(lower_rank)
		if("captain", "commanding officer")
			return "commanding_officer"
		if("site commander")
			return "platoon_commander"
		if("head of personnel", "rear echelon officer", "site administrator")
			return "rear_echelon_officer"
		if("quartermaster", "cargo technician", "rear echelon technician")
			return "rear_echelon_tech"
		if("chief engineer", "research director", "chief medical officer", "lab technician")
			return "staff_officer"
		if("station engineer", "atmospheric technician", "bunker technician", "bunker crew")
			return "bunker_technician"
		if("engineer")
			return "support_technician"
		if("medical doctor", "paramedic", "doctor", "medical technician")
			return "doctor"
		if("security officer", "warden", "enforcer", "security")
			return "enforcer"
		if("assistant", "soldier")
			return "soldier"
		if("ai", "milnet ai")
			return "milnet_ai"
		if("cyborg", "synthetic support unit")
			return "synthetic_support"
		if("outpost leader", "syndicate agent", "syndicate explorer", "syndicate medic", "syndicate scientist")
			return "raider"
		if("nt remnant commander")
			return "sol_observer"
		if("nt remnant corporal")
			return "sol_investigator"
		if("nt remnant cadet")
			return "sol_peacemaker"
		if("nt remnant auxiliary")
			return "sol_synthetic"
		if("nomad")
			return "refugee"
	return null

/// Checks whether a ckey is allowed to join a job under KSCC13 whitelist rules.
/// Unrestricted roles always pass; unconfigured servers without whitelist_path stay open for dev/playtest.
/proc/kepler_job_whitelist_allowed(ckey_in, rank, whitelist_path = "config/kepler_whitelists.txt")
	var/role_id = kepler_role_id_for_rank(rank)
	var/datum/kepler_role/R = role_id ? kepler_roles()[role_id] : null
	if(!R || !R.restricted)
		return TRUE
	var/path = (istext(whitelist_path) && length(whitelist_path)) ? whitelist_path : "config/kepler_whitelists.txt"
	if(!fexists(path))
		return TRUE
	return kepler_role_whitelisted(ckey_in, R.whitelist_tag, path)

/// Returns a mob's pre-selected KSCC13 origin if valid, otherwise falls back to Settler.
/proc/kepler_preferred_origin(mob/living/M)
	if(istype(M) && istext(M.kepler_origin_id) && (M.kepler_origin_id in kepler_origins()))
		return M.kepler_origin_id
	return KEPLER_ORIGIN_SETTLER

/// Returns a mob's pre-selected KSCC13 background if valid, otherwise null.
/proc/kepler_preferred_background(mob/living/M)
	if(istype(M) && istext(M.kepler_background_id) && (M.kepler_background_id in kepler_backgrounds()))
		return M.kepler_background_id
	return null

/// Returns the effective spawn zone for a role, redirecting outpost/bunker spawns
/// to the orbital Battlecruiser while Sociostatic Stability locks the outpost.
/proc/kepler_effective_spawn_zone(role_id)
	var/datum/kepler_role/R = kepler_roles()[role_id]
	var/zone = R ? R.spawn_zone : KEPLER_ZONE_BUNKER
	if(SSsociostatic && !SSsociostatic.outpost_spawns_allowed())
		if(zone == KEPLER_ZONE_BUNKER || zone == KEPLER_ZONE_SURFACE)
			return KEPLER_ZONE_BATTLECRUISER
	return zone

/// Returns the default non-command entry role ID for a KSCC13 faction.
/proc/kepler_default_role_for_faction(faction_id)
	switch(faction_id)
		if(KEPLER_FACTION_ROMULUS)
			return "synthetic_support"
		if(KEPLER_FACTION_MAINFRAME_MIL)
			return "soldier"
		if(KEPLER_FACTION_BUNKER_CREW)
			return "bunker_technician"
		if(KEPLER_FACTION_SOLARIAN)
			return "sol_peacemaker"
		if(KEPLER_FACTION_OUTSIDERS)
			return "refugee"
	return "soldier"

/// Returns the whitelist tag required to join a faction, or null if open.
/proc/kepler_faction_whitelist_tag(faction_id)
	var/datum/kepler_faction/F = kepler_factions()[faction_id]
	if(!F || !F.whitelisted)
		return null
	if(faction_id == KEPLER_FACTION_SOLARIAN)
		return "solarian"
	return faction_id

/// Removes origin bonus/malus traits applied under the given origin ID.
/proc/kepler_clear_origin_traits(mob/living/M, origin_id)
	if(!istype(M) || !origin_id)
		return
	var/datum/kepler_origin/O = kepler_origins()[origin_id]
	if(!O)
		return
	var/src_tag = "kepler_origin_[origin_id]"
	for(var/trait in O.bonus_traits)
		REMOVE_TRAIT(M, trait, src_tag)
	for(var/trait in O.malus_traits)
		REMOVE_TRAIT(M, trait, src_tag)

/// Applies origin bonus/malus traits to a mob.
/proc/kepler_apply_origin_traits(mob/living/M, origin_id)
	if(!istype(M))
		return FALSE
	var/datum/kepler_origin/O = kepler_origins()[origin_id]
	if(!O)
		return FALSE
	var/src_tag = "kepler_origin_[origin_id]"
	for(var/trait in O.bonus_traits)
		ADD_TRAIT(M, trait, src_tag)
	for(var/trait in O.malus_traits)
		ADD_TRAIT(M, trait, src_tag)
	return TRUE

/// Removes faction role quirk traits applied under the given faction ID.
/proc/kepler_clear_faction_traits(mob/living/M, faction_id)
	if(!istype(M) || !faction_id)
		return
	var/datum/kepler_faction/F = kepler_factions()[faction_id]
	if(!F)
		return
	var/src_tag = "kepler_faction_[faction_id]"
	for(var/trait in F.role_quirk_traits)
		REMOVE_TRAIT(M, trait, src_tag)

/// Applies a KSCC13 faction, origin, and optional background profile to a mob.
/// Clears any previously applied faction/origin traits so re-selection stays clean.
/proc/kepler_apply_profile(mob/living/M, faction_id, origin_id = KEPLER_ORIGIN_SETTLER, background_id = null, check_whitelist = TRUE, whitelist_ckey = null)
	if(!istype(M))
		return list("ok" = FALSE, "error" = "invalid_mob")
	var/datum/kepler_faction/F = kepler_factions()[faction_id]
	if(!F)
		return list("ok" = FALSE, "error" = "unknown_faction")
	var/datum/kepler_origin/O = kepler_origins()[origin_id]
	if(!O)
		return list("ok" = FALSE, "error" = "unknown_origin")
	var/datum/kepler_background/B = null
	if(background_id)
		B = kepler_backgrounds()[background_id]
		if(!B)
			return list("ok" = FALSE, "error" = "unknown_background")
	if(check_whitelist && F.whitelisted)
		var/wl_tag = kepler_faction_whitelist_tag(F.id)
		if(!kepler_role_whitelisted(whitelist_ckey || M.ckey, wl_tag))
			return list("ok" = FALSE, "error" = "not_whitelisted")

	if(M.kepler_faction_id)
		kepler_clear_faction_traits(M, M.kepler_faction_id)
	if(M.kepler_origin_id)
		kepler_clear_origin_traits(M, M.kepler_origin_id)

	M.kepler_faction_id = F.id
	M.kepler_origin_id = O.id
	M.kepler_background_id = B ? B.id : null
	kepler_apply_faction_traits(M, F.id)
	kepler_apply_origin_traits(M, O.id)

	var/datum/kepler_skill_set/S = new
	S.apply_origin(O)
	if(B)
		S.apply_background(B)
	M.kepler_skills = S
	M.kepler_flammable_mult = B ? B.flammable_mult : 1.0
	M.kepler_melee_mult = B ? B.melee_mult : 1.0

	return list(
		"ok" = TRUE,
		"faction_id" = F.id,
		"origin_id" = O.id,
		"background_id" = M.kepler_background_id,
		"flammable_mult" = M.kepler_flammable_mult,
		"melee_mult" = M.kepler_melee_mult,
	)

/// Assigns a KSCC13 role, faction traits, origin/background modifiers, and soft skills to a mob.
/// Returns a list("ok" = TRUE/FALSE, "error"?, "spawn_zone", "role_id").
/proc/kepler_assign_character(mob/living/M, role_id, origin_id = KEPLER_ORIGIN_SETTLER, background_id = null, check_whitelist = TRUE)
	if(!istype(M))
		return list("ok" = FALSE, "error" = "invalid_mob")
	var/datum/kepler_role/R = kepler_roles()[role_id]
	if(!R)
		return list("ok" = FALSE, "error" = "unknown_role")
	if(check_whitelist && R.restricted && !kepler_role_whitelisted(M.ckey, R.whitelist_tag))
		return list("ok" = FALSE, "error" = "not_whitelisted")

	var/list/applied = kepler_apply_profile(M, R.faction_id, origin_id, background_id, FALSE)
	if(!applied["ok"])
		return applied
	M.kepler_role_id = R.id

	return list(
		"ok" = TRUE,
		"role_id" = R.id,
		"faction_id" = R.faction_id,
		"origin_id" = M.kepler_origin_id,
		"background_id" = M.kepler_background_id,
		"spawn_zone" = kepler_effective_spawn_zone(R.id),
	)
