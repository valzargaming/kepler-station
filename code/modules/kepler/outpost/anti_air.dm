// Anti-Air defense system protecting Airstrip 13 from aerial raids and strikes.

/obj/machinery/kepler/anti_air
	name = "anti-air defense battery"
	desc = "Tracks and intercepts hostile aerial incursions above Airstrip 13."
	icon = 'ModularBungalow/project_kepler/kepler_machinery.dmi'
	icon_state = "keplervending"
	density = TRUE
	anchored = TRUE
	max_integrity = 350
	var/armed = TRUE
	var/intercepts = 0

/obj/machinery/kepler/anti_air/proc/intercept_attack(attack_name = "aerial raid")
	if(!armed || machine_stat || obj_integrity <= 0)
		if(SSsociostatic)
			SSsociostatic.record_trigger(KEPLER_TRIG_MACHINERY_DISRUPTED, "Anti-Air failed against [attack_name]")
		return FALSE
	intercepts++
	if(SSsociostatic)
		SSsociostatic.record_trigger(KEPLER_TRIG_ANTIAIR_DEFENDED, attack_name)
	return TRUE
