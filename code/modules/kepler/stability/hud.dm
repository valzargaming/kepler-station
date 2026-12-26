// Visible Sociostatic Stability UI surfaces:
// 1. Always-visible player HUD widget (streamed to both DreamSeeker and Discord Activity).
// 2. Wall-mounted MILNET status display inside the bunker/battlecruiser.
// 3. Audited admin adjustment verb.

/atom/movable/screen/kepler_stability
	name = "Sociostatic Stability"
	screen_loc = "WEST+1,NORTH-1"
	layer = HUD_LAYER
	plane = HUD_PLANE
	maptext_width = 144
	maptext_height = 36
	maptext_x = 0
	maptext_y = -6
	mouse_opacity = MOUSE_OPACITY_OPAQUE

/atom/movable/screen/kepler_stability/Initialize()
	. = ..()
	if(SSsociostatic)
		SSsociostatic.hud_widgets += src
		maptext = SSsociostatic.hud_status_text()
		name = "Sociostatic Stability: [SSsociostatic.get_band_name()] ([SSsociostatic.stability]/[KEPLER_STABILITY_MAX])"

/atom/movable/screen/kepler_stability/Destroy()
	if(SSsociostatic)
		SSsociostatic.hud_widgets -= src
	return ..()

/atom/movable/screen/kepler_stability/Click()
	if(!usr || !SSsociostatic)
		return
	to_chat(usr, "<span class='notice'><b>Sociostatic Stability:</b> [SSsociostatic.stat_summary()] | Spawns: [SSsociostatic.outpost_spawns_allowed() ? "OPEN" : "LOCKED"] | Econ x[SSsociostatic.economy_multiplier()]</span>")

/obj/machinery/status_display/kepler_stability
	name = "MILNET sociostatic monitor"
	desc = "Displays Airstrip 13's live Sociostatic Stability rating and active emergency protocols."

/obj/machinery/status_display/kepler_stability/Initialize()
	. = ..()
	if(SSsociostatic)
		SSsociostatic.wall_displays += src
	refresh_display()

/obj/machinery/status_display/kepler_stability/Destroy()
	if(SSsociostatic)
		SSsociostatic.wall_displays -= src
	return ..()

/obj/machinery/status_display/kepler_stability/proc/refresh_display()
	if(!SSsociostatic)
		return
	var/band = SSsociostatic.get_band_name()
	set_message("STAB [SSsociostatic.stability]", copytext(band, 1, 14))
	update()

/obj/machinery/status_display/kepler_stability/examine(mob/user)
	. = ..()
	if(SSsociostatic)
		. += "<span class='notice'>MILNET Readout: [SSsociostatic.stat_summary()]</span>"
		. += "<span class='notice'>Outpost late-join: [SSsociostatic.outpost_spawns_allowed() ? "OPEN" : "LOCKED"] | Economy bonus: x[SSsociostatic.economy_multiplier()] | Gear cost: x[SSsociostatic.equipment_price_multiplier()]</span>"

/client/proc/cmd_admin_adjust_sociostatic()
	set category = "Admin.Events"
	set name = "Adjust Sociostatic Stability"
	set desc = "Manually set or adjust Airstrip 13's Sociostatic Stability (0-1000)."
	if(!check_rights(R_ADMIN) || !SSsociostatic)
		return
	var/new_val = input(usr, "Current: [SSsociostatic.stat_summary()]. Enter new stability (0-[KEPLER_STABILITY_MAX]):", "Sociostatic Stability", SSsociostatic.stability) as num|null
	if(isnull(new_val))
		return
	var/old_val = SSsociostatic.stability
	SSsociostatic.set_manual_value(new_val, key_name(usr))
	message_admins("<span class='adminnotice'>[key_name_admin(usr)] adjusted Sociostatic Stability from [old_val] to [SSsociostatic.stability] ([SSsociostatic.get_band_name()]).</span>")
	log_admin("[key_name(usr)] adjusted Sociostatic Stability from [old_val] to [SSsociostatic.stability].")
