// Powered, attackable surface Drill Site extractor for Airstrip 13.

/obj/machinery/kepler/drill_site
	name = "industrial resource drill"
	desc = "Extracts ore and salvage from the frozen crust while powered and defended."
	icon = 'ModularBungalow/project_kepler/kepler_machinery.dmi'
	icon_state = "keplervending"
	density = TRUE
	anchored = TRUE
	max_integrity = 400
	var/drilling = FALSE
	var/cycles_completed = 0
	var/materials_stock = 0
	var/materials_per_cycle = 10

/obj/machinery/kepler/drill_site/proc/run_cycle(powered_override = null)
	var/is_powered = isnull(powered_override) ? powered() : powered_override
	if(!drilling || !is_powered || machine_stat || obj_integrity <= 0)
		return 0
	var/mult = SSsociostatic ? SSsociostatic.economy_multiplier() : 1.0
	var/gain = round(materials_per_cycle * mult)
	materials_stock += gain
	cycles_completed++
	return gain

/obj/machinery/kepler/drill_site/proc/disrupt(attacker_name = "raiders")
	drilling = FALSE
	if(SSsociostatic)
		SSsociostatic.record_trigger(KEPLER_TRIG_MACHINERY_DISRUPTED, "Drill Site attacked by [attacker_name]")

/obj/machinery/kepler/drill_site/proc/repair_online()
	obj_integrity = max_integrity
	set_machine_stat(machine_stat & ~BROKEN)
	drilling = TRUE
	if(SSsociostatic)
		SSsociostatic.record_trigger(KEPLER_TRIG_MACHINERY_REPAIRED, "Drill Site restored")

/obj/machinery/kepler/drill_site/process()
	if(drilling && powered() && !machine_stat && obj_integrity > 0)
		run_cycle(TRUE)

/obj/machinery/kepler/drill_site/attack_hand(mob/user)
	. = ..()
	if(. || !user || !Adjacent(user))
		return
	if(machine_stat || obj_integrity <= 0)
		to_chat(user, "<span class='warning'>The drill requires repair before restarting.</span>")
		return
	drilling = !drilling
	to_chat(user, "<span class='notice'>Drill site [drilling ? "engaged" : "halted"]. Stock: [materials_stock].</span>")
