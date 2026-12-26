// Sociostatic Stability subsystem (SSsociostatic).
// Event-driven 0-1000 gauge of total military control over Airstrip 13.

SUBSYSTEM_DEF(sociostatic)
	name = "Sociostatic Stability"
	init_order = INIT_ORDER_STATION - 1
	wait = 5 SECONDS
	priority = FIRE_PRIORITY_SERVER_MAINT
	flags = SS_BACKGROUND
	runlevels = RUNLEVEL_GAME

	var/stability = KEPLER_STABILITY_DEFAULT
	var/last_band = KEPLER_BAND_CONTESTED
	var/last_delta = 0
	var/recoverable_smuggling_debt = 0
	var/total_war_active = FALSE
	var/bleach_protocol_active = FALSE
	var/bleach_end_time = 0
	var/reality_anchor_active = TRUE
	var/reinforcement_wave_called = FALSE
	var/manual_adjustment = 0
	var/datum/kepler_dynamic_director/director = null
	var/list/last_threat_profile = null
	var/next_director_tick = 0
	var/list/recent_events = list()
	var/list/hud_widgets = list()
	var/list/wall_displays = list()
	var/max_ledger_entries = 128

/datum/controller/subsystem/sociostatic/Initialize(timeofday)
	if(!director)
		director = new
	if(!length(director.active_modifiers))
		var/list/available_mods = kepler_outpost_modifiers()
		if(length(available_mods))
			var/mod_id = pick(available_mods)
			director.active_modifiers += available_mods[mod_id]
	last_band = get_band()
	evaluate_director()
	update_all_displays()
	return ..()

/datum/controller/subsystem/sociostatic/Recover()
	if(SSsociostatic)
		stability = SSsociostatic.stability
		last_band = SSsociostatic.last_band
		last_delta = SSsociostatic.last_delta
		recoverable_smuggling_debt = SSsociostatic.recoverable_smuggling_debt
		total_war_active = SSsociostatic.total_war_active
		bleach_protocol_active = SSsociostatic.bleach_protocol_active
		bleach_end_time = SSsociostatic.bleach_end_time
		reality_anchor_active = SSsociostatic.reality_anchor_active
		reinforcement_wave_called = SSsociostatic.reinforcement_wave_called
		director = SSsociostatic.director
		last_threat_profile = islist(SSsociostatic.last_threat_profile) ? SSsociostatic.last_threat_profile.Copy() : null
		next_director_tick = SSsociostatic.next_director_tick
		recent_events = SSsociostatic.recent_events.Copy()
		hud_widgets = SSsociostatic.hud_widgets.Copy()
		wall_displays = SSsociostatic.wall_displays.Copy()

/datum/controller/subsystem/sociostatic/proc/evaluate_director()
	if(!director)
		director = new
	director.population_count = length(GLOB.player_list)
	if(stability > KEPLER_STABILITY_CONTESTED_MAX)
		director.high_stability_streak++
	else
		director.high_stability_streak = 0
	var/anchor_suppression = reality_anchor_active ? 0.75 : 0.0
	var/found_anchor = FALSE
	var/max_dampening = 0.0
	if(SSmachines && islist(SSmachines.processing))
		for(var/obj/machinery/kepler/reality_anchor/A in SSmachines.processing)
			if(!QDELETED(A) && A.active && !A.machine_stat && A.powered())
				found_anchor = TRUE
				max_dampening = max(max_dampening, A.magic_dampening())
	if(found_anchor)
		anchor_suppression = max_dampening
	last_threat_profile = director.compute_threat_profile(stability, anchor_suppression)
	return last_threat_profile

/datum/controller/subsystem/sociostatic/fire(resumed = FALSE)
	// Smuggling instability decays gently back toward baseline over time (paused during Bleach Protocol).
	if(!bleach_protocol_active && recoverable_smuggling_debt > 0)
		var/recover = min(recoverable_smuggling_debt, 5)
		recoverable_smuggling_debt -= recover
		adjust_stability(recover, "Smuggling disruption subsided", KEPLER_LEDGER_ADMIN, FALSE, null)

	// Periodic pressure from Reality Anchor state.
	if(!reality_anchor_active)
		adjust_stability(-2, "Reality Anchor inactive", KEPLER_LEDGER_PUBLIC, FALSE, "Reality Anchor drift")

	// Periodically refresh dynamic director threat profile.
	if(world.time >= next_director_tick)
		next_director_tick = world.time + 60 SECONDS
		evaluate_director()

	// Check Bleach Protocol victory countdown.
	if(bleach_protocol_active && bleach_end_time && world.time >= bleach_end_time)
		bleach_end_time = 0
		priority_announce("SOCIOSTATIC IMBALANCE TIMEOUT: Bleach Protocol cycle concluded. Solarian evacuation/reinforcement window reached.", "MILNET STRATEGIC COMMAND")

