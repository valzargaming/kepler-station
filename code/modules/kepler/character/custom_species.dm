// Bounded custom species trait/quirk builder for KSCC13.
// Lets players express strong character concepts paired with real trade-offs.

#define KEPLER_CUSTOM_SPECIES_BUDGET 0
#define KEPLER_CUSTOM_SPECIES_MAX_TRAITS 6

/datum/kepler_species_trait
	var/id
	var/name
	var/point_cost = 0 // positive = advantage, negative = vulnerability/malus
	var/trait_flag = null
	var/desc = ""

/datum/kepler_species_trait/apex_melee
	id = "apex_melee"
	name = "Predator Reflexes"
	point_cost = 3
	trait_flag = "kepler_trait_apex_melee"
	desc = "Exceptional close-combat speed and strike control."

/datum/kepler_species_trait/cold_blooded_resilience
	id = "cold_resilience"
	name = "Subzero Hide"
	point_cost = 2
	trait_flag = "kepler_trait_cold_resilience"
	desc = "Thrives in Airstrip 13's nuclear winter."

/datum/kepler_species_trait/hyper_flammable
	id = "hyper_flammable"
	name = "Combustible Physiology"
	point_cost = -3
	trait_flag = "kepler_trait_hyper_flammable"
	desc = "Ignites rapidly and takes heavy burn damage from fire."

/datum/kepler_species_trait/fragile_bones
	id = "fragile_bones"
	name = "Hollow Frame"
	point_cost = -2
	trait_flag = "kepler_trait_fragile_bones"
	desc = "More prone to blunt trauma and fractures."

/datum/kepler_species_trait/occult_sensitivity
	id = "occult_sensitivity"
	name = "Veil-Touched"
	point_cost = -1
	trait_flag = "kepler_trait_occult_sensitivity"
	desc = "Suffers harsher effects when the Reality Anchor is offline."

/datum/kepler_species_trait/iron_gut
	id = "iron_gut"
	name = "Industrial Metabolism"
	point_cost = 1
	trait_flag = "kepler_trait_iron_gut"
	desc = "Handles low-grade bunker rations and toxins better."

/proc/kepler_species_trait_catalog()
	var/static/list/cache
	if(!cache)
		cache = list()
		for(var/path in subtypesof(/datum/kepler_species_trait))
			var/datum/kepler_species_trait/T = new path
			if(T.id)
				cache[T.id] = T
	return cache

/datum/kepler_custom_species
	var/species_name = "Custom Variant"
	var/base_species = "human"
	var/list/selected_trait_ids = list()

/datum/kepler_custom_species/proc/total_points()
	var/list/catalog = kepler_species_trait_catalog()
	var/sum = 0
	for(var/tid in selected_trait_ids)
		var/datum/kepler_species_trait/T = catalog[tid]
		if(T)
			sum += T.point_cost
	return sum

/datum/kepler_custom_species/proc/validate()
	if(!length(trim("[species_name]")))
		return "Species name is required."
	if(selected_trait_ids.len > KEPLER_CUSTOM_SPECIES_MAX_TRAITS)
		return "Too many traits (max [KEPLER_CUSTOM_SPECIES_MAX_TRAITS])."
	var/list/catalog = kepler_species_trait_catalog()
	var/list/seen = list()
	for(var/tid in selected_trait_ids)
		if(!(tid in catalog))
			return "Unknown trait: [tid]."
		if(tid in seen)
			return "Duplicate trait: [tid]."
		seen += tid
	if(total_points() > KEPLER_CUSTOM_SPECIES_BUDGET)
		return "Trait balance exceeds budget ([total_points()] > [KEPLER_CUSTOM_SPECIES_BUDGET]). Add a malus."
	return null

/datum/kepler_custom_species/proc/apply_to(mob/living/M)
	if(!istype(M) || validate())
		return FALSE
	var/list/catalog = kepler_species_trait_catalog()
	for(var/tid in selected_trait_ids)
		var/datum/kepler_species_trait/T = catalog[tid]
		if(T?.trait_flag)
			ADD_TRAIT(M, T.trait_flag, "kepler_custom_species")
	return TRUE
