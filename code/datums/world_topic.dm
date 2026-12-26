// SETUP

/proc/TopicHandlers()
	. = list()
	var/list/all_handlers = subtypesof(/datum/world_topic)
	for(var/I in all_handlers)
		var/datum/world_topic/WT = I
		var/keyword = initial(WT.keyword)
		if(!keyword)
			warning("[WT] has no keyword! Ignoring...")
			continue
		var/existing_path = .[keyword]
		if(existing_path)
			warning("[existing_path] and [WT] have the same keyword! Ignoring [WT]...")
		else if(keyword == "key")
			warning("[WT] has keyword 'key'! Ignoring...")
		else
			.[keyword] = WT

// DATUM

/datum/world_topic
	var/keyword
	var/log = TRUE
	var/private = FALSE
	var/key_valid
	var/require_comms_key = FALSE

/datum/world_topic/proc/TryRun(list/input, addr = null)
	if(private)
		return Run(input, addr)
	var/comms_key = config ? CONFIG_GET(string/comms_key) : null
	key_valid = istext(comms_key) && length(comms_key) && (comms_key == input["key"])
	input -= "key"
	if(require_comms_key && !key_valid)
		. = "Bad Key"
		if (input["format"] == "json")
			. = list("error" = .)
	else
		. = Run(input, addr)
	if (input["format"] == "json")
		. = json_encode(.)
	else if(islist(.))
		. = list2params(.)

/datum/world_topic/proc/Run(list/input, addr = null)
	CRASH("Run() not implemented for [type]!")

// TOPICS

/datum/world_topic/ping
	keyword = "ping"
	log = FALSE

/datum/world_topic/ping/Run(list/input)
	. = 0
	for (var/client/C in GLOB.clients)
		++.

/datum/world_topic/playing
	keyword = "playing"
	log = FALSE

/datum/world_topic/playing/Run(list/input)
	return GLOB.player_list.len

/datum/world_topic/pr_announce
	keyword = "announce"
	require_comms_key = TRUE
	var/static/list/PRcounts = list()	//PR id -> number of times announced this round

/datum/world_topic/pr_announce/Run(list/input)
	var/list/payload = safe_json_decode(input["payload"])
	if(!islist(payload) || !islist(payload["pull_request"]))
		return
	var/id = "[payload["pull_request"]["id"]]"
	if(!PRcounts[id])
		PRcounts[id] = 1
	else
		++PRcounts[id]
		if(PRcounts[id] > PR_ANNOUNCEMENTS_PER_ROUND)
			return

	var/final_composed = "<span class='announce'>PR: [input[keyword]]</span>"
	for(var/client/C in GLOB.clients)
		C.AnnouncePR(final_composed)

/datum/world_topic/ahelp_relay
	keyword = "Ahelp"
	require_comms_key = TRUE

/datum/world_topic/ahelp_relay/Run(list/input)
	relay_msg_admins("<span class='adminnotice'><b><font color=red>HELP: </font> [input["source"]] [input["message_sender"]]: [input["message"]]</b></span>")

/datum/world_topic/comms_console
	keyword = "Comms_Console"
	require_comms_key = TRUE

/datum/world_topic/comms_console/Run(list/input)
	// Reject comms messages from other servers that are not on our configured network,
	// if this has been configured. (See CROSS_COMMS_NETWORK in comms.txt)
	var/configured_network = CONFIG_GET(string/cross_comms_network)
	if (configured_network && configured_network != input["network"])
		return

	minor_announce(input["message"], "Incoming message from [input["message_sender"]]")
	for(var/obj/machinery/computer/communications/CM in GLOB.machines)
		CM.override_cooldown()

/datum/world_topic/news_report
	keyword = "News_Report"
	require_comms_key = TRUE

/datum/world_topic/news_report/Run(list/input)
	minor_announce(input["message"], "Breaking Update From [input["message_sender"]]")

/datum/world_topic/adminmsg
	keyword = "adminmsg"
	require_comms_key = TRUE

/datum/world_topic/adminmsg/Run(list/input)
	return TgsPm(input[keyword], input["msg"], input["sender"])

/datum/world_topic/namecheck
	keyword = "namecheck"
	require_comms_key = TRUE

/datum/world_topic/namecheck/Run(list/input)
	//Oh this is a hack, someone refactor the functionality out of the chat command PLS
	var/datum/tgs_chat_command/namecheck/NC = new
	var/datum/tgs_chat_user/user = new
	user.friendly_name = input["sender"]
	user.mention = user.friendly_name
	return NC.Run(user, input["namecheck"])

