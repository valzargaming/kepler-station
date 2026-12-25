// Discord Activity (discord-app.valzargaming.com) full watch & play bridge for Kepler Station.
// Implements discord_watch and discord_play over civ13-core's agent_api.dm (swift=1),
// matching Civ13/tools/discord_activity scene.js, play.js, and game-page.js wire contracts.

#define KEPLER_WATCH_RADIUS 7
#define KEPLER_WATCH_PART 24000
#define KEPLER_WATCH_RATE 25
#define KEPLER_WATCH_IDLE 300
#define KEPLER_DISCORD_CHAT_LIMIT 120
#define KEPLER_DISCORD_MOVE_DELAY 2

/mob/living
	var/discord_owner_id = null

/datum/kepler_discord_watch
	var/id = 0
	var/discord_id = null
	var/ckey = null
	var/datum/weakref/target_ref = null
	var/playing = FALSE
	var/last_seen = 0
	var/next_move = 0
	var/frame_seq = 0
	var/last_text = null
	var/next_thing_id = 1
	var/list/thing_refs = null // "[thing_id]" -> weakref(atom)
	var/list/atom_to_id = null // "[REF(atom)]" -> thing_id
	var/list/pending_lines = null // buffered chat HTML lines
	var/list/open_uis = null // window_id -> /datum/tgui
	var/list/pending_pages = null // window_id -> list(title, width, height, html)
	var/list/pending_page_data = null // window_id -> json string
	var/list/dirty_pages = null // window_id -> TRUE if html needs resend

/datum/kepler_discord_watch/proc/target_mob()
	return target_ref ? target_ref.resolve() : null

/datum/kepler_discord_watch/proc/register_thing(atom/A)
	if(!A)
		return 0
	LAZYINITLIST(thing_refs)
	LAZYINITLIST(atom_to_id)
	var/r = REF(A)
	var/tid = atom_to_id[r]
	if(tid)
		return tid
	tid = next_thing_id++
	atom_to_id[r] = tid
	thing_refs["[tid]"] = WEAKREF(A)
	return tid

/datum/kepler_discord_watch/proc/resolve_thing(tid)
	if(!thing_refs || !tid)
		return null
	var/datum/weakref/W = thing_refs["[tid]"]
	return W ? W.resolve() : null

/datum/kepler_discord_watch/proc/push_line(html)
	if(!istext(html) || !length(html))
		return
	LAZYINITLIST(pending_lines)
	pending_lines += copytext(html, 1, 2048)
	if(pending_lines.len > KEPLER_DISCORD_CHAT_LIMIT)
		pending_lines.Cut(1, 2)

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

	var/watch_id = text2num("[req["watch"]]")
	var/part = max(1, round(text2num("[req["part"]]") || 1))
	var/datum/kepler_discord_watch/W = KAPI.get_or_create_watch(discord_id, linked_ckey, M, watch_id, want_new)
	if(part > 1)
		var/req_frame = text2num("[req["frame"]]")
		if(!W.last_text || (req_frame && req_frame != W.frame_seq))
			agent_fail("watch_gone", "frame changed or expired")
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
	if(!istext(discord_id) || !length(discord_id) || !watch_id)
		agent_fail("watch_gone", "Watch session ended.")
	var/datum/kepler_discord_watch/W = KAPI.get_watch(discord_id, watch_id)
	var/mob/M = W?.target_mob()
	if(!W || !M || QDELETED(M))
		agent_fail("watch_gone", "Watch session ended.")
	if(M.client)
		W.playing = FALSE
		agent_fail("refused", "You are currently connected in DreamSeeker with this character.")
	var/linked_ckey = KAPI.resolve_discord_ckey(discord_id)
	if(linked_ckey && W.ckey != linked_ckey)
		agent_fail("refused", "Discord account linkage changed.")
	W.last_seen = world.time

	switch(op)
		if("start")
			W.playing = TRUE
			W.push_line("<span class='notice'><b>KSCC13 Discord Link active.</b> Welcome to Airstrip 13, [M.real_name].</span>")
			return list("ok" = TRUE, "playing" = TRUE)
		if("stop")
			W.playing = FALSE
			KAPI.close_all_watch_uis(W)
			return list("ok" = TRUE, "playing" = FALSE)
		if("join", "setup")
			W.playing = TRUE
			return list("ok" = TRUE, "playing" = TRUE)
		if("commands")
			return list(
				"tabs" = list(
					"Kepler" = list(
						"status" = "Sociostatic Status",
						"look" = "Look Around",
						"respawn" = "Redeploy at Outpost",
					),
				),
			)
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
			return list("ok" = TRUE, "applied" = applied)
	agent_fail("unknown_action", "Unsupported discord_play op.")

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
	kepler_assign_character(H, "soldier", KEPLER_ORIGIN_SETTLER, null, FALSE)
	H.equipOutfit(/datum/outfit/kepler_trooper)
	H.update_body()
	H.regenerate_icons()
	COMPILE_OVERLAYS(H)
	H.update_icons()
	return H

