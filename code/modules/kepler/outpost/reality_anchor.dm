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
	if(active && !SSsociostatic.reality_anchor_active)
		SSsociostatic.record_trigger(KEPLER_TRIG_ANCHOR_ACTIVE, "power [power_setting]%")
	else if(!active && SSsociostatic.reality_anchor_active)
		SSsociostatic.record_trigger(KEPLER_TRIG_ANCHOR_INACTIVE, "power [power_setting]%")

/obj/machinery/kepler/reality_anchor/examine(mob/user)
	. = ..()
	. += "<span class='notice'>Power setting: [power_setting]% ([active ? "ACTIVE" : "OFFLINE"]) | Magic dampening: [round(magic_dampening() * 100)]% | Econ/Research rate: [round(economy_research_multiplier() * 100)]%</span>"
