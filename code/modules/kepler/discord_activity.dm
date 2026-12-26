// Discord Activity (discord-app.valzargaming.com) 1:1 watch & play integration for Kepler Station.
// Built on core/core/modules/discord/discord_activity.dm (/datum/discord_activity/kepler and
// /datum/kepler_discord_watch extending /datum/discord_watch), preserving KSCC13 authorization,
// character setup/join, clientless HUD & storage, hotkeys, menus, sounds, and virtual TGUI.

#define KEPLER_DISCORD_SETUP_WINDOW "kepler_discord_setup"

/mob/living
	var/discord_owner_id = null

/datum/kepler_discord_watch
	parent_type = /datum/discord_watch
	max_line_len = 4096
	var/datum/kepler_discord_setup_window/setup_window = null

/datum/kepler_discord_watch/hear_file(sound/S, default_falloff = SOUND_RANGE)
	return ..(S, default_falloff)

/datum/kepler_discord_watch/proc/hear_area(area/A)
	if(!A)
		last_area = null
		hear_loop(CHANNEL_BUZZ, null, 0)
		return
	last_area = A
	hear_loop(CHANNEL_BUZZ, 'sound/ambience/shipambience.ogg', 25)
	if(!next_ambience)
		next_ambience = world.time + rand(A.min_ambience_cooldown || 30 SECONDS, A.max_ambience_cooldown || 90 SECONDS)

// --- Kepler Discord Activity Service ------------------------------------------

/datum/discord_activity/kepler
	standard_icon_prefix = "icons/"
	var/tmp/list/discord_profiles = null

/datum/discord_activity/kepler/New()
	..()
	blocked_planes = list(
		BLACKNESS_PLANE,
		EMISSIVE_BLOCKER_PLANE,
		EMISSIVE_PLANE,
		EMISSIVE_UNBLOCKABLE_PLANE,
		LIGHTING_PLANE,
		O_LIGHTING_VISUAL_PLANE,
		BYOND_LIGHTING_PLANE,
	)
	if(agent_api_instance && istype(agent_api_instance, /datum/agent_api/kepler))
		var/datum/agent_api/kepler/KAPI = agent_api_instance
		LAZYINITLIST(KAPI.watches)
		LAZYINITLIST(KAPI.discord_profiles)
		watches = KAPI.watches
		discord_profiles = KAPI.discord_profiles
	else
		LAZYINITLIST(watches)
		LAZYINITLIST(discord_profiles)

// --- Access, Resolution & Watch Lifecycle -------------------------------------

/datum/discord_activity/kepler/proc/discord_play_enabled()
	return !fexists("config/discord_play_disabled.txt")

/datum/discord_activity/kepler/resolve_discord_ckey(discord_id)
	. = ..()
	if(.)
		return .
	if(!istext(discord_id) || !length(discord_id))
		return null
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

/datum/discord_activity/kepler/proc/find_player_mob(target_ckey)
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

/datum/discord_activity/kepler/proc/find_discord_owned_mob(discord_id)
	if(!discord_id)
		return null
	for(var/mob/living/M in GLOB.mob_list)
		if(M && !QDELETED(M) && M.discord_owner_id == discord_id && M.stat != DEAD)
			return M
	return null

/datum/discord_activity/kepler/resolve_watch_mob(datum/A, discord_id, list/req)
	var/want_new = req["new"] ? TRUE : FALSE
	var/linked_ckey = resolve_discord_ckey(discord_id)
	var/mob/M = linked_ckey ? find_player_mob(linked_ckey) : null
	if(!M)
		M = find_discord_owned_mob(discord_id)
	if(!M && (want_new || !linked_ckey))
		if(!discord_play_enabled())
			fail("closed", "Discord-only play is currently disabled on this server.")
		var/spawn_ckey = linked_ckey || "d_[copytext(discord_id, 1, 24)]"
		M = spawn_discord_character(discord_id, spawn_ckey)
		if(!M)
			fail("absent", "Could not allocate an Airstrip 13 spawn point right now.")
	if(!M)
		fail("absent", "No active character found. Use New character to deploy to Airstrip 13.")
	return M

