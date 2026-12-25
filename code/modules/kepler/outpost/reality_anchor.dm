// Reality Stabilization Field Generator (replaces Gravity Generator in KSCC13).
// Tunable 0-100% power trades off occult/anomaly suppression against cargo/research point gain.

/obj/machinery/kepler/reality_anchor
	name = "reality stabilization field generator"
	desc = "Anchors local spacetime against occult anomalies. Higher power suppresses magic but throttles research and cargo output."
	icon = 'ModularBungalow/project_kepler/kepler_machinery.dmi'
	icon_state = "keplervending"
	density = TRUE
	anchored = TRUE
	var/power_setting = 50 // 0..100
	var/active = TRUE
	var/next_stability_sync = 0

/obj/machinery/kepler/reality_anchor/Initialize()
	. = ..()
	sync_sociostatic()

/obj/machinery/kepler/reality_anchor/proc/set_power_setting(value)
	var/was_active = active
	power_setting = clamp(round(value), 0, 100)
	active = (power_setting > 0) && !machine_stat
	if(active != was_active)
		sync_sociostatic()
	return power_setting

/obj/machinery/kepler/reality_anchor/proc/magic_dampening()
	if(!active)
		return 0.0
	return clamp(power_setting / 100, 0.0, 1.0)

/obj/machinery/kepler/reality_anchor/proc/anomaly_suppression()
	return magic_dampening()

/// Putting the anchor at 100% severely cripples economy and research (0.15x).
/// At 0% (inactive), full economy/research rate (1.0x) applies.
/obj/machinery/kepler/reality_anchor/proc/economy_research_multiplier()
	if(!active)
		return 1.0
	return max(0.15, 1.0 - (power_setting / 100) * 0.85)

/obj/machinery/kepler/reality_anchor/proc/sync_sociostatic()
	if(!SSsociostatic)
		return
	// Update anchor state without granting repeatable instant toggle bonuses (+90/-25 farm).
	// Sustained stability effects apply over time in SSsociostatic.fire().
	SSsociostatic.reality_anchor_active = active
	if(!active && world.time >= next_stability_sync)
		next_stability_sync = world.time + 30 SECONDS
		SSsociostatic.update_all_displays()
	else
		SSsociostatic.update_all_displays()

/obj/machinery/kepler/reality_anchor/examine(mob/user)
	. = ..()
	. += "<span class='notice'>Power setting: [power_setting]% ([active ? "ACTIVE" : "OFFLINE"]) | Magic dampening: [round(magic_dampening() * 100)]% | Econ/Research rate: [round(economy_research_multiplier() * 100)]%</span>"

/obj/machinery/kepler/reality_anchor/process()
	if(!powered() || machine_stat)
		if(active)
			active = FALSE
			sync_sociostatic()
	else if(power_setting > 0 && !active)
		active = TRUE
		sync_sociostatic()

/obj/machinery/kepler/reality_anchor/ui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "KeplerRealityAnchor", name)
		ui.open()

/obj/machinery/kepler/reality_anchor/ui_data(mob/user)
	return list(
		"power_setting" = power_setting,
		"active" = active ? TRUE : FALSE,
		"magic_dampening" = round(magic_dampening() * 100),
		"economy_research_rate" = round(economy_research_multiplier() * 100),
		"stability" = SSsociostatic ? SSsociostatic.stability : 0,
		"stability_band" = SSsociostatic ? SSsociostatic.get_band_name() : "UNKNOWN",
	)

/obj/machinery/kepler/reality_anchor/ui_act(action, list/params)
	. = ..()
	if(.)
		return
	if(!usr || !Adjacent(usr) || machine_stat || !powered())
		return FALSE
	switch(action)
		if("set_power")
			var/val = text2num("[params["power"]]")
			if(!isnum(val))
				return FALSE
			set_power_setting(val)
			return TRUE
		if("toggle")
			if(power_setting > 0)
				set_power_setting(0)
			else
				set_power_setting(50)
			return TRUE
	return FALSE
