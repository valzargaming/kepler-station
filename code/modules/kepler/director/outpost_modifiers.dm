// KSCC13 Outpost Modifiers (analogous to station traits for Airstrip 13).

/datum/kepler_outpost_modifier
	var/id
	var/name
	var/desc
	var/occult_mult = 1.0
	var/raider_mult = 1.0
	var/economy_mult = 1.0
	var/weather_mult = 1.0

/datum/kepler_outpost_modifier/ash_storm
	id = "ash_storm"
	name = "Heavy Ash Storm"
	desc = "Surface visibility drops while raiders use the storm for cover."
	raider_mult = 1.3
	weather_mult = 2.0

/datum/kepler_outpost_modifier/depleted_armory
	id = "depleted_armory"
	name = "Depleted Armory"
	desc = "Frontline requisitions drained the bunker's weapon reserves."
	economy_mult = 0.85

/datum/kepler_outpost_modifier/occult_surge
	id = "occult_surge"
	name = "Veil Thinning"
	desc = "Heightened occult pressure requires higher Reality Anchor power."
	occult_mult = 1.75

/datum/kepler_outpost_modifier/caravan_corridor
	id = "caravan_corridor"
	name = "Caravan Corridor"
	desc = "Passing traders boost outpost economy if protected from raiders."
	economy_mult = 1.35

/proc/kepler_outpost_modifiers()
	var/static/list/cache
	if(!cache)
		cache = list()
		for(var/path in subtypesof(/datum/kepler_outpost_modifier))
			var/datum/kepler_outpost_modifier/M = new path
			if(M.id)
				cache[M.id] = M
	return cache
