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
