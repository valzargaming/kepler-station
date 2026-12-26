// Discord Activity (discord-app.valzargaming.com) full 1:1 watch & play bridge for Kepler Station.
// Matches Civ13's agent_discord_watch.dm, agent_discord_play.dm, and agent_discord_sound.dm wire
// contracts (delta frames, O(1) appearance cache, continuous glide walking, clientless HUD &
// storage, real Click/DblClick/MouseDrop, hotkeys, menus, verbs, sounds, prompts, and TGUI).

#define KEPLER_WATCH_RADIUS 7
#define KEPLER_WATCH_PART 24000
#define KEPLER_WATCH_MAX_BYTES 4000000
#define KEPLER_WATCH_MAX_ICONS 400
#define KEPLER_WATCH_MAX_APPEARANCES 6000
#define KEPLER_WATCH_MAX_THINGS 20000
#define KEPLER_WATCH_RECENT 6
#define KEPLER_WATCH_RATE 400
#define KEPLER_WATCH_RATE_BUSY 200
#define KEPLER_WATCH_IDLE 300
#define KEPLER_WATCH_WHOLE 1.2
#define KEPLER_PLAY_HOLD 12
#define KEPLER_PLAY_LINES 120
#define KEPLER_PLAY_LINE_LEN 4096
#define KEPLER_PLAY_SOUNDS 24
#define KEPLER_PLAY_SOUND_AGE 15
#define KEPLER_PLAY_MENU 40
#define KEPLER_PLAY_ANSWER 1200
#define KEPLER_DISCORD_SETUP_WINDOW "kepler_discord_setup"

GLOBAL_LIST_INIT(kepler_discord_blocked_planes, list(
	BLACKNESS_PLANE,
	EMISSIVE_BLOCKER_PLANE,
	EMISSIVE_PLANE,
	EMISSIVE_UNBLOCKABLE_PLANE,
	LIGHTING_PLANE,
	O_LIGHTING_VISUAL_PLANE,
	BYOND_LIGHTING_PLANE,
))

/mob/living
	var/discord_owner_id = null

/datum/kepler_discord_watch
	var/id = 0
	var/discord_id = null
	var/ckey = null
	var/datum/weakref/target_ref = null
	var/playing = FALSE
	var/last_seen = 0
	var/frame_seq = 0
	var/last_text = null
	var/ended = null

	// Persistent delta caches (reset only on new watch or cap overflow)
	var/list/icons = null
	var/list/icon_map = null
	var/runtime_icons = 0
	var/list/appearances = null
	var/list/app_by_appearance = null
	var/list/app_by_key = null
	var/sent_icons = 0
	var/sent_appearances = 0

	// Tile / HUD / name delta tracking
	var/list/cells = null
	var/whole = TRUE
	var/next_whole = 0
	var/turf/stood = null
	var/saw = 0
	var/list/mob_tiles = null
	var/last_head = null
	var/last_screen = null
	var/list/hud_things = null
	var/list/names_told = null
	var/list/new_names = null
	var/list/turf_names_told = null
	var/list/new_turf_names = null
	var/names_z = 0
	var/busy = FALSE

	// Thing registry with expiration
	var/list/thing_refs = null
	var/list/atom_to_id = null
	var/list/shown_at = null

	// Incremental play news
	var/serial = 0
	var/told = 0
	var/told_state = null
	var/list/lines = null // list(list(serial, html), ...)
	var/list/heard = null // list(list(serial, world.time, sound_row), ...)
	var/list/loops = null // "channel" -> list(file, volume)
	var/area/last_area = null
	var/next_ambience = 0
	var/list/asks = null // "serial" -> ask dict
	var/list/answers = null // "serial" -> list(value)
	var/list/open_uis = null // window_id -> /datum/tgui
	var/list/pages = null // window_id -> list(serial, title, width, height, html, data, data_serial, owner_ref)
	var/datum/kepler_discord_setup_window/setup_window = null

	// Continuous smooth walk & cooldowns
	var/walk_dir = 0
	var/walk_until = 0
	var/walking = FALSE
	var/next_move = 0
	var/last_walk_delay = 0
	var/next_speech = 0

/datum/kepler_discord_watch/New()
	..()
	start_over()

/datum/kepler_discord_watch/proc/start_over()
	icons = list()
	icon_map = list()
	runtime_icons = 0
	appearances = list()
	app_by_appearance = list()
	app_by_key = list()
	sent_icons = 0
	sent_appearances = 0

	cells = list()
	whole = TRUE
	next_whole = 0
	stood = null
	saw = 0
	mob_tiles = list()
	last_head = null
	last_screen = null
	hud_things = list()
	names_told = list()
	new_names = list()
	turf_names_told = list()
	new_turf_names = list()
	names_z = 0
	busy = FALSE

	thing_refs = list()
	atom_to_id = list()
	shown_at = list()

	told = 0
	told_state = null
	// Keep existing buffered lines/loops/open_uis/pages so a cache rollover doesn't drop state.
	LAZYINITLIST(lines)
	LAZYINITLIST(heard)
	LAZYINITLIST(loops)
	LAZYINITLIST(asks)
	LAZYINITLIST(answers)
	LAZYINITLIST(pages)

/datum/kepler_discord_watch/proc/target_mob()
	return target_ref ? target_ref.resolve() : null

/datum/kepler_discord_watch/proc/register_thing(atom/A)
	if(!A)
		return 0
	var/r = REF(A)
	var/tid = atom_to_id[r]
	if(tid)
		if(tid <= shown_at.len)
			shown_at[tid] = frame_seq
		return tid
	thing_refs += r
	shown_at += frame_seq
	tid = thing_refs.len
	atom_to_id[r] = tid
	return tid

/datum/kepler_discord_watch/proc/menu_id(atom/A)
	. = register_thing(A)
	if(. && . <= shown_at.len)
		shown_at[.] = frame_seq + 1200

/datum/kepler_discord_watch/proc/resolve_thing(tid)
	if(!isnum(tid) || tid != round(tid) || tid < 1 || tid > thing_refs.len)
		return null
	if(shown_at[tid] < frame_seq - KEPLER_WATCH_RECENT)
		return null
	var/atom/A = locate(thing_refs[tid])
	return (isatom(A) && !QDELETED(A)) ? A : null

/datum/kepler_discord_watch/proc/push_line(html)
	if(!istext(html))
		html = "[html]"
	if(!length(trim(html)))
		return
	if(length(html) > KEPLER_PLAY_LINE_LEN)
		html = copytext_char(html, 1, KEPLER_PLAY_LINE_LEN)
	lines += list(list(++serial, html))
	if(lines.len > KEPLER_PLAY_LINES)
		lines.Cut(1, 2)

/datum/kepler_discord_watch/proc/hear_file(sound/S)
	if(!S)
		return
	var/file = "[S.file]"
	if(!length(file))
		return
	var/pitch = !S.frequency ? 1 : (S.frequency > 100 ? round(S.frequency / 44100, 0.01) : round(S.frequency, 0.01))
	if(S.repeat)
		hear_loop(S.channel || 1, file, round(S.volume))
		return
	var/near = (S.x || S.z) ? max(1, round(S.falloff || SOUND_RANGE)) : 0
	heard += list(list(++serial, world.time, list(file, round(S.volume), S.x, S.z, near, pitch)))
	if(heard.len > KEPLER_PLAY_SOUNDS)
		heard.Cut(1, 2)

/datum/kepler_discord_watch/proc/hear_loop(channel, file, volume)
	if(file && volume > 0)
		loops["[channel]"] = list("[file]", volume)
	else
		loops -= "[channel]"

/datum/kepler_discord_watch/proc/hear_area(area/A)
	if(!A)
		last_area = null
		hear_loop(CHANNEL_BUZZ, null, 0)
		return
	last_area = A
	hear_loop(CHANNEL_BUZZ, 'sound/ambience/shipambience.ogg', 25)
	if(!next_ambience)
		next_ambience = world.time + rand(A.min_ambience_cooldown || 30 SECONDS, A.max_ambience_cooldown || 90 SECONDS)

/datum/kepler_discord_watch/proc/sounds_since(since_serial)
	. = list()
	for(var/list/row in heard)
		if(row[1] > since_serial && world.time - row[2] <= KEPLER_PLAY_SOUND_AGE)
			. += list(row[3])

/datum/kepler_discord_watch/proc/answer_prompt(message, title, default_val, kind, list/choices, can_cancel)
	var/mob/M = target_mob()
	if(!playing || !M || QDELETED(M) || (kind == "anything" && !length(choices)))
		return null
	var/key = "[++serial]"
	var/list/ask = list("title" = "[title]", "text" = "[message]", "kind" = kind, "cancel" = can_cancel ? 1 : 0)
	if(kind == "anything")
		var/list/names = list()
		for(var/choice in choices)
			names += "[choice]"
		ask["choices"] = names
		ask["default"] = isnull(default_val) ? null : "[default_val]"
	else if(!isnull(default_val))
		ask["default"] = default_val
	asks[key] = ask
	var/until = world.time + KEPLER_PLAY_ANSWER
	while(asks[key] && !answers[key] && world.time < until && playing && target_mob() == M && !QDELETED(M))
		sleep(1)
	asks -= key
	var/list/said = answers[key]
	answers -= key
	if(!said)
		return null
	var/answer = said[1]
	if(isnull(answer))
		return null
	switch(kind)
		if("num")
			return isnum(answer) ? answer : text2num("[answer]")
		if("color")
			var/static/regex/hex = regex(@"^#[0-9a-fA-F]{6}$")
			return hex.Find("[answer]") ? answer : null
		if("anything")
			return (isnum(answer) && answer >= 1 && answer <= choices.len && answer == round(answer)) ? choices[answer] : null
	return copytext_char("[answer]", 1, kind == "message" ? 4000 : 400)

/datum/kepler_discord_watch/proc/submit_answer(key, value)
	key = "[key]"
	if(asks[key] && !answers[key])
		answers[key] = list(value)
		return TRUE
	return FALSE

// --- Agent Actions ------------------------------------------------------------

/datum/agent_action/discord_watch
	name = "discord_watch"
	scope = "discord_watch"
	reads_only = TRUE

