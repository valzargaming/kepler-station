// KSCC13 Character, Role & Spawn-Zone Integration Bridge.
// Connects faction traits, origins, backgrounds, soft skills, whitelist enforcement,
// and Sociostatic Stability outpost spawn locking into /mob/living and job assignment.

/mob/living
	var/datum/kepler_skill_set/kepler_skills = null
	var/kepler_role_id = null
	var/kepler_origin_id = null
	var/kepler_background_id = null

/// Maps a standard /tg/ job title to its closest KSCC13 role id when applicable.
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
		if("head of personnel", "rear echelon officer")
			return "rear_echelon_officer"
		if("quartermaster", "cargo technician", "rear echelon technician")
			return "rear_echelon_tech"
		if("chief engineer", "research director", "chief medical officer")
			return "staff_officer"
		if("station engineer", "atmospheric technician", "bunker technician")
			return "bunker_technician"
		if("medical doctor", "paramedic", "doctor")
			return "doctor"
		if("security officer", "warden", "enforcer")
			return "enforcer"
		if("assistant", "soldier")
			return "soldier"
		if("ai", "milnet ai")
			return "milnet_ai"
		if("cyborg", "synthetic support unit")
			return "synthetic_support"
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

	M.kepler_role_id = R.id
	M.kepler_origin_id = origin_id
	M.kepler_background_id = background_id
	kepler_apply_faction_traits(M, R.faction_id)

	var/datum/kepler_skill_set/S = new
	var/datum/kepler_origin/O = kepler_origins()[origin_id]
	if(O)
		S.apply_origin(O)
	if(background_id)
		var/datum/kepler_background/B = kepler_backgrounds()[background_id]
		if(B)
			S.apply_background(B)
	M.kepler_skills = S

	return list(
		"ok" = TRUE,
		"role_id" = R.id,
		"faction_id" = R.faction_id,
		"spawn_zone" = kepler_effective_spawn_zone(R.id),
	)
