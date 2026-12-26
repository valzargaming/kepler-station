// Unit tests covering roundstart/map runtime regressions fixed in Backlog D:
// - master.dm sorting each runlevel bucket in runlevel_sorted_subsystems with cmp_subsystem_priority
// - sticky_banned_ckeys() returning an empty list instead of passing null to sortList()
// - try_loading_adventure() reading ADVENTURE_NODES_FIELD instead of ADVENTURE_TRIGGERS_FIELD
// - rad_act() guarding null air / air_contents / gases

/datum/unit_test/kepler_roundstart_runtimes

/datum/unit_test/kepler_roundstart_runtimes/Run()
	// 1. cmp_subsystem_priority sorting of nested runlevel_sorted_subsystems buckets
	var/list/distinct = list()
	var/list/seen_priorities = list()
	for(var/datum/controller/subsystem/SS as anything in Master.subsystems)
		var/pkey = "[SS.priority]"
		if(!(pkey in seen_priorities))
			seen_priorities[pkey] = TRUE
			distinct += SS
			if(length(distinct) >= 3)
				break
	TEST_ASSERT(length(distinct) >= 2, "Expected at least 2 subsystems with distinct priorities")

	var/datum/controller/subsystem/first_pick = distinct[1]
	var/datum/controller/subsystem/last_pick = distinct[length(distinct)]
	var/datum/controller/subsystem/low_ss = first_pick.priority < last_pick.priority ? first_pick : last_pick
	var/datum/controller/subsystem/high_ss = first_pick.priority < last_pick.priority ? last_pick : first_pick
	var/list/bucket_a = list(high_ss, low_ss)
	var/list/bucket_b = list()
	var/list/runlevel_sorted = list(bucket_a, bucket_b)
	for(var/list/runlevel_list in runlevel_sorted)
		sortTim(runlevel_list, /proc/cmp_subsystem_priority)
	TEST_ASSERT_EQUAL(bucket_a[1], low_ss, "runlevel bucket must place lower-priority subsystem first")
	TEST_ASSERT_EQUAL(bucket_a[2], high_ss, "runlevel bucket must place higher-priority subsystem second")
	TEST_ASSERT_EQUAL(length(bucket_b), 0, "empty runlevel bucket stays empty after sortTim")

	// 2. sticky_banned_ckeys() null/empty list safety
	var/list/bans = sticky_banned_ckeys()
	TEST_ASSERT(islist(bans), "sticky_banned_ckeys() must return a list even when ban config is null/empty")

	// 3. try_loading_adventure() loads nodes (not triggers) and validates
	var/datum/adventure/tree_adventure = try_loading_adventure("Theres_a_tree_in_the_middle_of_space.json")
	TEST_ASSERT(istype(tree_adventure), "Tree adventure loaded and passed validate()")
	TEST_ASSERT_EQUAL(length(tree_adventure.nodes), 11, "Tree adventure loaded all 11 nodes")
	TEST_ASSERT_EQUAL(length(tree_adventure.triggers), 1, "Tree adventure retained its 1 trigger")
	qdel(tree_adventure)

	// 4. rad_act() guards null air / air_contents / gases without runtiming
	var/turf/open/floor/test_turf = run_loc_floor_bottom_left
	var/datum/gas_mixture/saved_air = test_turf.air
	test_turf.air = null
	test_turf.rad_act(50)
	test_turf.air = saved_air

	var/obj/item/tank/internals/oxygen/test_tank = allocate(/obj/item/tank/internals/oxygen)
	var/datum/gas_mixture/saved_tank_air = test_tank.air_contents
	test_tank.air_contents = null
	test_tank.rad_act(50)
	test_tank.air_contents = saved_tank_air

	var/obj/machinery/portable_atmospherics/canister/test_canister = allocate(/obj/machinery/portable_atmospherics/canister)
	var/datum/gas_mixture/saved_canister_air = test_canister.air_contents
	test_canister.air_contents = null
	test_canister.rad_act(50)
	test_canister.air_contents = saved_canister_air

	// 5. equipOutfit() skips skillchip implantation for dead brainless corpses without stack_trace
	var/mob/living/carbon/human/dead_corpse = new(run_loc_floor_bottom_left)
	var/obj/item/organ/brain/corpse_brain = dead_corpse.getorganslot(ORGAN_SLOT_BRAIN)
	if(corpse_brain)
		corpse_brain.Remove(dead_corpse)
		qdel(corpse_brain)
	dead_corpse.stat = DEAD
	TEST_ASSERT(!dead_corpse.getorganslot(ORGAN_SLOT_BRAIN), "Corpse has no brain prior to equipOutfit")
	TEST_ASSERT(dead_corpse.equipOutfit(/datum/outfit/job/engineer/gloved/rig), "Dead brainless corpse equipOutfit succeeds without skillchip failure")
	qdel(dead_corpse)

	// 6. All active /datum/map_template/ruin templates resolve to existing .dmm files
	// and bungalow_ruins.dm templates do not collide with core space ruins.
	var/datum/map_template/ruin/space/oldshuttle/core_oldshuttle = /datum/map_template/ruin/space/oldshuttle
	var/datum/map_template/ruin/space/oldcodeops/bungalow_oldcodeops = /datum/map_template/ruin/space/oldcodeops
	TEST_ASSERT_EQUAL(initial(core_oldshuttle.suffix), "shuttlerelic.dmm", "Core oldshuttle ruin keeps shuttlerelic.dmm")
	TEST_ASSERT_EQUAL(initial(bungalow_oldcodeops.suffix), "oldcodeops.dmm", "Bungalow oldcodeops ruin uses distinct type with oldcodeops.dmm")
	for(var/typepath in subtypesof(/datum/map_template/ruin))
		var/datum/map_template/ruin/ruin_type = typepath
		var/suffix = initial(ruin_type.suffix)
		if(!suffix)
			continue
		var/prefix = initial(ruin_type.prefix) || ""
		var/resolved_path = "[prefix][suffix]"
		TEST_ASSERT(fexists(resolved_path), "Ruin template [typepath] must resolve to an existing .dmm file (got '[resolved_path]')")

	// 7. Optional rust_g consumers fail cleanly without call_ext runtimes when rust_g is absent
	if(!kepler_rust_g_available())
		TEST_ASSERT(!SSdbcore.IsConnected(), "SSdbcore.IsConnected() is FALSE when rust_g is unavailable")
		var/datum/db_query/test_query = new(null, "SELECT 1", list())
		TEST_ASSERT(!test_query.run_query(FALSE), "db_query.run_query() fails cleanly without rust_g")
		TEST_ASSERT_EQUAL(test_query.last_error, "rust_g unavailable", "db_query reports rust_g unavailable")
		qdel(test_query)

		var/datum/http_request/blocking_req = new()
		blocking_req.prepare("GET", "https://example.invalid/kepler-rustg-test")
		blocking_req.execute_blocking()
		TEST_ASSERT(blocking_req.is_complete(), "Blocking HTTP request completes immediately without rust_g")
		var/datum/http_response/blocking_resp = blocking_req.into_response()
		TEST_ASSERT(blocking_resp.errored, "Blocking HTTP request reports error without rust_g")
		TEST_ASSERT_EQUAL(blocking_resp.error, "rust_g unavailable", "Blocking HTTP request reports rust_g unavailable")
		qdel(blocking_resp)
		qdel(blocking_req)

		var/datum/http_request/async_req = new()
		async_req.prepare("GET", "https://example.invalid/kepler-rustg-test-async")
		async_req.begin_async()
		TEST_ASSERT(async_req.is_complete(), "Async HTTP request completes immediately without rust_g")
		var/datum/http_response/async_resp = async_req.into_response()
		TEST_ASSERT(async_resp.errored, "Async HTTP request reports error without rust_g")
		TEST_ASSERT_EQUAL(async_resp.error, "rust_g unavailable", "Async HTTP request reports rust_g unavailable")
		qdel(async_resp)
		qdel(async_req)

		var/obj/item/canvas/test_canvas = allocate(/obj/item/canvas)
		test_canvas.generate_proper_overlay()
		TEST_ASSERT(!test_canvas.icon_generated, "Canvas skips PNG overlay generation without rust_g")
		var/obj/structure/sign/painting/library/test_frame = allocate(/obj/structure/sign/painting/library)
		test_frame.current_canvas = test_canvas
		test_frame.save_persistent()
		test_frame.current_canvas = null

	// 8. ModularBungalow & ModularTegustation P2/P3 regressions
	var/obj/item/clothing/under/rank/security/officer/kepler/kepler_uniform = /obj/item/clothing/under/rank/security/officer/kepler
	TEST_ASSERT_EQUAL(initial(kepler_uniform.icon_state), "keplerundersec", "Kepler officer jumpsuit uses keplerundersec item state")
	TEST_ASSERT_EQUAL(initial(kepler_uniform.worn_icon_state), "keplerrundersec", "Kepler officer jumpsuit uses keplerrundersec worn state")

	var/datum/round_event/halloween_costumes/halloween_event = /datum/round_event/halloween_costumes
	TEST_ASSERT_EQUAL(initial(halloween_event.fakeable), FALSE, "Halloween costumes round event sets fakeable = FALSE on the real type")

	var/obj/item/reagent_containers/hypospray/medipen/gatorade/gator_pen = allocate(/obj/item/reagent_containers/hypospray/medipen/gatorade)
	TEST_ASSERT_EQUAL(gator_pen.reagents.total_volume, 370, "Gatorade medipen holds all 370u of its starting reagents")
	var/obj/item/reagent_containers/hypospray/combat/insulin/insulin_hypo = allocate(/obj/item/reagent_containers/hypospray/combat/insulin)
	TEST_ASSERT_EQUAL(insulin_hypo.reagents.total_volume, 3600, "Insulin combat hypospray holds all 3600u of its starting reagents")
	var/obj/item/reagent_containers/pill/revival/revival_pill = allocate(/obj/item/reagent_containers/pill/revival)
	TEST_ASSERT_EQUAL(revival_pill.reagents.total_volume, 111, "Revival pill holds all 111u of its starting reagents")

	var/obj/item/storage/box/survival/site_command/cmd_box = allocate(/obj/item/storage/box/survival/site_command)
	TEST_ASSERT(locate(/obj/item/reagent_containers/hypospray/medipen/survival) in cmd_box.contents, "Site command survival box spawns survival medipen inside src, not nullspace")

	var/obj/item/storage/box/captain/gun/shotgun/shotgun_box = allocate(/obj/item/storage/box/captain/gun/shotgun)
	TEST_ASSERT(locate(/obj/item/gun/energy/laser/scatter) in shotgun_box.contents, "Captain energy shotgun box spawns scatter laser")
	var/obj/item/storage/box/captain/gun/melter/melter_box = allocate(/obj/item/storage/box/captain/gun/melter)
	TEST_ASSERT(locate(/obj/item/gun/energy/laser/hellgun) in melter_box.contents, "Captain melter rifle box spawns hellgun")

	// 9. Deferred communications console, Halloween costume, and ModularBungalow regressions
	// 9a. Communications console setState guard checks params["state"] instead of current state
	var/list/station_zs = SSmapping.levels_by_trait(ZTRAIT_STATION)
	var/turf/comms_turf = length(station_zs) ? locate(1, 1, station_zs[1]) : run_loc_floor_bottom_left
	var/obj/machinery/computer/communications/comms = allocate(/obj/machinery/computer/communications)
	comms.forceMove(comms_turf)
	comms.set_machine_stat(NONE)
	TEST_ASSERT(comms.has_communication(), "Communications console on station turf has communication")
	var/mob/living/carbon/human/comms_user = allocate(/mob/living/carbon/human)
	comms.authenticated = TRUE
	comms.authorize_access = list(ACCESS_HEADS)
	comms.state = "main"
	var/datum/tgui/comms_ui = new(comms_user, comms, "CommunicationsConsole")
	comms_ui.status = UI_INTERACTIVE
	var/old_usr = usr
	usr = comms_user
	comms.ui_act("setState", list("state" = "buying_shuttle"), comms_ui)
	TEST_ASSERT_EQUAL(comms.state, "main", "Non-captain authenticated user cannot switch into STATE_BUYING_SHUTTLE")
	comms.ui_act("setState", list("state" = "messages"), comms_ui)
	TEST_ASSERT_EQUAL(comms.state, "messages", "Authenticated user can switch to non-restricted console state")
	comms.state = "buying_shuttle"
	comms.ui_act("setState", list("state" = "main"), comms_ui)
	TEST_ASSERT_EQUAL(comms.state, "main", "User already in STATE_BUYING_SHUTTLE can return to STATE_MAIN")
	usr = old_usr
	qdel(comms_ui)

	// 9b. Halloween costume event_selectable filtering & fixed icon/worn_icon states
	var/list/expected_excluded_outfits = list(
		/datum/outfit/halloween/bob_ross,
		/datum/outfit/halloween/censorship,
		/datum/outfit/halloween/garfield,
		/datum/outfit/halloween/hades,
		/datum/outfit/halloween/serpent,
		/datum/outfit/halloween/thanos,
		/datum/outfit/halloween/viking,
	)
	var/list/selectable_outfits = list()
	for(var/typepath in subtypesof(/datum/outfit/halloween))
		var/datum/outfit/halloween/outfit_type = typepath
		if(initial(outfit_type.event_selectable))
			selectable_outfits += outfit_type
	for(var/excluded_type in expected_excluded_outfits)
		TEST_ASSERT(!(excluded_type in selectable_outfits), "Fallback-only Halloween outfit [excluded_type] must be excluded from event selection")
	TEST_ASSERT(/datum/outfit/halloween/angel in selectable_outfits, "Custom Halloween outfit angel remains event-selectable")
	TEST_ASSERT(/datum/outfit/halloween/cat in selectable_outfits, "Custom Halloween outfit cat remains event-selectable")
	TEST_ASSERT(/datum/outfit/halloween/witch in selectable_outfits, "Custom Halloween outfit witch remains event-selectable")
	TEST_ASSERT(/datum/outfit/halloween/alien_green in selectable_outfits, "Custom Halloween outfit alien_green remains event-selectable")
	TEST_ASSERT(/datum/outfit/halloween/tuxedo_mask in selectable_outfits, "Custom Halloween outfit tuxedo_mask remains event-selectable")

	var/obj/item/clothing/head/hooded/angel_halo/t_halo = /obj/item/clothing/head/hooded/angel_halo
	TEST_ASSERT_EQUAL(initial(t_halo.icon_state), "halo", "angel_halo uses valid icon_state 'halo'")
	TEST_ASSERT_EQUAL(initial(t_halo.worn_icon_state), "halo", "angel_halo uses valid worn_icon_state 'halo'")

	var/obj/item/clothing/head/hooded/cat_head/t_cat = /obj/item/clothing/head/hooded/cat_head
	TEST_ASSERT_EQUAL(initial(t_cat.icon_state), "cat_ears", "cat_head uses valid icon_state 'cat_ears'")
	TEST_ASSERT_EQUAL(initial(t_cat.worn_icon_state), "catears", "cat_head uses valid worn_icon_state 'catears'")

	var/obj/item/clothing/mask/witch_hat/t_witch = /obj/item/clothing/mask/witch_hat
	TEST_ASSERT_EQUAL(initial(t_witch.icon_state), "witch_hat", "witch_hat uses valid icon_state 'witch_hat'")
	TEST_ASSERT_EQUAL(initial(t_witch.worn_icon_state), "green_face", "witch_hat uses valid worn_icon_state 'green_face'")

	var/obj/item/clothing/suit/green_alien/t_alien = /obj/item/clothing/suit/green_alien
	TEST_ASSERT_EQUAL(initial(t_alien.icon), 'ModularTegustation/Teguicons/halloween_costumes/jo_alienicon.dmi', "green_alien uses jo_alienicon.dmi")
	TEST_ASSERT_EQUAL(initial(t_alien.icon_state), "ga_top", "green_alien uses valid icon_state 'ga_top'")
	TEST_ASSERT_EQUAL(initial(t_alien.worn_icon), 'ModularTegustation/Teguicons/halloween_costumes/jo_aliens.dmi', "green_alien uses jo_aliens.dmi")
	TEST_ASSERT_EQUAL(initial(t_alien.worn_icon_state), "green_alien", "green_alien uses valid worn_icon_state 'green_alien'")

	var/obj/item/clothing/suit/tuxedo/t_tux = /obj/item/clothing/suit/tuxedo
	TEST_ASSERT_EQUAL(initial(t_tux.icon_state), "tuxedo", "tuxedo uses valid icon_state 'tuxedo'")
	TEST_ASSERT_EQUAL(initial(t_tux.worn_icon_state), "tuxedo_mask", "tuxedo uses valid worn_icon_state 'tuxedo_mask'")

	var/obj/item/storage/backpack/nextadventure_fairy/t_fairy = /obj/item/storage/backpack/nextadventure_fairy
	TEST_ASSERT_EQUAL(initial(t_fairy.worn_icon), 'ModularTegustation/Teguicons/halloween_costumes/costumes_worn.dmi', "nextadventure_fairy uses costumes_worn.dmi")
	TEST_ASSERT_EQUAL(initial(t_fairy.inhand_icon_state), "backpack", "nextadventure_fairy uses valid backpack inhand_icon_state")

	// 9c. ModularBungalow deduplicated weapons, ammo boxes, magazines, clonepod, and xdash
	var/obj/item/gun/ballistic/shotgun/riot/shortie/shortie_gun = allocate(/obj/item/gun/ballistic/shotgun/riot/shortie)
	var/obj/item/gun/ballistic/shotgun/doublebarrel/stopgap/stopgap_gun = allocate(/obj/item/gun/ballistic/shotgun/doublebarrel/stopgap)
	TEST_ASSERT_EQUAL(shortie_gun.magazine.max_ammo, 3, "Shortie shotgun keeps 3-round beanbag internal magazine")
	TEST_ASSERT_EQUAL(stopgap_gun.magazine.max_ammo, 4, "Stop Gap shotgun keeps 4-round internal magazine")

	var/obj/item/ammo_box/rifle/a762/small_762 = allocate(/obj/item/ammo_box/rifle/a762)
	var/obj/item/ammo_box/rifle/a762/big/big_762 = allocate(/obj/item/ammo_box/rifle/a762/big)
	TEST_ASSERT_EQUAL(small_762.max_ammo, 60, "Standard .762 NATO ammo box holds 60 rounds")
	TEST_ASSERT_EQUAL(big_762.max_ammo, 180, "Large .762 NATO ammo box holds 180 rounds")

	var/obj/item/ammo_box/magazine/avtomag/akira/akira_mag = allocate(/obj/item/ammo_box/magazine/avtomag/akira)
	TEST_ASSERT_EQUAL(akira_mag.max_ammo, 12, "Akira Avtomag magazine holds 12 rounds")
	TEST_ASSERT_EQUAL(akira_mag.ammo_type, /obj/item/ammo_casing/a556, "Akira Avtomag magazine uses standard .556 ammo_type")
	TEST_ASSERT_EQUAL(akira_mag.icon_state, "avtomagakira-10", "Full Akira Avtomag magazine keeps avtomagakira-10 sprite")
	for(var/i in 1 to 5)
		qdel(akira_mag.get_round())
	akira_mag.update_icon()
	TEST_ASSERT_EQUAL(akira_mag.icon_state, "avtomagkira-7", "Akira Avtomag magazine maps 7 rounds to existing avtomagkira-7 state")
	while(akira_mag.ammo_count())
		qdel(akira_mag.get_round())
	akira_mag.update_icon()
	TEST_ASSERT_EQUAL(akira_mag.icon_state, "avtomagakira-0", "Empty Akira Avtomag magazine uses avtomagakira-0 sprite")

	var/obj/machinery/clonepod/test_pod = allocate(/obj/machinery/clonepod)
	test_pod.mess = TRUE
	var/list/pod_exam = test_pod.examine(comms_user)
	var/pod_exam_text = pod_exam.Join("\n")
	TEST_ASSERT(findtext(pod_exam_text, "Cloning speed at"), "Merged clonepod examine includes cloning speed status")
	TEST_ASSERT(findtext(pod_exam_text, "Predicted amount of cellular damage:"), "Merged clonepod examine includes cellular damage status")
	TEST_ASSERT(findtext(pod_exam_text, "filled with blood and viscera"), "Merged clonepod examine includes mess status")
	TEST_ASSERT(findtext(pod_exam_text, "<i>scanned</i>"), "Merged clonepod examine fixes closing </i> tag")

	var/obj/item/melee/classic_baton/telescopic/svet_baton/test_baton = allocate(/obj/item/melee/classic_baton/telescopic/svet_baton)
	TEST_ASSERT(findtext(test_baton.get_wait_description(), "still charging"), "svet_baton uses retargeted get_wait_description()")

	var/datum/action/innate/xdash/test_dash = new()
	TEST_ASSERT_EQUAL(test_dash.max_charges, 3, "Consolidated xdash action has max_charges == 3")
	TEST_ASSERT_EQUAL(test_dash.current_charges, 3, "Consolidated xdash action starts with current_charges == 3")
	TEST_ASSERT_EQUAL(test_dash.charge_rate, 200, "Consolidated xdash action preserves charge_rate == 200")
	TEST_ASSERT(isnull(test_dash.recharge_sound), "Consolidated xdash action preserves null recharge_sound")
	qdel(test_dash)