/datum/discord_activity/kepler/validate_watch_target(datum/discord_watch/W, list/req)
	var/mob/cur = W?.target_mob()
	if(!cur || QDELETED(cur))
		return FALSE
	var/linked_ckey = resolve_discord_ckey(W.discord_id)
	var/mob/expected = (linked_ckey ? find_player_mob(linked_ckey) : null) || find_discord_owned_mob(W.discord_id)
	if(expected && expected != cur)
		return FALSE
	return TRUE

/datum/discord_activity/kepler/check_play_access(datum/A, datum/discord_watch/W, mob/M, list/req)
	var/linked_ckey = resolve_discord_ckey(W.discord_id)
	if(linked_ckey && W.ckey != linked_ckey)
		return "Discord account linkage changed."
	return null

/datum/discord_activity/kepler/new_watch()
	var/datum/kepler_discord_watch/W = new
	W.dump = new_appearance_table()
	return W

/datum/discord_activity/kepler/on_watch_created(datum/discord_watch/W, mob/M, list/req)
	if(!W.ckey)
		W.ckey = M?.ckey || "d_[copytext(W.discord_id, 1, 24)]"
	if(req && req["new"])
		W.playing = TRUE
	if(W.playing)
		ensure_discord_hud(M)

/datum/discord_activity/kepler/on_watch_reaped(datum/discord_watch/W)
	W.walk_dir = 0
	close_all_watch_uis(W)

/datum/discord_activity/kepler/reap_idle_watches()
	if(!watches)
		return
	for(var/did in watches.Copy())
		var/datum/discord_watch/W = watches[did]
		if(!W || !W.target_mob())
			if(W)
				on_watch_reaped(W)
			watches -= did
	..()

/datum/discord_activity/kepler/proc/close_all_watch_uis(datum/discord_watch/W)
	if(!W)
		return
	if(W.modern_uis)
		for(var/wid in W.modern_uis.Copy())
			var/datum/tgui/ui = W.modern_uis[wid]
			W.modern_uis -= wid
			if(ui && !QDELETED(ui))
				ui.close(can_be_suspended = FALSE)
	close_all_windows(W)

// --- Frame & HUD Hooks --------------------------------------------------------

/datum/discord_activity/kepler/on_before_frame(datum/discord_watch/W, mob/M, list/req)
	var/turf/center = get_turf(M)
	if(W.playing && center)
		var/area/cur_area = get_area(center)
		if(cur_area && cur_area != W.last_area)
			var/datum/kepler_discord_watch/KW = W
			if(istype(KW))
				KW.hear_area(cur_area)

/datum/discord_activity/kepler/prepare_atom(atom/A)
	if(A.flags_1 & OVERLAY_QUEUED_1)
		COMPILE_OVERLAYS(A)

/datum/discord_activity/kepler/is_blocked_atom(atom/movable/AM, see, list/hidden)
	if(..())
		return TRUE
	if(istype(AM, /atom/movable/lighting_object))
		return TRUE
	return FALSE

/datum/discord_activity/kepler/atom_glide_ds(datum/discord_watch/W, atom/movable/AM, mob/M)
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

/datum/discord_activity/kepler/mob_display_name(mob/M)
	return M.real_name || M.name

/datum/discord_activity/kepler/is_mob_asleep(mob/M)
	return (M.stat == UNCONSCIOUS) ? 1 : 0

/datum/discord_activity/kepler/mob_stat_value(mob/M)
	return M.stat

/datum/discord_activity/kepler/is_mob_throwing(mob/M)
	var/mob/living/carbon/C = iscarbon(M) ? M : null
	return (C && C.throw_mode) ? 1 : 0

/datum/discord_activity/kepler/proc/ensure_discord_hud(mob/M)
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

/datum/discord_activity/kepler/collect_hud_objects(datum/discord_watch/W, mob/M)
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

/datum/discord_activity/kepler/switched_on_keys(datum/discord_watch/W, mob/M)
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

