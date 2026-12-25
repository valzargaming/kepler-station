// KSCC13 Character Origins & Backgrounds/Castes.
// Bonuses and maluses keep characters flavorful and balanced within the IDH setting.

/datum/kepler_origin
	var/id
	var/name
	var/desc
	var/list/skill_mods = list()   // skill_id -> integer delta (-2..+2)
	var/list/bonus_traits = list()
	var/list/malus_traits = list()

/datum/kepler_origin/settler
	id = KEPLER_ORIGIN_SETTLER
	name = "Settler"
	desc = "Raised on the frozen, ash-choked surface of IDH. Hardened to cold and scavenging."
	skill_mods = list("engineering" = 1, "logistics" = 1, "occult_lore" = -1)
	bonus_traits = list("kepler_cold_adapted")
	malus_traits = list("kepler_lowg_clumsy")

/datum/kepler_origin/orbitalist
	id = KEPLER_ORIGIN_ORBITALIST
	name = "Orbitalist"
	desc = "Born aboard Romulus battlecruisers and orbital docks. Precise with guns and systems."
	skill_mods = list("firearms" = 1, "medical" = 1, "melee" = -1)
	bonus_traits = list("kepler_zero_g_trained")
	malus_traits = list("kepler_ash_sensitive")

/datum/kepler_origin/offworlder
	id = KEPLER_ORIGIN_OFFWORLDER
	name = "Offworlder"
	desc = "Arrived from another theatre in the war. Brings strange skills and outsider suspicion."
	skill_mods = list("occult_lore" = 1, "melee" = 1, "logistics" = -1)
	bonus_traits = list("kepler_broad_training")
	malus_traits = list("kepler_outsider_stigma")

/datum/kepler_background
	var/id
	var/name
	var/desc
	var/list/skill_mods = list()
	var/flammable_mult = 1.0
	var/melee_mult = 1.0

/datum/kepler_background/warrior_caste
	id = "warrior_caste"
	name = "Federation Warrior Caste"
	desc = "Bred and drilled for close combat; struggles with delicate bureaucracy."
	skill_mods = list("melee" = 2, "firearms" = 1, "logistics" = -2, "medical" = -1)
	melee_mult = 1.25

/datum/kepler_background/mine_bottom
	id = "mine_bottom"
	name = "Filtered Genepool Reject"
	desc = "Relegated to the mines and bunker repairs. Tough, resourceful, unpolished."
	skill_mods = list("engineering" = 2, "logistics" = 1, "firearms" = -1, "occult_lore" = -1)

/datum/kepler_background/glass_cannon_duelist
	id = "glass_cannon_duelist"
	name = "Homeworld Blade Champion"
	desc = "Unmatched close-quarters fighter, but dangerously flammable."
	skill_mods = list("melee" = 3, "medical" = -1)
	flammable_mult = 2.0
	melee_mult = 1.35

/proc/kepler_origins()
	var/static/list/cache
	if(!cache)
		cache = list()
		for(var/path in subtypesof(/datum/kepler_origin))
			var/datum/kepler_origin/O = new path
			if(O.id)
				cache[O.id] = O
	return cache

/proc/kepler_backgrounds()
	var/static/list/cache
	if(!cache)
		cache = list()
		for(var/path in subtypesof(/datum/kepler_background))
			var/datum/kepler_background/B = new path
			if(B.id)
				cache[B.id] = B
	return cache