/datum/controller/subsystem/sociostatic/proc/get_band(value = stability)
	if(value <= KEPLER_STABILITY_MIN)
		return KEPLER_BAND_BLEACH
	if(value <= KEPLER_STABILITY_LOW_MAX)
		return KEPLER_BAND_LOW
	if(value <= KEPLER_STABILITY_STRAINED_MAX)
		return KEPLER_BAND_STRAINED
	if(value <= KEPLER_STABILITY_CONTESTED_MAX)
		return KEPLER_BAND_CONTESTED
	return KEPLER_BAND_HIGH

/datum/controller/subsystem/sociostatic/proc/get_band_name(value = stability)
	switch(get_band(value))
		if(KEPLER_BAND_BLEACH)
			return "SOCIOSTATIC IMBALANCE DETECTED"
		if(KEPLER_BAND_LOW)
			return "CRITICAL INSTABILITY"
		if(KEPLER_BAND_STRAINED)
			return "STRAINED"
		if(KEPLER_BAND_CONTESTED)
			return "CONTESTED"
		if(KEPLER_BAND_HIGH)
			return "ABSOLUTE CONTROL"
	return "UNKNOWN"

/datum/controller/subsystem/sociostatic/proc/get_band_color(value = stability)
	switch(get_band(value))
		if(KEPLER_BAND_BLEACH)
			return "#ff1e42"
		if(KEPLER_BAND_LOW)
			return "#ff6b35"
		if(KEPLER_BAND_STRAINED)
			return "#f7c948"
		if(KEPLER_BAND_CONTESTED)
			return "#5ec2f2"
		if(KEPLER_BAND_HIGH)
			return "#3ddc84"
	return "#cccccc"

/datum/controller/subsystem/sociostatic/proc/outpost_spawns_allowed()
	return stability > KEPLER_STABILITY_LOW_MAX && !bleach_protocol_active

/datum/controller/subsystem/sociostatic/proc/economy_multiplier()
	return stability <= KEPLER_STABILITY_LOW_MAX ? KEPLER_LOW_ECONOMY_MULT : 1.0

/datum/controller/subsystem/sociostatic/proc/equipment_price_multiplier()
	return stability <= KEPLER_STABILITY_LOW_MAX ? KEPLER_LOW_PRICE_MULT : 1.0

/datum/controller/subsystem/sociostatic/proc/needs_reinforcement_wave(active_military, total_military)
	if(stability > KEPLER_STABILITY_LOW_MAX)
		return FALSE
	if(active_military <= 0)
		return TRUE
	if(total_military <= 0)
		return TRUE
	return (active_military / total_military) < KEPLER_REINFORCEMENT_MIL_RATIO

/datum/controller/subsystem/sociostatic/proc/trend_symbol()
	if(total_war_active && stability <= KEPLER_STABILITY_TOTAL_WAR_FLOOR)
		return "LOCK"
	if(last_delta > 0)
		return "^"
	if(last_delta < 0)
		return "v"
	return "-"

/datum/controller/subsystem/sociostatic/proc/stat_summary()
	var/flags = ""
	if(bleach_protocol_active)
		flags += " \[BLEACH\]"
	else if(total_war_active)
		flags += " \[TOTAL WAR\]"
	if(!reality_anchor_active)
		flags += " \[ANCHOR OFF\]"
	return "[get_band_name()] [stability]/[KEPLER_STABILITY_MAX] ([trend_symbol()])[flags]"

/datum/controller/subsystem/sociostatic/proc/hud_status_text()
	var/color = get_band_color()
	var/filled = clamp(round((stability / KEPLER_STABILITY_MAX) * 10), 0, 10)
	var/bar = ""
	for(var/i in 1 to 10)
		bar += (i <= filled) ? "|" : "."
	var/tag = bleach_protocol_active ? "BLEACH" : (total_war_active ? "TOTAL WAR" : (reality_anchor_active ? "ANCHOR ON" : "ANCHOR OFF"))
	return MAPTEXT("<span style='font-size:7px;line-height:1.15;-dm-text-outline:1px #000000'><font color='[color]'><b>STAB [stability]</b> [tag]<br>\[[bar]\]</font></span>")

