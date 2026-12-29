// Host lifecycle and planned-stop countdown hooks for byond-server-manager (BSM).
// Uses core/core/modules/host/host_lifecycle.dm and host_countdown.dm.

/datum/host_lifecycle/kepler

/datum/host_lifecycle/kepler/status_extra(list/state)
	state["map_name"] = SSmapping?.config?.map_name || "Loading..."
	state["round_id"] = GLOB.round_id
	state["gamestate"] = SSticker?.current_state
	state["persistence_mode"] = FALSE
	// Never count with for(var/client/C) here: the host's own request is a client while it is
	// answered, so an empty world would never read as empty.
	state["clients"] = length(GLOB.clients)
	state["assets"] = kepler_asset_telemetry()

/datum/host_lifecycle/kepler/world_ready()
	return Master && Master.current_runlevel && Master.current_runlevel != RUNLEVEL_INIT

/datum/host_lifecycle/kepler/save_for_stop(operation)
	// Round-based outpost: no sparse persistent world save wired yet.
	return TRUE

/datum/host_lifecycle/kepler/stop_world(operation)
	Master?.Shutdown()
	shutdown_logging()
	shutdown()

/datum/host_countdown/kepler

/datum/host_countdown/kepler/say(kind, seconds, first = FALSE)
	if(first)
		to_chat(world, "<span class='boldannounce'>[headline(kind)] in [time_text(seconds)]. [detail(kind)]</span>")
	else
		to_chat(world, "<span class='boldannounce'>Server [noun(kind)] in [time_text(seconds)].</span>")

/datum/host_countdown/kepler/say_cancelled(kind)
	to_chat(world, "<span class='announce'>The planned server [noun(kind)] was called off.</span>")

/datum/launcher_presence/kepler

/datum/launcher_presence/kepler/display_region()
	var/datum/region_directory/RD = region_directory()
	if(RD?.enabled && istext(RD.name) && length(RD.name))
		return RD.name
	return "Airstrip 13"

/datum/launcher_presence/kepler/display_map()
	return SSmapping?.config?.map_name || ..()

/datum/launcher_presence/kepler/peer_where(poll_id)
	var/datum/region_directory/RD = region_directory()
	if(!RD?.enabled)
		return null
	return resolve_peer_where(poll_id, RD.region, RD.peers)