/datum/agent_action/discord_watch/perform(datum/agent_api/api, datum/agent_identity/A, list/req)
	var/datum/agent_api/kepler/KAPI = api
	if(!istype(KAPI))
		agent_fail("unsupported", "kepler agent api required")
	KAPI.reap_idle_watches()

	var/discord_id = req["discord"]
	if(!istext(discord_id) || !length(discord_id))
		agent_fail("bad_args", "discord user id is required")

	var/want_new = req["new"] ? TRUE : FALSE
	var/linked_ckey = KAPI.resolve_discord_ckey(discord_id)
	var/mob/M = linked_ckey ? KAPI.find_player_mob(linked_ckey) : null
	if(!M)
		M = KAPI.find_discord_owned_mob(discord_id)
	if(!M && (want_new || !linked_ckey))
		if(!KAPI.discord_play_enabled())
			agent_fail("closed", "Discord-only play is currently disabled on this server.")
		var/spawn_ckey = linked_ckey || "d_[copytext(discord_id, 1, 24)]"
		M = KAPI.spawn_discord_character(discord_id, spawn_ckey)
		if(!M)
			agent_fail("absent", "Could not allocate an Airstrip 13 spawn point right now.")
		linked_ckey = spawn_ckey
	if(!M)
		agent_fail("absent", "No active character found. Use New character to deploy to Airstrip 13.")
	if(!linked_ckey)
		linked_ckey = M.ckey || "d_[copytext(discord_id, 1, 24)]"

	var/has_watch = !isnull(req["watch"])
	var/watch_id = has_watch ? text2num("[req["watch"]]") : 0
	var/part = max(1, round(text2num("[req["part"]]") || 1))
	var/datum/kepler_discord_watch/W
	if(has_watch)
		W = KAPI.get_watch(discord_id, watch_id)
		var/mob/cur = W?.target_mob()
		if(!W || !cur || QDELETED(cur) || cur != M)
			agent_fail("watch_gone", "That watch has ended.")
	else
		W = KAPI.get_or_create_watch(discord_id, linked_ckey, M, 0, want_new)
	W.last_seen = world.time
	var/rate = world.cpu > 80 ? KEPLER_WATCH_RATE_BUSY : KEPLER_WATCH_RATE
	if(part > 1)
		var/req_frame = text2num("[req["frame"]]")
		if(!W.last_text || (req_frame && req_frame != W.frame_seq))
			agent_fail("watch_gone", "frame changed or expired")
		var/total_parts = max(1, -round(-length_char(W.last_text) / KEPLER_WATCH_PART))
		if(part > total_parts)
			agent_fail("watch_gone", "frame part out of range")
		var/start = (part - 1) * KEPLER_WATCH_PART + 1
		var/chunk = copytext_char(W.last_text, start, start + KEPLER_WATCH_PART)
		if(part == total_parts)
			W.last_text = null
		return list(
			"watch" = W.id,
			"frame" = W.frame_seq,
			"part" = part,
			"parts" = total_parts,
			"text" = chunk,
			"rate" = rate,
		)

	W.frame_seq++
	var/encoded = KAPI.build_watch_frame(W)
	if(!encoded)
		return list("watch" = W.id, "same" = TRUE, "rate" = rate)
	if(length(encoded) > KEPLER_WATCH_MAX_BYTES)
		W.start_over()
		agent_fail("too_large", "That view is too large to send.")
	var/parts = max(1, -round(-length_char(encoded) / KEPLER_WATCH_PART))
	var/first_chunk = copytext_char(encoded, 1, KEPLER_WATCH_PART + 1)
	W.last_text = (parts > 1) ? encoded : null
	return list(
		"watch" = W.id,
		"frame" = W.frame_seq,
		"part" = 1,
		"parts" = parts,
		"text" = first_chunk,
		"rate" = rate,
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
	if(!istext(discord_id) || !length(discord_id) || !watch_id)
		agent_fail("watch_gone", "Watch session ended.")
	var/datum/kepler_discord_watch/W = KAPI.get_watch(discord_id, watch_id)
	var/mob/M = W?.target_mob()
	if(!W || !M || QDELETED(M))
		agent_fail("watch_gone", "Watch session ended.")
	if(M.client)
		W.playing = FALSE
		W.walk_dir = 0
		agent_fail("refused", "You are currently connected in DreamSeeker with this character.")
	var/linked_ckey = KAPI.resolve_discord_ckey(discord_id)
	if(linked_ckey && W.ckey != linked_ckey)
		agent_fail("refused", "Discord account linkage changed.")
	W.last_seen = world.time

	switch(op)
		if("start")
			W.playing = TRUE
			W.ended = null
			W.told = 0
			W.busy = TRUE
			W.last_screen = null
			KAPI.ensure_discord_hud(M)
			W.hear_area(get_area(M))
			W.push_line("<span class='notice'><b>KSCC13 Discord Link active.</b> Welcome to Airstrip 13, [M.real_name].</span>")
			return list("ok" = TRUE, "playing" = 1)
		if("stop")
			W.playing = FALSE
			W.walk_dir = 0
			W.loops = list()
			W.last_area = null
			if(M.active_storage)
				M.active_storage.hide_from(M)
			KAPI.close_all_watch_uis(W)
			W.last_screen = null
			W.busy = TRUE
			return list("ok" = TRUE, "playing" = 0)
		if("setup")
			if(("origin" in req) || ("background" in req) || ("faction" in req))
				var/list/upd = KAPI.update_discord_profile(discord_id, W.ckey, req)
				if(!upd["ok"])
					var/err_kind = (upd["error"] == "not_whitelisted") ? "refused" : "bad_args"
					agent_fail(err_kind, upd["message"] || "Invalid character selection.")
			KAPI.open_setup_window(W)
			W.playing = TRUE
			W.busy = TRUE
			KAPI.ensure_discord_hud(M)
			return list(
				"ok" = TRUE,
				"playing" = 1,
				"window" = KEPLER_DISCORD_SETUP_WINDOW,
				"profile" = KAPI.get_discord_profile(discord_id).Copy(),
			)
		if("join")
			if(!isliving(M))
				agent_fail("refused", "Only living characters can join Airstrip 13.")
			var/mob/living/LM = M
			if(("origin" in req) || ("background" in req) || ("faction" in req))
				var/list/upd = KAPI.update_discord_profile(discord_id, W.ckey, req)
				if(!upd["ok"])
					var/err_kind = (upd["error"] == "not_whitelisted") ? "refused" : "bad_args"
					agent_fail(err_kind, upd["message"] || "Invalid character selection.")
			var/list/profile = KAPI.get_discord_profile(discord_id)
			var/list/joined = KAPI.apply_discord_profile_to_mob(LM, profile, W.ckey)
			if(!joined["ok"])
				var/jerr = (joined["error"] == "not_whitelisted") ? "refused" : "bad_args"
				agent_fail(jerr, joined["message"] || "Could not join with that character profile.")
			KAPI.close_setup_window(W)
			W.playing = TRUE
			W.busy = TRUE
			KAPI.ensure_discord_hud(LM)
			var/datum/kepler_faction/JF = kepler_factions()[LM.kepler_faction_id]
			var/datum/kepler_origin/JO = kepler_origins()[LM.kepler_origin_id]
			var/datum/kepler_background/JB = LM.kepler_background_id ? kepler_backgrounds()[LM.kepler_background_id] : null
			var/bg_text = JB ? " | Background: [JB.name]" : ""
			W.push_line("<span class='notice'><b>Deployed to Airstrip 13:</b> [JF ? JF.name : LM.kepler_faction_id] | Origin: [JO ? JO.name : LM.kepler_origin_id][bg_text].</span>")
			return list(
				"ok" = TRUE,
				"playing" = 1,
				"profile" = profile.Copy(),
				"faction" = LM.kepler_faction_id,
				"origin" = LM.kepler_origin_id,
				"background" = LM.kepler_background_id,
				"role" = LM.kepler_role_id,
			)
		if("commands")
			return KAPI.build_commands(W, M)
		if("menu")
			return list("things" = KAPI.build_menu_things(W, req))
		if("input")
			if(!W.playing)
				agent_fail("refused", "Press Play before sending inputs.")
			var/list/inputs = req["inputs"]
			if(!islist(inputs) || !inputs.len || inputs.len > 12)
				agent_fail("bad_args", "inputs must be 1 to 12 items")
			var/applied = 0
			for(var/list/row in inputs)
				if(!islist(row))
					continue
				if(KAPI.apply_play_input(W, row))
					applied++
			W.busy = TRUE
			return list("ok" = TRUE, "applied" = applied, "done" = inputs.len)
	agent_fail("unknown_action", "Unsupported discord_play op.")

// --- Spawning & Watch Lifecycle -----------------------------------------------

/datum/agent_api/kepler/proc/discord_play_enabled()
	return !fexists("config/discord_play_disabled.txt")

/datum/agent_api/kepler/proc/resolve_discord_ckey(discord_id)
	if(!istext(discord_id) || !length(discord_id))
		return null
	if(discord_link_instance && islist(discord_link_instance.links))
		for(var/account in discord_link_instance.links)
			if(discord_link_instance.links[account] == discord_id)
				return ckey(account)
	var/path = "config/discord_links.txt"
	if(config && config.directory)
		path = "[config.directory]/discord_links.txt"
	if(fexists(path))
		var/raw = file2text(path)
		if(istext(raw))
			for(var/line in splittext(raw, "\n"))
				var/clean = trim(replacetext(replacetext(line, ascii2text(13), ""), "\t", " "))
				if(!length(clean) || copytext(clean, 1, 2) == "#")
					continue
				var/list/parts = list()
				for(var/tok in splittext(clean, " "))
					if(length(tok))
						parts += tok
				if(parts.len >= 2 && parts[1] == discord_id)
					return ckey(parts[2])
	return null

/datum/agent_api/kepler/proc/find_player_mob(target_ckey)
	if(!target_ckey)
		return null
	for(var/client/C in GLOB.clients)
		if(C.ckey == target_ckey && C.mob && !QDELETED(C.mob))
			return C.mob
	for(var/mob/M in GLOB.player_list)
		if(M && !QDELETED(M) && M.ckey == target_ckey)
			return M
	if(SSticker && islist(SSticker.minds))
		for(var/datum/mind/mind as anything in SSticker.minds)
			if(mind && ckey(mind.key) == target_ckey && mind.current && !QDELETED(mind.current))
				return mind.current
	for(var/mob/M in GLOB.mob_list)
		if(M && !QDELETED(M) && M.ckey == target_ckey)
			return M
	return null

/datum/agent_api/kepler/proc/find_discord_owned_mob(discord_id)
	if(!discord_id)
		return null
	for(var/mob/living/M in GLOB.mob_list)
		if(M && !QDELETED(M) && M.discord_owner_id == discord_id && M.stat != DEAD)
			return M
	return null

/datum/agent_api/kepler/proc/find_spawn_turf()
	if(SSjob && islist(SSjob.latejoin_trackers) && SSjob.latejoin_trackers.len)
		var/turf/LT = pick(SSjob.latejoin_trackers)
		if(isturf(LT))
			return LT
	if(GLOB.newplayer_start && GLOB.newplayer_start.len)
		return pick(GLOB.newplayer_start)
	for(var/turf/open/floor/F in GLOB.sortedAreas)
		if(!F.density)
			return F
	var/cx = max(1, round(world.maxx / 2))
	var/cy = max(1, round(world.maxy / 2))
	return locate(cx, cy, 1)

/datum/outfit/kepler_trooper
	name = "Romulus Federation Soldier"
	uniform = /obj/item/clothing/under/rank/security/officer
	suit = /obj/item/clothing/suit/armor/vest/alt
	head = /obj/item/clothing/head/helmet/sec
	gloves = /obj/item/clothing/gloves/color/black
	shoes = /obj/item/clothing/shoes/jackboots
	ears = /obj/item/radio/headset/headset_sec/alt
	back = /obj/item/storage/backpack/security
	belt = /obj/item/pda/security
	id = /obj/item/card/id
	box = /obj/item/storage/box/survival/security

/datum/outfit/kepler_trooper/post_equip(mob/living/carbon/human/H, visualsOnly = FALSE)
	var/obj/item/card/id/W = H.wear_id
	if(istype(W))
		W.registered_name = H.real_name
		W.assignment = "Romulus Federation Soldier"
		W.update_label()

/datum/agent_api/kepler/proc/spawn_discord_character(discord_id, spawn_ckey)
	var/turf/T = find_spawn_turf()
	if(!T)
		return null
	var/mob/living/carbon/human/H = new(T)
	H.ckey = null
	H.discord_owner_id = discord_id
	H.real_name = "Trooper [copytext(discord_id, max(1, length(discord_id) - 3))]"
	H.name = H.real_name
	if(!H.mind)
		H.mind = new /datum/mind(spawn_ckey)
		H.mind.current = H
		H.mind.name = H.real_name
		H.mind.assigned_role = "Soldier"
	if(!H.getorganslot(ORGAN_SLOT_LUNGS) && H.dna?.species)
		H.set_species(H.dna.species.type)
	var/list/profile = get_discord_profile(discord_id)
	var/list/check = validate_discord_profile(profile, spawn_ckey)
	if(check["ok"])
		apply_discord_profile_to_mob(H, profile, spawn_ckey)
	else
		kepler_assign_character(H, "soldier", KEPLER_ORIGIN_SETTLER, null, FALSE)
	H.equipOutfit(/datum/outfit/kepler_trooper)
	H.update_body()
	H.regenerate_icons()
	COMPILE_OVERLAYS(H)
	H.update_icons()
	return H

// --- Character Setup Profile & Window -----------------------------------------

/datum/kepler_discord_setup_window
	var/datum/weakref/watch_ref = null

/datum/kepler_discord_setup_window/New(datum/kepler_discord_watch/W)
	..()
	watch_ref = WEAKREF(W)

/datum/kepler_discord_setup_window/Topic(href, list/href_list)
	var/datum/kepler_discord_watch/W = watch_ref?.resolve()
	var/datum/agent_api/kepler/KAPI = agent_api()
	if(!W || !istype(KAPI))
		return FALSE
	var/mob/M = W.target_mob()
	if(!M || QDELETED(M) || usr != M || M.client)
		return FALSE
	return KAPI.handle_setup_topic(W, href_list)

/datum/agent_api/kepler/proc/get_discord_profile(discord_id)
	if(!istext(discord_id) || !length(discord_id))
		return list(
			"origin" = KEPLER_ORIGIN_SETTLER,
			"background" = null,
			"faction" = KEPLER_FACTION_MAINFRAME_MIL,
		)
	LAZYINITLIST(discord_profiles)
	var/list/profile = discord_profiles[discord_id]
	if(!islist(profile))
		profile = list(
			"origin" = KEPLER_ORIGIN_SETTLER,
			"background" = null,
			"faction" = KEPLER_FACTION_MAINFRAME_MIL,
		)
		discord_profiles[discord_id] = profile
	return profile

/datum/agent_api/kepler/proc/validate_discord_profile(list/profile, target_ckey)
	if(!islist(profile))
		return list("ok" = FALSE, "error" = "bad_profile", "message" = "Invalid character profile.")
	var/origin_id = profile["origin"]
	if(!(origin_id in kepler_origins()))
		return list("ok" = FALSE, "error" = "unknown_origin", "message" = "Unknown origin selected.")
	var/background_id = profile["background"]
	if(background_id && !(background_id in kepler_backgrounds()))
		return list("ok" = FALSE, "error" = "unknown_background", "message" = "Unknown background selected.")
	var/faction_id = profile["faction"]
	var/datum/kepler_faction/F = kepler_factions()[faction_id]
	if(!F)
		return list("ok" = FALSE, "error" = "unknown_faction", "message" = "Unknown faction selected.")
	if(F.whitelisted)
		var/wl_tag = kepler_faction_whitelist_tag(faction_id)
		if(!kepler_role_whitelisted(target_ckey, wl_tag))
			return list(
				"ok" = FALSE,
				"error" = "not_whitelisted",
				"message" = "[F.name] requires a [wl_tag] whitelist.",
			)
	return list("ok" = TRUE)

/datum/agent_api/kepler/proc/update_discord_profile(discord_id, target_ckey, list/req)
	var/list/current = get_discord_profile(discord_id)
	var/list/candidate = current.Copy()
	if("origin" in req)
		var/new_origin = req["origin"]
		if(!istext(new_origin) || !(new_origin in kepler_origins()))
			return list("ok" = FALSE, "error" = "unknown_origin", "message" = "Unknown origin selected.")
		candidate["origin"] = new_origin
	if("background" in req)
		var/new_bg = req["background"]
		if(isnull(new_bg) || new_bg == "" || new_bg == "none")
			candidate["background"] = null
		else if(!istext(new_bg) || !(new_bg in kepler_backgrounds()))
			return list("ok" = FALSE, "error" = "unknown_background", "message" = "Unknown background selected.")
		else
			candidate["background"] = new_bg
	if("faction" in req)
		var/new_faction = req["faction"]
		if(!istext(new_faction) || !(new_faction in kepler_factions()))
			return list("ok" = FALSE, "error" = "unknown_faction", "message" = "Unknown faction selected.")
		candidate["faction"] = new_faction
	var/list/check = validate_discord_profile(candidate, target_ckey)
	if(!check["ok"])
		return check
	current["origin"] = candidate["origin"]
	current["background"] = candidate["background"]
	current["faction"] = candidate["faction"]
	return list("ok" = TRUE, "profile" = current.Copy())

/datum/agent_api/kepler/proc/apply_discord_profile_to_mob(mob/living/M, list/profile, target_ckey)
	var/list/check = validate_discord_profile(profile, target_ckey)
	if(!check["ok"])
		return check
	var/list/applied = kepler_apply_profile(M, profile["faction"], profile["origin"], profile["background"], TRUE, target_ckey)
	if(!applied["ok"])
		return list(
			"ok" = FALSE,
			"error" = applied["error"],
			"message" = (applied["error"] == "not_whitelisted") ? "Faction requires whitelist authorization." : "Could not apply character profile.",
		)
	M.kepler_role_id = kepler_default_role_for_faction(profile["faction"])
	return list(
		"ok" = TRUE,
		"faction_id" = M.kepler_faction_id,
		"origin_id" = M.kepler_origin_id,
		"background_id" = M.kepler_background_id,
		"role_id" = M.kepler_role_id,
	)

/proc/_kepler_format_skill_mods(list/mods)
	if(!islist(mods) || !mods.len)
		return "None"
	var/list/parts = list()
	for(var/skill_id in mods)
		var/delta = mods[skill_id]
		var/sign = (delta > 0) ? "+" : ""
		parts += "[html_encode(skill_id)] [sign][delta]"
	return jointext(parts, ", ")

/datum/agent_api/kepler/proc/build_setup_window_html(datum/kepler_discord_watch/W)
	if(!W.setup_window)
		W.setup_window = new(W)
	var/src_ref = REF(W.setup_window)
	var/list/profile = get_discord_profile(W.discord_id)
	var/cur_origin = profile["origin"]
	var/cur_bg = profile["background"]
	var/cur_faction = profile["faction"]
	var/list/html = list()
	html += "<!DOCTYPE html><html><head><meta charset='utf-8'><title>KSCC13 Character Setup</title>"
	html += "<style>"
	html += "body{background:#12161c;color:#e6edf3;font-family:sans-serif;font-size:13px;margin:12px;}"
	html += "h2{font-size:15px;margin:0 0 8px 0;color:#7cc4fa;}"
	html += "h3{font-size:13px;margin:12px 0 6px 0;color:#cbd5e1;border-bottom:1px solid #2b3440;padding-bottom:3px;}"
	html += ".item{background:#1b222c;border:1px solid #2b3440;border-radius:4px;padding:6px 8px;margin-bottom:5px;}"
	html += ".item.sel{border-color:#58a6ff;background:#1f2d3d;}"
	html += ".item.locked{opacity:0.75;border-color:#6b4423;}"
	html += ".meta{color:#9aa7b8;font-size:11px;margin-top:2px;}"
	html += ".badge{display:inline-block;padding:1px 5px;border-radius:3px;font-size:10px;margin-left:6px;}"
	html += ".b-sel{background:#1f6feb;color:#fff;}"
	html += ".b-wl{background:#9e6a03;color:#fff;}"
	html += "a.btn{display:inline-block;background:#2d3748;color:#e6edf3;text-decoration:none;padding:3px 8px;border-radius:3px;font-size:12px;margin-top:4px;border:1px solid #4a5568;}"
	html += "a.btn-join{display:block;text-align:center;background:#238636;border-color:#2ea043;color:#fff;font-weight:bold;padding:8px;margin-top:12px;font-size:14px;}"
	html += "</style></head><body>"
	html += "<h2>KSCC13 Character Setup</h2>"

	html += "<h3>Origin</h3>"
	var/list/origins = kepler_origins()
	for(var/oid in origins)
		var/datum/kepler_origin/O = origins[oid]
		var/sel = (cur_origin == oid)
		html += "<div class='item[sel ? " sel" : ""]'>"
		html += "<b>[html_encode(O.name)]</b>"
		if(sel)
			html += "<span class='badge b-sel'>Selected</span>"
		html += "<div class='meta'>[html_encode(O.desc)]</div>"
		html += "<div class='meta'>Skills: [_kepler_format_skill_mods(O.skill_mods)]</div>"
		html += "<a class='btn' href='byond://?src=[src_ref]&amp;set_origin=[url_encode(oid)]'>[sel ? "Selected" : "Select [html_encode(O.name)]"]</a>"
		html += "</div>"

	html += "<h3>Background (Optional)</h3>"
	var/no_bg_sel = !cur_bg
	html += "<div class='item[no_bg_sel ? " sel" : ""]'>"
	html += "<b>None</b>"
	if(no_bg_sel)
		html += "<span class='badge b-sel'>Selected</span>"
	html += "<div class='meta'>Standard service record with no caste modifiers.</div>"
	html += "<a class='btn' href='byond://?src=[src_ref]&amp;set_background=none'>[no_bg_sel ? "Selected" : "Select None"]</a>"
	html += "</div>"
	var/list/backgrounds = kepler_backgrounds()
	for(var/bid in backgrounds)
		var/datum/kepler_background/B = backgrounds[bid]
		var/sel = (cur_bg == bid)
		var/list/mults = list()
		if(B.melee_mult != 1.0)
			mults += "Melee x[B.melee_mult]"
		if(B.flammable_mult != 1.0)
			mults += "Flammable x[B.flammable_mult]"
		var/mult_text = mults.len ? " | [jointext(mults, ", ")]" : ""
		html += "<div class='item[sel ? " sel" : ""]'>"
		html += "<b>[html_encode(B.name)]</b> <span class='meta'>([html_encode(bid)])</span>"
		if(sel)
			html += "<span class='badge b-sel'>Selected</span>"
		html += "<div class='meta'>[html_encode(B.desc)]</div>"
		html += "<div class='meta'>Skills: [_kepler_format_skill_mods(B.skill_mods)][mult_text]</div>"
		html += "<a class='btn' href='byond://?src=[src_ref]&amp;set_background=[url_encode(bid)]'>[sel ? "Selected" : "Select [html_encode(bid)]"]</a>"
		html += "</div>"

	html += "<h3>Faction</h3>"
	var/list/factions = kepler_factions()
	for(var/fid in factions)
		var/datum/kepler_faction/F = factions[fid]
		var/sel = (cur_faction == fid)
		var/wl_tag = kepler_faction_whitelist_tag(fid)
		var/authorized = !F.whitelisted || kepler_role_whitelisted(W.ckey, wl_tag)
		html += "<div class='item[sel ? " sel" : ""][!authorized ? " locked" : ""]'>"
		html += "<b>[html_encode(F.name)]</b> <span class='meta'>([html_encode(F.short_name)])</span>"
		if(sel)
			html += "<span class='badge b-sel'>Selected</span>"
		if(F.whitelisted)
			html += "<span class='badge b-wl'>Whitelisted</span>"
		html += "<div class='meta'>[html_encode(F.desc)]</div>"
		if(!authorized)
			html += "<div class='meta'>Locked: requires [html_encode(wl_tag)] whitelist.</div>"
		html += "<a class='btn' href='byond://?src=[src_ref]&amp;set_faction=[url_encode(fid)]'>[sel ? "Selected" : (authorized ? "Select [html_encode(F.short_name)]" : "Whitelist Required")]</a>"
		html += "</div>"

	html += "<a class='btn btn-join' href='byond://?src=[src_ref]&amp;action=join'>Join Airstrip 13</a>"
	html += "</body></html>"
	return jointext(html, "\n")

/datum/agent_api/kepler/proc/open_setup_window(datum/kepler_discord_watch/W)
	if(!W)
		return FALSE
	var/html = build_setup_window_html(W)
	LAZYINITLIST(W.pages)
	W.pages[KEPLER_DISCORD_SETUP_WINDOW] = list(
		++W.serial,
		"KSCC13 Character Setup",
		560,
		520,
		html,
		null,
		0,
		REF(W.setup_window),
	)
	W.busy = TRUE
	return TRUE

/datum/agent_api/kepler/proc/close_setup_window(datum/kepler_discord_watch/W)
	if(!W || !W.pages || !(KEPLER_DISCORD_SETUP_WINDOW in W.pages))
		return FALSE
	W.pages -= KEPLER_DISCORD_SETUP_WINDOW
	W.serial++
	W.busy = TRUE
	return TRUE

/datum/agent_api/kepler/proc/handle_setup_topic(datum/kepler_discord_watch/W, list/params)
	if(!W || !islist(params))
		return FALSE
	var/mob/M = W.target_mob()
	if(!M || QDELETED(M))
		return FALSE
	if("set_origin" in params)
		var/list/res = update_discord_profile(W.discord_id, W.ckey, list("origin" = params["set_origin"]))
		if(!res["ok"])
			W.push_line("<span class='warning'>[html_encode(res["message"] || "Invalid origin.")]</span>")
			open_setup_window(W)
			return FALSE
		open_setup_window(W)
		return TRUE
	if("set_background" in params)
		var/list/res = update_discord_profile(W.discord_id, W.ckey, list("background" = params["set_background"]))
		if(!res["ok"])
			W.push_line("<span class='warning'>[html_encode(res["message"] || "Invalid background.")]</span>")
			open_setup_window(W)
			return FALSE
		open_setup_window(W)
		return TRUE
	if("set_faction" in params)
		var/list/res = update_discord_profile(W.discord_id, W.ckey, list("faction" = params["set_faction"]))
		if(!res["ok"])
			W.push_line("<span class='warning'>[html_encode(res["message"] || "Faction selection rejected.")]</span>")
			open_setup_window(W)
			return FALSE
		open_setup_window(W)
		return TRUE
	if(params["action"] == "join")
		var/mob/living/LM = M
		if(!istype(LM))
			return FALSE
		var/list/profile = get_discord_profile(W.discord_id)
		var/list/joined = apply_discord_profile_to_mob(LM, profile, W.ckey)
		if(!joined["ok"])
			W.push_line("<span class='warning'>[html_encode(joined["message"] || "Could not join with that profile.")]</span>")
			open_setup_window(W)
			return FALSE
		close_setup_window(W)
		W.playing = TRUE
		W.busy = TRUE
		ensure_discord_hud(LM)
		var/datum/kepler_faction/JF = kepler_factions()[LM.kepler_faction_id]
		var/datum/kepler_origin/JO = kepler_origins()[LM.kepler_origin_id]
		var/datum/kepler_background/JB = LM.kepler_background_id ? kepler_backgrounds()[LM.kepler_background_id] : null
		var/bg_text = JB ? " | Background: [JB.name]" : ""
		W.push_line("<span class='notice'><b>Deployed to Airstrip 13:</b> [JF ? JF.name : LM.kepler_faction_id] | Origin: [JO ? JO.name : LM.kepler_origin_id][bg_text].</span>")
		return TRUE
	return FALSE

/datum/agent_api/kepler/proc/get_or_create_watch(discord_id, linked_ckey, mob/M, requested_id, start_playing = FALSE)
	LAZYINITLIST(watches)
	var/datum/kepler_discord_watch/W = watches[discord_id]
	var/mob/cur = W?.target_mob()
	if(!W || !requested_id || W.id != requested_id || W.ckey != linked_ckey || !cur || QDELETED(cur) || cur != M)
		if(W)
			W.walk_dir = 0
			close_all_watch_uis(W)
		W = new
		W.id = ++watch_seq
		W.discord_id = discord_id
		W.ckey = linked_ckey
		W.target_ref = WEAKREF(M)
		W.last_seen = world.time
		W.playing = start_playing ? TRUE : FALSE
		watches[discord_id] = W
		if(W.playing)
			ensure_discord_hud(M)
	return W

/datum/agent_api/kepler/proc/get_watch(discord_id, requested_id)
	if(!watches || !istext(discord_id) || !requested_id)
		return null
	var/datum/kepler_discord_watch/W = watches[discord_id]
	if(!W || W.id != requested_id)
		return null
	return W

/datum/agent_api/kepler/proc/reap_idle_watches()
	if(!watches)
		return
	for(var/did in watches.Copy())
		var/datum/kepler_discord_watch/W = watches[did]
		if(!W || !W.target_mob() || (world.time - W.last_seen > KEPLER_WATCH_IDLE))
			if(W)
				W.walk_dir = 0
				close_all_watch_uis(W)
			watches -= did

/datum/agent_api/kepler/proc/close_all_watch_uis(datum/kepler_discord_watch/W)
	if(!W?.open_uis)
		return
	for(var/wid in W.open_uis.Copy())
		var/datum/tgui/ui = W.open_uis[wid]
		W.open_uis -= wid
		if(ui && !QDELETED(ui))
			ui.close(can_be_suspended = FALSE)
	W.pages = list()

// --- Clientless HUD -----------------------------------------------------------

/datum/agent_api/kepler/proc/ensure_discord_hud(mob/M)
	if(!M || QDELETED(M))
		return
	if(!M.hud_used && M.hud_type)
		M.hud_used = new M.hud_type(M)
	if(!M.hud_used)
		return
	M.hud_used.hud_shown = TRUE
	M.hud_used.inventory_shown = TRUE
	M.hud_used.persistent_inventory_update(M)
	M.hud_used.hidden_inventory_update(M)
	M.update_health_hud()
	M.update_inv_hands()
	M.update_pull_hud_icon()

/datum/agent_api/kepler/proc/collect_hud_objects(mob/M)
	. = list()
	var/datum/hud/H = M?.hud_used
	if(!H)
		return
	H.persistent_inventory_update(M)
	H.hidden_inventory_update(M)
	if(H.hud_shown)
		for(var/atom/movable/screen/S in H.static_inventory)
			if(S && S != H.screentip_text && S.screen_loc && S.invisibility <= M.see_invisible)
				. += S
		if(H.inventory_shown)
			for(var/atom/movable/screen/S in H.toggleable_inventory)
				if(S && S.screen_loc && S.invisibility <= M.see_invisible)
					. += S
		if(!H.hotkey_ui_hidden)
			for(var/atom/movable/screen/S in H.hotkeybuttons)
				if(S && S.screen_loc && S.invisibility <= M.see_invisible)
					. += S
		for(var/atom/movable/screen/S in H.infodisplay)
			if(S && S.screen_loc && S.invisibility <= M.see_invisible)
				. += S
		if(H.hide_actions_toggle && H.hide_actions_toggle.screen_loc)
			. += H.hide_actions_toggle
	var/mob/living/L = M
	if(istype(L))
		for(var/obj/item/I in L.get_equipped_items(TRUE))
			if(I && I.screen_loc)
				. |= I
	for(var/obj/item/I in M.held_items)
		if(I && I.screen_loc)
			. |= I
	var/datum/component/storage/ST = M.active_storage
	if(ST)
		var/atom/loc_atom = ST.real_location()
		if(QDELETED(loc_atom) || (!M.Adjacent(loc_atom) && !(loc_atom in M.GetAllContents())))
			ST.hide_from(M)
		else
			if(ST.boxes)
				. |= ST.boxes
			if(ST.closer)
				. |= ST.closer
			for(var/obj/item/I in loc_atom.contents)
				if(I && I.screen_loc)
					. |= I

// --- Delta Frame Serialization ------------------------------------------------

/datum/agent_api/kepler/proc/lively_tiles(datum/kepler_discord_watch/W, mob/M, turf/center, see)
	if(!center || world.time >= W.next_whole || center != W.stood || see != W.saw || !W.cells.len)
		return null
	. = W.mob_tiles.Copy()
	for(var/mob/OM in view(KEPLER_WATCH_RADIUS, M))
		if(isturf(OM.loc) && W.cells[OM.loc])
			.[OM.loc] = TRUE

/datum/agent_api/kepler/proc/_atom_glide_ds(datum/kepler_discord_watch/W, atom/movable/AM, mob/M)
	if(AM == M && W.last_walk_delay > 0)
		return round(clamp(W.last_walk_delay, 0.5, 10), 0.1)
	if(AM.glide_size > 0 && GLOB.glide_size_multiplier > 0)
		var/ds = (32 * world.tick_lag * GLOB.glide_size_multiplier) / AM.glide_size
		return round(clamp(ds, 0.5, 10), 0.1)
	if(isliving(AM))
		var/mob/living/LM = AM
		if(LM.cached_multiplicative_slowdown > 0)
			return round(clamp(LM.cached_multiplicative_slowdown, 0.5, 10), 0.1)
	return 0

/datum/agent_api/kepler/proc/_cached_app_index(datum/kepler_discord_watch/W, atom/A)
	if(!A)
		return 0
	if(A.flags_1 & OVERLAY_QUEUED_1)
		COMPILE_OVERLAYS(A)
	if(A.plane in GLOB.kepler_discord_blocked_planes)
		return 0
	var/akey = A.appearance
	var/cached = W.app_by_appearance[akey]
	if(cached)
		return cached
	var/aid = _watch_register_appearance(W, A)
	if(aid)
		W.app_by_appearance[akey] = aid
	return aid

/datum/agent_api/kepler/proc/build_watch_frame(datum/kepler_discord_watch/W)
	var/mob/M = W.target_mob()
	if(!M || QDELETED(M))
		return null
	if(W.appearances.len > KEPLER_WATCH_MAX_APPEARANCES || W.runtime_icons >= KEPLER_WATCH_MAX_ICONS || W.thing_refs.len > KEPLER_WATCH_MAX_THINGS)
		W.start_over()
	var/first = !W.sent_appearances
	if(W.busy)
		W.next_whole = 0
	var/turf/center = get_turf(M)
	if(W.playing && center)
		var/area/cur_area = get_area(center)
		if(cur_area && cur_area != W.last_area)
			W.hear_area(cur_area)
	var/cx = center ? center.x : 1
	var/cy = center ? center.y : 1
	var/x1 = max(1, cx - KEPLER_WATCH_RADIUS)
	var/y1 = max(1, cy - KEPLER_WATCH_RADIUS)
	var/x2 = min(world.maxx, cx + KEPLER_WATCH_RADIUS)
	var/y2 = min(world.maxy, cy + KEPLER_WATCH_RADIUS)
	var/z = center ? center.z : 1
	var/see = M.see_invisible

	if(W.names_z != z || W.turf_names_told.len > 2000)
		W.turf_names_told = list()
		W.new_turf_names = list()
		W.names_z = z

	var/me_id = W.register_thing(M)
	var/me_id_key = "[me_id]"
	var/me_name = "[M.name]"
	if(W.names_told[me_id_key] != me_name)
		W.names_told[me_id_key] = me_name
		W.new_names[me_id_key] = me_name

	var/list/tiles = lively_tiles(W, M, center, see)
	W.whole = !tiles
	var/list/view_cells = list()
	var/list/new_mob_tiles = list()
	if(center)
		var/list/scan = tiles || block(locate(x1, y1, z), locate(x2, y2, z))
		for(var/turf/T as anything in scan)
			if(!isturf(T) || T.z != z)
				continue
			var/tkey = "[T.x],[T.y]"
			var/tname = "[T.name]"
			if(W.turf_names_told[tkey] != tname)
				W.turf_names_told[tkey] = tname
				W.new_turf_names[tkey] = tname
			var/t_app = _cached_app_index(W, T)
			// Always skip /area (a_app = 0) so icons/turf/areas.dmi never masks the map.
			var/list/row = list(T.x, T.y, 0, t_app)
			for(var/atom/movable/AM as anything in T.contents)
				if(AM.invisibility > see || AM.alpha <= 0)
					continue
				if(AM.plane in GLOB.kepler_discord_blocked_planes)
					continue
				if(istype(AM, /atom/movable/lighting_object))
					continue
				var/obj_app = _cached_app_index(W, AM)
				if(!obj_app)
					continue
				var/tid = W.register_thing(AM)
				var/id_key = "[tid]"
				var/aname = "[AM.name]"
				if(W.names_told[id_key] != aname)
					W.names_told[id_key] = aname
					W.new_names[id_key] = aname
				if(ismob(AM))
					new_mob_tiles[T] = TRUE
				var/glide = _atom_glide_ds(W, AM, M)
				row += list(obj_app, AM.step_x || 0, AM.step_y || 0, tid, glide)
			view_cells[T] = row
	W.mob_tiles = new_mob_tiles
	if(W.whole)
		W.next_whole = world.time + KEPLER_WATCH_WHOLE
		W.stood = center
		W.saw = see

	var/list/out = list(
		"region" = list(x1, y1, x2, y2, z),
		"center" = list(cx, cy),
		"see_invisible" = see,
		"me" = me_id,
		"name" = M.real_name || M.name,
		"in_game" = M.client ? 1 : 0,
		"asleep" = (M.stat == UNCONSCIOUS) ? 1 : 0,
		"playing" = W.playing ? 1 : 0,
	)
	var/head_json = json_encode(out)
	var/changed = first || head_json != W.last_head
	W.last_head = head_json

	var/list/new_cells = list()
	var/list/old_cells = W.cells
	for(var/turf/T as anything in view_cells)
		if(!(view_cells[T] ~= old_cells[T]))
			new_cells += list(view_cells[T])
			if(W.whole && !new_mob_tiles[T])
				W.next_whole = 0
	var/list/gone = list()
	if(W.whole)
		W.cells = view_cells
		for(var/turf/T as anything in old_cells)
			if(!view_cells[T])
				gone += "[T.x],[T.y]"
	else
		for(var/turf/T as anything in view_cells)
			old_cells[T] = view_cells[T]
	if(new_cells.len || gone.len)
		changed = TRUE

	if(W.playing && !first && !W.busy && !W.whole)
		for(var/tid in W.hud_things)
			if(tid <= W.shown_at.len)
				W.shown_at[tid] = W.frame_seq
	else if(W.playing)
		W.busy = FALSE
		var/list/screen_rows = list()
		W.hud_things = list()
		for(var/atom/movable/S as anything in collect_hud_objects(M))
			var/s_app = _cached_app_index(W, S)
			if(!s_app)
				continue
			var/sid = W.register_thing(S)
			W.hud_things += sid
			screen_rows += list(list(s_app, "[S.screen_loc]", sid, "[S.name]"))
		var/screen_json = json_encode(screen_rows)
		if(screen_json != W.last_screen)
			W.last_screen = screen_json
			changed = TRUE
			out["screen"] = screen_rows
	else
		W.last_screen = null
		W.busy = FALSE

	var/list/news = build_play_news(W, M)
	if(news)
		changed = TRUE
		out["play"] = news
	if(W.ended && !W.playing)
		changed = TRUE
		out["ended"] = W.ended
		W.ended = null
	if(W.new_names.len)
		changed = TRUE
		out["names"] = W.new_names
		W.new_names = list()
	if(W.new_turf_names.len)
		changed = TRUE
		out["turf_names"] = W.new_turf_names
		W.new_turf_names = list()

	if(!changed)
		return null

	out["plane_masters"] = list()
	out["cells"] = new_cells
	out["gone"] = gone
	out["delta"] = 1
	out["flat"] = 1
	out["icon_size"] = world.icon_size
	out["map_format"] = world.map_format
	out["reset"] = first ? 1 : 0
	out["appearances"] = W.appearances.Copy(W.sent_appearances + 1)
	out["icons"] = W.icons.Copy(W.sent_icons + 1)
	for(var/i in W.sent_icons + 1 to W.icons.len)
		W.icons[i] = null
	for(var/i in W.sent_appearances + 1 to W.appearances.len)
		W.appearances[i] = null
	W.sent_appearances = W.appearances.len
	W.sent_icons = W.icons.len
	return json_encode(out)

/datum/agent_api/kepler/proc/_switched_on(mob/M)
	. = list()
	if(!M)
		return
	if(M.a_intent)
		. += M.a_intent
	var/mob/living/L = M
	if(istype(L) && L.resting)
		. += "prone"
	. += (M.m_intent == MOVE_INTENT_RUN) ? "run" : "walk"
	if(M.pulling)
		. += "unpull"

/datum/agent_api/kepler/proc/_status_snapshot(mob/M)
	var/turf/T = get_turf(M)
	var/area/A = T ? get_area(T) : null
	var/obj/item/active = M.get_active_held_item()
	var/obj/item/inactive = M.get_inactive_held_item()
	var/mob/living/L = isliving(M) ? M : null
	var/condition = "Conscious"
	if(M.stat == DEAD)
		condition = "Dead"
	else if(M.stat == UNCONSCIOUS)
		condition = "Unconscious"
	else if(L && L.health <= 0)
		condition = "Critical"
	else if(L && L.health < round(L.maxHealth * 0.5))
		condition = "Injured"
	var/list/snap = list(
		"name" = M.real_name || M.name || "",
		"health" = L ? round(L.health) : 100,
		"max_health" = L ? round(L.maxHealth) : 100,
		"stat" = M.stat,
		"condition" = condition,
		"intent" = M.a_intent || INTENT_HELP,
		"zone" = M.zone_selected || BODY_ZONE_CHEST,
		"active_hand" = active ? "[active.name]" : "",
		"inactive_hand" = inactive ? "[inactive.name]" : "",
		"active_side" = (M.active_hand_index == 1) ? "Left" : "Right",
		"area" = A ? "[A.name]" : "",
		"resting" = (L && L.resting) ? 1 : 0,
		"pulling" = M.pulling ? "[M.pulling.name]" : "",
		"asleep" = (M.stat == UNCONSCIOUS) ? 1 : 0,
		"stance" = (L && L.body_position == LYING_DOWN) ? "prone" : "stand",
		"speed" = (M.m_intent == MOVE_INTENT_RUN) ? "run" : "walk",
	)
	if(ishuman(M))
		var/mob/living/carbon/human/H = M
		snap["hunger"] = clamp(round(H.nutrition * 100 / NUTRITION_LEVEL_FULL), 0, 100)
		snap["blood"] = clamp(round(H.blood_volume * 100 / BLOOD_VOLUME_NORMAL), 0, 100)
		snap["stamina"] = clamp(round(100 - H.getStaminaLoss()), 0, 100)
	return snap

/datum/agent_api/kepler/proc/build_play_news(datum/kepler_discord_watch/W, mob/M)
	var/mob/living/carbon/C = iscarbon(M) ? M : null
	var/list/open_out = list()
	for(var/wid in W.open_uis)
		open_out += wid
	var/list/stat_lines = SSsociostatic ? list("Sociostatic Stability: [SSsociostatic.stat_summary()]") : list()
	var/list/state = list(
		"stat" = M.stat,
		"waking" = 0,
		"throwing" = (C && C.throw_mode) ? 1 : 0,
		"on" = _switched_on(M),
		"status" = _status_snapshot(M),
		"stat_lines" = stat_lines,
		"keybindings" = list(),
		"loops" = W.loops,
		"asks" = W.asks,
		"open" = open_out,
	)
	var/now = json_encode(state)
	if(W.told == W.serial && W.told_state == now)
		return null
	W.told_state = now
	if(W.told < W.serial)
		var/list/new_lines = list()
		for(var/list/line in W.lines)
			if(line[1] > W.told)
				new_lines += list(line[2])
		if(new_lines.len)
			state["lines"] = new_lines
		var/list/new_sounds = W.sounds_since(W.told)
		if(new_sounds.len)
			state["sounds"] = new_sounds
		var/list/new_pages = list()
		var/list/new_data = list()
		for(var/wid in W.pages)
			var/list/page = W.pages[wid]
			if(page[1] > W.told)
				new_pages[wid] = list(
					"title" = page[2],
					"width" = page[3],
					"height" = page[4],
					"html" = page[5],
				)
			if(page[7] > W.told && page[6])
				new_data[wid] = page[6]
		if(new_pages.len)
			state["pages"] = new_pages
		if(new_data.len)
			state["data"] = new_data
		W.told = W.serial
	return state

/// Exports an unnamed or non-icons/ icon (e.g. blended human body, ModularBungalow DMI) as base64 DMI bytes.
/proc/kepler_discord_icon_base64(icon/I)
	if(!I)
		return null
	var/savefile/S = new
	S["i"] << I
	var/text = S.ExportText("i")
	var/open = findtext(text, "{\"")
	var/close = findlasttext(text, "\"}")
	if(!open || close <= open)
		return null
	var/b64 = replacetext(replacetext(copytext(text, open + 2, close), "\n", ""), ascii2text(13), "")
	return length(b64) <= 120000 ? b64 : null

/datum/agent_api/kepler/proc/_watch_register_icon(datum/kepler_discord_watch/W, icon_ref)
	if(!icon_ref)
		return 0
	var/named = isfile(icon_ref) && length("[icon_ref]")
	var/key = named ? "file:[icon_ref]" : "ref:\ref[icon_ref]"
	if(key in W.icon_map)
		return W.icon_map[key]
	var/list/row
	var/path_text = named ? replacetext("[icon_ref]", "\\", "/") : ""
	var/is_standard_icon = named && (findtext(path_text, "icons/") == 1)
	if(is_standard_icon)
		row = list("source" = path_text)
	else
		var/b64 = null
		if(W.runtime_icons < KEPLER_WATCH_MAX_ICONS)
			b64 = kepler_discord_icon_base64(icon_ref)
			if(b64)
				W.runtime_icons++
		row = b64 ? list("source" = null, "base64" = b64) : list("source" = null)
	W.icons += list(row)
	var/icon_id = W.icons.len
	W.icon_map[key] = icon_id
	return icon_id

/datum/agent_api/kepler/proc/_watch_register_appearance(datum/kepler_discord_watch/W, source, parent_icon = null, depth = 0)
	if(!source)
		return 0
	// Use /image instead of /mutable_appearance because Kepler's /mutable_appearance/New()
	// unconditionally resets plane to FLOAT_PLANE (-32767).
	var/image/MA = new(source)
	var/eff_plane = MA.plane
	if(isatom(source))
		var/atom/SA = source
		eff_plane = SA.plane
	if(eff_plane in GLOB.kepler_discord_blocked_planes)
		return 0
	var/eff_icon = MA.icon || parent_icon
	var/icon_id = _watch_register_icon(W, eff_icon)
	var/list/over = list()
	var/list/under = list()
	if(depth < 3)
		for(var/O in MA.overlays)
			var/oid = _watch_register_appearance(W, O, eff_icon, depth + 1)
			if(oid)
				over += oid
		for(var/U in MA.underlays)
			var/uid = _watch_register_appearance(W, U, eff_icon, depth + 1)
			if(uid)
				under += uid
	var/col_val = MA.color
	if(islist(col_val))
		var/list/C = col_val
		col_val = C.Copy()
	var/col_key = islist(col_val) ? json_encode(col_val) : "[col_val]"
	var/matrix/T = MA.transform
	var/has_t = (T && (T.a != 1 || T.b != 0 || T.c != 0 || T.d != 0 || T.e != 1 || T.f != 0))
	var/t_key = has_t ? "[T.a],[T.b],[T.c],[T.d],[T.e],[T.f]" : ""
	var/over_key = over.len ? jointext(over, ",") : ""
	var/under_key = under.len ? jointext(under, ",") : ""
	var/key = "[icon_id]|[MA.icon_state]|[MA.dir]|[MA.layer]|[eff_plane]|[MA.pixel_x]|[MA.pixel_y]|[MA.pixel_w]|[MA.pixel_z]|[MA.alpha]|[MA.blend_mode]|[MA.appearance_flags]|[MA.invisibility]|[MA.mouse_opacity]|[col_key]|[t_key]|[MA.maptext]|[over_key]|[under_key]"
	if(key in W.app_by_key)
		return W.app_by_key[key]
	var/list/entry = list(
		"icon" = icon_id,
		"icon_state" = "[MA.icon_state]",
		"dir" = MA.dir || SOUTH,
		"layer" = MA.layer,
		"plane" = eff_plane,
		"pixel_x" = MA.pixel_x,
		"pixel_y" = MA.pixel_y,
		"pixel_w" = MA.pixel_w,
		"pixel_z" = MA.pixel_z,
		"color" = col_val,
		"alpha" = MA.alpha,
		"blend_mode" = MA.blend_mode,
		"appearance_flags" = MA.appearance_flags,
		"invisibility" = MA.invisibility,
		"mouse_opacity" = MA.mouse_opacity,
		"overlays" = over,
		"underlays" = under,
	)
	if(has_t)
		entry["transform"] = list(T.a, T.b, T.c, T.d, T.e, T.f)
	if(length(MA.maptext))
		entry["maptext"] = 1
		entry["maptext_text"] = "[MA.maptext]"
		entry["maptext_width"] = MA.maptext_width
		entry["maptext_height"] = MA.maptext_height
		entry["maptext_x"] = MA.maptext_x
		entry["maptext_y"] = MA.maptext_y
	W.appearances += list(entry)
	var/app_id = W.appearances.len
	W.app_by_key[key] = app_id
	return app_id

// --- Menus & Commands ---------------------------------------------------------

/proc/kepler_discord_verb_id(procpath/P)
	var/path = "[P]"
	return copytext(path, findlasttext(path, "/") + 1)

/proc/kepler_discord_safe_verb(atom/A, procpath/P)
	if(!P || !P.name)
		return FALSE
	var/first_char = copytext(P.name, 1, 2)
	if(lowertext(first_char) == first_char)
		return FALSE
	var/id = kepler_discord_verb_id(P)
	var/static/list/blocked = list(
		"examinate", "pointed", "say", "me", "ooc", "looc", "who", "ahelp", "adminhelp",
		"toggle_hotkey_verbs", "up", "down", "quick_equip", "mode", "resist",
		"ghost", "observe", "suicide", "reset_perspective",
	)
	return !(id in blocked)

/datum/agent_api/kepler/proc/_verbs_of(mob/M, atom/A)
	. = list()
	if(!M || !A || !islist(A.verbs))
		return
	var/carried = (A == M) || (!isturf(A) && !isturf(A.loc))
	if(!carried && get_dist(M, A) > KEPLER_WATCH_RADIUS)
		return
	for(var/V in A.verbs)
		var/procpath/P = V
		if(!kepler_discord_safe_verb(A, P))
			continue
		if(!carried && isitem(A))
			continue
		var/id = kepler_discord_verb_id(P)
		.[id] = P.name

/datum/agent_api/kepler/proc/build_menu_things(datum/kepler_discord_watch/W, list/req)
	var/mob/M = W.target_mob()
	var/list/things = list()
	var/atom/target = W.resolve_thing(text2num("[req["id"]]"))
	var/turf/T = target ? get_turf(target) : null
	if(!T && isnum(text2num("[req["x"]]")) && isnum(text2num("[req["y"]]")))
		var/turf/center = get_turf(M)
		if(center)
			T = locate(round(text2num("[req["x"]]")), round(text2num("[req["y"]]")), center.z)
	var/list/candidates = list()
	if(T && (!target || isturf(target) || isturf(target.loc)))
		if(target && !isturf(target))
			candidates += target
		for(var/atom/movable/AM in T.contents)
			if(AM == target || AM.invisibility > M.see_invisible || (AM.plane in GLOB.kepler_discord_blocked_planes))
				continue
			candidates += AM
		candidates += T
	else if(target)
		candidates += target
	if(!(M in candidates) && (!target || get_turf(M) == T))
		candidates += M
	for(var/atom/A in candidates)
		if(things.len >= KEPLER_PLAY_MENU)
			break
		if(istype(A, /atom/movable/screen))
			continue
		var/list/commands = list("examinate" = "Examine", "pointed" = "Point To")
		if(!isturf(A))
			var/atom/movable/AM = A
			if(A != M && isturf(A.loc) && !AM.anchored && M.Adjacent(A))
				commands["pulled"] = "Pull"
			if(A != M && M.Adjacent(A))
				commands["interact"] = "Interact / Use"
		commands += _verbs_of(M, A)
		var/list/entry = list(
			"id" = isturf(A) ? 0 : W.menu_id(A),
			"x" = A.x,
			"y" = A.y,
			"name" = (A == M) ? "[A.name] (you)" : "[A.name]",
			"commands" = commands,
		)
		if(A == target)
			entry["here"] = 1
		if(A == M)
			entry["me"] = 1
		things += list(entry)
	return things

/datum/agent_api/kepler/proc/build_commands(datum/kepler_discord_watch/W, mob/M)
	var/list/tabs = list(
		"Kepler" = list(
			"status" = "Sociostatic Status",
			"setup" = "Character Setup",
			"look" = "Look Around",
			"respawn" = "Redeploy at Outpost",
		),
		"Session" = list(
			"discord_who" = "Who",
			"discord_ooc" = "OOC",
			"discord_looc" = "LOOC",
			"discord_help" = "Help",
		),
	)
	if(islist(M.verbs))
		for(var/V in M.verbs)
			var/procpath/P = V
			if(!kepler_discord_safe_verb(M, P))
				continue
			var/id = kepler_discord_verb_id(P)
			var/tab = P.category || "Commands"
			LAZYINITLIST(tabs[tab])
			tabs[tab][id] = P.name
	var/list/items = list()
	var/list/carried = list()
	var/obj/item/ah = M.get_active_held_item()
	var/obj/item/ih = M.get_inactive_held_item()
	if(ah)
		carried |= ah
	if(ih)
		carried |= ih
	var/mob/living/L = isliving(M) ? M : null
	if(L)
		for(var/obj/item/I in L.get_equipped_items(TRUE))
			if(I)
				carried |= I
	for(var/obj/item/I in carried)
		var/list/offered = _verbs_of(M, I)
		if(!offered.len)
			continue
		var/item_id = W.menu_id(I)
		for(var/vid in offered)
			items += list(list(
				"id" = item_id,
				"item" = "[I.name]",
				"verb" = vid,
				"name" = offered[vid],
				"label" = "[I.name]: [offered[vid]]",
			))
			if(items.len >= KEPLER_PLAY_MENU * 2)
				return list("tabs" = tabs, "items" = items)
	return list("tabs" = tabs, "items" = items)

// --- Player Input, Smooth Walking & Interactions ------------------------------

/proc/kepler_discord_click_params(list/row)
	var/button = row["button"]
	if(!(button in list("left", "right", "middle")))
		button = "left"
	var/list/params = list(
		"icon-x=[clamp(round(text2num("[row["ix"]]") || 16), 1, 960)]",
		"icon-y=[clamp(round(text2num("[row["iy"]]") || 16), 1, 960)]",
		"[button]=1",
		"button=[button]",
	)
	for(var/key in list("shift", "ctrl", "alt"))
		if(row[key])
			params += "[key]=1"
	if(isnum(text2num("[row["sx"]]")) && isnum(text2num("[row["sy"]]")))
		var/sx = clamp(round(text2num("[row["sx"]]")), 0, 479)
		var/sy = clamp(round(text2num("[row["sy"]]")), 0, 479)
		params += "screen-loc=[round(sx / 32) + 1]:[sx % 32 + 1],[round(sy / 32) + 1]:[sy % 32 + 1]"
	return jointext(params, ";")

/datum/agent_api/kepler/proc/_steer(datum/kepler_discord_watch/W, d)
	W.walk_dir = (d in GLOB.alldirs) ? d : 0
	W.walk_until = world.time + KEPLER_PLAY_HOLD
	if(W.walk_dir)
		_keep_walking(W)
	return TRUE

/datum/agent_api/kepler/proc/_do_walk_step(datum/kepler_discord_watch/W, mob/M, d)
	var/mob/living/L = isliving(M) ? M : null
	if(L)
		if(L.stat != CONSCIOUS || L.notransform)
			return FALSE
		if(L.pulledby && !L.incapacitated(ignore_restraints = TRUE) && !HAS_TRAIT(L, TRAIT_RESTRAINED))
			L.resist_grab(TRUE)
		if(L.buckled)
			L.buckled.relaymove(L, d)
			return TRUE
		if(!(L.mobility_flags & MOBILITY_MOVE))
			return FALSE
		if(isobj(L.loc) || ismob(L.loc))
			var/atom/O = L.loc
			O.relaymove(L, d)
			return TRUE
		if(!L.Process_Spacemove(d))
			return FALSE
	var/add_delay = max(world.tick_lag, M.cached_multiplicative_slowdown || 1.5)
	if(NSCOMPONENT(d) && EWCOMPONENT(d))
		add_delay *= SQRT_2
	M.set_glide_size(DELAY_TO_GLIDE_SIZE(add_delay))
	W.last_walk_delay = add_delay
	W.next_move = world.time + add_delay
	var/old_loc = M.loc
	var/moved = step(M, d)
	if(moved)
		if(M.throwing)
			M.throwing.finalize(FALSE)
		var/atom/movable/P = M.pulling
		if(P && !ismob(P) && P.density && M.loc != old_loc)
			M.setDir(turn(M.dir, 180))
		W.busy = TRUE
	return moved

/datum/agent_api/kepler/proc/_keep_walking(datum/kepler_discord_watch/W)
	set waitfor = FALSE
	if(W.walking)
		return
	W.walking = TRUE
	while(W.walk_dir && world.time <= W.walk_until && W.playing)
		var/mob/M = W.target_mob()
		if(!M || QDELETED(M) || M.client || M.stat != CONSCIOUS)
			break
		if(world.time < W.next_move)
			sleep(world.tick_lag)
			continue
		var/old_usr = usr
		usr = M
		_do_walk_step(W, M, W.walk_dir)
		usr = old_usr
		sleep(world.tick_lag)
	W.walking = FALSE

/datum/agent_api/kepler/proc/_open_slot_storage(mob/M, slot_id)
	var/obj/item/I = M.get_item_by_slot(slot_id)
	if(!I)
		return FALSE
	var/datum/component/storage/ST = I.GetComponent(/datum/component/storage)
	if(ST)
		return ST.show_to(M)
	return FALSE

/datum/agent_api/kepler/proc/_apply_press(datum/kepler_discord_watch/W, mob/M, key)
	var/static/list/zones = list(
		"zone8" = list(BODY_ZONE_HEAD, BODY_ZONE_PRECISE_MOUTH, BODY_ZONE_PRECISE_EYES),
		"zone5" = list(BODY_ZONE_CHEST),
		"zone2" = list(BODY_ZONE_PRECISE_GROIN),
		"zone4" = list(BODY_ZONE_R_ARM, BODY_ZONE_PRECISE_R_HAND),
		"zone6" = list(BODY_ZONE_L_ARM, BODY_ZONE_PRECISE_L_HAND),
		"zone1" = list(BODY_ZONE_R_LEG, BODY_ZONE_PRECISE_R_FOOT),
		"zone3" = list(BODY_ZONE_L_LEG, BODY_ZONE_PRECISE_L_FOOT),
	)
	var/list/parts = zones[key]
	if(parts)
		var/next_zone = parts[(parts.Find(M.zone_selected) % parts.len) + 1]
		var/atom/movable/screen/zone_sel/ZS = M.hud_used?.zone_select
		if(istype(ZS))
			ZS.set_selected_zone(next_zone, M)
		else
			M.zone_selected = next_zone
		return TRUE
	var/mob/living/L = isliving(M) ? M : null
	var/mob/living/carbon/C = iscarbon(M) ? M : null
	switch(key)
		if("help", "disarm", "grab", "harm")
			M.a_intent_change(key)
			return TRUE
		if("swap")
			M.swap_hand()
			return TRUE
		if("drop")
			if(M.stat == CONSCIOUS)
				M.dropItemToGround(M.get_active_held_item())
			return TRUE
		if("use")
			M.mode()
			return TRUE
		if("throw")
			if(C && M.stat == CONSCIOUS)
				C.toggle_throw_mode()
			return TRUE
		if("equip")
			M.quick_equip()
			return TRUE
		if("run", "sprint")
			M.toggle_move_intent(M)
			return TRUE
		if("crouch", "prone")
			if(L)
				L.set_resting(!L.resting, FALSE)
			return TRUE
		if("resist")
			if(L)
				L.resist()
			return TRUE
		if("unpull")
			M.stop_pulling()
			return TRUE
		if("bag")
			return _open_slot_storage(M, ITEM_SLOT_BACK)
		if("belt")
			return _open_slot_storage(M, ITEM_SLOT_BELT)
		if("pockets")
			return _open_slot_storage(M, ITEM_SLOT_LPOCKET) || _open_slot_storage(M, ITEM_SLOT_RPOCKET) || _open_slot_storage(M, ITEM_SLOT_ICLOTHING)
		if("buckle")
			if(L?.buckled)
				L.resist()
				return TRUE
			var/turf/T = get_turf(M)
			if(T && L)
				for(var/obj/structure/chair/CH in T)
					CH.MouseDrop(L, T, T, "mapwindow.map", "mapwindow.map", "left=1")
					return TRUE
			return FALSE
		if("attack")
			if(M.stat == CONSCIOUS)
				var/turf/front = get_step(M, M.dir)
				if(front)
					var/mob/living/target = locate() in front
					var/atom/hit = target || front
					hit.Click(front, "mapwindow.map", "left=1;button=left;icon-x=16;icon-y=16")
					return TRUE
			return FALSE
		if("face")
			M.setDir(turn(M.dir, 90))
			return TRUE
	return FALSE

/datum/agent_api/kepler/proc/_resolve_input_target(datum/kepler_discord_watch/W, mob/M, tid, tx, ty)
	var/atom/A = W.resolve_thing(text2num("[tid]"))
	if(A)
		return A
	var/turf/center = get_turf(M)
	var/nx = text2num("[tx]")
	var/ny = text2num("[ty]")
	if(center && isnum(nx) && isnum(ny))
		var/turf/T = locate(round(nx), round(ny), center.z)
		if(T && get_dist(center, T) <= KEPLER_WATCH_RADIUS + 1)
			return T
	return null

/datum/agent_api/kepler/proc/apply_play_input(datum/kepler_discord_watch/W, list/row)
	var/mob/M = W.target_mob()
	if(!M || QDELETED(M))
		return FALSE
	var/verb_do = row["do"]
	switch(verb_do)
		if("walk")
			var/d = text2num("[row["dir"]]") || 0
			var/mob/living/L = isliving(M) ? M : null
			if(d && L && (L.stat != CONSCIOUS || L.notransform || !(L.mobility_flags & MOBILITY_MOVE) || L.buckled || L.pulledby))
				W.walk_dir = 0
				return FALSE
			return _steer(W, d)
		if("say")
			if(GLOB.say_disabled || M.stat != CONSCIOUS)
				return FALSE
			if(world.time < W.next_speech)
				return FALSE
			var/msg = sanitize(copytext_char(trim("[row["text"]]"), 1, 256))
			if(length(msg))
				W.next_speech = world.time + 5
				M.say(msg)
				return TRUE
		if("emote")
			if(GLOB.say_disabled || M.stat != CONSCIOUS)
				return FALSE
			if(world.time < W.next_speech)
				return FALSE
			var/msg = sanitize(copytext_char(trim("[row["text"]]"), 1, 256))
			if(length(msg))
				W.next_speech = world.time + 5
				M.emote("me", 1, msg, TRUE)
				return TRUE
		if("answer")
			return W.submit_answer(row["ask"], row["value"])
		if("close")
			var/wid = row["window"]
			if(W.open_uis && W.open_uis[wid])
				var/datum/tgui/ui = W.open_uis[wid]
				W.open_uis -= wid
				if(ui && !QDELETED(ui))
					ui.close(can_be_suspended = FALSE)
			W.pages -= wid
			return TRUE
		if("link")
			return _handle_window_link(W, M, row["window"], row["href"])
		if("click", "double")
			if(M.stat != CONSCIOUS)
				return FALSE
			var/atom/A = _resolve_input_target(W, M, row["id"], row["x"], row["y"])
			if(!A)
				return FALSE
			var/params = kepler_discord_click_params(row)
			var/old_usr = usr
			usr = M
			if(verb_do == "click")
				A.Click(isturf(A) ? A : A.loc, "mapwindow.map", params)
			else
				A.DblClick(isturf(A) ? A : A.loc, "mapwindow.map", params)
			usr = old_usr
			W.busy = TRUE
			return TRUE
		if("drag")
			if(M.stat != CONSCIOUS)
				return FALSE
			var/atom/A = _resolve_input_target(W, M, row["id"], row["x"], row["y"])
			var/atom/over = _resolve_input_target(W, M, row["to"], row["tx"], row["ty"])
			if(!A || !over || A == over)
				return FALSE
			var/params = kepler_discord_click_params(row)
			var/old_usr = usr
			usr = M
			A.MouseDrop(over, isturf(A) ? A : A.loc, isturf(over) ? over : over.loc, "mapwindow.map", "mapwindow.map", params)
			usr = old_usr
			W.busy = TRUE
			return TRUE
		if("press")
			var/old_usr = usr
			usr = M
			. = _apply_press(W, M, row["key"])
			usr = old_usr
			W.busy = TRUE
			return .
		if("verb")
			var/old_usr = usr
			usr = M
			. = _apply_verb(W, M, row)
			usr = old_usr
			W.busy = TRUE
			return .
	return FALSE

/datum/agent_api/kepler/proc/_apply_verb(datum/kepler_discord_watch/W, mob/M, list/row)
	var/vid = row["verb"]
	var/atom/target = row["own"] ? M : W.resolve_thing(text2num("[row["id"]]"))
	switch(vid)
		if("status")
			if(SSsociostatic)
				W.push_line("<span class='notice'><b>Sociostatic Stability:</b> [SSsociostatic.stat_summary()]</span>")
			return TRUE
		if("setup")
			open_setup_window(W)
			return TRUE
		if("look")
			W.push_line("<span class='notice'>Location: [get_area(M) || "Unknown"] ([M.x],[M.y],[M.z])</span>")
			return TRUE
		if("respawn")
			var/turf/T = find_spawn_turf()
			if(T)
				M.forceMove(T)
				W.push_line("<span class='notice'>Redeployed to Airstrip 13 spawn point.</span>")
			return TRUE
		if("discord_who")
			var/list/names = list()
			for(var/client/C in GLOB.clients)
				names += "<b>[C.key]</b>"
			W.push_line("<b>Current Players:</b> [length(names) ? jointext(names, ", ") : "None"] (Total: [length(names)])")
			return TRUE
		if("discord_ooc")
			if(!GLOB.ooc_allowed)
				W.push_line("<span class='warning'>OOC is globally muted.</span>")
				return TRUE
			_discord_ooc_async(W, M)
			return TRUE
		if("discord_looc")
			if(!GLOB.ooc_allowed)
				W.push_line("<span class='warning'>LOOC is globally muted.</span>")
				return TRUE
			_discord_looc_async(W, M)
			return TRUE
		if("discord_help")
			W.push_line("<span class='notice'><b>Controls:</b> WASD/arrows move, left-click interacts, right-click opens menu, Tab opens commands, ? shows keys, T talks.</span>")
			return TRUE
		if("examinate", "examine")
			if(target)
				M.examinate(target)
				return TRUE
		if("pointed")
			if(target)
				M.pointed(target)
				return TRUE
		if("pulled")
			var/mob/living/L = isliving(M) ? M : null
			if(L && ismovable(target) && target != M && M.Adjacent(target))
				L.pulled(target)
				return TRUE
		if("interact")
			if(target && get_dist(M, target) <= 1)
				target.ui_interact(M)
				target.attack_hand(M)
				return TRUE
	if(target && istext(vid) && islist(target.verbs))
		var/list/offered = _verbs_of(M, target)
		if(offered[vid])
			for(var/V in target.verbs)
				if(kepler_discord_verb_id(V) == vid)
					if(target == M)
						call(target, V)()
					else
						call(target, V)(M)
					return TRUE
	return FALSE

/datum/agent_api/kepler/proc/_discord_ooc_async(datum/kepler_discord_watch/W, mob/M)
	set waitfor = FALSE
	var/msg = W.answer_prompt("What do you want to say in OOC?", "OOC", null, "text", null, TRUE)
	if(!istext(msg) || !W.playing || QDELETED(M))
		return
	msg = sanitize(trim(copytext_char(msg, 1, 513)))
	if(!length(msg))
		return
	to_chat(world, "<span class='ooc'><span class='prefix'>OOC:</span> <EM>[M.real_name]:</EM> <span class='message'>[msg]</span></span>")

/datum/agent_api/kepler/proc/_discord_looc_async(datum/kepler_discord_watch/W, mob/M)
	set waitfor = FALSE
	var/msg = W.answer_prompt("What do you want to say in Local OOC?", "LOOC", null, "text", null, TRUE)
	if(!istext(msg) || !W.playing || QDELETED(M))
		return
	msg = sanitize(trim(copytext_char(msg, 1, 513)))
	if(!length(msg))
		return
	var/turf/T = get_turf(M)
	if(!T)
		return
	for(var/mob/HM in hearers(7, T))
		to_chat(HM, "<span class='ooc'><span class='looc'><span class='prefix'>LOOC:</span> <EM>[M.real_name]:</EM> <span class='message'>[msg]</span></span></span>")

/datum/agent_api/kepler/proc/_handle_window_link(datum/kepler_discord_watch/W, mob/M, wid, href)
	if(!istext(href) || length(href) > 20000)
		return FALSE
	var/qpos = findtext(href, "?")
	var/qs = qpos ? copytext(href, qpos + 1) : href
	var/list/params = params2list(qs)
	if(params["tgui"] == "1")
		if(!istext(wid) || !W.open_uis)
			return FALSE
		var/datum/tgui/ui = W.open_uis[wid]
		if(!ui || QDELETED(ui))
			return FALSE
		var/msg_type = params["type"]
		var/list/payload = list()
		if(params["payload"])
			try
				var/decoded = json_decode(params["payload"])
				if(islist(decoded))
					payload = decoded
			catch
				return FALSE
		var/old_usr = usr
		usr = M
		ui.on_message(msg_type, payload, params)
		usr = old_usr
		return TRUE
	// Legacy byond://?... Topic() link shown in an open page or chat line
	var/src_ref = params["src"]
	if(!istext(src_ref) || !length(src_ref))
		return FALSE
	var/shown = FALSE
	var/list/page = istext(wid) ? W.pages[wid] : null
	if(page)
		shown = (page.len >= 8 && page[8] == src_ref) || findtextEx(page[5], src_ref)
	else
		for(var/list/line in W.lines)
			if(findtextEx(line[2], src_ref))
				shown = TRUE
				break
	if(!shown)
		return FALSE
	var/datum/D = locate(src_ref)
	if(!istype(D) || QDELETED(D))
		return FALSE
	var/old_usr = usr
	usr = M
	var/topic_res = D.Topic(qs, params)
	usr = old_usr
	if(istype(D, /datum/kepler_discord_setup_window))
		return topic_res ? TRUE : FALSE
	return TRUE

// --- Global Hooks (Chat, Sound, TGUI) -----------------------------------------

/// Returns the active Discord watch for a clientless mob, or null.
/proc/kepler_discord_watch_for_mob(mob/M)
	if(!M || M.client)
		return null
	var/datum/agent_api/kepler/KAPI = agent_api()
	if(!istype(KAPI) || !KAPI.watches)
		return null
	for(var/did in KAPI.watches)
		var/datum/kepler_discord_watch/W = KAPI.watches[did]
		if(W && W.target_mob() == M)
			return W
	return null

/// Appends active Discord-playing mobs within sound range to playsound's listeners list.
/proc/kepler_discord_collect_sound_listeners(list/listeners, turf/turf_source, source_z, maxdistance, ignore_walls)
	var/datum/agent_api/kepler/KAPI = agent_api()
	if(!istype(KAPI) || !KAPI.watches || !KAPI.watches.len)
		return
	for(var/did in KAPI.watches)
		var/datum/kepler_discord_watch/W = KAPI.watches[did]
		if(!W || !W.playing)
			continue
		var/mob/M = W.target_mob()
		if(!M || QDELETED(M) || M.client)
			continue
		var/turf/MT = get_turf(M)
		if(!MT || MT.z != source_z)
			continue
		if(get_dist(MT, turf_source) > maxdistance)
			continue
		if(!ignore_walls && !(M in hearers(maxdistance, turf_source)))
			continue
		listeners |= M

/// Routes global sound_to_playing_players() calls to active Discord-playing mobs.
/proc/kepler_discord_sound_to_all(volume, vary, frequency, channel, pressure_affected, sound/S)
	var/datum/agent_api/kepler/KAPI = agent_api()
	if(!istype(KAPI) || !KAPI.watches || !KAPI.watches.len)
		return
	for(var/did in KAPI.watches)
		var/datum/kepler_discord_watch/W = KAPI.watches[did]
		if(!W || !W.playing)
			continue
		var/mob/M = W.target_mob()
		if(!M || QDELETED(M) || M.client)
			continue
		M.playsound_local(M, null, volume, vary, frequency, null, channel, pressure_affected, S)

/// Plays periodic area ambience stingers for active Discord-only players.
/proc/kepler_discord_tick_ambience()
	var/datum/agent_api/kepler/KAPI = agent_api()
	if(!istype(KAPI) || !KAPI.watches || !KAPI.watches.len)
		return
	for(var/did in KAPI.watches)
		var/datum/kepler_discord_watch/W = KAPI.watches[did]
		if(!W || !W.playing)
			continue
		var/mob/M = W.target_mob()
		if(!M || QDELETED(M) || M.client || M.stat == DEAD)
			continue
		if(world.time < W.next_ambience)
			continue
		var/area/cur_area = get_area(M)
		if(!cur_area)
			continue
		if(islist(cur_area.ambientsounds) && cur_area.ambientsounds.len)
			var/snd = pick(cur_area.ambientsounds)
			if(snd)
				W.hear_file(sound(snd, repeat = 0, wait = 0, volume = 25, channel = CHANNEL_AMBIENCE))
		W.next_ambience = world.time + rand(cur_area.min_ambience_cooldown || 30 SECONDS, cur_area.max_ambience_cooldown || 90 SECONDS)

/// Routes to_chat HTML lines into an active Discord Activity player's chat buffer.
/proc/kepler_discord_capture_chat(target, html)
	var/datum/agent_api/kepler/KAPI = agent_api()
	if(!istype(KAPI) || !KAPI.watches || !KAPI.watches.len || !istext(html))
		return
	if(target == world)
		for(var/did in KAPI.watches)
			var/datum/kepler_discord_watch/W = KAPI.watches[did]
			W?.push_line(html)
		return
	if(islist(target))
		for(var/entry in target)
			if(ismob(entry))
				var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(entry)
				W?.push_line(html)
		return
	if(ismob(target))
		var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(target)
		W?.push_line(html)

/// TRUE when at least one Discord Activity watch is active on this server.
/proc/kepler_discord_has_watchers()
	var/datum/agent_api/kepler/KAPI = agent_api()
	return istype(KAPI) && KAPI.watches && KAPI.watches.len > 0

/// Mirrors a client-only flick() animation state onto A.icon_state while Discord watchers exist
/// so delta frames transmit the opening/closing/deny animation until update_icon() restores it.
/proc/kepler_discord_flick(atom/A, anim_state)
	if(!A || !anim_state || !kepler_discord_has_watchers())
		return
	A.icon_state = anim_state

/// Builds a TGUI 5 window.update() envelope matching tgui.html expectations.
/proc/_kepler_tgui_message_json(datum/kepler_discord_watch/W, datum/tgui/ui, custom_data = null, with_static = FALSE)
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	var/list/payload = list(
		"config" = list(
			"title" = ui.title,
			"status" = ui.status,
			"interface" = ui.interface,
			"window" = list("key" = wid, "size" = ui.window_size, "fancy" = FALSE, "locked" = FALSE),
			"client" = list("ckey" = W.ckey, "address" = "127.0.0.1", "computer_id" = "discord"),
			"user" = list("name" = "[ui.user]", "observer" = isobserver(ui.user)),
		),
	)
	var/data = custom_data || ui.src_object.ui_data(ui.user)
	if(data)
		payload["data"] = data
	if(with_static)
		var/sdata = ui.src_object.ui_static_data(ui.user)
		if(sdata)
			payload["static_data"] = sdata
	if(ui.src_object.tgui_shared_states)
		payload["shared"] = ui.src_object.tgui_shared_states
	return json_encode(list("type" = "update", "payload" = payload))

/// Opens a virtual TGUI window for a Discord-only player (no DreamSeeker client).
/proc/kepler_discord_open_tgui(datum/tgui/ui)
	if(!ui || !ui.user)
		return FALSE
	var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	ui.process_status()
	if(ui.status < UI_UPDATE)
		return FALSE
	ui.opened_at = world.time
	ui.initialized = TRUE
	LAZYINITLIST(W.open_uis)
	W.open_uis[wid] = ui
	var/html = SStgui?.basehtml || "<html><body><div id='react-root'></div></body></html>"
	html = replacetextEx(html, "\[tgui:windowId]", wid)
	html = replacetextEx(html, "\[tgui:strictMode]", "0")
	// Load CSS/JS directly without crossOrigin='anonymous' or CSSOM .sheet.rules checks that fail in opaque-origin iframes.
	var/assets_html = "<link rel=\"stylesheet\" href=\"tgui.bundle.css\">\n<script>(function(){var s=document.createElement('script');s.src='tgui.bundle.js';s.async=false;document.body.appendChild(s);})();</script>\n"
	html = replacetextEx(html, "<!-- tgui:assets -->\n", assets_html)
	var/payload = _kepler_tgui_message_json(W, ui, null, TRUE)
	var/open_ser = ++W.serial
	var/data_ser = ++W.serial
	W.pages[wid] = list(
		open_ser,
		ui.title || "[ui.interface]",
		560,
		420,
		html,
		payload,
		data_ser,
		REF(ui.src_object),
	)
	SStgui.on_open(ui)
	return TRUE

/// Sends an updated TGUI payload to a Discord-only player's virtual window.
/proc/kepler_discord_update_tgui(datum/tgui/ui, custom_data = null, with_static = FALSE)
	if(!ui || !ui.user)
		return FALSE
	var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W || !W.open_uis)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	if(!(wid in W.open_uis))
		return FALSE
	var/list/page = W.pages[wid]
	if(!page)
		return FALSE
	page[6] = _kepler_tgui_message_json(W, ui, custom_data, with_static)
	page[7] = ++W.serial
	return TRUE