/datum/agent_api/kepler/proc/get_or_create_watch(discord_id, linked_ckey, mob/M, requested_id, start_playing = FALSE)
	LAZYINITLIST(watches)
	var/datum/kepler_discord_watch/W = watches[discord_id]
	var/mob/cur = W?.target_mob()
	if(!W || (requested_id && W.id != requested_id) || W.ckey != linked_ckey || !cur || QDELETED(cur) || cur != M)
		if(W)
			close_all_watch_uis(W)
		W = new
		W.id = ++watch_seq
		W.discord_id = discord_id
		W.ckey = linked_ckey
		W.target_ref = WEAKREF(M)
		W.last_seen = world.time
		W.playing = start_playing ? TRUE : FALSE
		watches[discord_id] = W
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
		if(!W || !W.target_mob() || (world.time - W.last_seen > KEPLER_WATCH_IDLE * 10))
			if(W)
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
	W.pending_pages = null
	W.pending_page_data = null
	W.dirty_pages = null

/datum/agent_api/kepler/proc/build_watch_frame(datum/kepler_discord_watch/W)
	var/mob/M = W.target_mob()
	var/turf/center = get_turf(M)
	var/x1 = max(1, (center ? center.x : 1) - KEPLER_WATCH_RADIUS)
	var/y1 = max(1, (center ? center.y : 1) - KEPLER_WATCH_RADIUS)
	var/x2 = min(world.maxx, (center ? center.x : 1) + KEPLER_WATCH_RADIUS)
	var/y2 = min(world.maxy, (center ? center.y : 1) + KEPLER_WATCH_RADIUS)
	var/z = center ? center.z : 1

	var/list/icons = list()
	var/list/appearances = list()
	var/list/cells = list()
	var/list/screen_out = list()
	var/list/names_out = list()
	var/list/icon_map = list()
	var/list/app_map = list()
	var/list/rt_state = list("count" = 0)
	var/me_id = W.register_thing(M)
	names_out["[me_id]"] = M.name

	if(center)
		for(var/turf/T in block(locate(x1, y1, z), locate(x2, y2, z)))
			var/t_app = _watch_register_appearance(T, icons, appearances, icon_map, app_map, rt_state)
			var/a_app = 0
			var/list/row = list(T.x, T.y, a_app, t_app)
			for(var/atom/movable/AM in T.contents)
				if(AM.invisibility > M.see_invisible || AM.alpha <= 0)
					continue
				if(AM.plane in list(BLACKNESS_PLANE, EMISSIVE_BLOCKER_PLANE, EMISSIVE_PLANE, EMISSIVE_UNBLOCKABLE_PLANE, LIGHTING_PLANE, O_LIGHTING_VISUAL_PLANE, BYOND_LIGHTING_PLANE))
					continue
				if(istype(AM, /atom/movable/lighting_object))
					continue
				if(AM.flags_1 & OVERLAY_QUEUED_1)
					COMPILE_OVERLAYS(AM)
				var/obj_app = _watch_register_appearance(AM, icons, appearances, icon_map, app_map, rt_state)
				if(!obj_app)
					continue
				var/tid = W.register_thing(AM)
				names_out["[tid]"] = AM.name
				row += list(obj_app, AM.step_x || 0, AM.step_y || 0, tid, 0)
			cells += list(row)

	if(M.hud_used)
		for(var/atom/movable/screen/S in M.hud_used.static_inventory)
			var/s_app = _watch_register_appearance(S, icons, appearances, icon_map, app_map, rt_state)
			var/sid = W.register_thing(S)
			screen_out += list(list(s_app, S.screen_loc, sid, S.name))

	// Flush pending chat lines and TGUI window updates
	var/list/lines_out = list()
	if(W.pending_lines?.len)
		lines_out = W.pending_lines.Copy()
		W.pending_lines.Cut()
	var/list/open_out = list()
	var/list/pages_out = list()
	var/list/data_out = list()
	if(W.open_uis)
		for(var/wid in W.open_uis)
			open_out += wid
			if(W.dirty_pages?[wid] && W.pending_pages?[wid])
				pages_out[wid] = W.pending_pages[wid]
			if(W.pending_page_data?[wid])
				data_out[wid] = W.pending_page_data[wid]
		W.dirty_pages = null

	return list(
		"region" = list(x1, y1, x2, y2, z),
		"center" = list(center ? center.x : 1, center ? center.y : 1),
		"me" = me_id,
		"name" = M.name,
		"reset" = 1,
		"flat" = 1,
		"playing" = W.playing ? 1 : 0,
		"icons" = icons,
		"appearances" = appearances,
		"cells" = cells,
		"gone" = list(),
		"names" = names_out,
		"screen" = screen_out,
		"plane_masters" = list(),
		"see_invisible" = M.see_invisible,
		"play" = list(
			"on" = list(),
			"stat" = SSsociostatic ? list("Sociostatic Stability: [SSsociostatic.stat_summary()]") : list(),
			"lines" = lines_out,
			"asks" = list(),
			"open" = open_out,
			"pages" = pages_out,
			"data" = data_out,
		),
	)

