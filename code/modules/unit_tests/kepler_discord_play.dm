// Unit tests for 1:1 KSCC13 Discord-only play protocol parity (delta frames, O(1) cache,
// same=TRUE idle, glide walking, clientless HUD, press hotkeys, click/drag, menus, commands,
// sounds, virtual TGUI, and 480 req/s rate limit override).

/datum/unit_test/kepler_discord_play

/datum/unit_test/kepler_discord_play/Run()
	var/datum/agent_api/kepler/KAPI = agent_api()
	TEST_ASSERT(istype(KAPI), "Kepler agent API available")

	// 1. Spawn a dressed Discord-only character (no DreamSeeker client)
	var/did = "999888777666555444"
	var/mob/living/carbon/human/H = KAPI.spawn_discord_character(did, "d_[did]")
	TEST_ASSERT(istype(H), "Discord-only character spawned")
	TEST_ASSERT_EQUAL(H.discord_owner_id, did, "Owner Discord ID stored")
	TEST_ASSERT(istype(H.kepler_skills, /datum/kepler_skill_set), "KSCC13 skills attached on Discord spawn")
	TEST_ASSERT(istype(H.w_uniform, /obj/item/clothing/under/rank/security/officer), "Discord trooper spawned with uniform")
	TEST_ASSERT(istype(H.wear_suit, /obj/item/clothing/suit/armor/vest/alt), "Discord trooper spawned with armor vest")
	TEST_ASSERT(istype(H.shoes, /obj/item/clothing/shoes/jackboots), "Discord trooper spawned with jackboots")
	TEST_ASSERT(istype(H.head, /obj/item/clothing/head/helmet/sec), "Discord trooper spawned with helmet")
	TEST_ASSERT(H.getorganslot(ORGAN_SLOT_LUNGS), "Discord-spawned human has lungs immediately for speech")

	// 2. Initial frame: reset=1, delta=1, clientless HUD, play.status, play.on, turf_names
	TEST_ASSERT(isnull(H.hud_used), "Fresh Discord-spawned human starts without hud_used")
	var/datum/kepler_discord_watch/W = KAPI.get_or_create_watch(did, "d_[did]", H, 0, TRUE)
	KAPI.ensure_discord_hud(H)
	TEST_ASSERT(istype(H.hud_used), "ensure_discord_hud creates clientless HUD without screentip runtime")
	W.push_line("<span>Test comms line</span>")
	W.frame_seq++
	var/encoded1 = KAPI.build_watch_frame(W)
	TEST_ASSERT(istext(encoded1), "Initial frame encoded as JSON text")
	var/list/frame = json_decode(encoded1)
	TEST_ASSERT_EQUAL(length(frame["region"]), 5, "region must have 5 elements")
	TEST_ASSERT_EQUAL(frame["flat"], 1, "flat=1 required for packed cell rows")
	TEST_ASSERT_EQUAL(frame["delta"], 1, "delta=1 required for incremental updates")
	TEST_ASSERT_EQUAL(frame["reset"], 1, "Initial frame must set reset=1")
	TEST_ASSERT(islist(frame["screen"]) && frame["screen"].len > 0, "Clientless HUD screen objects emitted")
	TEST_ASSERT(islist(frame["turf_names"]) && frame["turf_names"].len > 0, "turf_names emitted for hover labels")
	TEST_ASSERT(islist(frame["play"]["status"]) && frame["play"]["status"]["max_health"] > 0, "play.status populated")
	TEST_ASSERT(islist(frame["play"]["on"]) && frame["play"]["on"].len > 0, "play.on populated with intent/speed")
	TEST_ASSERT(islist(frame["play"]["lines"]) && frame["play"]["lines"].len == 1, "Chat line flushed in play.lines")
	TEST_ASSERT(length(frame["appearances"]) > 0, "At least one appearance emitted")
	var/list/app0 = frame["appearances"][1]
	TEST_ASSERT(islist(app0["overlays"]) && islist(app0["underlays"]), "overlays/underlays lists required")
	TEST_ASSERT(!isnull(app0["pixel_w"]) && !isnull(app0["pixel_z"]), "pixel_w/pixel_z serialized")
	var/has_overlay = FALSE
	var/has_real_plane = FALSE
	var/list/blocked_planes = list(BLACKNESS_PLANE, EMISSIVE_BLOCKER_PLANE, EMISSIVE_PLANE, EMISSIVE_UNBLOCKABLE_PLANE, LIGHTING_PLANE, O_LIGHTING_VISUAL_PLANE, BYOND_LIGHTING_PLANE)
	for(var/list/app_entry in frame["appearances"])
		TEST_ASSERT(!(app_entry["plane"] in blocked_planes), "Internal mask/emissive/lighting plane must not be sent to Discord Activity")
		if(app_entry["plane"] == FLOOR_PLANE || app_entry["plane"] == GAME_PLANE)
			has_real_plane = TRUE
		if(islist(app_entry["overlays"]) && app_entry["overlays"].len > 0)
			has_overlay = TRUE
	TEST_ASSERT(has_real_plane, "Real FLOOR_PLANE/GAME_PLANE values must be preserved (not FLOAT_PLANE)")
	TEST_ASSERT(has_overlay, "At least one appearance must serialize non-empty overlays")
	var/me_app_id = 0
	for(var/list/cell in frame["cells"])
		for(var/i = 5, i <= cell.len - 4, i += 5)
			if(cell[i + 3] == frame["me"])
				me_app_id = cell[i]
				break
	TEST_ASSERT(me_app_id > 0, "Spawned human 'me' must be present in frame cells")
	var/list/me_app = frame["appearances"][me_app_id]
	TEST_ASSERT(islist(me_app["overlays"]) && me_app["overlays"].len > 0, "Spawned human 'me' must have non-empty overlays")

	// 3. Immediate second frame with no changes returns null (same=TRUE)
	W.frame_seq++
	var/encoded_same = KAPI.build_watch_frame(W)
	TEST_ASSERT(isnull(encoded_same), "Unchanged consecutive frame must return null for same=TRUE")

	// 4. Movement step yields delta frame (reset=0, <225 cells, glide > 0)
	W.playing = TRUE
	W.next_move = 0
	var/old_loc = H.loc
	var/moved = KAPI._do_walk_step(W, H, NORTH)
	if(!moved)
		moved = KAPI._do_walk_step(W, H, SOUTH)
	if(!moved)
		moved = KAPI._do_walk_step(W, H, EAST)
	if(!moved)
		moved = KAPI._do_walk_step(W, H, WEST)
	TEST_ASSERT(moved && H.loc != old_loc, "Conscious character can step")
	W.frame_seq++
	var/encoded_delta = KAPI.build_watch_frame(W)
	TEST_ASSERT(istext(encoded_delta), "Delta frame emitted after walking")
	var/list/dframe = json_decode(encoded_delta)
	TEST_ASSERT_EQUAL(dframe["reset"], 0, "Delta frame must have reset=0")
	TEST_ASSERT_EQUAL(dframe["delta"], 1, "Delta frame must have delta=1")
	TEST_ASSERT(dframe["cells"].len > 0 && dframe["cells"].len < 225, "Delta frame sends only changed cells")
	var/me_glide = 0
	for(var/list/cell in dframe["cells"])
		for(var/i = 5, i <= cell.len - 4, i += 5)
			if(cell[i + 3] == dframe["me"])
				me_glide = cell[i + 4]
				break
	TEST_ASSERT(me_glide > 0, "Moved character carries positive glide duration in deciseconds")

	// 5. Press hotkeys mutate mob state and reflect in play.on / play.status
	var/old_intent = H.a_intent
	var/old_hand = H.active_hand_index
	var/old_move = H.m_intent
	var/old_rest = H.resting
	TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "press", "key" = "harm")), "harm press accepted")
	TEST_ASSERT(H.a_intent == INTENT_HARM || old_intent == INTENT_HARM, "Intent switched to harm")
	TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "press", "key" = "swap")), "swap press accepted")
	TEST_ASSERT(H.active_hand_index != old_hand, "Active hand swapped")
	TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "press", "key" = "run")), "run toggle accepted")
	TEST_ASSERT(H.m_intent != old_move, "Move intent toggled")
	TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "press", "key" = "prone")), "prone toggle accepted")
	TEST_ASSERT(H.resting != old_rest, "Resting toggled")
	TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "press", "key" = "zone8")), "zone8 press accepted")
	TEST_ASSERT_EQUAL(H.zone_selected, BODY_ZONE_HEAD, "Target zone switched to head")
	H.set_resting(FALSE, TRUE, TRUE)
	TEST_ASSERT(H.mobility_flags & MOBILITY_UI, "Standing up restores MOBILITY_UI")
	W.frame_seq++
	var/list/pframe = json_decode(KAPI.build_watch_frame(W))
	TEST_ASSERT(INTENT_HARM in pframe["play"]["on"], "harm intent reflected in play.on")

	// 6. Menu, commands, real click, and drag
	var/list/things = KAPI.build_menu_things(W, list("x" = H.x, "y" = H.y))
	TEST_ASSERT(islist(things) && things.len >= 1, "menu returns things list")
	var/has_exam = FALSE
	for(var/list/th in things)
		if(islist(th["commands"]) && th["commands"]["examinate"] && th["commands"]["pointed"])
			has_exam = TRUE
			break
	TEST_ASSERT(has_exam, "Menu includes examinate and pointed verbs")
	var/list/cmds = KAPI.build_commands(W, H)
	TEST_ASSERT(islist(cmds["tabs"]) && islist(cmds["tabs"]["Kepler"]) && islist(cmds["tabs"]["Session"]), "commands returns Kepler and Session tabs")
	TEST_ASSERT(islist(cmds["items"]), "commands returns items list")
	TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "click", "x" = H.x, "y" = H.y, "button" = "left", "ix" = 16, "iy" = 16)), "Real Click executes cleanly")
	var/turf/drag_to = get_step(H, NORTH) || get_turf(H)
	if(drag_to != get_turf(H))
		TEST_ASSERT(KAPI.apply_play_input(W, list("do" = "drag", "id" = W.register_thing(H), "x" = H.x, "y" = H.y, "tx" = drag_to.x, "ty" = drag_to.y)), "Drag executes cleanly")

	// 7. Speech, ambience loop, & stereo-panned sound forwarding
	W.hear_area(get_area(H))
	var/spoke = KAPI.apply_play_input(W, list("do" = "say", "text" = "Unit test radio check."))
	TEST_ASSERT(spoke, "Discord player can speak")
	var/turf/east_turf = get_step(H, EAST) || get_turf(H)
	playsound(east_turf, 'sound/effects/clang.ogg', 50, FALSE)
	W.frame_seq++
	var/list/sframe = json_decode(KAPI.build_watch_frame(W))
	var/heard_speech = FALSE
	for(var/line in sframe["play"]["lines"])
		if(findtext("[line]", "Unit test radio check."))
			heard_speech = TRUE
			break
	TEST_ASSERT(heard_speech, "Spoken line delivered to Discord player play.lines")
	TEST_ASSERT(islist(sframe["play"]["loops"]) && islist(sframe["play"]["loops"]["[CHANNEL_BUZZ]"]), "Area ambience loop populated on CHANNEL_BUZZ")
	TEST_ASSERT_EQUAL(sframe["play"]["loops"]["[CHANNEL_BUZZ]"][1], "sound/ambience/shipambience.ogg", "Ambience loop points to shipambience.ogg")
	TEST_ASSERT(islist(sframe["play"]["sounds"]) && sframe["play"]["sounds"].len >= 1, "playsound forwarded to play.sounds")
	if(east_turf != get_turf(H))
		var/list/snd_row = sframe["play"]["sounds"][sframe["play"]["sounds"].len]
		TEST_ASSERT(snd_row[5] > 0, "Offset same-Z sound carries non-zero near value for stereo panning")

	// 8. Virtual TGUI window (tank dispenser + reality anchor), lifecycle process(), & act forwarding
	var/obj/structure/tank_dispenser/TD = allocate(/obj/structure/tank_dispenser)
	TD.forceMove(get_turf(H))
	var/initial_o2 = TD.oxygentanks
	TD.ui_interact(H)
	TEST_ASSERT(W.open_uis && W.open_uis.len >= 1, "Virtual TGUI window opened for tank dispenser")
	var/wid = W.open_uis[1]
	var/datum/tgui/td_ui = W.open_uis[wid]
	td_ui.process(1)
	TEST_ASSERT(wid in W.open_uis, "Clientless TGUI must survive SStgui process() without closing")
	W.frame_seq++
	var/list/f2 = json_decode(KAPI.build_watch_frame(W))
	TEST_ASSERT(islist(f2["play"]["pages"]) && f2["play"]["pages"][wid], "Virtual TGUI HTML included in play.pages")
	var/td_html = f2["play"]["pages"][wid]["html"]
	TEST_ASSERT(findtext(td_html, "tgui.bundle.css") && findtext(td_html, "tgui.bundle.js") && !findtext(td_html, "Byond.loadJs('tgui.bundle.js'"), "Virtual TGUI loads tgui.bundle.js/css directly without Byond.loadJs CORS/CSSOM failure")
	var/list/td_msg = json_decode(f2["play"]["data"][wid])
	TEST_ASSERT_EQUAL(td_msg["type"], "update", "Virtual TGUI payload wrapped in window.update() envelope")
	TEST_ASSERT_EQUAL(td_msg["payload"]["data"]["oxygen"], initial_o2, "Tank dispenser oxygen count included in TGUI payload")
	KAPI.apply_play_input(W, list(
		"do" = "link",
		"window" = wid,
		"href" = "byond://?tgui=1&type=act/oxygen&payload={}",
	))
	TEST_ASSERT_EQUAL(TD.oxygentanks, initial_o2 - 1, "TGUI act/oxygen dispensed an oxygen tank")

	// 8b. Door flick hook mirrors opening state while Discord watchers are active
	var/obj/structure/mineral_door/wood/WD = allocate(/obj/structure/mineral_door/wood)
	WD.forceMove(get_turf(H))
	kepler_discord_flick(WD, "woodopening")
	TEST_ASSERT_EQUAL(WD.icon_state, "woodopening", "kepler_discord_flick sets door icon_state while watchers are active")

	// 9. Rate limit override allows >35 discord_play requests/sec without rate_limited
	var/old_cfg = KAPI.config_text
	var/old_agents = KAPI.agents
	var/old_addrs = KAPI.allowed_addresses
	var/old_rw = KAPI.kepler_rate_window
	var/old_rc = KAPI.kepler_rate_count
	var/test_tok = "123456789012345678901234567890123456"
	KAPI.configure("agent ut_discord [test_tok] discord_watch,discord_play")
	var/rate_limited_hit = FALSE
	for(var/i in 1 to 40)
		var/resp_txt = KAPI.handle(list(
			"agent" = "ut_discord",
			"token" = test_tok,
			"action" = "discord_watch",
			"args" = json_encode(list("discord" = did, "watch" = W.id)),
		), "127.0.0.1:12345")
		if(findtext(resp_txt, "rate_limited"))
			rate_limited_hit = TRUE
			break
	// 10. Omitting watch id (browser refresh) allocates a new watch and emits reset=1
	var/refresh_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_watch",
		"args" = json_encode(list("discord" = did)),
	), "127.0.0.1:12345"))
	TEST_ASSERT(refresh_resp["ok"] && refresh_resp["result"]["watch"] != W.id, "Omitting watch id allocates a fresh watch")
	var/refresh_text = refresh_resp["result"]["text"]
	var/refresh_parts = refresh_resp["result"]["parts"]
	for(var/p in 2 to refresh_parts)
		var/p_resp = json_decode(KAPI.handle(list(
			"agent" = "ut_discord",
			"token" = test_tok,
			"action" = "discord_watch",
			"args" = json_encode(list("discord" = did, "watch" = refresh_resp["result"]["watch"], "frame" = refresh_resp["result"]["frame"], "part" = p)),
		), "127.0.0.1:12345"))
		TEST_ASSERT(p_resp["ok"], "Fresh watch part [p] succeeded")
		refresh_text += p_resp["result"]["text"]
	KAPI.config_text = old_cfg
	KAPI.agents = old_agents
	KAPI.allowed_addresses = old_addrs
	KAPI.kepler_rate_window = old_rw
	KAPI.kepler_rate_count = old_rc
	TEST_ASSERT(!rate_limited_hit, "Kepler rate override allows >=40 discord_watch requests/sec without rate_limited")
	var/list/refresh_frame = json_decode(refresh_text)
	TEST_ASSERT_EQUAL(refresh_frame["reset"], 1, "Fresh watch after refresh emits reset=1")

	// 11. Character creation / origin, background, & faction join flow
	var/setup_did = "888777666555444333"
	var/mob/living/carbon/human/H2 = KAPI.spawn_discord_character(setup_did, "d_[setup_did]")
	TEST_ASSERT(istype(H2), "Setup test Discord character spawned")
	TEST_ASSERT_EQUAL(H2.kepler_origin_id, KEPLER_ORIGIN_SETTLER, "Default spawn origin is Settler")
	TEST_ASSERT_EQUAL(H2.kepler_faction_id, KEPLER_FACTION_MAINFRAME_MIL, "Default spawn faction is OMMF")
	TEST_ASSERT(HAS_TRAIT(H2, "kepler_cold_adapted"), "Default Settler bonus trait applied")
	TEST_ASSERT(HAS_TRAIT(H2, TRAIT_KEPLER_CALLOUS), "Default OMMF Callous trait applied")

	var/datum/kepler_discord_watch/SW = KAPI.get_or_create_watch(setup_did, "d_[setup_did]", H2, 0, TRUE)
	KAPI.ensure_discord_hud(H2)
	KAPI.configure("agent ut_discord [test_tok] discord_watch,discord_play")

	// Default pending profile
	var/list/def_prof = KAPI.get_discord_profile(setup_did)
	TEST_ASSERT_EQUAL(def_prof["origin"], KEPLER_ORIGIN_SETTLER, "Pending profile defaults to Settler")
	TEST_ASSERT(isnull(def_prof["background"]), "Pending profile background defaults to null")
	TEST_ASSERT_EQUAL(def_prof["faction"], KEPLER_FACTION_MAINFRAME_MIL, "Pending profile defaults to OMMF")

	// op = "setup" opens HTML setup window containing all origins, backgrounds, and 5 factions
	var/list/setup_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_play",
		"args" = json_encode(list("discord" = setup_did, "watch" = SW.id, "op" = "setup")),
	), "127.0.0.1:12345"))
	TEST_ASSERT(setup_resp["ok"] && setup_resp["result"]["playing"] == 1, "discord_play setup succeeds")
	var/setup_wid = setup_resp["result"]["window"]
	SW.frame_seq++
	var/list/setup_frame = json_decode(KAPI.build_watch_frame(SW))
	TEST_ASSERT(islist(setup_frame["play"]["pages"]) && islist(setup_frame["play"]["pages"][setup_wid]), "Setup HTML window emitted in play.pages")
	var/setup_html = setup_frame["play"]["pages"][setup_wid]["html"]
	for(var/label in list("Settler", "Orbitalist", "Offworlder", "warrior_caste", "mine_bottom", "glass_cannon_duelist", "Whitelisted"))
		TEST_ASSERT(findtext(setup_html, label), "Setup HTML contains [label]")
	for(var/fid in kepler_factions())
		var/datum/kepler_faction/F = kepler_factions()[fid]
		TEST_ASSERT(findtext(setup_html, F.name), "Setup HTML lists faction [F.name]")

	// Origin / background / faction updates via op="setup" and HTML links
	var/list/sel_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_play",
		"args" = json_encode(list(
			"discord" = setup_did,
			"watch" = SW.id,
			"op" = "setup",
			"origin" = KEPLER_ORIGIN_ORBITALIST,
			"background" = "glass_cannon_duelist",
			"faction" = KEPLER_FACTION_OUTSIDERS,
		)),
	), "127.0.0.1:12345"))
	TEST_ASSERT(sel_resp["ok"], "Valid origin/background/faction selection accepted")
	var/list/cur_prof = KAPI.get_discord_profile(setup_did)
	TEST_ASSERT_EQUAL(cur_prof["origin"], KEPLER_ORIGIN_ORBITALIST, "Pending origin updated to Orbitalist")
	TEST_ASSERT_EQUAL(cur_prof["background"], "glass_cannon_duelist", "Pending background updated to glass_cannon_duelist")
	TEST_ASSERT_EQUAL(cur_prof["faction"], KEPLER_FACTION_OUTSIDERS, "Pending faction updated to Outsiders")

	// Setup window byond:// link updates faction back to OMMF
	var/setup_src = REF(SW.setup_window)
	TEST_ASSERT(KAPI.apply_play_input(SW, list(
		"do" = "link",
		"window" = setup_wid,
		"href" = "byond://?src=[setup_src]&set_faction=[KEPLER_FACTION_MAINFRAME_MIL]",
	)), "Setup link updates pending faction to OMMF")
	TEST_ASSERT_EQUAL(KAPI.get_discord_profile(setup_did)["faction"], KEPLER_FACTION_MAINFRAME_MIL, "Link updated faction to OMMF")

	// Unwhitelisted Solarian selection rejected via both RPC and setup link (profile unchanged)
	var/list/wl_sel_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_play",
		"args" = json_encode(list(
			"discord" = setup_did,
			"watch" = SW.id,
			"op" = "setup",
			"origin" = KEPLER_ORIGIN_OFFWORLDER,
			"faction" = KEPLER_FACTION_SOLARIAN,
		)),
	), "127.0.0.1:12345"))
	TEST_ASSERT(!wl_sel_resp["ok"], "Unwhitelisted Solarian setup selection rejected via RPC")
	TEST_ASSERT_EQUAL(KAPI.get_discord_profile(setup_did)["faction"], KEPLER_FACTION_MAINFRAME_MIL, "Rejected Solarian selection leaves pending faction intact")
	TEST_ASSERT_EQUAL(KAPI.get_discord_profile(setup_did)["origin"], KEPLER_ORIGIN_ORBITALIST, "Rejected Solarian selection is atomic (origin intact)")
	TEST_ASSERT(!KAPI.apply_play_input(SW, list(
		"do" = "link",
		"window" = setup_wid,
		"href" = "byond://?src=[setup_src]&set_faction=[KEPLER_FACTION_SOLARIAN]",
	)), "Unwhitelisted Solarian selection rejected via setup link")
	TEST_ASSERT_EQUAL(KAPI.get_discord_profile(setup_did)["faction"], KEPLER_FACTION_MAINFRAME_MIL, "Rejected link leaves pending faction intact")

	// Unwhitelisted Solarian join rejected even if pending profile was directly tampered
	KAPI.get_discord_profile(setup_did)["faction"] = KEPLER_FACTION_SOLARIAN
	var/list/wl_join_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_play",
		"args" = json_encode(list("discord" = setup_did, "watch" = SW.id, "op" = "join")),
	), "127.0.0.1:12345"))
	TEST_ASSERT(!wl_join_resp["ok"], "Unwhitelisted Solarian join rejected")
	TEST_ASSERT_EQUAL(H2.kepler_faction_id, KEPLER_FACTION_MAINFRAME_MIL, "Rejected Solarian join does not modify mob faction")

	// Valid join applies Orbitalist traits, glass_cannon_duelist mods/multipliers, and OMMF Callous trait
	KAPI.get_discord_profile(setup_did)["faction"] = KEPLER_FACTION_MAINFRAME_MIL
	var/list/join_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_play",
		"args" = json_encode(list("discord" = setup_did, "watch" = SW.id, "op" = "join")),
	), "127.0.0.1:12345"))
	TEST_ASSERT(join_resp["ok"] && join_resp["result"]["playing"] == 1, "Valid join succeeds")
	TEST_ASSERT_EQUAL(H2.kepler_origin_id, KEPLER_ORIGIN_ORBITALIST, "Joined mob has Orbitalist origin")
	TEST_ASSERT_EQUAL(H2.kepler_background_id, "glass_cannon_duelist", "Joined mob has glass_cannon_duelist background")
	TEST_ASSERT_EQUAL(H2.kepler_faction_id, KEPLER_FACTION_MAINFRAME_MIL, "Joined mob has OMMF faction")
	TEST_ASSERT(HAS_TRAIT(H2, "kepler_zero_g_trained") && HAS_TRAIT(H2, "kepler_ash_sensitive"), "Orbitalist bonus and malus traits applied")
	TEST_ASSERT(!HAS_TRAIT(H2, "kepler_cold_adapted") && !HAS_TRAIT(H2, "kepler_lowg_clumsy"), "Previous Settler traits cleared on join")
	TEST_ASSERT(HAS_TRAIT(H2, TRAIT_KEPLER_CALLOUS), "OMMF Callous trait applied on join")
	TEST_ASSERT_EQUAL(H2.kepler_flammable_mult, 2.0, "glass_cannon_duelist flammable_mult applied")
	TEST_ASSERT_EQUAL(H2.kepler_melee_mult, 1.35, "glass_cannon_duelist melee_mult applied")
	TEST_ASSERT_EQUAL(H2.kepler_skills.get_level("firearms"), 3, "Orbitalist firearms skill mod applied (2+1)")
	TEST_ASSERT_EQUAL(H2.kepler_skills.get_level("medical"), 2, "Combined medical skill mod applied (2+1-1)")
	TEST_ASSERT_EQUAL(H2.kepler_skills.get_level("melee"), 4, "Combined melee skill mod applied (2-1+3)")
	TEST_ASSERT(!(setup_wid in SW.pages), "Setup window closed after join")

	// Re-joining as Offworlder + mine_bottom + Bunker Crew clears old faction/origin traits & resets multipliers
	var/list/join2_resp = json_decode(KAPI.handle(list(
		"agent" = "ut_discord",
		"token" = test_tok,
		"action" = "discord_play",
		"args" = json_encode(list(
			"discord" = setup_did,
			"watch" = SW.id,
			"op" = "join",
			"origin" = KEPLER_ORIGIN_OFFWORLDER,
			"background" = "mine_bottom",
			"faction" = KEPLER_FACTION_BUNKER_CREW,
		)),
	), "127.0.0.1:12345"))
	TEST_ASSERT(join2_resp["ok"], "Re-join as Offworlder/mine_bottom/Bunker Crew succeeds")
	TEST_ASSERT_EQUAL(H2.kepler_faction_id, KEPLER_FACTION_BUNKER_CREW, "Mob faction updated to Bunker Crew")
	TEST_ASSERT_EQUAL(H2.kepler_role_id, "bunker_technician", "Default Bunker Crew role assigned")
	TEST_ASSERT(!HAS_TRAIT(H2, TRAIT_KEPLER_CALLOUS), "Previous OMMF Callous trait cleared on Bunker Crew join")
	TEST_ASSERT(HAS_TRAIT(H2, "kepler_broad_training") && HAS_TRAIT(H2, "kepler_outsider_stigma"), "Offworlder bonus and malus traits applied")
	TEST_ASSERT(!HAS_TRAIT(H2, "kepler_zero_g_trained") && !HAS_TRAIT(H2, "kepler_ash_sensitive"), "Previous Orbitalist traits cleared")
	TEST_ASSERT_EQUAL(H2.kepler_flammable_mult, 1.0, "mine_bottom resets flammable_mult to 1.0")
	TEST_ASSERT_EQUAL(H2.kepler_melee_mult, 1.0, "mine_bottom resets melee_mult to 1.0")
	TEST_ASSERT_EQUAL(H2.kepler_skills.get_level("engineering"), 4, "mine_bottom engineering mod applied (2+2)")

	KAPI.config_text = old_cfg
	KAPI.agents = old_agents
	KAPI.allowed_addresses = old_addrs
	KAPI.kepler_rate_window = old_rw
	KAPI.kepler_rate_count = old_rc

	// Cleanup
	var/datum/kepler_discord_watch/W2 = KAPI.watches[did]
	if(W2)
		KAPI.close_all_watch_uis(W2)
	KAPI.close_all_watch_uis(W)
	KAPI.close_all_watch_uis(SW)
	KAPI.watches -= did
	KAPI.watches -= setup_did
	KAPI.discord_profiles -= did
	KAPI.discord_profiles -= setup_did
	qdel(H)
	qdel(H2)
