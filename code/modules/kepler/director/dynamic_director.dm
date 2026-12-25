// KSCC13 Adaptive Dynamic Director (replaces fixed gamemodes).
// Scales threat count, threat budget, occult events, and reinforcement waves from
// population, deaths, Sociostatic Stability, Reality Anchor suppression, and Outpost Modifiers.

/datum/kepler_dynamic_director
	var/list/active_modifiers = list()
	var/population_count = 0
	var/death_count = 0
	var/high_stability_streak = 0
	var/events_dispatched = 0

/datum/kepler_dynamic_director/proc/compute_threat_profile(stability_value, anchor_suppression = 0.5)
	var/low = stability_value <= KEPLER_STABILITY_LOW_MAX
	var/high = stability_value > KEPLER_STABILITY_CONTESTED_MAX
	var/occult_mod = 1.0
	var/raider_mod = 1.0
	for(var/datum/kepler_outpost_modifier/M in active_modifiers)
		occult_mod *= M.occult_mult
		raider_mod *= M.raider_mult

	var/base_count = max(1, round((population_count + round(death_count / 2)) / 8))
	var/antag_count = low ? round(base_count * 1.75) : (high ? max(1, round(base_count * 0.75)) : base_count)
	var/antag_budget = high ? (150 + min(high_stability_streak * 25, 150)) : (low ? 75 : 100)
	var/occult_pressure = max(0.0, occult_mod * (1.0 - clamp(anchor_suppression, 0.0, 1.0)))
	var/prefer_non_crew = high ? TRUE : FALSE

	return list(
		"antag_count" = antag_count,
		"antag_budget" = antag_budget,
		"occult_pressure" = occult_pressure,
		"raider_mult" = raider_mod,
		"prefer_non_crew" = prefer_non_crew,
		"allow_reinforcements" = low,
	)
