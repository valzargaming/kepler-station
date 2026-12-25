// Discord Activity (discord-app.valzargaming.com) agent actions for Kepler Station.
// Implements discord_watch and discord_play over civ13-core's agent_api.dm (swift=1),
// authenticating every frame via verified Discord -> BYOND ckey linkage.

#define KEPLER_WATCH_RADIUS 7
#define KEPLER_WATCH_PART 24000
#define KEPLER_WATCH_RATE 200
#define KEPLER_WATCH_IDLE 300

/datum/kepler_discord_watch
	var/id = 0
	var/discord_id = null
	var/ckey = null
	var/mob/target = null
	var/playing = FALSE
	var/last_seen = 0
	var/frame_seq = 0
	var/last_text = null
	var/list/icon_index = list()
	var/list/appearance_index = list()

/datum/agent_action/discord_watch
	name = "discord_watch"
	scope = "discord_watch"
	reads_only = TRUE

/datum/agent_action/discord_watch/perform(datum/agent_api/api, datum/agent_identity/A, list/req)
	var/datum/agent_api/kepler/KAPI = api
	if(!istype(KAPI))
		agent_fail("unsupported", "kepler agent api required")
	var/discord_id = req["discord"]
	if(!istext(discord_id) || !length(discord_id))
		agent_fail("bad_args", "discord user id is required")
	var/linked_ckey = KAPI.resolve_discord_ckey(discord_id)
	if(!linked_ckey)
		agent_fail("not_found", "No verified BYOND key linked to this Discord account.")
	var/mob/M = KAPI.find_player_mob(linked_ckey)
	if(!M)
		agent_fail("absent", "No active character or lobby session found.")

	var/watch_id = text2num("[req["watch"]]")
	var/part = max(1, round(text2num("[req["part"]]") || 1))
	var/datum/kepler_discord_watch/W = KAPI.get_or_create_watch(discord_id, linked_ckey, M, watch_id)
	if(part > 1 && W.last_text)
		var/total_parts = max(1, round((length(W.last_text) + KEPLER_WATCH_PART - 1) / KEPLER_WATCH_PART))
		if(part > total_parts)
			agent_fail("watch_gone", "frame part out of range")
		var/start = (part - 1) * KEPLER_WATCH_PART + 1
		return list(
			"watch" = W.id,
			"frame" = W.frame_seq,
			"part" = part,
			"parts" = total_parts,
			"text" = copytext(W.last_text, start, start + KEPLER_WATCH_PART),
			"rate" = KEPLER_WATCH_RATE,
		)

	var/list/frame = KAPI.build_watch_frame(W)
	var/encoded = json_encode(frame)
	W.last_text = encoded
	W.frame_seq++
	W.last_seen = world.time
	var/parts = max(1, round((length(encoded) + KEPLER_WATCH_PART - 1) / KEPLER_WATCH_PART))
	return list(
		"watch" = W.id,
		"frame" = W.frame_seq,
		"part" = 1,
		"parts" = parts,
		"text" = copytext(encoded, 1, KEPLER_WATCH_PART + 1),
		"rate" = KEPLER_WATCH_RATE,
	)

/datum/agent_action/discord_play
	name = "discord_play"
	scope = "discord_play"
	reads_only = FALSE

/datum/agent_action/discord_play/perform(datum/agent_api/api, datum/agent_identity/A, list/req)
	var/datum/agent_api/kepler/KAPI = api
	if(!istype(KAPI))
		agent_fail("unsupported", "kepler agent api required")
	var/discord_id = req["discord"]
	var/watch_id = text2num("[req["watch"]]")
	var/op = req["op"]
	var/datum/kepler_discord_watch/W = KAPI.get_watch(discord_id, watch_id)
	if(!W || QDELETED(W.target))
		agent_fail("watch_gone", "Watch session ended.")
	if(W.target.client)
		W.playing = FALSE
		agent_fail("refused", "You are currently connected in DreamSeeker with this character.")
	W.last_seen = world.time
	switch(op)
		if("start")
			W.playing = TRUE
			return list("ok" = TRUE, "playing" = TRUE)
		if("stop")
			W.playing = FALSE
			return list("ok" = TRUE, "playing" = FALSE)
		if("commands")
			return list("commands" = list("say", "emote", "look", "status"))
		if("menu")
			return list("items" = list("Examine", "Status"))
		if("input")
			var/list/inputs = req["inputs"]
			if(!islist(inputs) || !inputs.len || inputs.len > 12)
				agent_fail("bad_args", "inputs must be 1 to 12 items")
			var/applied = 0
			for(var/list/row in inputs)
				if(!islist(row))
					continue
				if(KAPI.apply_play_input(W, row))
					applied++
			return list("ok" = TRUE, "applied" = applied)
	agent_fail("unknown_action", "Unsupported discord_play op.")

/datum/agent_api/kepler/proc/resolve_discord_ckey(discord_id)
	if(discord_link_instance && islist(discord_link_instance.links))
		for(var/account in discord_link_instance.links)
			if(discord_link_instance.links[account] == discord_id)
				return ckey(account)
	// Optional local test/dev mapping file (untracked).
	var/path = "config/discord_links.txt"
	if(fexists(path))
		var/raw = file2text(path)
		if(istext(raw))
			for(var/line in splittext(raw, "\n"))
				var/clean = trim(replacetext(line, ascii2text(13), ""))
				if(!length(clean) || copytext(clean, 1, 2) == "#")
					continue
				var/list/parts = splittext(clean, " ")
				if(parts.len >= 2 && parts[1] == discord_id)
					return ckey(parts[2])
	return null

