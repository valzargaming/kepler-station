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