/datum/controller/subsystem/sociostatic/proc/adjust_stability(delta, reason, visibility = KEPLER_LEDGER_ADMIN, recoverable = FALSE, public_note = null, bypass_floor = FALSE)
	if(!isnum(delta) || delta == 0)
		return stability
	var/old_value = stability
	var/old_band = last_band
	var/next_value = clamp(round(stability + delta), KEPLER_STABILITY_MIN, KEPLER_STABILITY_MAX)
	if(total_war_active && !bypass_floor && next_value < KEPLER_STABILITY_TOTAL_WAR_FLOOR)
		next_value = KEPLER_STABILITY_TOTAL_WAR_FLOOR
	stability = next_value
	last_delta = stability - old_value
	if(recoverable && last_delta < 0)
		recoverable_smuggling_debt += abs(last_delta)

	var/entry = list(
		"time" = world.time,
		"delta" = last_delta,
		"value" = stability,
		"reason" = reason || "unspecified",
		"visibility" = visibility,
		"public_note" = public_note,
	)
	recent_events += list(entry)
	if(recent_events.len > max_ledger_entries)
		recent_events.Cut(1, 2)

	var/new_band = get_band()
	if(new_band != old_band)
		last_band = new_band
		on_band_transition(old_band, new_band)
	if(stability <= KEPLER_STABILITY_MIN && !bleach_protocol_active && !total_war_active)
		activate_bleach_protocol()
	else if(bleach_protocol_active && stability >= KEPLER_STABILITY_HALF)
		deactivate_bleach_protocol("Stability restored to half threshold.")

	update_all_displays()
	SEND_SIGNAL(src, COMSIG_KEPLER_STABILITY_CHANGED, old_value, stability, new_band, reason)
	return stability

/datum/controller/subsystem/sociostatic/proc/record_trigger(trigger_id, detail = null)
	var/suffix = detail ? " ([detail])" : ""
	switch(trigger_id)
		if(KEPLER_TRIG_DEAD_DROP)
			return adjust_stability(KEPLER_STAB_LOSS_MINOR, "Dead drop activity[suffix]", KEPLER_LEDGER_ADMIN, TRUE)
		if(KEPLER_TRIG_SABOTEUR_OBJ)
			return adjust_stability(KEPLER_STAB_LOSS_MAJOR, "Saboteur objective completed[suffix]", KEPLER_LEDGER_ADMIN, FALSE, "Internal security breach detected.")
		if(KEPLER_TRIG_UNLAWED_SYNTH)
			return adjust_stability(KEPLER_STAB_LOSS_MINOR, "Unlawed synthetic detected[suffix]", KEPLER_LEDGER_COMMAND)
		if(KEPLER_TRIG_HERETIC_LEVEL)
			return adjust_stability(KEPLER_STAB_LOSS_MINOR, "Occult resonance escalated[suffix]", KEPLER_LEDGER_ADMIN)
		if(KEPLER_TRIG_HERETIC_SACRIFICE)
			return adjust_stability(KEPLER_STAB_LOSS_MAJOR, "Heretic sacrifice completed[suffix]", KEPLER_LEDGER_ADMIN, FALSE, "Severe reality anomaly recorded.")
		if(KEPLER_TRIG_CARAVAN_KILLED)
			return adjust_stability(KEPLER_STAB_LOSS_MODERATE, "Caravan destroyed[suffix]", KEPLER_LEDGER_PUBLIC, FALSE, "Supply caravan lost.")
		if(KEPLER_TRIG_ANCHOR_INACTIVE)
			reality_anchor_active = FALSE
			return adjust_stability(KEPLER_STAB_LOSS_MINOR, "Reality Anchor offline[suffix]", KEPLER_LEDGER_PUBLIC, FALSE, "Reality Stabilization Field offline.")
		if(KEPLER_TRIG_MACHINERY_DISRUPTED)
			return adjust_stability(KEPLER_STAB_LOSS_SEVERE, "Strategic machinery disrupted[suffix]", KEPLER_LEDGER_PUBLIC, FALSE, "Outpost infrastructure disrupted.")
		if(KEPLER_TRIG_COMMAND_KIDNAPPED)
			return adjust_stability(KEPLER_STAB_LOSS_SEVERE, "Command officer kidnapped[suffix]", KEPLER_LEDGER_COMMAND)
		if(KEPLER_TRIG_SOLDIER_KIDNAPPED)
			return adjust_stability(KEPLER_STAB_LOSS_MODERATE, "Soldier kidnapped[suffix]", KEPLER_LEDGER_COMMAND)
		if(KEPLER_TRIG_PERSONNEL_KIDNAPPED)
			return adjust_stability(KEPLER_STAB_LOSS_MINOR, "Personnel kidnapped[suffix]", KEPLER_LEDGER_COMMAND)
		if(KEPLER_TRIG_IA_OBJ)
			return adjust_stability(KEPLER_STAB_GAIN_MAJOR, "Internal Affairs objective completed[suffix]", KEPLER_LEDGER_COMMAND)
		if(KEPLER_TRIG_ANCHOR_ACTIVE)
			reality_anchor_active = TRUE
			return adjust_stability(KEPLER_STAB_GAIN_MAJOR, "Reality Anchor online[suffix]", KEPLER_LEDGER_PUBLIC, FALSE, "Reality Stabilization Field online.")
		if(KEPLER_TRIG_REFUGEE_INTEGRATED)
			return adjust_stability(KEPLER_STAB_GAIN_MINOR, "Refugee integrated[suffix]", KEPLER_LEDGER_PUBLIC)
		if(KEPLER_TRIG_MACHINERY_REPAIRED)
			return adjust_stability(KEPLER_STAB_GAIN_MAJOR, "Strategic machinery repaired[suffix]", KEPLER_LEDGER_PUBLIC)
		if(KEPLER_TRIG_CARAVAN_TRADED)
			return adjust_stability(KEPLER_STAB_GAIN_MODERATE, "Caravan trade completed[suffix]", KEPLER_LEDGER_PUBLIC)
		if(KEPLER_TRIG_ANTIAIR_DEFENDED)
			return adjust_stability(KEPLER_STAB_GAIN_MODERATE, "Anti-Air defended outpost[suffix]", KEPLER_LEDGER_PUBLIC)
	return stability