/// Exports an unnamed runtime icon (e.g. blended human body) as base64 DMI bytes.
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

/datum/agent_api/kepler/proc/_watch_register_icon(icon_ref, list/icons, list/icon_map, list/rt_state)
	if(!icon_ref)
		return 0
	var/named = isfile(icon_ref) && length("[icon_ref]")
	var/key = named ? "file:[icon_ref]" : "ref:\ref[icon_ref]"
	if(key in icon_map)
		return icon_map[key]
	var/list/row
	if(named)
		row = list("source" = "[icon_ref]")
	else
		var/b64 = null
		if(rt_state && rt_state["count"] < 64)
			b64 = kepler_discord_icon_base64(icon_ref)
			if(b64)
				rt_state["count"]++
		row = b64 ? list("source" = null, "base64" = b64) : list("source" = null)
	icons += list(row)
	var/icon_id = icons.len
	icon_map[key] = icon_id
	return icon_id

/datum/agent_api/kepler/proc/_watch_register_appearance(source, list/icons, list/appearances, list/icon_map, list/app_map, list/rt_state, parent_icon = null, depth = 0)
	if(!source)
		return 0
	// Use /image instead of /mutable_appearance because Kepler's /mutable_appearance/New()
	// unconditionally resets plane to FLOAT_PLANE (-32767).
	var/image/MA = new(source)
	var/eff_plane = MA.plane
	if(isatom(source))
		var/atom/SA = source
		eff_plane = SA.plane
	if(eff_plane in list(BLACKNESS_PLANE, EMISSIVE_BLOCKER_PLANE, EMISSIVE_PLANE, EMISSIVE_UNBLOCKABLE_PLANE, LIGHTING_PLANE, O_LIGHTING_VISUAL_PLANE, BYOND_LIGHTING_PLANE))
		return 0
	var/eff_icon = MA.icon || parent_icon
	var/icon_id = _watch_register_icon(eff_icon, icons, icon_map, rt_state)
	var/list/over = list()
	var/list/under = list()
	if(depth < 3)
		for(var/O in MA.overlays)
			var/oid = _watch_register_appearance(O, icons, appearances, icon_map, app_map, rt_state, eff_icon, depth + 1)
			if(oid)
				over += oid
		for(var/U in MA.underlays)
			var/uid = _watch_register_appearance(U, icons, appearances, icon_map, app_map, rt_state, eff_icon, depth + 1)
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
	var/key = "[icon_id]|[MA.icon_state]|[MA.dir]|[MA.layer]|[eff_plane]|[MA.pixel_x]|[MA.pixel_y]|[MA.alpha]|[MA.blend_mode]|[MA.appearance_flags]|[MA.invisibility]|[MA.mouse_opacity]|[col_key]|[t_key]|[MA.maptext]|[over_key]|[under_key]"
	if(key in app_map)
		return app_map[key]
	var/list/entry = list(
		"icon" = icon_id,
		"icon_state" = "[MA.icon_state]",
		"dir" = MA.dir || SOUTH,
		"layer" = MA.layer,
		"plane" = eff_plane,
		"pixel_x" = MA.pixel_x,
		"pixel_y" = MA.pixel_y,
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
	appearances += list(entry)
	var/app_id = appearances.len
	app_map[key] = app_id
	return app_id

/datum/agent_api/kepler/proc/build_menu_things(datum/kepler_discord_watch/W, list/req)
	var/mob/M = W.target_mob()
	var/list/things = list()
	var/atom/target = W.resolve_thing(text2num("[req["id"]]"))
	var/turf/T = target ? get_turf(target) : null
	if(!T && isnum(text2num("[req["x"]]")) && isnum(text2num("[req["y"]]")))
		var/turf/center = get_turf(M)
		if(center)
			T = locate(text2num("[req["x"]]"), text2num("[req["y"]]"), center.z)
	if(T)
		if(target && target != M)
			things += list(list(
				"id" = W.register_thing(target),
				"name" = target.name,
				"here" = 1,
				"commands" = list("examine" = "Examine", "interact" = "Interact / Use"),
			))
		for(var/atom/movable/AM in T.contents)
			if(AM == target || AM == M)
				continue
			things += list(list(
				"id" = W.register_thing(AM),
				"name" = AM.name,
				"here" = 0,
				"commands" = list("examine" = "Examine", "interact" = "Interact / Use"),
			))
	things += list(list(
		"me" = 1,
		"name" = M.name,
		"here" = 0,
		"commands" = list("status" = "Sociostatic Status", "look" = "Look Around"),
	))
	return things

/datum/agent_api/kepler/proc/apply_play_input(datum/kepler_discord_watch/W, list/row)
	var/mob/M = W.target_mob()
	if(!M || QDELETED(M))
		return FALSE
	var/verb_do = row["do"]
	switch(verb_do)
		if("walk")
			var/mob/living/L = M
			if(istype(L) && (L.stat != CONSCIOUS || L.notransform || !(L.mobility_flags & MOBILITY_MOVE) || L.buckled || L.pulledby))
				return FALSE
			if(world.time < W.next_move)
				return FALSE
			var/d = text2num("[row["dir"]]")
			if(d in list(NORTH, SOUTH, EAST, WEST, NORTHEAST, NORTHWEST, SOUTHEAST, SOUTHWEST))
				W.next_move = world.time + KEPLER_DISCORD_MOVE_DELAY
				step(M, d)
				return TRUE
		if("say")
			if(GLOB.say_disabled || M.stat != CONSCIOUS)
				return FALSE
			var/msg = sanitize(copytext(trim("[row["text"]]"), 1, 256))
			if(length(msg))
				M.say(msg)
				return TRUE
		if("emote")
			if(GLOB.say_disabled || M.stat != CONSCIOUS)
				return FALSE
			var/msg = sanitize(copytext(trim("[row["text"]]"), 1, 256))
			if(length(msg))
				M.emote("me", 1, msg, TRUE)
				return TRUE
		if("click", "double")
			if(M.stat != CONSCIOUS)
				return FALSE
			var/atom/target = W.resolve_thing(text2num("[row["id"]]"))
			if(!target)
				var/turf/center = get_turf(M)
				var/tx = text2num("[row["x"]]")
				var/ty = text2num("[row["y"]]")
				if(center && isnum(tx) && isnum(ty))
					target = locate(tx, ty, center.z)
			if(!target)
				return FALSE
			if(get_dist(M, target) <= 1 && istype(target, /obj/machinery))
				target.ui_interact(M)
				target.attack_hand(M)
			else
				target.examine(M)
			return TRUE
		if("verb")
			return _apply_verb(W, M, row)
		if("link")
			return _handle_window_link(W, M, row["window"], row["href"])
		if("close")
			var/wid = row["window"]
			if(W.open_uis && W.open_uis[wid])
				var/datum/tgui/ui = W.open_uis[wid]
				W.open_uis -= wid
				if(ui && !QDELETED(ui))
					ui.close(can_be_suspended = FALSE)
			return TRUE
	return FALSE

/datum/agent_api/kepler/proc/_apply_verb(datum/kepler_discord_watch/W, mob/M, list/row)
	var/vid = row["verb"]
	var/atom/target = W.resolve_thing(text2num("[row["id"]]"))
	switch(vid)
		if("status")
			if(SSsociostatic)
				W.push_line("<span class='notice'><b>Sociostatic Stability:</b> [SSsociostatic.stat_summary()]</span>")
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
		if("examine")
			if(target)
				W.push_line("<span class='notice'><b>[target.name]</b>: [target.desc]</span>")
				return TRUE
		if("interact")
			if(target && get_dist(M, target) <= 1)
				target.ui_interact(M)
				target.attack_hand(M)
				return TRUE
	return FALSE

/datum/agent_api/kepler/proc/_handle_window_link(datum/kepler_discord_watch/W, mob/M, wid, href)
	if(!istext(wid) || !istext(href) || !W.open_uis)
		return FALSE
	var/datum/tgui/ui = W.open_uis[wid]
	if(!ui || QDELETED(ui))
		return FALSE
	var/qpos = findtext(href, "?")
	var/qs = qpos ? copytext(href, qpos + 1) : href
	var/list/params = params2list(qs)
	if(params["tgui"] != "1")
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

/// Opens a virtual TGUI window for a Discord-only player (no DreamSeeker client).
/proc/kepler_discord_open_tgui(datum/tgui/ui)
	if(!ui || !ui.user)
		return FALSE
	var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W)
		return FALSE
	LAZYINITLIST(W.open_uis)
	LAZYINITLIST(W.pending_pages)
	LAZYINITLIST(W.pending_page_data)
	LAZYINITLIST(W.dirty_pages)
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	ui.initialized = TRUE
	ui.status = UI_INTERACTIVE
	W.open_uis[wid] = ui
	var/html = SStgui?.basehtml || "<html><body><div id='react-root'></div></body></html>"
	html = replacetextEx(html, "\[tgui:windowId]", wid)
	html = replacetextEx(html, "\[tgui:strictMode]", "0")
	html = replacetextEx(html, "<!-- tgui:assets -->\n", "<script>Byond.loadCss('tgui.bundle.css', true);Byond.loadJs('tgui.bundle.js', true);</script>\n")
	W.pending_pages[wid] = list(
		"title" = ui.title || "[ui.interface]",
		"width" = 560,
		"height" = 420,
		"html" = html,
	)
	W.dirty_pages[wid] = TRUE
	W.pending_page_data[wid] = json_encode(list(
		"config" = list(
			"title" = ui.title,
			"status" = ui.status,
			"interface" = ui.interface,
			"window" = list("key" = wid, "size" = ui.window_size, "fancy" = FALSE, "locked" = FALSE),
			"client" = list("ckey" = W.ckey, "address" = "127.0.0.1", "computer_id" = "discord"),
			"user" = list("name" = "[ui.user]", "observer" = isobserver(ui.user)),
		),
		"data" = ui.src_object.ui_data(ui.user),
	))
	SStgui.on_open(ui)
	return TRUE

/// Sends an updated TGUI payload to a Discord-only player's virtual window.
/proc/kepler_discord_update_tgui(datum/tgui/ui, custom_data = null)
	if(!ui || !ui.user)
		return FALSE
	var/datum/kepler_discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W || !W.open_uis)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	if(!(wid in W.open_uis))
		return FALSE
	LAZYINITLIST(W.pending_page_data)
	W.pending_page_data[wid] = json_encode(list(
		"config" = list(
			"title" = ui.title,
			"status" = ui.status,
			"interface" = ui.interface,
			"window" = list("key" = wid, "size" = ui.window_size, "fancy" = FALSE, "locked" = FALSE),
			"client" = list("ckey" = W.ckey, "address" = "127.0.0.1", "computer_id" = "discord"),
			"user" = list("name" = "[ui.user]", "observer" = isobserver(ui.user)),
		),
		"data" = custom_data || ui.src_object.ui_data(ui.user),
	))
	return TRUE

#undef KEPLER_WATCH_RADIUS
#undef KEPLER_WATCH_PART
#undef KEPLER_WATCH_RATE
#undef KEPLER_WATCH_IDLE
#undef KEPLER_DISCORD_CHAT_LIMIT
#undef KEPLER_DISCORD_MOVE_DELAY