/// Removes a closed virtual TGUI window from a Discord player's watch state.
/proc/kepler_discord_close_tgui(datum/tgui/ui)
	if(!ui || !ui.user)
		return FALSE
	var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	if(W.open_uis)
		W.open_uis -= wid
	if(W.pages)
		W.pages -= wid
	W.serial++
	return TRUE

#undef KEPLER_WATCH_RADIUS
#undef KEPLER_WATCH_PART
#undef KEPLER_WATCH_MAX_BYTES
#undef KEPLER_WATCH_MAX_ICONS
#undef KEPLER_WATCH_MAX_APPEARANCES
#undef KEPLER_WATCH_MAX_THINGS
#undef KEPLER_WATCH_RECENT
#undef KEPLER_WATCH_RATE
#undef KEPLER_WATCH_RATE_BUSY
#undef KEPLER_WATCH_IDLE
#undef KEPLER_WATCH_WHOLE
#undef KEPLER_PLAY_HOLD
#undef KEPLER_PLAY_LINES
#undef KEPLER_PLAY_LINE_LEN
#undef KEPLER_PLAY_SOUNDS
#undef KEPLER_PLAY_SOUND_AGE
#undef KEPLER_PLAY_MENU
#undef KEPLER_PLAY_ANSWER
#undef KEPLER_DISCORD_SETUP_WINDOW
