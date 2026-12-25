// Second-strike nuclear silo at Airstrip 13.
// Standing order from Series Inductor Rory William Sazhin forbids retaliatory launch.

/obj/machinery/kepler/nuclear_silo
	name = "second-strike nuclear silo console"
	desc = "Standing directive from Series Inductor Rory William Sazhin: DO NOT LAUNCH. Retaliation compromises Airstrip 13's position."
	icon = 'ModularBungalow/project_kepler/kepler_machinery.dmi'
	icon_state = "keplervending"
	density = TRUE
	anchored = TRUE
	var/sazhin_lock = TRUE
	var/launched = FALSE
	var/expected_code = "SAZHIN-OVERRIDE"

/obj/machinery/kepler/nuclear_silo/proc/override_lock(auth_code, actor_name = "unknown")
	if(!istext(auth_code) || !istext(expected_code) || !length(expected_code))
		return FALSE
	if(trim(auth_code) != expected_code)
		log_game("KEPLER NUKE: Failed Sazhin override attempt by [actor_name].")
		return FALSE
	sazhin_lock = FALSE
	log_game("KEPLER NUKE: Sazhin lock overridden by [actor_name].")
	return TRUE

/obj/machinery/kepler/nuclear_silo/proc/launch(actor_name = "unknown")
	if(sazhin_lock || launched)
		return FALSE
	launched = TRUE
	if(SSsociostatic)
		SSsociostatic.trigger_nuclear_launch(actor_name)
	return TRUE

/obj/machinery/kepler/nuclear_silo/ui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "KeplerNuclearSilo", name)
		ui.open()

/obj/machinery/kepler/nuclear_silo/ui_data(mob/user)
	return list(
		"sazhin_lock" = sazhin_lock ? TRUE : FALSE,
		"launched" = launched ? TRUE : FALSE,
		"stability" = SSsociostatic ? SSsociostatic.stability : 0,
		"total_war" = SSsociostatic ? (SSsociostatic.total_war_active ? TRUE : FALSE) : FALSE,
	)

/obj/machinery/kepler/nuclear_silo/ui_act(action, list/params)
	. = ..()
	if(.)
		return
	if(!usr || !Adjacent(usr) || machine_stat || !powered() || launched)
		return FALSE
	switch(action)
		if("override_lock")
			return override_lock(params["code"], key_name(usr))
		if("launch")
			return launch(key_name(usr))
	return FALSE
