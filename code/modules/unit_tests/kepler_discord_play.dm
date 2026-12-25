// Unit tests for full KSCC13 Discord-only play protocol (scene.js/play.js parity,
// spawning, walk cooldown/guards, chat capture, TGUI virtual window forwarding).

/datum/unit_test/kepler_discord_play

/datum/unit_test/kepler_discord_play/Run()
	var/datum/agent_api/kepler/KAPI = agent_api()
	TEST_ASSERT(istype(KAPI), "Kepler agent API available")

	// 1. Spawn a Discord-only character (no DreamSeeker client)
	var/did = "999888777666555444"
	var/mob/living/carbon/human/H = KAPI.spawn_discord_character(did, "d_[did]")
	TEST_ASSERT(istype(H), "Discord-only character spawned")
	TEST_ASSERT_EQUAL(H.discord_owner_id, did, "Owner Discord ID stored")
	TEST_ASSERT(istype(H.kepler_skills, /datum/kepler_skill_set), "KSCC13 skills attached on Discord spawn")
	TEST_ASSERT(istype(H.w_uniform, /obj/item/clothing/under/rank/security/officer), "Discord trooper spawned with uniform")
	TEST_ASSERT(istype(H.wear_suit, /obj/item/clothing/suit/armor/vest/alt), "Discord trooper spawned with armor vest")
	TEST_ASSERT(istype(H.shoes, /obj/item/clothing/shoes/jackboots), "Discord trooper spawned with jackboots")
	TEST_ASSERT(istype(H.head, /obj/item/clothing/head/helmet/sec), "Discord trooper spawned with helmet")

	// 2. Watch frame matches Civ13 scene.js contract
	var/datum/kepler_discord_watch/W = KAPI.get_or_create_watch(did, "d_[did]", H, 0, TRUE)
	W.push_line("<span>Test comms line</span>")
	var/list/frame = KAPI.build_watch_frame(W)
	TEST_ASSERT_EQUAL(length(frame["region"]), 5, "region must have 5 elements")
	TEST_ASSERT_EQUAL(frame["flat"], 1, "flat=1 required for packed cell rows")
	TEST_ASSERT(length(frame["appearances"]) > 0, "At least one appearance emitted")
	var/list/app0 = frame["appearances"][1]
	TEST_ASSERT(islist(app0["overlays"]) && islist(app0["underlays"]), "overlays/underlays lists required")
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
	TEST_ASSERT(has_overlay, "At least one appearance must serialize non-empty overlays (e.g. human bodyparts/clothing)")
	var/me_app_id = 0
	for(var/list/cell in frame["cells"])
		for(var/i = 5, i <= cell.len - 4, i += 5)
			if(cell[i + 3] == frame["me"])
				me_app_id = cell[i]
				break
	TEST_ASSERT(me_app_id > 0, "Spawned human 'me' must be present in frame cells")
	var/list/me_app = frame["appearances"][me_app_id]
	TEST_ASSERT(islist(me_app["overlays"]) && me_app["overlays"].len > 0, "Spawned human 'me' must have non-empty bodypart overlays")
	TEST_ASSERT(islist(frame["play"]["on"]), "play.on must be a list for play.js Set spread")
	TEST_ASSERT(islist(frame["play"]["lines"]) && frame["play"]["lines"].len == 1, "Chat line flushed in play.lines")

	// 3. Menu & commands match play.js shapes
	var/list/things = KAPI.build_menu_things(W, list("x" = H.x, "y" = H.y))
	TEST_ASSERT(islist(things) && things.len >= 1, "menu returns things list")
	TEST_ASSERT(islist(frame["play"]["open"]), "play.open present")

	// 4. Movement, lungs/speech, & dead-state enforcement
	TEST_ASSERT(H.getorganslot(ORGAN_SLOT_LUNGS), "Discord-spawned human has lungs immediately for speech")
	W.playing = TRUE
	W.next_move = 0
	var/moved = KAPI.apply_play_input(W, list("do" = "walk", "dir" = NORTH))
	TEST_ASSERT(moved, "Conscious character can step")
	var/blocked_cd = KAPI.apply_play_input(W, list("do" = "walk", "dir" = SOUTH))
	TEST_ASSERT(!blocked_cd, "Walk cooldown prevents speed-hack")
	var/spoke = KAPI.apply_play_input(W, list("do" = "say", "text" = "Unit test radio check."))
	TEST_ASSERT(spoke, "Discord player can speak")
	var/list/say_frame = KAPI.build_watch_frame(W)
	var/heard_speech = FALSE
	for(var/line in say_frame["play"]["lines"])
		if(findtext("[line]", "Unit test radio check."))
			heard_speech = TRUE
			break
	TEST_ASSERT(heard_speech, "Spoken line delivered to Discord player play.lines")

	// 5. Virtual TGUI window open & act forwarding (no client needed)
	var/obj/machinery/kepler/reality_anchor/A = allocate(/obj/machinery/kepler/reality_anchor)
	A.loc = get_turf(H)
	A.set_machine_stat(NONE)
	A.ui_interact(H)
	TEST_ASSERT(W.open_uis && W.open_uis.len >= 1, "Virtual TGUI window opened for Discord player")
	var/wid = W.open_uis[1]
	KAPI.apply_play_input(W, list(
		"do" = "link",
		"window" = wid,
		"href" = "byond://?tgui=1&type=act/toggle&payload={}",
	))
	var/list/f2 = KAPI.build_watch_frame(W)
	TEST_ASSERT(islist(f2["play"]["pages"]) && f2["play"]["pages"][wid], "Virtual TGUI HTML included in play.pages")
	TEST_ASSERT(istext(f2["play"]["data"][wid]), "Virtual TGUI JSON payload included in play.data")

	// Cleanup
	KAPI.close_all_watch_uis(W)
	KAPI.watches -= did
	qdel(H)
