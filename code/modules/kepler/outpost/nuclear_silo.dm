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

/obj/machinery/kepler/nuclear_silo/proc/override_lock(auth_code, actor_name = "unknown")
	if(!istext(auth_code) || length(trim(auth_code)) < 6)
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
