// Agent API integration for Kepler Station (KSCC13).
// Provides authenticated loopback world/Topic control (swift=1 supported) for
// discord-app.valzargaming.com, operator tools, and automated playtests.

#define KEPLER_AGENT_RATE_PLAY 480
#define KEPLER_AGENT_RATE_DEFAULT 30

/datum/agent_api/kepler
	var/config_path = "config/agent-control.txt"
	var/tmp/list/watches = null
	var/tmp/list/discord_profiles = null

/datum/agent_api/kepler/New()
	..()
	if(discord_activity_instance && istype(discord_activity_instance, /datum/discord_activity/kepler))
		var/datum/discord_activity/kepler/DA = discord_activity_instance
		LAZYINITLIST(DA.watches)
		LAZYINITLIST(DA.discord_profiles)
		watches = DA.watches
		discord_profiles = DA.discord_profiles
	else
		LAZYINITLIST(watches)
		LAZYINITLIST(discord_profiles)

/datum/agent_api/kepler/rate_limit_for(datum/agent_identity/A)
	return (A && (A.has_scope("discord_play") || A.has_scope("observe"))) ? KEPLER_AGENT_RATE_PLAY : KEPLER_AGENT_RATE_DEFAULT

/datum/agent_api/kepler/extra_scopes()
	return list("discord_watch", "discord_play")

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
	out["assets"] = kepler_asset_telemetry()
	if(SSsociostatic)
		out["sociostatic_stability"] = SSsociostatic.export_status()