/datum/controller/subsystem/sociostatic/proc/record_non_romulus_death(victim_name = "outsider")
	if(!bleach_protocol_active)
		return stability
	if(stability >= KEPLER_STABILITY_HALF)
		return stability
	var/delta = min(KEPLER_BLEACH_KILL_RECOVERY, KEPLER_STABILITY_HALF - stability)
	return adjust_stability(delta, "Bleach Protocol purge: [victim_name]", KEPLER_LEDGER_ADMIN)

/datum/controller/subsystem/sociostatic/proc/trigger_nuclear_launch(actor_name = "unknown")
	total_war_active = TRUE
	bleach_protocol_active = FALSE
	bleach_end_time = 0
	recoverable_smuggling_debt = 0
	var/old_value = stability
	stability = KEPLER_STABILITY_MAX
	last_delta = stability - old_value
	last_band = KEPLER_BAND_HIGH
	update_all_displays()
	priority_announce("Nuclear retaliation strike launched by [actor_name]. Outpost position compromised; Total War authority engaged.", "MILNET STRATEGIC COMMAND")
	SEND_SIGNAL(src, COMSIG_KEPLER_STABILITY_CHANGED, old_value, stability, last_band, "nuclear_launch")
	return stability

/datum/controller/subsystem/sociostatic/proc/trigger_nuclear_strike(source_name = "hostile force")
	total_war_active = FALSE
	recoverable_smuggling_debt = 0
	var/old_value = stability
	stability = KEPLER_STABILITY_MIN
	last_delta = stability - old_value
	last_band = KEPLER_BAND_BLEACH
	activate_bleach_protocol()
	update_all_displays()
	SEND_SIGNAL(src, COMSIG_KEPLER_STABILITY_CHANGED, old_value, stability, last_band, "nuclear_strike:[source_name]")
	return stability

/datum/controller/subsystem/sociostatic/proc/declare_total_war(on = TRUE)
	total_war_active = !!on
	if(total_war_active && stability < KEPLER_STABILITY_TOTAL_WAR_FLOOR)
		adjust_stability(KEPLER_STABILITY_TOTAL_WAR_FLOOR - stability, "Total War declared", KEPLER_LEDGER_PUBLIC)
	else
		update_all_displays()
	return total_war_active

