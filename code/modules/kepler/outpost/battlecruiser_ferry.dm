// Orbital Battlecruiser <-> Airstrip 13 Shuttle Ferry & Zone Tagging.

/datum/kepler_ferry
	var/current_zone = KEPLER_ZONE_BATTLECRUISER
	var/destination_zone = null
	var/in_transit = FALSE
	var/transit_eta = 0
	var/trip_count = 0
	var/transit_duration = 15 SECONDS

/datum/kepler_ferry/proc/launch(mob/initiator = null, instant = FALSE)
	if(in_transit)
		return FALSE
	var/destination = (current_zone == KEPLER_ZONE_BATTLECRUISER) ? KEPLER_ZONE_SURFACE : KEPLER_ZONE_BATTLECRUISER
	if(instant || transit_duration <= 0)
		current_zone = destination
		trip_count++
		in_transit = FALSE
		destination_zone = null
		transit_eta = 0
		return destination
	in_transit = TRUE
	destination_zone = destination
	transit_eta = world.time + transit_duration
	addtimer(CALLBACK(src, .proc/complete_transit), transit_duration)
	return destination

/datum/kepler_ferry/proc/complete_transit()
	if(!in_transit)
		return FALSE
	current_zone = destination_zone || current_zone
	trip_count++
	in_transit = FALSE
	destination_zone = null
	transit_eta = 0
	return current_zone

/proc/kepler_immersion_level(zone_id)
	switch(zone_id)
		if(KEPLER_ZONE_BATTLECRUISER)
			return "relaxed" // Socialize & pre-plan before landing
		if(KEPLER_ZONE_BUNKER, KEPLER_ZONE_SURFACE, KEPLER_ZONE_RUINS)
			return "immersion_first"
	return "immersion_first"

/proc/kepler_ferry()
	var/static/datum/kepler_ferry/instance
	if(!instance)
		instance = new
	return instance

/obj/machinery/kepler/ferry_console
	name = "battlecruiser shuttle ferry console"
	desc = "Controls the ferry linking the orbital Battlecruiser with Airstrip 13."
	icon = 'ModularBungalow/project_kepler/kepler_machinery.dmi'
	icon_state = "keplervending"
	density = TRUE
	anchored = TRUE

/obj/machinery/kepler/ferry_console/ui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "KeplerFerry", name)
		ui.open()

/obj/machinery/kepler/ferry_console/ui_data(mob/user)
	var/datum/kepler_ferry/F = kepler_ferry()
	return list(
		"current_zone" = F.current_zone,
		"destination_zone" = F.destination_zone,
		"in_transit" = F.in_transit ? TRUE : FALSE,
		"eta_seconds" = (F.in_transit && F.transit_eta > world.time) ? max(0, round((F.transit_eta - world.time) / 10)) : 0,
		"immersion" = kepler_immersion_level(F.current_zone),
		"trip_count" = F.trip_count,
		"stability" = SSsociostatic ? SSsociostatic.stability : 0,
		"stability_band" = SSsociostatic ? SSsociostatic.get_band_name() : "UNKNOWN",
		"outpost_spawns_allowed" = SSsociostatic ? (SSsociostatic.outpost_spawns_allowed() ? TRUE : FALSE) : TRUE,
	)

/obj/machinery/kepler/ferry_console/ui_act(action, list/params)
	. = ..()
	if(.)
		return
	if(!usr || !Adjacent(usr))
		return FALSE
	if(action == "launch")
		return kepler_ferry().launch(usr) ? TRUE : FALSE
	return FALSE
