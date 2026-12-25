// Agent API integration for Kepler Station (KSCC13).
// Provides authenticated loopback world/Topic control (swift=1 supported) for
// discord-app.valzargaming.com, operator tools, and automated playtests.

/datum/agent_api/kepler
	var/config_path = "config/agent-control.txt"

/datum/agent_api/kepler/proc/load_config_file()
	if(!fexists(config_path))
		return FALSE
	var/raw = file2text(config_path)
	if(!istext(raw))
		return FALSE
	return configure(raw)

/datum/agent_api/kepler/status_extra(list/out)
	out["game"] = "kepler-station"
	out["map_name"] = SSmapping?.config?.map_name || "Loading..."
	out["round_id"] = GLOB.round_id
	out["gamestate"] = SSticker?.current_state
	out["mode"] = GLOB.master_mode