/datum/controller/subsystem/sociostatic/proc/activate_bleach_protocol()
	if(bleach_protocol_active)
		return
	bleach_protocol_active = TRUE
	bleach_end_time = world.time + KEPLER_BLEACH_VICTORY_DURATION
	priority_announce("SOCIOSTATIC IMBALANCE DETECTED. Series Inductor authorizes Bleach Protocol. Romulus Military: terminate designated antagonists. Solarian Peacekeepers: evacuate or shelter survivors. 5-minute protocol timer started.", "MILNET EMERGENCY BROADCAST")
	SEND_SIGNAL(src, COMSIG_KEPLER_BLEACH_PROTOCOL, TRUE, bleach_end_time)

/datum/controller/subsystem/sociostatic/proc/deactivate_bleach_protocol(reason = "Stability restored")
	if(!bleach_protocol_active)
		return
	bleach_protocol_active = FALSE
	bleach_end_time = 0
	priority_announce("Bleach Protocol rescinded: [reason]", "MILNET STRATEGIC COMMAND")
	SEND_SIGNAL(src, COMSIG_KEPLER_BLEACH_PROTOCOL, FALSE, 0)

/datum/controller/subsystem/sociostatic/proc/on_band_transition(old_band, new_band)
	var/msg
	switch(new_band)
		if(KEPLER_BAND_HIGH)
			msg = "MILNET: Sociostatic Stability at ABSOLUTE CONTROL ([stability]/1000). Outpost access nominal."
		if(KEPLER_BAND_CONTESTED)
			msg = "MILNET: Sociostatic Stability CONTESTED ([stability]/1000)."
		if(KEPLER_BAND_STRAINED)
			msg = "MILNET: Sociostatic Stability STRAINED ([stability]/1000). Expect elevated external pressure."
		if(KEPLER_BAND_LOW)
			msg = "MILNET ALERT: CRITICAL INSTABILITY ([stability]/1000). Outpost late-join locked; emergency economy and reinforcement protocols unlocked."
		if(KEPLER_BAND_BLEACH)
			msg = "MILNET CRITICAL: SOCIOSTATIC IMBALANCE DETECTED (0/1000)."
	if(msg)
		for(var/mob/M in GLOB.player_list)
			to_chat(M, "<span class='boldannounce'>[msg]</span>")

/datum/controller/subsystem/sociostatic/proc/set_manual_value(new_value, actor = "system")
	var/clamped = clamp(round(new_value), KEPLER_STABILITY_MIN, KEPLER_STABILITY_MAX)
	manual_adjustment = clamped - stability
	return adjust_stability(manual_adjustment, "Admin override by [actor]", KEPLER_LEDGER_ADMIN, FALSE, null, TRUE)

/datum/controller/subsystem/sociostatic/proc/update_all_displays()
	var/text = hud_status_text()
	for(var/atom/movable/screen/kepler_stability/W as anything in hud_widgets)
		if(QDELETED(W))
			hud_widgets -= W
			continue
		W.maptext = text
		W.name = "Sociostatic Stability: [get_band_name()] ([stability]/[KEPLER_STABILITY_MAX])"
	for(var/obj/machinery/status_display/kepler_stability/D as anything in wall_displays)
		if(QDELETED(D))
			wall_displays -= D
			continue
		D.refresh_display()

/datum/controller/subsystem/sociostatic/proc/export_status()
	var/list/mod_ids = list()
	if(director && islist(director.active_modifiers))
		for(var/datum/kepler_outpost_modifier/M in director.active_modifiers)
			if(M && M.id)
				mod_ids += M.id
	return list(
		"value" = stability,
		"max" = KEPLER_STABILITY_MAX,
		"band" = get_band_name(),
		"trend" = trend_symbol(),
		"total_war" = total_war_active ? 1 : 0,
		"bleach_protocol" = bleach_protocol_active ? 1 : 0,
		"reality_anchor_active" = reality_anchor_active ? 1 : 0,
		"outpost_spawns_allowed" = outpost_spawns_allowed() ? 1 : 0,
		"economy_multiplier" = economy_multiplier(),
		"equipment_price_multiplier" = equipment_price_multiplier(),
		"active_modifiers" = mod_ids,
		"threat_profile" = islist(last_threat_profile) ? last_threat_profile.Copy() : list(),
	)