/datum/agent_api/kepler/proc/find_player_mob(target_ckey)
	for(var/client/C in GLOB.clients)
		if(C.ckey == target_ckey && C.mob)
			return C.mob
	for(var/mob/M in GLOB.player_list)
		if(M.ckey == target_ckey)
			return M
	return null

/datum/agent_api/kepler/proc/get_or_create_watch(discord_id, linked_ckey, mob/M, requested_id)
	LAZYINITLIST(watches)
	var/datum/kepler_discord_watch/W = watches[discord_id]
	if(!W || (requested_id && W.id != requested_id) || W.ckey != linked_ckey || QDELETED(W.target))
		W = new
		W.id = ++watch_seq
		W.discord_id = discord_id
		W.ckey = linked_ckey
		W.target = M
		watches[discord_id] = W
	else
		W.target = M
	return W

/datum/agent_api/kepler/proc/get_watch(discord_id, requested_id)
	if(!watches || !istext(discord_id))
		return null
	var/datum/kepler_discord_watch/W = watches[discord_id]
	if(!W || (requested_id && W.id != requested_id))
		return null
	return W

/datum/agent_api/kepler/proc/build_watch_frame(datum/kepler_discord_watch/W)
	var/mob/M = W.target
	var/turf/center = get_turf(M)
	var/list/icons = list()
	var/list/appearances = list()
	var/list/cells = list()
	var/list/screen_out = list()
	var/icon_map = list()
	var/app_map = list()

	if(center)
		for(var/turf/T in block(
			locate(max(1, center.x - KEPLER_WATCH_RADIUS), max(1, center.y - KEPLER_WATCH_RADIUS), center.z),
			locate(min(world.maxx, center.x + KEPLER_WATCH_RADIUS), min(world.maxy, center.y + KEPLER_WATCH_RADIUS), center.z)
		))
			var/t_app = _watch_register_appearance(T, icons, appearances, icon_map, app_map)
			var/list/items = list()
			for(var/atom/movable/AM in T.contents)
				if(AM.invisibility > M.see_invisible)
					continue
				var/a_id = _watch_register_appearance(AM, icons, appearances, icon_map, app_map)
				items += list(a_id, AM.step_x || 0, AM.step_y || 0, 0, 0)
			cells += list(list(T.x, T.y, 1, t_app, items))

	if(M.hud_used)
		for(var/atom/movable/screen/S in M.hud_used.static_inventory)
			var/s_app = _watch_register_appearance(S, icons, appearances, icon_map, app_map)
			screen_out += list(list("appearance" = s_app, "screen_loc" = S.screen_loc, "name" = S.name))

	return list(
		"region" = list(center ? center.z : 1, max(1, (center ? center.x : 1) - KEPLER_WATCH_RADIUS), max(1, (center ? center.y : 1) - KEPLER_WATCH_RADIUS), KEPLER_WATCH_RADIUS * 2 + 1),
		"center" = list(center ? center.x : 1, center ? center.y : 1),
		"name" = M.name,
		"reset" = 1,
		"playing" = W.playing ? 1 : 0,
		"icons" = icons,
		"appearances" = appearances,
		"cells" = cells,
		"gone" = list(),
		"screen" = screen_out,
		"plane_masters" = list(),
		"play" = list(
			"stat" = SSsociostatic ? list("Sociostatic Stability: [SSsociostatic.stat_summary()]") : list(),
			"lines" = list(),
			"asks" = list(),
			"pages" = list(),
		),
	)

/datum/agent_api/kepler/proc/_watch_register_appearance(atom/A, list/icons, list/appearances, list/icon_map, list/app_map)
	var/src_path = A.icon ? "[A.icon]" : ""
	var/icon_id = 0
	if(src_path)
		if(src_path in icon_map)
			icon_id = icon_map[src_path]
		else
			icons += list(list("source" = src_path))
			icon_id = icons.len
			icon_map[src_path] = icon_id
	var/key = "[icon_id]|[A.icon_state]|[A.dir]|[A.layer]|[A.plane]|[A.color]"
	if(key in app_map)
		return app_map[key]
	appearances += list(list(
		"icon" = icon_id,
		"icon_state" = A.icon_state || "",
		"dir" = A.dir || SOUTH,
		"layer" = A.layer,
		"plane" = A.plane,
		"color" = A.color,
	))
	var/app_id = appearances.len
	app_map[key] = app_id
	return app_id

/datum/agent_api/kepler/proc/apply_play_input(datum/kepler_discord_watch/W, list/row)
	var/mob/M = W.target
	var/verb_do = row["do"]
	switch(verb_do)
		if("walk")
			var/d = text2num("[row["dir"]]")
			if(d in list(NORTH, SOUTH, EAST, WEST, NORTHEAST, NORTHWEST, SOUTHEAST, SOUTHWEST))
				step(M, d)
				return TRUE
		if("say")
			var/msg = trim("[row["text"]]")
			if(length(msg))
				M.say(copytext(msg, 1, 256))
				return TRUE
		if("emote")
			var/msg = trim("[row["text"]]")
			if(length(msg))
				M.emote("me", 1, copytext(msg, 1, 256))
				return TRUE
	return FALSE

#undef KEPLER_WATCH_RADIUS
#undef KEPLER_WATCH_PART
#undef KEPLER_WATCH_RATE
#undef KEPLER_WATCH_IDLE
