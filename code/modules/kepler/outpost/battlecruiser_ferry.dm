// Orbital Battlecruiser <-> Airstrip 13 Shuttle Ferry & Zone Tagging.

/datum/kepler_ferry
	var/current_zone = KEPLER_ZONE_BATTLECRUISER
	var/in_transit = FALSE
	var/trip_count = 0
	var/transit_duration = 15 SECONDS

/datum/kepler_ferry/proc/launch(mob/initiator = null)
	if(in_transit)
		return FALSE
	in_transit = TRUE
	var/destination = (current_zone == KEPLER_ZONE_BATTLECRUISER) ? KEPLER_ZONE_SURFACE : KEPLER_ZONE_BATTLECRUISER
	current_zone = destination
	trip_count++
	in_transit = FALSE
	return destination

/proc/kepler_immersion_level(zone_id)
	switch(zone_id)
		if(KEPLER_ZONE_BATTLECRUISER)
			return "relaxed" // Socialize & pre-plan before landing
		if(KEPLER_ZONE_BUNKER, KEPLER_ZONE_SURFACE, KEPLER_ZONE_RUINS)
			return "immersion_first"
	return "immersion_first"