/datum/discord_activity/kepler/status_snapshot(datum/discord_watch/W, mob/M)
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

/datum/discord_activity/kepler/stat_lines_for(datum/discord_watch/W, mob/M)
	return SSsociostatic ? list("Sociostatic Stability: [SSsociostatic.stat_summary()]") : list()

// --- Play Lifecycle & Kepler Setup/Join Ops -----------------------------------

/datum/discord_activity/kepler/on_play_start(datum/A, datum/discord_watch/W, mob/M, list/req)
	ensure_discord_hud(M)
	var/datum/kepler_discord_watch/KW = W
	if(istype(KW))
		KW.hear_area(get_area(M))
	W.push_line("<span class='notice'><b>KSCC13 Discord Link active.</b> Welcome to Airstrip 13, [M.real_name].</span>")

/datum/discord_activity/kepler/on_play_stop(datum/A, datum/discord_watch/W, mob/M, list/req)
	if(M.active_storage)
		M.active_storage.hide_from(M)
	close_all_watch_uis(W)

/datum/discord_activity/kepler/on_play_op(datum/A, datum/discord_watch/W, mob/M, op, list/req)
	switch(op)
		if("setup")
			if(("origin" in req) || ("background" in req) || ("faction" in req))
				var/list/upd = update_discord_profile(W.discord_id, W.ckey, req)
				if(!upd["ok"])
					var/err_kind = (upd["error"] == "not_whitelisted") ? "refused" : "bad_args"
					fail(err_kind, upd["message"] || "Invalid character selection.")
			open_setup_window(W)
			W.playing = TRUE
			W.busy = TRUE
			ensure_discord_hud(M)
			return list(
				"ok" = TRUE,
				"playing" = 1,
				"window" = KEPLER_DISCORD_SETUP_WINDOW,
				"profile" = get_discord_profile(W.discord_id).Copy(),
			)
		if("join")
			if(!isliving(M))
				fail("refused", "Only living characters can join Airstrip 13.")
			var/mob/living/LM = M
			if(("origin" in req) || ("background" in req) || ("faction" in req))
				var/list/upd = update_discord_profile(W.discord_id, W.ckey, req)
				if(!upd["ok"])
					var/err_kind = (upd["error"] == "not_whitelisted") ? "refused" : "bad_args"
					fail(err_kind, upd["message"] || "Invalid character selection.")
			var/list/profile = get_discord_profile(W.discord_id)
			var/list/joined = apply_discord_profile_to_mob(LM, profile, W.ckey)
			if(!joined["ok"])
				var/jerr = (joined["error"] == "not_whitelisted") ? "refused" : "bad_args"
				fail(jerr, joined["message"] || "Could not join with that character profile.")
			close_setup_window(W)
			W.playing = TRUE
			W.busy = TRUE
			ensure_discord_hud(LM)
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
	return null

// --- Menus, Commands, Movement & Input Hooks ----------------------------------

/datum/discord_activity/kepler/is_safe_verb(mob/M, atom/A, P)
	if(!..())
		return FALSE
	var/id = discord_activity_verb_id(P)
	var/static/list/blocked = list(
		"examinate", "pointed", "say", "me", "ooc", "looc", "who", "ahelp", "adminhelp",
		"toggle_hotkey_verbs", "up", "down", "quick_equip", "mode", "resist",
		"ghost", "observe", "suicide", "reset_perspective",
	)
	return !(id in blocked)

/datum/discord_activity/kepler/verbs_of(datum/discord_watch/W, mob/M, atom/A)
	. = list()
	if(!M || !A || !islist(A.verbs) || !verb_reach(M, A))
		return
	var/carried = (A == M) || (!isturf(A) && !isturf(A.loc))
	if(!carried && isitem(A))
		return
	return ..()

/datum/discord_activity/kepler/atom_menu_commands(datum/discord_watch/W, mob/M, atom/A)
	. = list("examinate" = "Examine", "pointed" = "Point To")
	if(!isturf(A))
		var/atom/movable/AM = A
		if(A != M && isturf(A.loc) && !AM.anchored && M.Adjacent(A))
			.["pulled"] = "Pull"
		if(A != M && M.Adjacent(A))
			.["interact"] = "Interact / Use"

