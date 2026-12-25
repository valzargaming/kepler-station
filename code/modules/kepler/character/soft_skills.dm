// KSCC13 Soft Skill System.
// Skills NEVER hard-lock mechanics; low skill makes actions slower, less efficient,
// or riskier instead of refusing the player.

#define KEPLER_SKILL_MIN 0
#define KEPLER_SKILL_MAX 5
#define KEPLER_SKILL_DEFAULT 2

/datum/kepler_skill_set
	var/list/levels = list(
		"medical" = KEPLER_SKILL_DEFAULT,
		"engineering" = KEPLER_SKILL_DEFAULT,
		"firearms" = KEPLER_SKILL_DEFAULT,
		"melee" = KEPLER_SKILL_DEFAULT,
		"logistics" = KEPLER_SKILL_DEFAULT,
		"occult_lore" = KEPLER_SKILL_DEFAULT,
	)

/datum/kepler_skill_set/proc/get_level(skill_id)
	if(!(skill_id in levels))
		return KEPLER_SKILL_DEFAULT
	return clamp(round(levels[skill_id]), KEPLER_SKILL_MIN, KEPLER_SKILL_MAX)

/datum/kepler_skill_set/proc/adjust_level(skill_id, delta)
	if(!(skill_id in levels))
		return KEPLER_SKILL_DEFAULT
	levels[skill_id] = clamp(round(levels[skill_id] + delta), KEPLER_SKILL_MIN, KEPLER_SKILL_MAX)
	return levels[skill_id]

/datum/kepler_skill_set/proc/apply_origin(datum/kepler_origin/O)
	if(!istype(O))
		return
	for(var/skill_id in O.skill_mods)
		adjust_level(skill_id, O.skill_mods[skill_id])

/datum/kepler_skill_set/proc/apply_background(datum/kepler_background/B)
	if(!istype(B))
		return
	for(var/skill_id in B.skill_mods)
		adjust_level(skill_id, B.skill_mods[skill_id])

/// Actions remain usable at level 0 (soft lock); multiplier ranges 1.6x (0) -> 0.6x (5).
/datum/kepler_skill_set/proc/delay_multiplier(skill_id)
	return max(0.6, 1.6 - (get_level(skill_id) * 0.2))

/// Output quality/yield scales from 0.6x (0) -> 1.35x (5).
/datum/kepler_skill_set/proc/yield_multiplier(skill_id)
	return min(1.35, 0.6 + (get_level(skill_id) * 0.15))

/// Failure/mishap chance scales from 35% (0) -> 0% (5).
/datum/kepler_skill_set/proc/failure_chance(skill_id)
	return max(0, 35 - (get_level(skill_id) * 7))

/// Always TRUE: soft skills never block an attempt.
/datum/kepler_skill_set/proc/can_attempt(skill_id)
	return TRUE
