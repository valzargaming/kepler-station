// Agent API integration for Kepler Station (KSCC13).
// Provides authenticated loopback world/Topic control (swift=1 supported) for
// discord-app.valzargaming.com, operator tools, and automated playtests.

#define KEPLER_AGENT_RATE_PLAY 480
#define KEPLER_AGENT_RATE_DEFAULT 30

/datum/agent_api/kepler
	var/config_path = "config/agent-control.txt"
	var/tmp/list/watches = null
	var/tmp/watch_seq = 0
	var/tmp/list/discord_profiles = null
	var/tmp/list/kepler_rate_window = null
	var/tmp/list/kepler_rate_count = null

/datum/agent_api/kepler/handle(list/input, addr)
	if(!enabled())
		return ..(input, addr)
	var/request_id = input["request_id"]
	if(!istext(request_id) || length(request_id) > 64)
		request_id = null
	var/is_swift = (input["swift"] && input["swift"] != "0") ? TRUE : FALSE
	var/datum/agent_identity/A = agents ? agents[input["agent"]] : null
	if(A && agent_token_matches(input["token"], A.token))
		LAZYINITLIST(kepler_rate_window)
		LAZYINITLIST(kepler_rate_count)
		var/now = world.timeofday
		var/prev = kepler_rate_window[A.name]
		if(isnull(prev) || now - prev >= 10 || now < prev)
			kepler_rate_window[A.name] = now
			kepler_rate_count[A.name] = 0
		var/limit = A.has_scope("discord_play") ? KEPLER_AGENT_RATE_PLAY : KEPLER_AGENT_RATE_DEFAULT
		kepler_rate_count[A.name] = (kepler_rate_count[A.name] || 0) + 1
		if(kepler_rate_count[A.name] > limit)
			swift = is_swift
			return error("rate_limited", null, request_id)
		// Reset core's 30 req/s bucket so 20 FPS Discord Activity streaming uses Kepler's limit.
		A.rate_window = now
		A.rate_count = 0
	return ..(input, addr)

/datum/agent_api/kepler/extra_scopes()
	return list("discord_watch", "discord_play")

/datum/agent_api/kepler/proc/load_config_file()
	var/path = config_path
	if(config && config.directory)
		path = "[config.directory]/agent-control.txt"
	if(!fexists(path))
		return FALSE
	var/raw = file2text(path)
	if(!istext(raw))
		return FALSE
	return configure(raw)

/datum/agent_api/kepler/away_mob(key)
	var/target = ckey(key)
	if(!target)
		return null
	if(SSticker && islist(SSticker.minds))
		for(var/datum/mind/mind as anything in SSticker.minds)
			if(mind && ckey(mind.key) == target && mind.current && !QDELETED(mind.current))
				return mind.current
	for(var/mob/M as anything in GLOB.mob_list)
		if(M && !QDELETED(M) && M.ckey == target)
			return M
	return null

/datum/agent_api/kepler/status_extra(list/out)
	out["game"] = "kepler-station"
	out["map_name"] = SSmapping?.config?.map_name || "Loading..."
	out["round_id"] = GLOB.round_id
	out["gamestate"] = SSticker?.current_state
	out["mode"] = GLOB.master_mode
	if(SSsociostatic)
		out["sociostatic_stability"] = SSsociostatic.export_status()