/datum/discord_activity/kepler/session_commands(datum/discord_watch/W, mob/M)
	return list(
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

/datum/discord_activity/kepler/carried_objects(mob/M)
	. = list()
	if(!M)
		return
	var/obj/item/ah = M.get_active_held_item()
	var/obj/item/ih = M.get_inactive_held_item()
	if(ah)
		. |= ah
	if(ih)
		. |= ih
	var/mob/living/L = isliving(M) ? M : null
	if(L)
		for(var/obj/item/I in L.get_equipped_items(TRUE))
			if(I)
				. |= I

/datum/discord_activity/kepler/can_act(datum/discord_watch/W, mob/M)
	return M && !QDELETED(M) && M.stat == CONSCIOUS

/datum/discord_activity/kepler/can_walk(datum/discord_watch/W, mob/M, d)
	if(!M || QDELETED(M))
		return FALSE
	var/mob/living/L = isliving(M) ? M : null
	if(L && (L.stat != CONSCIOUS || L.notransform || !(L.mobility_flags & MOBILITY_MOVE) || L.buckled || L.pulledby))
		return FALSE
	return TRUE

/datum/discord_activity/kepler/walk_step(datum/discord_watch/W, mob/M, d)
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

/datum/discord_activity/kepler/handle_say(datum/discord_watch/W, mob/M, text)
	if(GLOB.say_disabled || M.stat != CONSCIOUS || world.time < W.next_speech)
		return FALSE
	var/msg = sanitize(copytext_char(trim("[text]"), 1, 256))
	if(!length(msg))
		return FALSE
	W.next_speech = world.time + 5
	M.say(msg)
	return TRUE

/datum/discord_activity/kepler/handle_emote(datum/discord_watch/W, mob/M, text)
	if(GLOB.say_disabled || M.stat != CONSCIOUS || world.time < W.next_speech)
		return FALSE
	var/msg = sanitize(copytext_char(trim("[text]"), 1, 256))
	if(!length(msg))
		return FALSE
	W.next_speech = world.time + 5
	M.emote("me", 1, msg, TRUE)
	return TRUE

/datum/discord_activity/kepler/proc/_open_slot_storage(mob/M, slot_id)
	var/obj/item/I = M.get_item_by_slot(slot_id)
	if(!I)
		return FALSE
	var/datum/component/storage/ST = I.GetComponent(/datum/component/storage)
	if(ST)
		return ST.show_to(M)
	return FALSE

/datum/discord_activity/kepler/handle_press(datum/discord_watch/W, mob/M, key)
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

/datum/discord_activity/kepler/handle_verb(datum/discord_watch/W, mob/M, list/row)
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
	return ..()

/datum/discord_activity/kepler/proc/_discord_ooc_async(datum/discord_watch/W, mob/M)
	set waitfor = FALSE
	var/msg = W.answer_prompt("What do you want to say in OOC?", "OOC", null, "text", null, TRUE)
	if(!istext(msg) || !W.playing || QDELETED(M))
		return
	msg = sanitize(trim(copytext_char(msg, 1, 513)))
	if(!length(msg))
		return
	to_chat(world, "<span class='ooc'><span class='prefix'>OOC:</span> <EM>[M.real_name]:</EM> <span class='message'>[msg]</span></span>")

/datum/discord_activity/kepler/proc/_discord_looc_async(datum/discord_watch/W, mob/M)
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

/datum/discord_activity/kepler/handle_window_close(datum/discord_watch/W, mob/M, window_id)
	if(W.modern_uis && W.modern_uis[window_id])
		var/datum/tgui/ui = W.modern_uis[window_id]
		W.modern_uis -= window_id
		if(ui && !QDELETED(ui))
			ui.close(can_be_suspended = FALSE)
	return ..()

/datum/discord_activity/kepler/handle_tgui_message(datum/discord_watch/W, mob/M, datum/ui_obj, msg_type, list/payload, list/params)
	var/datum/tgui/ui = ui_obj
	if(!istype(ui) || QDELETED(ui))
		return FALSE
	ui.on_message(msg_type, payload, params)
	return TRUE

/datum/discord_activity/kepler/handle_window_link(datum/discord_watch/W, mob/M, window_id, href)
	if(!istext(href) || length(href) > 20000)
		return FALSE
	var/qpos = findtext(href, "?")
	var/qs = qpos ? copytext(href, qpos + 1) : href
	var/list/params = params2list(qs)
	if(params["tgui"] == "1")
		return ..()
	var/src_ref = istext(params["src"]) && length(params["src"]) ? params["src"] : null
	if(!src_ref)
		return FALSE
	var/datum/D = locate(src_ref)
	if(istype(D, /datum/kepler_discord_setup_window))
		var/list/page = istext(window_id) ? W.pages[window_id] : null
		var/owner_ref = (page && page.len >= 9) ? page[9] : null
		var/shown = page && ((owner_ref && src_ref == owner_ref) || (istext(page[5]) && findtextEx(page[5], src_ref)))
		if(!shown || QDELETED(D))
			return FALSE
		var/old_usr = usr
		usr = M
		var/res = D.Topic(qs, params)
		usr = old_usr
		return res ? TRUE : FALSE
	return ..()

// --- Spawning, Character Setup Profile & Window -------------------------------

/datum/discord_activity/kepler/proc/has_open_step(turf/T)
	if(!isturf(T) || T.density)
		return FALSE
	for(var/d in list(NORTH, SOUTH, EAST, WEST))
		var/turf/N = get_step(T, d)
		if(!isturf(N) || N.density)
			continue
		var/blocked = FALSE
		for(var/atom/movable/AM in N.contents)
			if(AM.density)
				blocked = TRUE
				break
		if(!blocked)
			return TRUE
	return FALSE

/datum/discord_activity/kepler/proc/find_spawn_turf()
	if(SSjob && islist(SSjob.latejoin_trackers) && SSjob.latejoin_trackers.len)
		var/list/open_trackers = list()
		for(var/atom/entry in SSjob.latejoin_trackers)
			var/turf/LT = get_turf(entry)
			if(has_open_step(LT))
				open_trackers += LT
		if(open_trackers.len)
			return pick(open_trackers)
	if(GLOB.newplayer_start && GLOB.newplayer_start.len)
		var/list/open_starts = list()
		for(var/atom/entry in GLOB.newplayer_start)
			var/turf/ST = get_turf(entry)
			if(has_open_step(ST))
				open_starts += ST
		if(open_starts.len)
			return pick(open_starts)
	for(var/turf/open/floor/F in GLOB.sortedAreas)
		if(has_open_step(F))
			return F
	if(SSjob && islist(SSjob.latejoin_trackers) && SSjob.latejoin_trackers.len)
		var/turf/LT = get_turf(pick(SSjob.latejoin_trackers))
		if(isturf(LT))
			return LT
	if(GLOB.newplayer_start && GLOB.newplayer_start.len)
		return get_turf(pick(GLOB.newplayer_start))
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

/datum/discord_activity/kepler/proc/spawn_discord_character(discord_id, spawn_ckey)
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

/datum/kepler_discord_setup_window
	var/datum/weakref/watch_ref = null

/datum/kepler_discord_setup_window/New(datum/kepler_discord_watch/W)
	..()
	watch_ref = WEAKREF(W)

/datum/kepler_discord_setup_window/Topic(href, list/href_list)
	var/datum/kepler_discord_watch/W = watch_ref?.resolve()
	var/datum/discord_activity/kepler/DA = discord_activity()
	if(!W || !istype(DA))
		return FALSE
	var/mob/M = W.target_mob()
	if(!M || QDELETED(M) || usr != M || M.client)
		return FALSE
	return DA.handle_setup_topic(W, href_list)

/datum/discord_activity/kepler/proc/get_discord_profile(discord_id)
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

/datum/discord_activity/kepler/proc/validate_discord_profile(list/profile, target_ckey)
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

/datum/discord_activity/kepler/proc/update_discord_profile(discord_id, target_ckey, list/req)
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

/datum/discord_activity/kepler/proc/apply_discord_profile_to_mob(mob/living/M, list/profile, target_ckey)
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

/datum/discord_activity/kepler/proc/build_setup_window_html(datum/kepler_discord_watch/W)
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

/datum/discord_activity/kepler/proc/open_setup_window(datum/kepler_discord_watch/W)
	if(!W)
		return FALSE
	var/html = build_setup_window_html(W)
	if(W.open_page(KEPLER_DISCORD_SETUP_WINDOW, "KSCC13 Character Setup", 560, 520, html, FALSE, null, REF(W.setup_window)))
		W.busy = TRUE
		return TRUE
	return FALSE

/datum/discord_activity/kepler/proc/close_setup_window(datum/kepler_discord_watch/W)
	return close_window(W, KEPLER_DISCORD_SETUP_WINDOW)

/datum/discord_activity/kepler/proc/handle_setup_topic(datum/kepler_discord_watch/W, list/params)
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

// --- Compatibility Wrappers on /datum/agent_api/kepler ------------------------

/datum/agent_api/kepler/proc/_discord_activity()
	var/datum/discord_activity/kepler/DA = discord_activity()
	return istype(DA) ? DA : null

/datum/agent_api/kepler/proc/spawn_discord_character(discord_id, spawn_ckey)
	return _discord_activity()?.spawn_discord_character(discord_id, spawn_ckey)

/datum/agent_api/kepler/proc/get_or_create_watch(discord_id, linked_ckey, mob/M, requested_id = 0, start_playing = FALSE)
	return _discord_activity()?.get_or_create_watch(discord_id, linked_ckey, M, requested_id, start_playing)

/datum/agent_api/kepler/proc/ensure_discord_hud(mob/M)
	return _discord_activity()?.ensure_discord_hud(M)

/datum/agent_api/kepler/proc/build_watch_frame(datum/discord_watch/W)
	return _discord_activity()?.build_watch_frame(W)

/datum/agent_api/kepler/proc/_do_walk_step(datum/discord_watch/W, mob/M, d)
	return _discord_activity()?.walk_step(W, M, d)

/datum/agent_api/kepler/proc/apply_play_input(datum/discord_watch/W, list/row)
	return _discord_activity()?.apply_play_input(W, W?.target_mob(), row)

/datum/agent_api/kepler/proc/build_menu_things(datum/discord_watch/W, list/req)
	return _discord_activity()?.build_menu_things(W, W?.target_mob(), req)

/datum/agent_api/kepler/proc/build_commands(datum/discord_watch/W, mob/M)
	return _discord_activity()?.build_commands(W, M)

/datum/agent_api/kepler/proc/get_discord_profile(discord_id)
	return _discord_activity()?.get_discord_profile(discord_id)

/datum/agent_api/kepler/proc/close_all_watch_uis(datum/discord_watch/W)
	return _discord_activity()?.close_all_watch_uis(W)

// --- Global Hooks (Chat, Sound, TGUI) -----------------------------------------

/// Returns the active Discord watch for a clientless mob, or null.
/proc/kepler_discord_watch_for_mob(mob/M)
	return discord_activity().watch_for_mob(M)

/// Appends active Discord-playing mobs within sound range to playsound's listeners list.
/proc/kepler_discord_collect_sound_listeners(list/listeners, turf/turf_source, source_z, maxdistance, ignore_walls)
	var/datum/discord_activity/DA = discord_activity()
	if(!DA?.watches || !DA.watches.len)
		return
	for(var/did in DA.watches)
		var/datum/discord_watch/W = DA.watches[did]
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
	var/datum/discord_activity/DA = discord_activity()
	if(!DA?.watches || !DA.watches.len)
		return
	for(var/did in DA.watches)
		var/datum/discord_watch/W = DA.watches[did]
		if(!W || !W.playing)
			continue
		var/mob/M = W.target_mob()
		if(!M || QDELETED(M) || M.client)
			continue
		M.playsound_local(M, null, volume, vary, frequency, null, channel, pressure_affected, S)

/// Plays periodic area ambience stingers for active Discord-only players.
/proc/kepler_discord_tick_ambience()
	var/datum/discord_activity/DA = discord_activity()
	if(!DA?.watches || !DA.watches.len)
		return
	for(var/did in DA.watches)
		var/datum/discord_watch/W = DA.watches[did]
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
	var/datum/discord_activity/DA = discord_activity()
	if(!DA?.watches || !DA.watches.len || !istext(html))
		return
	if(target == world)
		for(var/did in DA.watches)
			var/datum/discord_watch/W = DA.watches[did]
			W?.push_line(html)
		return
	if(islist(target))
		for(var/entry in target)
			if(ismob(entry))
				var/datum/discord_watch/W = kepler_discord_watch_for_mob(entry)
				W?.push_line(html)
		return
	if(ismob(target))
		var/datum/discord_watch/W = kepler_discord_watch_for_mob(target)
		W?.push_line(html)

/// TRUE when at least one Discord Activity watch is active on this server.
/proc/kepler_discord_has_watchers()
	return discord_activity().has_watchers()

/// Mirrors a client-only flick() animation state onto A.icon_state while Discord watchers exist
/// so delta frames transmit the opening/closing/deny animation until update_icon() restores it.
/proc/kepler_discord_flick(atom/A, anim_state)
	if(!A || !anim_state || !kepler_discord_has_watchers())
		return
	A.icon_state = anim_state

/// Builds a TGUI 5 window.update() envelope matching tgui.html expectations.
/proc/_kepler_tgui_message_json(datum/discord_watch/W, datum/tgui/ui, custom_data = null, with_static = FALSE)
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
	var/datum/discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	ui.process_status()
	if(ui.status < UI_UPDATE)
		return FALSE
	ui.opened_at = world.time
	ui.initialized = TRUE
	var/html = SStgui?.basehtml || "<html><body><div id='react-root'></div></body></html>"
	html = replacetextEx(html, "\[tgui:windowId]", wid)
	html = replacetextEx(html, "\[tgui:strictMode]", "0")
	// Load CSS/JS directly without crossOrigin='anonymous' or CSSOM .sheet.rules checks that fail in opaque-origin iframes.
	var/assets_html = "<link rel=\"stylesheet\" href=\"tgui.bundle.css\">\n<script>(function(){var s=document.createElement('script');s.src='tgui.bundle.js';s.async=false;document.body.appendChild(s);})();</script>\n"
	html = replacetextEx(html, "<!-- tgui:assets -->\n", assets_html)
	var/payload = _kepler_tgui_message_json(W, ui, null, TRUE)
	if(!discord_activity().open_modern_window(W, wid, ui.title || "[ui.interface]", 560, 420, html, payload, ui, REF(ui.src_object)))
		return FALSE
	SStgui.on_open(ui)
	return TRUE

/// Sends an updated TGUI payload to a Discord-only player's virtual window.
/proc/kepler_discord_update_tgui(datum/tgui/ui, custom_data = null, with_static = FALSE)
	if(!ui || !ui.user)
		return FALSE
	var/datum/discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W || !W.modern_uis)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	if(!(wid in W.modern_uis))
		return FALSE
	var/payload = _kepler_tgui_message_json(W, ui, custom_data, with_static)
	return discord_activity().update_window_data(W, wid, payload)

/// Removes a closed virtual TGUI window from a Discord player's watch state.
/proc/kepler_discord_close_tgui(datum/tgui/ui)
	if(!ui || !ui.user)
		return FALSE
	var/datum/discord_watch/W = kepler_discord_watch_for_mob(ui.user)
	if(!W)
		return FALSE
	var/wid = ui.window_key || "[REF(ui.src_object)]-main"
	return discord_activity().close_window(W, wid)

#undef KEPLER_DISCORD_SETUP_WINDOW
