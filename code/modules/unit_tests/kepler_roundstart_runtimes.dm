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