/datum/world_topic/adminwho
	keyword = "adminwho"
	require_comms_key = TRUE

/datum/world_topic/adminwho/Run(list/input)
	return tgsadminwho()

/datum/world_topic/status
	keyword = "status"

/datum/world_topic/status/Run(list/input)
	. = list()
	.["version"] = GLOB.game_version
	.["mode"] = GLOB.master_mode
	.["respawn"] = config ? !CONFIG_GET(flag/norespawn) : FALSE
	.["enter"] = GLOB.enter_allowed
	.["vote"] = config ? CONFIG_GET(flag/allow_vote_mode) : FALSE
	.["ai"] = config ? CONFIG_GET(flag/allow_ai) : FALSE
	.["host"] = world.host ? world.host : null
	.["round_id"] = GLOB.round_id
	.["players"] = GLOB.clients.len
	.["revision"] = GLOB.revdata?.commit
	.["revision_date"] = GLOB.revdata?.date
	.["hub"] = GLOB.hub_visibility


	var/list/adm = get_admin_counts()
	var/list/presentmins = adm["present"]
	var/list/afkmins = adm["afk"]
	.["admins"] = presentmins.len + afkmins.len //equivalent to the info gotten from adminwho
	.["gamestate"] = SSticker?.current_state

	.["map_name"] = SSmapping?.config?.map_name || "Loading..."

	if(key_valid)
		.["active_players"] = get_active_player_count()
		if(SSticker?.HasRoundStarted() && SSticker.mode)
			.["real_mode"] = SSticker.mode.name
			// Key-authed callers may know the truth behind the "secret"

	.["security_level"] = get_security_level()
	.["round_duration"] = SSticker ? round((world.time-SSticker.round_start_time)/10) : 0
	// Amount of world's ticks in seconds, useful for calculating round duration

	// BSM (byond-server-manager) ByondStatus.cs compatible fields
	.["map_gamemode"] = GLOB.master_mode
	.["game_id"] = GLOB.round_id
	.["round_duration_in_ticks"] = SSticker ? max(0, world.time - SSticker.round_start_time) : 0
	.["launcher_presence"] = 1
	if(SSsociostatic)
		.["sociostatic_stability"] = SSsociostatic.stability
		.["sociostatic_band"] = SSsociostatic.get_band_name()
		.["bleach_protocol"] = SSsociostatic.bleach_protocol_active ? 1 : 0
		.["map_age"] = "[SSsociostatic.get_band_name()] ([SSsociostatic.stability]/[KEPLER_STABILITY_MAX])"

	//Time dilation stats.
	.["time_dilation_current"] = SStime_track?.time_dilation_current || 0
	.["time_dilation_avg"] = SStime_track?.time_dilation_avg || 0
	.["time_dilation_avg_slow"] = SStime_track?.time_dilation_avg_slow || 0
	.["time_dilation_avg_fast"] = SStime_track?.time_dilation_avg_fast

	//pop cap stats
	.["soft_popcap"] = config ? (CONFIG_GET(number/soft_popcap) || 0) : 0
	.["hard_popcap"] = config ? (CONFIG_GET(number/hard_popcap) || 0) : 0
	.["extreme_popcap"] = config ? (CONFIG_GET(number/extreme_popcap) || 0) : 0
	.["popcap"] = config ? max(CONFIG_GET(number/soft_popcap), CONFIG_GET(number/hard_popcap), CONFIG_GET(number/extreme_popcap)) : 0
	.["bunkered"] = config ? (CONFIG_GET(flag/panic_bunker) || FALSE) : FALSE
	.["interviews"] = config ? (CONFIG_GET(flag/panic_bunker_interview) || FALSE) : FALSE
	if(SSshuttle?.emergency)
		.["shuttle_mode"] = SSshuttle.emergency.mode
		// Shuttle status, see /__DEFINES/stat.dm
		.["shuttle_timer"] = SSshuttle.emergency.timeLeft()
		// Shuttle timer, in seconds
		
/datum/world_topic/whois
	keyword = "whoIs"
	require_comms_key = TRUE

/datum/world_topic/whois/Run(list/input)
	var/list/players = list()
	for(var/client/C in GLOB.clients)
		players += C.ckey
	return list("players" = players)

/datum/world_topic/getadmins
	keyword = "getAdmins"
	require_comms_key = TRUE

/datum/world_topic/getadmins/Run(list/input)
	var/list/admins = list()
	var/list/adm = get_admin_counts()
	for(var/client/C in adm["present"])
		admins += C.ckey
	for(var/client/C in adm["afk"])
		admins += C.ckey
	return list("admins" = admins)

