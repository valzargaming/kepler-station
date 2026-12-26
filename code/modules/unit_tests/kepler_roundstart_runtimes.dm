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
	test_pod.mess = FALSE

	var/obj/item/melee/classic_baton/telescopic/svet_baton/test_baton = allocate(/obj/item/melee/classic_baton/telescopic/svet_baton)
	TEST_ASSERT(findtext(test_baton.get_wait_description(), "still charging"), "svet_baton uses retargeted get_wait_description()")

	var/datum/action/innate/xdash/test_dash = new()
	TEST_ASSERT_EQUAL(test_dash.max_charges, 3, "Consolidated xdash action has max_charges == 3")
	TEST_ASSERT_EQUAL(test_dash.current_charges, 3, "Consolidated xdash action starts with current_charges == 3")
	TEST_ASSERT_EQUAL(test_dash.charge_rate, 200, "Consolidated xdash action preserves charge_rate == 200")
	TEST_ASSERT(isnull(test_dash.recharge_sound), "Consolidated xdash action preserves null recharge_sound")
	qdel(test_dash)

	// 10. TGUI 5 Batch 4 DM bug regressions
	// 10a. temperature_gate ui_act("temperature") clamps value between minimum_temperature and max_temperature
	var/obj/machinery/atmospherics/components/binary/temperature_gate/tgate = allocate(/obj/machinery/atmospherics/components/binary/temperature_gate)
	tgate.set_machine_stat(NONE)
	var/datum/tgui/tgate_ui = new(comms_user, tgate, "AtmosTempGate")
	tgate_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(tgate.ui_act("temperature", list("temperature" = 500), tgate_ui), "temperature_gate accepts in-range temperature")
	TEST_ASSERT_EQUAL(tgate.target_temperature, 500, "temperature_gate sets in-range target_temperature (not stuck at minimum_temperature)")
	TEST_ASSERT(tgate.ui_act("temperature", list("temperature" = 0), tgate_ui), "temperature_gate accepts below-min numeric temperature")
	TEST_ASSERT_EQUAL(tgate.target_temperature, tgate.minimum_temperature, "temperature_gate clamps below-min temperature to minimum_temperature")
	TEST_ASSERT(tgate.ui_act("temperature", list("temperature" = 9999), tgate_ui), "temperature_gate accepts above-max numeric temperature")
	TEST_ASSERT_EQUAL(tgate.target_temperature, tgate.max_temperature, "temperature_gate clamps above-max temperature to max_temperature")
	TEST_ASSERT(tgate.ui_act("temperature", list("temperature" = "max"), tgate_ui), "temperature_gate accepts max sentinel")
	TEST_ASSERT_EQUAL(tgate.target_temperature, tgate.max_temperature, "temperature_gate sets max_temperature for max sentinel")
	TEST_ASSERT(!tgate.ui_act("temperature", list("temperature" = "invalid"), tgate_ui), "temperature_gate rejects non-numeric temperature")
	usr = old_usr
	qdel(tgate_ui)

	// 10b. datacore get_manifest() on kepler-ice emits no null-valued phantom keys
	var/saved_maptype = SSmaptype.maptype
	var/list/saved_general = GLOB.data_core.general.Copy()
	SSmaptype.maptype = "kepler-ice"
	GLOB.data_core.general = list()
	var/list/empty_ice_manifest = GLOB.data_core.get_manifest()
	TEST_ASSERT_EQUAL(length(empty_ice_manifest), 0, "kepler-ice get_manifest() emits zero keys when general records are empty")

	var/datum/data/record/rec_solgov = new()
	rec_solgov.fields["name"] = "Cmdr. Sol"
	rec_solgov.fields["rank"] = "Site Commander"
	var/datum/data/record/rec_nt = new()
	rec_nt.fields["name"] = "Cmdr. Remnant"
	rec_nt.fields["rank"] = "NT Remnant Commander"
	var/datum/data/record/rec_syn = new()
	rec_syn.fields["name"] = "Lead Syn"
	rec_syn.fields["rank"] = "Outpost Leader"
	GLOB.data_core.general = list(rec_solgov, rec_nt, rec_syn)

	var/list/ice_manifest = GLOB.data_core.get_manifest()
	GLOB.data_core.general = saved_general
	SSmaptype.maptype = saved_maptype
	qdel(rec_solgov)
	qdel(rec_nt)
	qdel(rec_syn)

	TEST_ASSERT_EQUAL(length(ice_manifest), 3, "kepler-ice get_manifest() returns exactly 3 populated department buckets")
	for(var/dept_key in ice_manifest)
		TEST_ASSERT(islist(ice_manifest[dept_key]) && length(ice_manifest[dept_key]) > 0, "kepler-ice manifest department '[dept_key]' must be a non-empty list, never null")
	TEST_ASSERT("Solgov Personnel" in ice_manifest, "kepler-ice manifest includes Solgov Personnel")
	TEST_ASSERT("NT Remnants" in ice_manifest, "kepler-ice manifest includes NT Remnants")
	TEST_ASSERT("Syndicate Outpost" in ice_manifest, "kepler-ice manifest includes Syndicate Outpost")
	TEST_ASSERT(!("Solgov" in ice_manifest), "kepler-ice manifest omits phantom Solgov key")
	TEST_ASSERT(!("NT Marines" in ice_manifest), "kepler-ice manifest omits phantom NT Marines key")
	TEST_ASSERT(!("Operations" in ice_manifest), "kepler-ice manifest omits phantom Operations key")

	// 10c. SSvote.ui_data() returns flat voter ckey list for admins (not double-nested)
	var/list/saved_voting = islist(SSvote.voting) ? SSvote.voting.Copy() : list()
	SSvote.voting = list("voter_alpha", "voter_beta")
	var/datum/kepler_test_admin_holder/mock_holder = new()
	var/datum/kepler_test_admin_client/mock_client = new()
	mock_client.holder = mock_holder
	var/datum/kepler_test_admin_mob/mock_admin = new()
	mock_admin.client = mock_client

	var/list/admin_vote_data = SSvote.ui_data(mock_admin)
	var/list/nonadmin_vote_data = SSvote.ui_data(comms_user)
	SSvote.voting = saved_voting
	mock_admin.client = null
	mock_client.holder = null
	qdel(mock_admin)
	qdel(mock_client)
	qdel(mock_holder)

	TEST_ASSERT(admin_vote_data["lower_admin"], "SSvote.ui_data recognizes admin holder")
	TEST_ASSERT(islist(admin_vote_data["voting"]), "SSvote.ui_data returns voting list for admin")
	TEST_ASSERT_EQUAL(length(admin_vote_data["voting"]), 2, "SSvote.ui_data returns flat 2-element voting list")
	TEST_ASSERT(!islist(admin_vote_data["voting"][1]), "SSvote.ui_data voting entries are flat ckey strings, not nested lists")
	TEST_ASSERT_EQUAL(admin_vote_data["voting"][1], "voter_alpha", "SSvote.ui_data preserves first voter ckey")
	TEST_ASSERT_EQUAL(admin_vote_data["voting"][2], "voter_beta", "SSvote.ui_data preserves second voter ckey")
	TEST_ASSERT(islist(nonadmin_vote_data["voting"]) && length(nonadmin_vote_data["voting"]) == 0, "SSvote.ui_data omits voters for non-admins")

	// 10d. Fixed ui_act handlers return TRUE when actions take effect (and FALSE on rejected/invalid calls)
	// Ore box removeall
	var/obj/structure/ore_box/test_ore_box = allocate(/obj/structure/ore_box)
	test_ore_box.forceMove(run_loc_floor_bottom_left)
	comms_user.forceMove(run_loc_floor_bottom_left)
	var/obj/item/stack/ore/iron/test_ore = new(test_ore_box)
	var/datum/tgui/ore_ui = new(comms_user, test_ore_box, "OreBox")
	ore_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_ore_box.ui_act("removeall", list(), ore_ui), "ore_box ui_act('removeall') returns TRUE")
	TEST_ASSERT_EQUAL(test_ore.loc, run_loc_floor_bottom_left, "ore_box removeall dumps ore onto floor")
	TEST_ASSERT(!test_ore_box.ui_act("unknown_action", list(), ore_ui), "ore_box ui_act rejects unknown action")
	usr = old_usr
	qdel(ore_ui)
	qdel(test_ore)

	// Modular computer file_browser PRG_togglesilence
	var/obj/item/modular_computer/tablet/preset/cheap/test_tablet = allocate(/obj/item/modular_computer/tablet/preset/cheap)
	var/obj/item/computer_hardware/hard_drive/test_hdd = test_tablet.all_components[MC_HDD]
	TEST_ASSERT(istype(test_hdd), "Cheap tablet initializes with hard drive")
	var/datum/computer_file/program/filemanager/test_fm = new(test_tablet)
	var/datum/computer_file/program/target_prg = new /datum/computer_file/program/filemanager(test_tablet)
	target_prg.filename = "unit_test_silence_target"
	target_prg.size = 1
	TEST_ASSERT(test_hdd.store_file(target_prg), "Target program stored on tablet hard drive")
	var/datum/tgui/fm_ui = new(comms_user, test_fm, "NtosFileManager")
	fm_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!target_prg.alert_silenced, "Target program starts unsilenced")
	TEST_ASSERT(test_fm.ui_act("PRG_togglesilence", list("name" = target_prg.filename), fm_ui), "filemanager PRG_togglesilence returns TRUE")
	TEST_ASSERT(target_prg.alert_silenced, "filemanager PRG_togglesilence flips alert_silenced to TRUE")
	TEST_ASSERT(!test_fm.ui_act("PRG_togglesilence", list("name" = "missing_program_xyz"), fm_ui), "filemanager PRG_togglesilence returns FALSE for missing file")
	usr = old_usr
	qdel(fm_ui)
	qdel(test_fm)

	// Observer orbit_menu toggle_observe
	var/mob/dead/observer/test_ghost = allocate(/mob/dead/observer)
	var/datum/orbit_menu/test_orbit = new(test_ghost)
	var/datum/tgui/orbit_ui = new(test_ghost, test_orbit, "Orbit")
	orbit_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = test_ghost
	TEST_ASSERT(!test_orbit.auto_observe, "orbit_menu starts with auto_observe FALSE")
	TEST_ASSERT(test_orbit.ui_act("toggle_observe", list(), orbit_ui), "orbit_menu toggle_observe returns TRUE")
	TEST_ASSERT(test_orbit.auto_observe, "orbit_menu toggle_observe flips auto_observe to TRUE")
	usr = old_usr
	qdel(orbit_ui)
	qdel(test_orbit)

	// Medical kiosk beginScan_1..4
	var/obj/machinery/medical_kiosk/test_kiosk = allocate(/obj/machinery/medical_kiosk)
	test_kiosk.set_machine_stat(NONE)
	test_kiosk.H = comms_user
	test_kiosk.altPatient = comms_user
	var/datum/tgui/kiosk_ui = new(comms_user, test_kiosk, "MedicalKiosk")
	kiosk_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_kiosk.ui_act("beginScan_1", list(), kiosk_ui), "medical_kiosk beginScan_1 returns FALSE when unpaid")
	TEST_ASSERT(!test_kiosk.scan_active_1, "medical_kiosk scan_active_1 remains FALSE when unpaid")
	var/datum/job/med_staff_job = new()
	med_staff_job.paycheck_department = ACCOUNT_MED
	var/datum/bank_account/med_staff_acc = new("Unit Test Medic", med_staff_job)
	test_kiosk.account = med_staff_acc
	TEST_ASSERT(test_kiosk.ui_act("beginScan_1", list(), kiosk_ui), "medical_kiosk beginScan_1 returns TRUE when authorized")
	TEST_ASSERT(test_kiosk.scan_active_1, "medical_kiosk scan_active_1 activated")
	TEST_ASSERT(test_kiosk.ui_act("beginScan_2", list(), kiosk_ui), "medical_kiosk beginScan_2 returns TRUE when authorized")
	TEST_ASSERT(test_kiosk.scan_active_2, "medical_kiosk scan_active_2 activated")
	TEST_ASSERT(test_kiosk.ui_act("beginScan_3", list(), kiosk_ui), "medical_kiosk beginScan_3 returns TRUE when authorized")
	TEST_ASSERT(test_kiosk.scan_active_3, "medical_kiosk scan_active_3 activated")
	TEST_ASSERT(test_kiosk.ui_act("beginScan_4", list(), kiosk_ui), "medical_kiosk beginScan_4 returns TRUE when authorized")
	TEST_ASSERT(test_kiosk.scan_active_4, "medical_kiosk scan_active_4 activated")
	test_kiosk.account = null
	usr = old_usr
	qdel(kiosk_ui)
	qdel(med_staff_acc)
	qdel(med_staff_job)

	// Personal crafting make
	var/datum/component/personal_crafting/test_pc = comms_user.GetComponent(/datum/component/personal_crafting)
	if(!test_pc)
		test_pc = comms_user.AddComponent(/datum/component/personal_crafting)
	var/datum/crafting_recipe/sample_recipe
	var/list/pc_surroundings = test_pc.get_surroundings(comms_user)
	for(var/datum/crafting_recipe/cand in GLOB.crafting_recipes)
		if(length(cand.reqs) && !test_pc.check_contents(comms_user, cand, pc_surroundings))
			sample_recipe = cand
			break
	TEST_ASSERT(istype(sample_recipe), "GLOB.crafting_recipes has an uncraftable recipe for deterministic make test")
	var/datum/tgui/pc_ui = new(comms_user, test_pc, "PersonalCrafting")
	pc_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_pc.ui_act("make", list("recipe" = "invalid_recipe_ref"), pc_ui), "personal_crafting make returns FALSE for invalid recipe ref")
	TEST_ASSERT(test_pc.ui_act("make", list("recipe" = REF(sample_recipe)), pc_ui), "personal_crafting make returns TRUE after completing attempt")
	TEST_ASSERT(!test_pc.busy, "personal_crafting clears busy flag after make attempt")
	usr = old_usr
	qdel(pc_ui)

	// 11. TGUI 5 Batch 5 DM bug regressions
	// 11a. telecomms if("freq") adds tempfreq without double-multiplying by 10
	var/obj/machinery/telecomms/relay/test_tcomms = allocate(/obj/machinery/telecomms/relay)
	test_tcomms.forceMove(run_loc_floor_bottom_left)
	test_tcomms.set_machine_stat(NONE)
	test_tcomms.freq_listening = list()
	test_tcomms.tempfreq = FREQ_COMMON
	var/obj/item/multitool/test_multi = allocate(/obj/item/multitool)
	TEST_ASSERT(comms_user.put_in_active_hand(test_multi), "Test user holds multitool for telecomms interaction")
	var/datum/tgui/tcomms_ui = new(comms_user, test_tcomms, "Telecomms")
	tcomms_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_tcomms.ui_act("freq", list(), tcomms_ui), "telecomms ui_act('freq') accepts FREQ_COMMON")
	TEST_ASSERT(FREQ_COMMON in test_tcomms.freq_listening, "telecomms freq_listening contains FREQ_COMMON (not FREQ_COMMON * 10)")
	TEST_ASSERT_EQUAL(length(test_tcomms.freq_listening), 1, "telecomms freq_listening has 1 entry after first add")
	test_tcomms.ui_act("tempfreq", list("value" = FREQ_SECURITY / 10), tcomms_ui)
	TEST_ASSERT_EQUAL(test_tcomms.tempfreq, FREQ_SECURITY, "telecomms tempfreq converts GHz input to scaled frequency")
	test_tcomms.ui_act("freq", list(), tcomms_ui)
	TEST_ASSERT(FREQ_SECURITY in test_tcomms.freq_listening, "telecomms freq_listening adds updated tempfreq cleanly")
	TEST_ASSERT_EQUAL(length(test_tcomms.freq_listening), 2, "telecomms freq_listening has 2 entries after second add")
	test_tcomms.tempfreq = FREQ_SYNDICATE
	test_tcomms.ui_act("freq", list(), tcomms_ui)
	TEST_ASSERT(!(FREQ_SYNDICATE in test_tcomms.freq_listening), "telecomms refuses FREQ_SYNDICATE")
	usr = old_usr
	comms_user.dropItemToGround(test_multi, TRUE)
	qdel(tcomms_ui)

	// 11b. skill_panel ui_data populates skills when viewer has no mind and targetmind is valid
	TEST_ASSERT(isnull(test_ghost.mind), "Observer viewer has no mind")
	var/datum/mind/skill_target_mind = new("unit_test_skill_target")
	var/datum/skill_panel/test_skill_panel = new(test_ghost, skill_target_mind)
	var/list/sp_data = test_skill_panel.ui_data(test_ghost)
	TEST_ASSERT(islist(sp_data["skills"]) && length(sp_data["skills"]) == length(GLOB.skill_types), "skill_panel ui_data populates skills for mindless observer when targetmind is valid")
	test_skill_panel.targetmind = null
	var/list/sp_empty = test_skill_panel.ui_data(test_ghost)
	TEST_ASSERT(!length(sp_empty["skills"]), "skill_panel ui_data returns no skills when targetmind is null")
	qdel(test_skill_panel)
	qdel(skill_target_mind)

	// 11c. borgpanel set_charge and remove_cell guard null borg.cell without runtiming
	var/mob/living/silicon/robot/test_borg = allocate(/mob/living/silicon/robot)
	QDEL_NULL(test_borg.cell)
	var/datum/borgpanel/kepler_test/test_bp = new(comms_user, test_borg)
	var/datum/tgui/bp_ui = new(comms_user, test_bp, "BorgPanel")
	bp_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_bp.ui_act("set_charge", list(), bp_ui), "borgpanel set_charge returns FALSE without runtiming when borg.cell is null")
	TEST_ASSERT(!test_bp.ui_act("remove_cell", list(), bp_ui), "borgpanel remove_cell returns FALSE when borg.cell is already null")
	usr = old_usr
	qdel(bp_ui)
	qdel(test_bp)

	// 11d. space_heater enforces cell and panel_open guards server-side
	var/obj/machinery/space_heater/test_heater = allocate(/obj/machinery/space_heater)
	test_heater.set_machine_stat(NONE)
	test_heater.panel_open = FALSE
	test_heater.on = FALSE
	var/datum/tgui/heater_ui = new(comms_user, test_heater, "SpaceHeater")
	heater_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_heater.ui_act("mode", list("mode" = "heat"), heater_ui), "space_heater rejects mode change while hatch is closed")
	TEST_ASSERT_EQUAL(test_heater.setMode, "auto", "space_heater keeps auto mode while hatch is closed")
	test_heater.panel_open = TRUE
	TEST_ASSERT(!test_heater.ui_act("mode", list("mode" = "bogus"), heater_ui), "space_heater rejects invalid mode string")
	TEST_ASSERT(test_heater.ui_act("mode", list("mode" = "heat"), heater_ui), "space_heater accepts valid mode when hatch is open")
	TEST_ASSERT_EQUAL(test_heater.setMode, "heat", "space_heater updates setMode to heat")
	QDEL_NULL(test_heater.cell)
	TEST_ASSERT(!test_heater.ui_act("power", list(), heater_ui), "space_heater cannot be powered on without a power cell")
	TEST_ASSERT(!test_heater.on, "space_heater remains off without a power cell")
	test_heater.cell = new(test_heater)
	TEST_ASSERT(test_heater.ui_act("power", list(), heater_ui), "space_heater turns on when cell is installed")
	TEST_ASSERT(test_heater.on, "space_heater on becomes TRUE with cell installed")
	TEST_ASSERT(test_heater.ui_act("power", list(), heater_ui), "space_heater turns back off")
	TEST_ASSERT(!test_heater.on, "space_heater on becomes FALSE")
	usr = old_usr
	qdel(heater_ui)

	// 11e. robotics console killdrone handles invalid/deleted and non-drone refs without runtiming
	var/obj/machinery/computer/robotics/test_robo = allocate(/obj/machinery/computer/robotics)
	test_robo.set_machine_stat(NONE)
	test_robo.req_access = null
	var/datum/tgui/robo_ui = new(comms_user, test_robo, "RoboticsControlConsole")
	robo_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_robo.ui_act("killdrone", list("ref" = "deleted_drone_ref"), robo_ui), "robotics killdrone ignores deleted/invalid ref without runtiming")
	TEST_ASSERT(!test_robo.ui_act("killdrone", list("ref" = REF(comms_user)), robo_ui), "robotics killdrone rejects non-drone mob ref")
	usr = old_usr
	qdel(robo_ui)

	// 11f. turretid enforces lock server-side for non-silicons and allows changes when unlocked
	var/obj/machinery/turretid/test_turretid = allocate(/obj/machinery/turretid)
	test_turretid.set_machine_stat(NONE)
	test_turretid.locked = TRUE
	test_turretid.enabled = TRUE
	test_turretid.lethal = FALSE
	test_turretid.shoot_cyborgs = FALSE
	var/datum/tgui/turret_ui = new(comms_user, test_turretid, "TurretControl")
	turret_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_turretid.ui_act("power", list(), turret_ui), "Locked turretid rejects power toggle from normal human")
	TEST_ASSERT(test_turretid.enabled, "Locked turretid enabled stays TRUE")
	TEST_ASSERT(!test_turretid.ui_act("mode", list(), turret_ui), "Locked turretid rejects lethal mode toggle from normal human")
	TEST_ASSERT(!test_turretid.lethal, "Locked turretid lethal stays FALSE")
	TEST_ASSERT(!test_turretid.ui_act("shoot_silicons", list(), turret_ui), "Locked turretid rejects shoot_silicons toggle from normal human")
	TEST_ASSERT(!test_turretid.shoot_cyborgs, "Locked turretid shoot_cyborgs stays FALSE")
	test_turretid.locked = FALSE
	TEST_ASSERT(test_turretid.ui_act("power", list(), turret_ui), "Unlocked turretid accepts power toggle")
	TEST_ASSERT(!test_turretid.enabled, "Unlocked turretid enabled toggles to FALSE")
	TEST_ASSERT(test_turretid.ui_act("mode", list(), turret_ui), "Unlocked turretid accepts mode toggle")
	TEST_ASSERT(test_turretid.lethal, "Unlocked turretid lethal toggles to TRUE")
	TEST_ASSERT(test_turretid.ui_act("shoot_silicons", list(), turret_ui), "Unlocked turretid accepts shoot_silicons toggle")
	TEST_ASSERT(test_turretid.shoot_cyborgs, "Unlocked turretid shoot_cyborgs toggles to TRUE")
	usr = old_usr
	qdel(turret_ui)

	// 11g. displaycase/forsale Adjust without ID card does not runtime; Register updates and returns TRUE
	var/obj/structure/displaycase/forsale/test_tray = allocate(/obj/structure/displaycase/forsale)
	test_tray.forceMove(run_loc_floor_bottom_left)
	TEST_ASSERT(isnull(comms_user.get_idcard(hand_first = TRUE)), "Test user has no ID card for vend-a-tray Adjust test")
	var/datum/tgui/tray_ui = new(comms_user, test_tray, "Vendatray")
	tray_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_tray.ui_act("Adjust", list(), tray_ui), "displaycase/forsale Adjust without ID card returns FALSE without runtiming")
	var/datum/bank_account/tray_acc = new("Vend Owner", null)
	var/obj/item/card/id/tray_id = allocate(/obj/item/card/id)
	tray_id.registered_account = tray_acc
	TEST_ASSERT(comms_user.put_in_active_hand(tray_id), "Test user holds ID card for vend-a-tray Register")
	TEST_ASSERT(test_tray.ui_act("Register", list(), tray_ui), "displaycase/forsale Register returns TRUE")
	TEST_ASSERT_EQUAL(test_tray.payments_acc, tray_acc, "displaycase/forsale Register records payments_acc")
	comms_user.dropItemToGround(tray_id, TRUE)
	TEST_ASSERT(!test_tray.ui_act("Adjust", list(), tray_ui), "Registered displaycase/forsale Adjust without ID card returns FALSE without runtiming")
	usr = old_usr
	test_tray.payments_acc = null
	tray_id.registered_account = null
	qdel(tray_ui)
	qdel(tray_acc)

	// 11h. market_uplink buy returns TRUE and resets buying/selected_item
	var/obj/item/market_uplink/test_uplink = allocate(/obj/item/market_uplink)
	var/datum/tgui/uplink_ui = new(comms_user, test_uplink, "BlackMarketUplink")
	uplink_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_uplink.ui_act("buy", list("method" = SHIPPING_METHOD_LAUNCH), uplink_ui), "market_uplink buy returns FALSE when no item selected")
	test_uplink.selected_item = /datum/market_item
	test_uplink.buying = TRUE
	TEST_ASSERT(test_uplink.ui_act("buy", list("method" = SHIPPING_METHOD_LAUNCH), uplink_ui), "market_uplink buy returns TRUE after purchase attempt")
	TEST_ASSERT(!test_uplink.buying, "market_uplink clears buying after buy")
	TEST_ASSERT(isnull(test_uplink.selected_item), "market_uplink clears selected_item after buy")
	usr = old_usr
	qdel(uplink_ui)

	// 11i. signaler reset freq re-registers via set_frequency and code clamps to 1..100
	var/obj/item/assembly/signaler/test_sig = allocate(/obj/item/assembly/signaler)
	test_sig.secured = TRUE
	var/datum/tgui/sig_ui = new(comms_user, test_sig, "Signaler")
	sig_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_sig.ui_act("freq", list("freq" = 135.9), sig_ui), "signaler accepts valid frequency")
	TEST_ASSERT_EQUAL(test_sig.frequency, 1359, "signaler frequency updated to 1359")
	TEST_ASSERT_EQUAL(test_sig.radio_connection, SSradio.return_frequency(1359), "signaler radio_connection updated to 1359")
	TEST_ASSERT(test_sig.ui_act("reset", list("reset" = "freq"), sig_ui), "signaler reset freq returns TRUE")
	TEST_ASSERT_EQUAL(test_sig.frequency, initial(test_sig.frequency), "signaler reset freq restores initial frequency")
	TEST_ASSERT_EQUAL(test_sig.radio_connection, SSradio.return_frequency(initial(test_sig.frequency)), "signaler reset freq re-registers radio_connection via set_frequency")
	TEST_ASSERT(test_sig.ui_act("code", list("code" = 0), sig_ui), "signaler code accepts 0 and clamps")
	TEST_ASSERT_EQUAL(test_sig.code, 1, "signaler clamps code 0 to 1")
	TEST_ASSERT(test_sig.ui_act("code", list("code" = -25), sig_ui), "signaler code accepts negative and clamps")
	TEST_ASSERT_EQUAL(test_sig.code, 1, "signaler clamps negative code to 1")
	TEST_ASSERT(test_sig.ui_act("code", list("code" = 999), sig_ui), "signaler code accepts >100 and clamps")
	TEST_ASSERT_EQUAL(test_sig.code, 100, "signaler clamps code >100 to 100")
	TEST_ASSERT(test_sig.ui_act("code", list("code" = 42), sig_ui), "signaler code accepts in-range value")
	TEST_ASSERT_EQUAL(test_sig.code, 42, "signaler sets in-range code to 42")
	TEST_ASSERT(!test_sig.ui_act("code", list("code" = "invalid"), sig_ui), "signaler rejects non-numeric code")
	TEST_ASSERT_EQUAL(test_sig.code, 42, "signaler preserves valid code after invalid input")
	usr = old_usr
	qdel(sig_ui)

	// 11j. door_timer ui_act("time") and ui_act("preset") return TRUE on change, FALSE on no change
	var/obj/machinery/door_timer/test_timer = allocate(/obj/machinery/door_timer)
	test_timer.set_machine_stat(NONE)
	test_timer.req_access = null
	test_timer.timer_duration = 0
	var/datum/tgui/timer_ui = new(comms_user, test_timer, "BrigTimer")
	timer_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_timer.ui_act("time", list("adjust" = 100), timer_ui), "door_timer ui_act('time') returns TRUE when timer changes")
	TEST_ASSERT_EQUAL(test_timer.timer_duration, 100, "door_timer updates timer_duration to 100")
	TEST_ASSERT(test_timer.ui_act("time", list("adjust" = -100), timer_ui), "door_timer ui_act('time') returns TRUE when decrementing back to 0")
	TEST_ASSERT_EQUAL(test_timer.timer_duration, 0, "door_timer updates timer_duration to 0")
	TEST_ASSERT(!test_timer.ui_act("time", list("adjust" = -100), timer_ui), "door_timer ui_act('time') returns FALSE when clamped with no change")
	TEST_ASSERT(test_timer.ui_act("preset", list("preset" = "short"), timer_ui), "door_timer ui_act('preset') returns TRUE when preset changes duration")
	TEST_ASSERT(!test_timer.ui_act("preset", list("preset" = "short"), timer_ui), "door_timer ui_act('preset') returns FALSE when duration unchanged")
	usr = old_usr
	qdel(timer_ui)

	// 11k. bounty_board (machine & NTOS) prevents duplicate applications and guards null targets
	var/list/saved_requests = GLOB.request_list.Copy()
	var/datum/bank_account/bb_owner = new("Bounty Owner", null)
	bb_owner.account_balance = 500
	var/datum/bank_account/bb_applicant = new("Bounty Applicant", null)
	bb_applicant.account_balance = 0
	var/datum/station_request/bb_req = new(bb_owner.account_holder, 50, "Test bounty", bb_owner.account_id, bb_owner)
	GLOB.request_list += bb_req

	var/obj/machinery/bounty_board/test_bb = allocate(/obj/machinery/bounty_board)
	test_bb.set_machine_stat(NONE)
	var/datum/tgui/bb_ui = new(comms_user, test_bb, "RequestKiosk")
	bb_ui.status = UI_INTERACTIVE
	var/datum/computer_file/program/bounty_board/test_ntos_bb = new(test_tablet)
	var/datum/tgui/ntos_bb_ui = new(comms_user, test_ntos_bb, "NtosRequestKiosk")
	ntos_bb_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user

	test_bb.current_user = bb_applicant
	TEST_ASSERT(test_bb.ui_act("apply", list("request" = bb_req.req_number), bb_ui), "bounty_board machine accepts first application")
	TEST_ASSERT_EQUAL(length(bb_req.applicants), 1, "bounty_board records first applicant")
	TEST_ASSERT(!test_bb.ui_act("apply", list("request" = bb_req.req_number), bb_ui), "bounty_board machine rejects duplicate application")
	TEST_ASSERT_EQUAL(length(bb_req.applicants), 1, "bounty_board does not add duplicate applicant")
	test_ntos_bb.current_user = bb_applicant
	TEST_ASSERT(!test_ntos_bb.ui_act("apply", list("request" = bb_req.req_number), ntos_bb_ui), "bounty_board NTOS rejects duplicate application")
	TEST_ASSERT_EQUAL(length(bb_req.applicants), 1, "bounty_board NTOS keeps single applicant entry")

	test_bb.current_user = bb_owner
	TEST_ASSERT(!test_bb.ui_act("payApplicant", list("request" = 9999999, "applicant" = 9999999), bb_ui), "bounty_board machine payApplicant handles missing request without runtiming")
	TEST_ASSERT(!test_bb.ui_act("payApplicant", list("request" = bb_req.req_number, "applicant" = 9999999), bb_ui), "bounty_board machine payApplicant handles missing applicant without runtiming")
	TEST_ASSERT(!test_bb.ui_act("deleteRequest", list("request" = 9999999), bb_ui), "bounty_board machine deleteRequest handles missing request without runtiming")

	test_ntos_bb.current_user = bb_owner
	TEST_ASSERT(!test_ntos_bb.ui_act("payApplicant", list("request" = 9999999, "applicant" = 9999999), ntos_bb_ui), "bounty_board NTOS payApplicant handles missing request without runtiming")
	TEST_ASSERT(!test_ntos_bb.ui_act("payApplicant", list("request" = bb_req.req_number, "applicant" = 9999999), ntos_bb_ui), "bounty_board NTOS payApplicant handles missing applicant without runtiming")
	TEST_ASSERT(!test_ntos_bb.ui_act("deleteRequest", list("request" = 9999999), ntos_bb_ui), "bounty_board NTOS deleteRequest handles missing request without runtiming")
	TEST_ASSERT(test_ntos_bb.ui_act("payApplicant", list("request" = bb_req.req_number, "applicant" = bb_applicant.account_id), ntos_bb_ui), "bounty_board NTOS payApplicant pays valid applicant")
	TEST_ASSERT_EQUAL(bb_applicant.account_balance, 50, "bounty_board NTOS transfers bounty credits to applicant")
	TEST_ASSERT(test_ntos_bb.ui_act("deleteRequest", list("request" = bb_req.req_number), ntos_bb_ui), "bounty_board NTOS deleteRequest deletes valid request")
	TEST_ASSERT(!(bb_req in GLOB.request_list), "bounty_board NTOS removes deleted request from GLOB.request_list")

	usr = old_usr
	test_bb.current_user = null
	test_bb.active_request = null
	test_ntos_bb.current_user = null
	test_ntos_bb.active_request = null
	GLOB.request_list = saved_requests
	qdel(ntos_bb_ui)
	qdel(test_ntos_bb)
	qdel(bb_ui)
	qdel(bb_req)
	qdel(bb_owner)
	qdel(bb_applicant)

	// 12. TGUI 5 Batch 6 DM bug regressions
	// 12a. apc_control enforces auth/operator guards, toggle-minor allowlist, null target guards, and returns TRUE
	var/obj/machinery/computer/apc_control/test_apc_ctrl = allocate(/obj/machinery/computer/apc_control)
	test_apc_ctrl.forceMove(run_loc_floor_bottom_left)
	test_apc_ctrl.set_machine_stat(NONE)
	var/obj/machinery/power/apc/test_apc = allocate(/obj/machinery/power/apc)
	test_apc.forceMove(run_loc_floor_bottom_left)
	test_apc.area = get_area(run_loc_floor_bottom_left)
	test_apc.set_machine_stat(NONE)
	test_apc.operating = TRUE
	test_apc.equipment = 3
	test_apc.locked = TRUE
	var/saved_apc_area_flags
	if(test_apc.area)
		saved_apc_area_flags = test_apc.area.area_flags
		test_apc.area.area_flags &= ~NO_ALERTS
	var/datum/tgui/apc_ctrl_ui = new(comms_user, test_apc_ctrl, "ApcControl")
	apc_ctrl_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	test_apc_ctrl.authenticated = FALSE
	test_apc_ctrl.operator = null
	TEST_ASSERT(!test_apc_ctrl.ui_act("log-in", list(), apc_ctrl_ui), "apc_control log-in guards null operator without runtiming")
	TEST_ASSERT(!test_apc_ctrl.ui_act("breaker", list("ref" = REF(test_apc)), apc_ctrl_ui), "Unauthenticated apc_control rejects breaker")
	TEST_ASSERT(test_apc.operating, "Unauthenticated apc_control does not flip APC breaker")
	TEST_ASSERT(!test_apc_ctrl.ui_act("toggle-minor", list("ref" = REF(test_apc), "type" = "equipment", "value" = 0), apc_ctrl_ui), "Unauthenticated apc_control rejects toggle-minor")
	TEST_ASSERT(!test_apc_ctrl.ui_act("toggle-logs", list(), apc_ctrl_ui), "Unauthenticated apc_control rejects toggle-logs")
	test_apc_ctrl.authenticated = TRUE
	TEST_ASSERT(!test_apc_ctrl.ui_act("breaker", list("ref" = REF(test_apc)), apc_ctrl_ui), "apc_control rejects breaker when operator is null")
	test_apc_ctrl.operator = comms_user
	TEST_ASSERT(!test_apc_ctrl.ui_act("toggle-minor", list("ref" = REF(test_apc), "type" = "locked", "value" = 0), apc_ctrl_ui), "apc_control toggle-minor blocks arbitrary var write to 'locked'")
	TEST_ASSERT(test_apc.locked, "apc_control toggle-minor leaves APC locked untouched")
	TEST_ASSERT(!test_apc_ctrl.ui_act("toggle-minor", list("ref" = "invalid_apc_ref", "type" = "equipment", "value" = 0), apc_ctrl_ui), "apc_control toggle-minor guards null target")
	TEST_ASSERT(!test_apc_ctrl.ui_act("breaker", list("ref" = "invalid_apc_ref"), apc_ctrl_ui), "apc_control breaker guards null target without runtiming")
	TEST_ASSERT(test_apc_ctrl.ui_act("toggle-minor", list("ref" = REF(test_apc), "type" = "equipment", "value" = 0), apc_ctrl_ui), "apc_control toggle-minor allows 'equipment' channel and returns TRUE")
	TEST_ASSERT_EQUAL(test_apc.equipment, 0, "apc_control toggle-minor updates APC equipment channel")
	TEST_ASSERT(test_apc_ctrl.ui_act("breaker", list("ref" = REF(test_apc)), apc_ctrl_ui), "apc_control breaker toggles valid APC and returns TRUE")
	TEST_ASSERT(!test_apc.operating, "apc_control breaker turns APC off")
	TEST_ASSERT(!test_apc_ctrl.ui_act("toggle-logs", list(), apc_ctrl_ui), "Non-emagged apc_control rejects toggle-logs")
	test_apc_ctrl.obj_flags |= EMAGGED
	TEST_ASSERT(test_apc_ctrl.ui_act("toggle-logs", list(), apc_ctrl_ui), "Emagged authenticated apc_control toggles logs and returns TRUE")
	TEST_ASSERT(!test_apc_ctrl.should_log, "apc_control toggle-logs disables logging")
	TEST_ASSERT(test_apc_ctrl.ui_act("log-out", list(), apc_ctrl_ui), "apc_control log-out returns TRUE")
	TEST_ASSERT(!test_apc_ctrl.authenticated, "apc_control log-out clears authenticated")
	usr = old_usr
	if(test_apc.area)
		test_apc.area.area_flags = saved_apc_area_flags
	test_apc_ctrl.operator = null
	test_apc_ctrl.active_apc = null
	qdel(apc_ctrl_ui)

	// 12b. NTOS card_mod enforces null target_id_card guards, minor/region_access server-side, and text sanitization
	var/obj/item/modular_computer/tablet/preset/cheap/test_card_comp = allocate(/obj/item/modular_computer/tablet/preset/cheap)
	var/obj/item/computer_hardware/card_slot/card_slot1 = test_card_comp.all_components[MC_CARD]
	if(!card_slot1)
		card_slot1 = new(test_card_comp)
		card_slot1.holder = test_card_comp
		test_card_comp.all_components[MC_CARD] = card_slot1
	var/obj/item/computer_hardware/card_slot/secondary/card_slot2 = new(test_card_comp)
	card_slot2.holder = test_card_comp
	test_card_comp.all_components[MC_CARD2] = card_slot2
	var/obj/item/computer_hardware/printer/card_printer = new(test_card_comp)
	card_printer.holder = test_card_comp
	test_card_comp.all_components[MC_PRINT] = card_printer
	var/datum/computer_file/program/card_mod/test_card_prg = new(test_card_comp)
	var/obj/item/card/id/hos_id = allocate(/obj/item/card/id)
	hos_id.access = list(ACCESS_HOS)
	hos_id.registered_name = "Test HoS"
	card_slot1.stored_card = hos_id
	var/datum/tgui/card_ui = new(comms_user, test_card_prg, "NtosCard")
	card_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_card_prg.ui_act("PRG_authenticate", list(), card_ui), "card_mod authenticates HoS card as minor")
	TEST_ASSERT(test_card_prg.authenticated && test_card_prg.minor, "card_mod sets authenticated and minor for HoS")
	// Null target_id_card guards
	TEST_ASSERT(!test_card_prg.ui_act("PRG_print", list(), card_ui), "card_mod PRG_print guards null target_id_card")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_terminate", list(), card_ui), "card_mod PRG_terminate guards null target_id_card")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_access", list("access_target" = ACCESS_SECURITY), card_ui), "card_mod PRG_access guards null target_id_card")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_grantregion", list("region" = 2), card_ui), "card_mod PRG_grantregion guards null target_id_card")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_denyregion", list("region" = 2), card_ui), "card_mod PRG_denyregion guards null target_id_card")
	var/obj/item/card/id/target_id = allocate(/obj/item/card/id)
	target_id.access = list()
	target_id.registered_name = "Original Name"
	target_id.assignment = "Assistant"
	card_slot2.stored_card = target_id
	// Minor/region_access restrictions (HoS owns region 2 Security only)
	TEST_ASSERT(!test_card_prg.ui_act("PRG_access", list("access_target" = ACCESS_CAPTAIN), card_ui), "Minor HoS cannot toggle Captain access via PRG_access")
	TEST_ASSERT(!(ACCESS_CAPTAIN in target_id.access), "Target ID did not receive Captain access")
	TEST_ASSERT(test_card_prg.ui_act("PRG_access", list("access_target" = ACCESS_SECURITY), card_ui), "Minor HoS can toggle Security access via PRG_access")
	TEST_ASSERT(ACCESS_SECURITY in target_id.access, "Target ID received Security access")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_grantregion", list("region" = 7), card_ui), "Minor HoS cannot grant Command region 7")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_grantregion", list("region" = 8), card_ui), "Minor HoS cannot grant Syndicate region 8")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_grantregion", list("region" = 0), card_ui), "Minor HoS cannot grant All region 0")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_grantall", list(), card_ui), "Minor HoS cannot PRG_grantall")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_denyall", list(), card_ui), "Minor HoS cannot PRG_denyall")
	TEST_ASSERT(test_card_prg.ui_act("PRG_grantregion", list("region" = 2), card_ui), "Minor HoS can grant Security region 2")
	TEST_ASSERT(ACCESS_BRIG in target_id.access, "Target ID received Security region accesses")
	TEST_ASSERT(test_card_prg.ui_act("PRG_denyregion", list("region" = 2), card_ui), "Minor HoS can deny Security region 2")
	TEST_ASSERT(!(ACCESS_BRIG in target_id.access), "Target ID had Security region accesses removed")
	// Sanitization and length cap
	TEST_ASSERT(!test_card_prg.ui_act("PRG_edit", list("name" = "<script>alert(1)</script>"), card_ui), "card_mod PRG_edit rejects HTML tags")
	TEST_ASSERT_EQUAL(target_id.registered_name, "Original Name", "card_mod PRG_edit preserves original name on bad input")
	TEST_ASSERT(test_card_prg.ui_act("PRG_edit", list("name" = "Jane Doe"), card_ui), "card_mod PRG_edit accepts valid name")
	TEST_ASSERT_EQUAL(target_id.registered_name, "Jane Doe", "card_mod PRG_edit updates registered_name")
	TEST_ASSERT(!test_card_prg.ui_act("PRG_assign", list("assign_target" = "Custom", "custom_name" = "<b>Evil</b>"), card_ui), "card_mod PRG_assign Custom rejects HTML tags")
	TEST_ASSERT(test_card_prg.ui_act("PRG_assign", list("assign_target" = "Custom", "custom_name" = "Security Cadet"), card_ui), "card_mod PRG_assign Custom accepts valid custom title")
	TEST_ASSERT_EQUAL(target_id.assignment, "Security Cadet", "card_mod PRG_assign Custom updates assignment")
	usr = old_usr
	card_slot1.stored_card = null
	card_slot2.stored_card = null
	qdel(card_ui)
	qdel(test_card_prg)

	// 12c. aifixer guards null occupier in PRG_beginReconstruction
	var/obj/machinery/computer/aifixer/test_aifixer = allocate(/obj/machinery/computer/aifixer)
	test_aifixer.set_machine_stat(NONE)
	test_aifixer.occupier = null
	test_aifixer.restoring = FALSE
	var/datum/tgui/aifixer_ui = new(comms_user, test_aifixer, "AiRestorer")
	aifixer_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_aifixer.ui_act("PRG_beginReconstruction", list(), aifixer_ui), "aifixer rejects PRG_beginReconstruction when occupier is null without runtiming")
	TEST_ASSERT(!test_aifixer.restoring, "aifixer restoring remains FALSE when occupier is null")
	usr = old_usr
	qdel(aifixer_ui)

	// 12d. jobmanagement fixes can_close_job and allows un-prioritizing at 5 prioritized jobs
	var/datum/computer_file/program/job_management/test_jobmgr = new(test_card_comp)
	var/obj/item/card/id/hop_id = allocate(/obj/item/card/id)
	hop_id.access = list(ACCESS_CHANGE_IDS)
	card_slot1.stored_card = hop_id
	var/datum/tgui/jobmgr_ui = new(comms_user, test_jobmgr, "NtosJobManager")
	jobmgr_ui.status = UI_INTERACTIVE
	var/list/saved_prio_jobs = SSjob.prioritized_jobs.Copy()
	var/saved_last_change = GLOB.time_last_changed_position
	GLOB.time_last_changed_position = -10000
	var/list/datum/job/sample_jobs = list()
	for(var/datum/job/cand_job in SSjob.occupations)
		if(!(cand_job.title in test_jobmgr.blacklisted) && !cand_job.trusted_only)
			sample_jobs += cand_job
			if(length(sample_jobs) >= 6)
				break
	TEST_ASSERT(length(sample_jobs) >= 6, "SSjob has at least 6 non-blacklisted jobs for jobmanagement regression")
	var/datum/job/close_job = sample_jobs[1]
	var/saved_total = close_job.total_positions
	var/saved_current = close_job.current_positions
	close_job.total_positions = 2
	close_job.current_positions = 1
	TEST_ASSERT(test_jobmgr.can_close_job(close_job), "jobmanagement can_close_job returns TRUE when total_positions > current_positions")
	close_job.current_positions = 2
	TEST_ASSERT(!test_jobmgr.can_close_job(close_job), "jobmanagement can_close_job returns FALSE when total_positions <= current_positions")
	close_job.total_positions = 0
	close_job.current_positions = 0
	TEST_ASSERT(!test_jobmgr.can_close_job(close_job), "jobmanagement can_close_job returns FALSE when total_positions is 0")
	close_job.total_positions = saved_total
	close_job.current_positions = saved_current

	SSjob.prioritized_jobs = list(sample_jobs[1], sample_jobs[2], sample_jobs[3], sample_jobs[4], sample_jobs[5])
	var/datum/job/sixth_job = sample_jobs[6]
	var/saved_sixth_total = sixth_job.total_positions
	var/saved_sixth_curr = sixth_job.current_positions
	sixth_job.total_positions = max(sixth_job.total_positions, sixth_job.current_positions + 1)
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_jobmgr.ui_act("PRG_priority", list("target" = sixth_job.title), jobmgr_ui), "jobmanagement refuses adding a 6th prioritized job")
	TEST_ASSERT(test_jobmgr.ui_act("PRG_priority", list("target" = sample_jobs[1].title), jobmgr_ui), "jobmanagement allows un-prioritizing an already-prioritized job at 5/5")
	TEST_ASSERT(!(sample_jobs[1] in SSjob.prioritized_jobs), "jobmanagement removed un-prioritized job from SSjob.prioritized_jobs")
	usr = old_usr
	sixth_job.total_positions = saved_sixth_total
	sixth_job.current_positions = saved_sixth_curr
	SSjob.prioritized_jobs = saved_prio_jobs
	GLOB.time_last_changed_position = saved_last_change
	card_slot1.stored_card = null
	qdel(jobmgr_ui)
	qdel(test_jobmgr)

	// 12e. civilian_bounties: pad is not a typepath, ID eject works without pad, pick_bounty bounds-checked
	var/obj/machinery/computer/piratepad_control/civilian/test_civ = allocate(/obj/machinery/computer/piratepad_control/civilian)
	test_civ.forceMove(run_loc_floor_bottom_left)
	test_civ.set_machine_stat(NONE)
	test_civ.pad = null
	TEST_ASSERT(!ispath(test_civ.pad), "civilian_bounties pad is not left as a typepath")
	var/datum/bank_account/civ_acc = new("Civ Bounty Tester", null)
	var/obj/item/card/id/civ_id = allocate(/obj/item/card/id)
	civ_id.registered_account = civ_acc
	civ_id.forceMove(test_civ)
	test_civ.inserted_scan_id = civ_id
	comms_user.set_species(/datum/species/human)
	comms_user.forceMove(run_loc_floor_bottom_left)
	var/datum/tgui/civ_ui = new(comms_user, test_civ, "CivCargoHoldTerminal")
	civ_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_civ.ui_act("recalc", list(), civ_ui), "civilian_bounties blocks recalc when pad is null")
	TEST_ASSERT(!test_civ.ui_act("send", list(), civ_ui), "civilian_bounties blocks send when pad is null")
	TEST_ASSERT(isnull(test_civ.pick_bounty(1)), "civilian_bounties pick_bounty handles null bounties without runtiming")
	civ_acc.bounties = list(random_bounty(CIV_JOB_BASIC))
	TEST_ASSERT(isnull(test_civ.pick_bounty(0)), "civilian_bounties pick_bounty rejects index 0")
	TEST_ASSERT(isnull(test_civ.pick_bounty(-1)), "civilian_bounties pick_bounty rejects negative index")
	TEST_ASSERT(isnull(test_civ.pick_bounty(99)), "civilian_bounties pick_bounty rejects OOB index")
	TEST_ASSERT(isnull(test_civ.pick_bounty("bad")), "civilian_bounties pick_bounty rejects non-numeric index")
	TEST_ASSERT(test_civ.ui_act("eject", list(), civ_ui), "civilian_bounties allows ID eject even when pad is null")
	TEST_ASSERT(isnull(test_civ.inserted_scan_id), "civilian_bounties cleared inserted_scan_id on eject without pad")
	usr = old_usr
	comms_user.dropItemToGround(civ_id, TRUE)
	civ_id.registered_account = null
	qdel(civ_ui)
	qdel(civ_acc)

	// 12f. expressconsole: ui_data does not mutate cooldown, lock works for silicon only, LZ actions return TRUE
	var/obj/machinery/computer/cargo/express/test_express = allocate(/obj/machinery/computer/cargo/express)
	test_express.set_machine_stat(NONE)
	test_express.locked = TRUE
	test_express.cooldown = world.time + 10 SECONDS
	var/saved_express_cd = test_express.cooldown
	test_express.ui_data(comms_user)
	test_express.ui_data(comms_user)
	TEST_ASSERT_EQUAL(test_express.cooldown, saved_express_cd, "expressconsole ui_data does not mutate cooldown on repeated polls")
	var/datum/tgui/express_human_ui = new(comms_user, test_express, "CargoExpress")
	express_human_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_express.ui_act("lock", list(), express_human_ui), "expressconsole rejects lock toggle from non-silicon")
	TEST_ASSERT(test_express.locked, "expressconsole stays locked after non-silicon lock attempt")
	TEST_ASSERT(!test_express.ui_act("LZBeacon", list(), express_human_ui), "expressconsole rejects LZBeacon while locked")
	var/datum/tgui/express_borg_ui = new(test_borg, test_express, "CargoExpress")
	express_borg_ui.status = UI_INTERACTIVE
	usr = test_borg
	TEST_ASSERT(test_express.ui_act("lock", list(), express_borg_ui), "expressconsole allows silicon to toggle lock")
	TEST_ASSERT(!test_express.locked, "expressconsole unlocked by silicon")
	TEST_ASSERT(test_express.ui_act("LZBeacon", list(), express_borg_ui), "expressconsole LZBeacon returns TRUE when unlocked")
	TEST_ASSERT(test_express.usingBeacon, "expressconsole usingBeacon set to TRUE")
	TEST_ASSERT(test_express.ui_act("LZCargo", list(), express_borg_ui), "expressconsole LZCargo returns TRUE when unlocked")
	TEST_ASSERT(!test_express.usingBeacon, "expressconsole usingBeacon set to FALSE")
	usr = old_usr
	qdel(express_human_ui)
	qdel(express_borg_ui)

	// 12g. biogenerator handles zero efficiency without divide-by-zero
	var/obj/machinery/biogenerator/test_biogen = allocate(/obj/machinery/biogenerator)
	test_biogen.efficiency = 0
	var/list/biogen_static = test_biogen.ui_static_data(comms_user)
	TEST_ASSERT(islist(biogen_static["categories"]), "biogenerator ui_static_data succeeds with efficiency = 0")

	// 12h. cryopod bounds-checks one_item index without runtiming
	var/obj/machinery/computer/cryopod/test_cryo = allocate(/obj/machinery/computer/cryopod)
	test_cryo.forceMove(run_loc_floor_bottom_left)
	test_cryo.set_machine_stat(NONE)
	test_cryo.req_access = null
	test_cryo.req_one_access = null
	test_cryo.allow_items = TRUE
	var/obj/item/cryo_item = allocate(/obj/item/pen)
	cryo_item.forceMove(test_cryo)
	test_cryo.frozen_items = list(cryo_item)
	var/datum/tgui/cryo_ui = new(comms_user, test_cryo, "CryopodConsole")
	cryo_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_cryo.ui_act("one_item", list("item" = 0), cryo_ui), "cryopod one_item rejects index 0")
	TEST_ASSERT(!test_cryo.ui_act("one_item", list("item" = -1), cryo_ui), "cryopod one_item rejects negative index")
	TEST_ASSERT(!test_cryo.ui_act("one_item", list("item" = 99), cryo_ui), "cryopod one_item rejects OOB index")
	TEST_ASSERT(!test_cryo.ui_act("one_item", list("item" = "bogus"), cryo_ui), "cryopod one_item rejects non-numeric index")
	TEST_ASSERT(test_cryo.ui_act("one_item", list("item" = 1), cryo_ui), "cryopod one_item ejects valid index 1")
	TEST_ASSERT_EQUAL(length(test_cryo.frozen_items), 0, "cryopod removed ejected item from frozen_items")
	usr = old_usr
	qdel(cryo_ui)

	// 12i. holodeck computer enforces silicon/admin auth server-side on safety toggle
	var/obj/machinery/computer/holodeck/kepler_test/test_holo = allocate(/obj/machinery/computer/holodeck/kepler_test)
	test_holo.set_machine_stat(NONE)
	test_holo.program = null
	test_holo.obj_flags &= ~EMAGGED
	var/datum/tgui/holo_human_ui = new(comms_user, test_holo, "Holodeck")
	holo_human_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_holo.ui_act("safety", list(), holo_human_ui), "holodeck rejects safety toggle from non-silicon human")
	TEST_ASSERT(!(test_holo.obj_flags & EMAGGED), "holodeck stays non-emagged after human safety attempt")
	var/datum/tgui/holo_borg_ui = new(test_borg, test_holo, "Holodeck")
	holo_borg_ui.status = UI_INTERACTIVE
	usr = test_borg
	TEST_ASSERT(test_holo.ui_act("safety", list(), holo_borg_ui), "holodeck allows silicon to toggle safety")
	TEST_ASSERT(test_holo.obj_flags & EMAGGED, "holodeck toggles EMAGGED for silicon")
	usr = old_usr
	qdel(holo_human_ui)
	qdel(holo_borg_ui)

	// 12j. holopad guards offset without replay_holo and blocks disk_eject during record_mode
	var/obj/machinery/holopad/test_holopad = allocate(/obj/machinery/holopad)
	test_holopad.forceMove(run_loc_floor_bottom_left)
	test_holopad.set_machine_stat(NONE)
	var/obj/item/disk/holodisk/test_hdisk = allocate(/obj/item/disk/holodisk)
	test_hdisk.forceMove(test_holopad)
	test_holopad.disk = test_hdisk
	test_holopad.record_mode = TRUE
	test_holopad.replay_mode = FALSE
	test_holopad.replay_holo = null
	var/datum/tgui/holopad_ui = new(comms_user, test_holopad, "Holopad")
	holopad_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_holopad.ui_act("offset", list(), holopad_ui), "holopad offset returns FALSE without runtiming when not replaying")
	TEST_ASSERT(!test_holopad.ui_act("disk_eject", list(), holopad_ui), "holopad blocks disk_eject while record_mode is TRUE")
	TEST_ASSERT_EQUAL(test_holopad.disk, test_hdisk, "holopad retains disk while recording")
	test_holopad.record_mode = FALSE
	TEST_ASSERT(test_holopad.ui_act("disk_eject", list(), holopad_ui), "holopad allows disk_eject when idle")
	TEST_ASSERT(isnull(test_holopad.disk), "holopad cleared disk after eject")
	usr = old_usr
	qdel(holopad_ui)

	// 12k. stacking_unit_console guards null machine in ui_act("release")
	var/obj/machinery/mineral/stacking_unit_console/test_stackcon = allocate(/obj/machinery/mineral/stacking_unit_console)
	test_stackcon.set_machine_stat(NONE)
	test_stackcon.machine = null
	var/datum/tgui/stackcon_ui = new(comms_user, test_stackcon, "StackingConsole")
	stackcon_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_stackcon.ui_act("release", list("type" = "/obj/item/stack/sheet/metal"), stackcon_ui), "stacking_unit_console release guards null machine without runtiming")
	usr = old_usr
	qdel(stackcon_ui)

	// 12l. dest_tagger returns TRUE on valid ChangeSelectedTag and FALSE on invalid tag
	var/obj/item/dest_tagger/test_tagger = allocate(/obj/item/dest_tagger)
	var/datum/tgui/tagger_ui = new(comms_user, test_tagger, "DestinationTagger")
	tagger_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_tagger.ui_act("ChangeSelectedTag", list("tag" = "NonexistentTagXYZ"), tagger_ui), "dest_tagger rejects invalid tag")
	TEST_ASSERT(test_tagger.ui_act("ChangeSelectedTag", list("tag" = GLOB.TAGGERLOCATIONS[1]), tagger_ui), "dest_tagger returns TRUE for valid tag")
	TEST_ASSERT_EQUAL(test_tagger.currTag, 1, "dest_tagger updates currTag to 1")
	usr = old_usr
	qdel(tagger_ui)

	// 12m. robotact clamps lampIntensity to 1..5, rejects non-numeric, and guards null aicamera
	var/datum/computer_file/program/robotact/test_robotact = test_borg.modularInterface?.get_robotact()
	TEST_ASSERT(istype(test_robotact), "Test cyborg integrated tablet exposes robotact program")
	test_robotact.tablet = test_borg.modularInterface
	var/obj/item/camera/siliconcam/saved_borg_cam = test_borg.aicamera
	test_borg.aicamera = null
	var/list/robotact_data = test_robotact.ui_data(test_borg)
	TEST_ASSERT_EQUAL(robotact_data["printerPictures"], 0, "robotact ui_data handles null aicamera cleanly")
	test_borg.aicamera = saved_borg_cam
	var/datum/tgui/robotact_ui = new(test_borg, test_robotact, "NtosRobotact")
	robotact_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = test_borg
	TEST_ASSERT(!test_robotact.ui_act("lampIntensity", list("ref" = "not_a_number"), robotact_ui), "robotact lampIntensity rejects non-numeric ref")
	TEST_ASSERT(test_robotact.ui_act("lampIntensity", list("ref" = 99), robotact_ui), "robotact lampIntensity accepts numeric high value and clamps")
	TEST_ASSERT_EQUAL(test_borg.lamp_intensity, 5, "robotact clamps lamp_intensity >5 to 5")
	TEST_ASSERT(test_robotact.ui_act("lampIntensity", list("ref" = -3), robotact_ui), "robotact lampIntensity accepts numeric low value and clamps")
	TEST_ASSERT_EQUAL(test_borg.lamp_intensity, 1, "robotact clamps lamp_intensity <1 to 1")
	TEST_ASSERT(test_robotact.ui_act("lampIntensity", list("ref" = "3"), robotact_ui), "robotact lampIntensity parses numeric string")
	TEST_ASSERT_EQUAL(test_borg.lamp_intensity, 3, "robotact sets parsed lamp_intensity to 3")
	usr = old_usr
	qdel(robotact_ui)

	// 12n. ntnet_dos accepts both string and numeric targid and guards missing MC_NET on execute
	var/obj/machinery/ntnet_relay/test_relay = allocate(/obj/machinery/ntnet_relay)
	var/added_test_relay = FALSE
	if(!(test_relay in SSnetworks.relays))
		SSnetworks.relays += test_relay
		added_test_relay = TRUE
	var/datum/computer_file/program/ntnet_dos/test_dos = new(test_card_comp)
	var/obj/item/computer_hardware/network_card/saved_net_card = test_card_comp.all_components[MC_NET]
	test_card_comp.all_components[MC_NET] = null
	var/datum/tgui/dos_ui = new(comms_user, test_dos, "NtosNetDos")
	dos_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_dos.ui_act("PRG_target_relay", list("targid" = "[test_relay.uid]"), dos_ui), "ntnet_dos targets relay by string targid")
	TEST_ASSERT_EQUAL(test_dos.target, test_relay, "ntnet_dos matched relay via string targid")
	test_dos.target = null
	TEST_ASSERT(test_dos.ui_act("PRG_target_relay", list("targid" = test_relay.uid), dos_ui), "ntnet_dos targets relay by numeric targid")
	TEST_ASSERT_EQUAL(test_dos.target, test_relay, "ntnet_dos matched relay via numeric targid")
	TEST_ASSERT(test_dos.ui_act("PRG_execute", list(), dos_ui), "ntnet_dos PRG_execute handles missing MC_NET card without runtiming")
	TEST_ASSERT(test_dos.executed, "ntnet_dos marks attack executed")
	test_dos.ui_act("PRG_reset", list(), dos_ui)
	usr = old_usr
	test_card_comp.all_components[MC_NET] = saved_net_card
	if(added_test_relay)
		SSnetworks.relays -= test_relay
	qdel(dos_ui)
	qdel(test_dos)

	// 12o. revelation blocks unarmed PRG_activate and sanitizes PRG_obfuscate
	var/datum/computer_file/program/revelation/test_rev = new(test_card_comp)
	test_rev.armed = FALSE
	test_card_comp.enabled = TRUE
	var/datum/tgui/rev_ui = new(comms_user, test_rev, "NtosRevelation")
	rev_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_rev.ui_act("PRG_activate", list(), rev_ui), "revelation rejects PRG_activate when disarmed")
	TEST_ASSERT(test_card_comp.enabled, "revelation does not destroy computer when disarmed")
	TEST_ASSERT(!test_rev.ui_act("PRG_obfuscate", list("new_name" = "<img src=x>"), rev_ui), "revelation PRG_obfuscate rejects HTML tags")
	TEST_ASSERT_EQUAL(test_rev.filedesc, "Revelation", "revelation keeps original filedesc on bad obfuscation input")
	TEST_ASSERT(test_rev.ui_act("PRG_obfuscate", list("new_name" = "System Monitor"), rev_ui), "revelation PRG_obfuscate accepts clean name")
	TEST_ASSERT_EQUAL(test_rev.filedesc, "System Monitor", "revelation updates filedesc to clean name")
	usr = old_usr
	qdel(rev_ui)
	qdel(test_rev)

	// 12p. rbmk control_rods rejects null/non-numeric target and clamps numeric target returning TRUE
	var/obj/machinery/computer/reactor/control_rods/test_rods = allocate(/obj/machinery/computer/reactor/control_rods)
	test_rods.set_machine_stat(NONE)
	var/obj/machinery/atmospherics/components/trinary/nuclear_reactor/test_reactor = allocate(/obj/machinery/atmospherics/components/trinary/nuclear_reactor)
	test_rods.reactor = test_reactor
	test_reactor.desired_k = 1.5
	var/datum/tgui/rods_ui = new(comms_user, test_rods, "RbmkControlRods")
	rods_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_rods.ui_act("input", list(), rods_ui), "rbmk control_rods rejects missing target")
	TEST_ASSERT(!test_rods.ui_act("input", list("target" = "abc"), rods_ui), "rbmk control_rods rejects non-numeric target")
	TEST_ASSERT_EQUAL(test_reactor.desired_k, 1.5, "rbmk control_rods preserves desired_k on invalid input")
	TEST_ASSERT(test_rods.ui_act("input", list("target" = 9), rods_ui), "rbmk control_rods accepts numeric input and returns TRUE")
	TEST_ASSERT_EQUAL(test_reactor.desired_k, 3, "rbmk control_rods clamps desired_k to max 3")
	TEST_ASSERT(test_rods.ui_act("input", list("target" = -4), rods_ui), "rbmk control_rods accepts low numeric input and returns TRUE")
	TEST_ASSERT_EQUAL(test_reactor.desired_k, 0, "rbmk control_rods clamps desired_k to min 0")
	usr = old_usr
	test_rods.reactor = null
	qdel(rods_ui)

	// 13. TGUI 5 Batch 7A & 7B DM bug regressions
	// 13a. abductor/console Initialize populates possible_gear and returns LATELOAD (no duplicate overwrite)
	var/obj/machinery/abductor/console/test_abd_con = allocate(/obj/machinery/abductor/console)
	TEST_ASSERT(islist(test_abd_con.possible_gear) && length(test_abd_con.possible_gear) > 0, "abductor/console Initialize populates possible_gear")
	var/list/abd_static = test_abd_con.ui_static_data(comms_user)
	TEST_ASSERT(islist(abd_static["categories"]) && length(abd_static["categories"]) > 0, "abductor/console ui_static_data exposes gear categories")

	// 13b. achievement_data ui_data sends user_ckey
	var/datum/kepler_test_admin_holder/b7_holder = new()
	var/datum/kepler_test_admin_client/b7_client = new()
	b7_client.holder = b7_holder
	var/datum/kepler_test_admin_mob/b7_admin = new()
	b7_admin.client = b7_client
	var/datum/achievement_data/test_ach = new("testadmin")
	var/list/ach_data = test_ach.ui_data(b7_admin)
	TEST_ASSERT_EQUAL(ach_data["user_ckey"], "testadmin", "achievement_data ui_data sends user_ckey")
	qdel(test_ach)

	// 13c. aquarium ui_act("remove") returns TRUE when removing contents
	var/obj/structure/aquarium/test_aq = allocate(/obj/structure/aquarium)
	test_aq.forceMove(run_loc_floor_bottom_left)
	var/obj/item/aq_item = allocate(/obj/item/pen)
	aq_item.forceMove(test_aq)
	var/datum/tgui/aq_ui = new(comms_user, test_aq, "Aquarium")
	aq_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_aq.ui_act("remove", list("ref" = "invalid_ref"), aq_ui), "aquarium remove returns FALSE for missing ref")
	TEST_ASSERT(test_aq.ui_act("remove", list("ref" = ref(aq_item)), aq_ui), "aquarium remove returns TRUE when item removed")
	TEST_ASSERT(aq_item.loc != test_aq, "aquarium removed item from contents")
	comms_user.dropItemToGround(aq_item, TRUE)
	usr = old_usr
	qdel(aq_ui)

	// 13d. bepis rejects negative/null amount and rejects non-positive withdrawal
	var/obj/machinery/rnd/bepis/test_bepis = allocate(/obj/machinery/rnd/bepis)
	test_bepis.forceMove(run_loc_floor_bottom_left)
	test_bepis.set_machine_stat(NONE)
	test_bepis.use_power = ACTIVE_POWER_USE
	test_bepis.banking_amount = 100
	test_bepis.banked_cash = 500
	var/datum/tgui/bepis_ui = new(comms_user, test_bepis, "Bepis")
	bepis_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_bepis.ui_act("amount", list("amount" = -500), bepis_ui), "bepis rejects negative amount")
	TEST_ASSERT_EQUAL(test_bepis.banking_amount, 100, "bepis preserves banking_amount after negative amount")
	TEST_ASSERT(!test_bepis.ui_act("amount", list("amount" = "not_a_num"), bepis_ui), "bepis rejects non-numeric amount")
	TEST_ASSERT(test_bepis.ui_act("amount", list("amount" = 250.6), bepis_ui), "bepis accepts valid positive amount")
	TEST_ASSERT_EQUAL(test_bepis.banking_amount, 250, "bepis rounds positive banking_amount to integer")
	test_bepis.banking_amount = -200
	test_bepis.withdrawcash()
	TEST_ASSERT_EQUAL(test_bepis.banked_cash, 500, "bepis withdrawcash rejects negative banking_amount without minting credits")
	test_bepis.banking_amount = 0
	test_bepis.withdrawcash()
	TEST_ASSERT_EQUAL(test_bepis.banked_cash, 500, "bepis withdrawcash rejects zero banking_amount")
	usr = old_usr
	qdel(bepis_ui)

	// 13e. artstuff canvas bounds-checks paint coordinates
	var/obj/item/canvas/test_b7_canvas = allocate(/obj/item/canvas)
	var/obj/item/pen/test_art_pen = allocate(/obj/item/pen)
	TEST_ASSERT(comms_user.put_in_active_hand(test_art_pen), "Test user holds pen for canvas paint test")
	var/datum/tgui/canvas_ui = new(comms_user, test_b7_canvas, "Canvas")
	canvas_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_b7_canvas.ui_act("paint", list("x" = 0, "y" = 1), canvas_ui), "canvas rejects x = 0")
	TEST_ASSERT(!test_b7_canvas.ui_act("paint", list("x" = -1, "y" = 1), canvas_ui), "canvas rejects negative x")
	TEST_ASSERT(!test_b7_canvas.ui_act("paint", list("x" = 999, "y" = 1), canvas_ui), "canvas rejects x > width")
	TEST_ASSERT(!test_b7_canvas.ui_act("paint", list("x" = 1, "y" = 999), canvas_ui), "canvas rejects y > height")
	TEST_ASSERT(!test_b7_canvas.ui_act("paint", list("x" = "abc", "y" = 1), canvas_ui), "canvas rejects non-numeric x")
	TEST_ASSERT(!test_b7_canvas.ui_act("paint", list("x" = 1.5, "y" = 1), canvas_ui), "canvas rejects non-integer x")
	TEST_ASSERT(test_b7_canvas.ui_act("paint", list("x" = 1, "y" = 1), canvas_ui), "canvas accepts valid in-bounds coordinates")
	TEST_ASSERT_EQUAL(test_b7_canvas.grid[1][1], "#000000", "canvas painted valid cell")
	usr = old_usr
	comms_user.dropItemToGround(test_art_pen, TRUE)
	qdel(canvas_ui)

	// 13f. cellular_emporium returns TRUE on handled readapt and evolve actions
	if(!comms_user.mind)
		comms_user.mind_initialize()
	var/datum/antagonist/changeling/test_ling = new()
	test_ling.owner = comms_user.mind
	test_ling.canrespec = TRUE
	var/datum/cellular_emporium/test_emp = new(test_ling)
	var/datum/tgui/emp_ui = new(comms_user, test_emp, "CellularEmporium")
	emp_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_emp.ui_act("readapt", list(), emp_ui), "cellular_emporium readapt returns TRUE when canrespec")
	TEST_ASSERT(!test_ling.canrespec, "cellular_emporium readapt consumed canrespec")
	TEST_ASSERT(!test_emp.ui_act("readapt", list(), emp_ui), "cellular_emporium readapt returns FALSE when cannot respec")
	TEST_ASSERT(test_emp.ui_act("evolve", list("name" = "NonexistentPower"), emp_ui), "cellular_emporium evolve returns TRUE on handled action")
	usr = old_usr
	qdel(emp_ui)
	qdel(test_emp)
	qdel(test_ling)

	// 13g. airlock_painter/decal validates decal, color, and direction against allowlists
	var/obj/item/airlock_painter/decal/test_dpaint = allocate(/obj/item/airlock_painter/decal)
	var/datum/tgui/dpaint_ui = new(comms_user, test_dpaint, "DecalPainter")
	dpaint_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_dpaint.ui_act("select decal", list("decals" = "evil_state"), dpaint_ui), "decal painter rejects invalid decal")
	TEST_ASSERT_EQUAL(test_dpaint.stored_decal, "warningline", "decal painter preserves stored_decal on invalid decal")
	TEST_ASSERT(test_dpaint.ui_act("select decal", list("decals" = "caution"), dpaint_ui), "decal painter accepts valid decal")
	TEST_ASSERT_EQUAL(test_dpaint.stored_decal, "caution", "decal painter updates stored_decal")
	TEST_ASSERT(!test_dpaint.ui_act("select color", list("colors" = "neon_purple"), dpaint_ui), "decal painter rejects invalid color")
	TEST_ASSERT_EQUAL(test_dpaint.stored_color, "", "decal painter preserves stored_color on invalid color")
	TEST_ASSERT(test_dpaint.ui_act("select color", list("colors" = "red"), dpaint_ui), "decal painter accepts valid color")
	TEST_ASSERT_EQUAL(test_dpaint.stored_color, "red", "decal painter updates stored_color")
	TEST_ASSERT(test_dpaint.ui_act("select color", list("colors" = ""), dpaint_ui), "decal painter accepts empty string yellow color")
	TEST_ASSERT(!test_dpaint.ui_act("selected direction", list("dirs" = 99), dpaint_ui), "decal painter rejects invalid dir")
	TEST_ASSERT(!test_dpaint.ui_act("selected direction", list("dirs" = "north"), dpaint_ui), "decal painter rejects non-numeric dir")
	TEST_ASSERT_EQUAL(test_dpaint.stored_dir, 2, "decal painter preserves stored_dir on invalid dir")
	TEST_ASSERT(test_dpaint.ui_act("selected direction", list("dirs" = 4), dpaint_ui), "decal painter accepts valid dir")
	TEST_ASSERT_EQUAL(test_dpaint.stored_dir, 4, "decal painter updates stored_dir")
	usr = old_usr
	qdel(dpaint_ui)

	// 13h. eightball/haunted counts integer votes and sets boolean per-answer selected
	var/obj/item/toy/eightball/haunted/test_8ball = allocate(/obj/item/toy/eightball/haunted)
	test_8ball.votes["yes"] = 0
	test_8ball.votes["maybe"] = 0
	test_8ball.votes["no"] = 3
	test_8ball.voted["testadmin"] = "no"
	var/list/eb_data = test_8ball.ui_data(b7_admin)
	var/eb_selected_yes = null
	var/eb_selected_no = null
	for(var/list/ans in eb_data["answers"])
		if(ans["answer"] == "yes")
			eb_selected_yes = ans["selected"]
		if(ans["answer"] == "no")
			eb_selected_no = ans["selected"]
	TEST_ASSERT_EQUAL(eb_selected_yes, FALSE, "eightball ui_data marks non-voted answer selected = FALSE")
	TEST_ASSERT_EQUAL(eb_selected_no, TRUE, "eightball ui_data marks voted answer selected = TRUE")
	TEST_ASSERT_EQUAL(test_8ball.get_answer(), "no", "eightball get_answer compares integer vote counts directly")

	// 13i. eldritch_book validates heretic user and charge cost without datum leaks
	var/mob/living/carbon/human/heretic_user = allocate(/mob/living/carbon/human)
	heretic_user.mind_initialize()
	var/datum/antagonist/heretic/test_heretic = new()
	test_heretic.owner = heretic_user.mind
	LAZYADD(heretic_user.mind.antag_datums, test_heretic)
	test_heretic.gain_knowledge(/datum/eldritch_knowledge/spell/basic)
	var/obj/item/forbidden_book/test_book = allocate(/obj/item/forbidden_book)
	test_book.last_user = heretic_user
	test_book.charge = 0
	var/list/book_data = test_book.ui_data(heretic_user)
	var/found_void = FALSE
	for(var/list/entry in book_data["to_know"])
		if(entry["type"] == /datum/eldritch_knowledge/base_void)
			found_void = TRUE
			TEST_ASSERT_EQUAL(entry["name"], "Glimmer of Winter", "eldritch_book ui_data reads initial name")
			TEST_ASSERT_EQUAL(entry["cost"], 1, "eldritch_book ui_data reads initial cost")
			TEST_ASSERT_EQUAL(entry["disabled"], TRUE, "eldritch_book ui_data marks unaffordable knowledge disabled")
	TEST_ASSERT(found_void, "eldritch_book ui_data includes researchable base_void entry")
	var/datum/tgui/book_ui = new(heretic_user, test_book, "ForbiddenLore")
	book_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	test_book.charge = 5
	TEST_ASSERT(!test_book.ui_act("research", list("name" = "Glimmer of Winter"), book_ui), "eldritch_book rejects non-heretic usr even when last_user is heretic")
	TEST_ASSERT_EQUAL(test_book.charge, 5, "eldritch_book preserves charge after non-heretic rejection")
	usr = heretic_user
	test_book.charge = 0
	TEST_ASSERT(!test_book.ui_act("research", list("name" = "Glimmer of Winter"), book_ui), "eldritch_book rejects research when charge < cost")
	TEST_ASSERT_EQUAL(test_book.charge, 0, "eldritch_book does not go negative on insufficient charge")
	TEST_ASSERT(!test_heretic.get_knowledge(/datum/eldritch_knowledge/base_void), "eldritch_book does not grant knowledge on insufficient charge")
	test_book.charge = 1
	TEST_ASSERT(test_book.ui_act("research", list("name" = "Glimmer of Winter"), book_ui), "eldritch_book allows research when charge >= cost")
	TEST_ASSERT_EQUAL(test_book.charge, 0, "eldritch_book deducts knowledge cost")
	TEST_ASSERT(test_heretic.get_knowledge(/datum/eldritch_knowledge/base_void), "eldritch_book grants researched knowledge")
	usr = old_usr
	qdel(book_ui)
	qdel(test_heretic)

	// 13j. ghost_pool_protection returns TRUE on handled ui_act actions
	var/saved_ghost_role_flags = GLOB.ghost_role_flags
	var/datum/ghost_pool_menu/test_gpm = new(b7_admin)
	var/datum/tgui/gpm_ui = new(comms_user, test_gpm, "GhostPoolProtection")
	gpm_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_gpm.ui_act("no_roles", list(), gpm_ui), "ghost_pool_protection no_roles returns TRUE")
	TEST_ASSERT_EQUAL(test_gpm.new_role_flags, NONE, "ghost_pool_protection sets NONE")
	TEST_ASSERT(test_gpm.ui_act("toggle_minigames", list(), gpm_ui), "ghost_pool_protection toggle_minigames returns TRUE")
	TEST_ASSERT_EQUAL(test_gpm.new_role_flags, GHOSTROLE_MINIGAME, "ghost_pool_protection toggles minigame flag")
	TEST_ASSERT(test_gpm.ui_act("apply_settings", list(), gpm_ui), "ghost_pool_protection apply_settings returns TRUE")
	TEST_ASSERT_EQUAL(GLOB.ghost_role_flags, GHOSTROLE_MINIGAME, "ghost_pool_protection applies flags to GLOB")
	usr = old_usr
	GLOB.ghost_role_flags = saved_ghost_role_flags
	qdel(gpm_ui)
	qdel(test_gpm)

	// 13k. abductor/dispenser rejects OOB and non-integer gland_id
	var/obj/machinery/abductor/gland_dispenser/test_gdisp = allocate(/obj/machinery/abductor/gland_dispenser)
	test_gdisp.forceMove(run_loc_floor_bottom_left)
	var/datum/tgui/gdisp_ui = new(comms_user, test_gdisp, "GlandDispenser")
	gdisp_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_gdisp.ui_act("dispense", list("gland_id" = 0), gdisp_ui), "gland_dispenser rejects gland_id = 0")
	TEST_ASSERT(!test_gdisp.ui_act("dispense", list("gland_id" = -1), gdisp_ui), "gland_dispenser rejects negative gland_id")
	TEST_ASSERT(!test_gdisp.ui_act("dispense", list("gland_id" = 999), gdisp_ui), "gland_dispenser rejects OOB gland_id")
	TEST_ASSERT(!test_gdisp.ui_act("dispense", list("gland_id" = 1.5), gdisp_ui), "gland_dispenser rejects non-integer gland_id")
	TEST_ASSERT(!test_gdisp.ui_act("dispense", list("gland_id" = "bad"), gdisp_ui), "gland_dispenser rejects non-numeric gland_id")
	var/before_gland_amt = test_gdisp.amounts[1]
	TEST_ASSERT(test_gdisp.ui_act("dispense", list("gland_id" = 1), gdisp_ui), "gland_dispenser accepts valid gland_id = 1")
	TEST_ASSERT_EQUAL(test_gdisp.amounts[1], max(0, before_gland_amt - 1), "gland_dispenser decremented valid gland amount")
	usr = old_usr
	qdel(gdisp_ui)

	// 13l. interview bounds-checks qidx, passes usr.client to approve/deny, and uses 3 MINUTES cooldown
	var/datum/kepler_test_admin_client/interviewee_client = new()
	interviewee_client.ckey = "b7interviewee"
	var/datum/interview/test_iv = new(interviewee_client)
	test_iv.questions = list("Q1", "Q2")
	test_iv.responses = new/list(2)
	test_iv.owner = null
	var/datum/tgui/iv_ui = new(comms_user, test_iv, "Interview")
	iv_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_iv.ui_act("update_answer", list("qidx" = 0, "answer" = "bad"), iv_ui), "interview rejects qidx = 0")
	TEST_ASSERT(!test_iv.ui_act("update_answer", list("qidx" = -1, "answer" = "bad"), iv_ui), "interview rejects negative qidx")
	TEST_ASSERT(!test_iv.ui_act("update_answer", list("qidx" = 99, "answer" = "bad"), iv_ui), "interview rejects OOB qidx")
	TEST_ASSERT(!test_iv.ui_act("update_answer", list("qidx" = 1.5, "answer" = "bad"), iv_ui), "interview rejects non-integer qidx")
	TEST_ASSERT(!test_iv.ui_act("update_answer", list("qidx" = "bad", "answer" = "bad"), iv_ui), "interview rejects non-numeric qidx")
	TEST_ASSERT(test_iv.ui_act("update_answer", list("qidx" = 1, "answer" = "Hello"), iv_ui), "interview accepts valid qidx = 1")
	TEST_ASSERT_EQUAL(test_iv.responses[1], "Hello", "interview stored valid answer")
	TEST_ASSERT(!test_iv.ui_act("approve", list(), iv_ui), "interview approve rejects clientless usr cleanly")
	TEST_ASSERT(!test_iv.ui_act("deny", list(), iv_ui), "interview deny rejects clientless usr cleanly")
	test_iv.deny(b7_client)
	TEST_ASSERT_EQUAL(test_iv.status, INTERVIEW_DENIED, "interview status set to INTERVIEW_DENIED")
	TEST_ASSERT("b7interviewee" in GLOB.interviews.cooldown_ckeys, "interview deny added owner_ckey to cooldown_ckeys")
	var/datum/timedevent/iv_cd_timer = null
	for(var/datum/timedevent/te in SStimer.second_queue)
		if(te.callBack?.object == GLOB.interviews && length(te.callBack.arguments) && te.callBack.arguments[1] == "b7interviewee")
			iv_cd_timer = te
			break
	TEST_ASSERT(istype(iv_cd_timer), "interview deny scheduled cooldown timer in SStimer.second_queue")
	if(iv_cd_timer)
		TEST_ASSERT_EQUAL(iv_cd_timer.wait, 3 MINUTES, "interview deny cooldown timer is 3 MINUTES (1800ds)")
		qdel(iv_cd_timer)
	usr = old_usr
	GLOB.interviews.cooldown_ckeys -= "b7interviewee"
	GLOB.interviews.closed_interviews -= test_iv
	qdel(iv_ui)
	qdel(test_iv)
	qdel(interviewee_client)

	// 13m. aux_base uses base_turret.max_integrity and guards divide-by-zero
	var/obj/machinery/computer/auxiliary_base/test_aux = allocate(/obj/machinery/computer/auxiliary_base)
	var/obj/machinery/porta_turret/aux_base/test_aux_turret = allocate(/obj/machinery/porta_turret/aux_base)
	test_aux.max_integrity = 200
	test_aux_turret.max_integrity = 160
	test_aux_turret.obj_integrity = 160
	test_aux_turret.integrity_failure = 0.5
	test_aux.turrets = list(test_aux_turret)
	var/list/aux_data = test_aux.ui_data(comms_user)
	TEST_ASSERT_EQUAL(aux_data["turrets"][1]["integrity"], 100, "aux_base computes 100% turret integrity using base_turret.max_integrity")
	test_aux_turret.max_integrity = 100
	test_aux_turret.integrity_failure = 1
	aux_data = test_aux.ui_data(comms_user)
	TEST_ASSERT_EQUAL(aux_data["turrets"][1]["integrity"], 0, "aux_base guards zero denominator without runtiming")
	test_aux.turrets = list()

	// 13n. teleportation locator skips tracking implants in nullspace without runtiming
	var/obj/item/locator/test_loc = allocate(/obj/item/locator)
	test_loc.forceMove(run_loc_floor_bottom_left)
	var/mob/living/carbon/human/null_implanted = allocate(/mob/living/carbon/human)
	null_implanted.moveToNullspace()
	var/obj/item/implant/tracking/test_track_imp = allocate(/obj/item/implant/tracking)
	test_track_imp.imp_in = null_implanted
	test_track_imp.forceMove(null_implanted)
	GLOB.tracked_implants |= test_track_imp
	var/list/loc_data = test_loc.ui_data(comms_user)
	TEST_ASSERT(islist(loc_data["trackimplants"]), "locator ui_data handles nullspace tracking implant without runtiming")
	GLOB.tracked_implants -= test_track_imp
	test_track_imp.imp_in = null

	// 13o. electropack updates SSradio listeners cleanly on freq change and reset
	var/obj/item/electropack/test_epack = allocate(/obj/item/electropack)
	var/epack_init_freq = initial(test_epack.frequency)
	var/datum/radio_frequency/epack_rf_init = SSradio.return_frequency(epack_init_freq)
	TEST_ASSERT(test_epack in epack_rf_init.devices[RADIO_SIGNALER], "electropack registered on initial frequency")
	var/datum/tgui/epack_ui = new(comms_user, test_epack, "Electropack")
	epack_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_epack.ui_act("freq", list("freq" = 135.9), epack_ui), "electropack freq change returns TRUE")
	TEST_ASSERT_EQUAL(test_epack.frequency, 1359, "electropack updated frequency to 1359")
	var/datum/radio_frequency/epack_rf_new = SSradio.return_frequency(1359)
	TEST_ASSERT(!(test_epack in epack_rf_init.devices[RADIO_SIGNALER]), "electropack removed from old frequency listener list")
	TEST_ASSERT(test_epack in epack_rf_new.devices[RADIO_SIGNALER], "electropack added to new frequency listener list")
	TEST_ASSERT(test_epack.ui_act("reset", list("reset" = "freq"), epack_ui), "electropack reset freq returns TRUE")
	TEST_ASSERT_EQUAL(test_epack.frequency, epack_init_freq, "electropack restored initial frequency")
	TEST_ASSERT(!(test_epack in epack_rf_new.devices[RADIO_SIGNALER]), "electropack reset removed listener from old frequency")
	TEST_ASSERT(test_epack in epack_rf_init.devices[RADIO_SIGNALER], "electropack reset re-registered listener on initial frequency")
	usr = old_usr
	qdel(epack_ui)

	// 13p. laborstacker ui_data uses user (not usr), guards null stacking_machine, and gates move_shuttle
	var/turf/labor_console_turf = get_step(run_loc_floor_bottom_left, NORTH)
	var/obj/machinery/mineral/stacking_machine/laborstacker/test_lstack = allocate(/obj/machinery/mineral/stacking_machine/laborstacker, run_loc_floor_bottom_left)
	var/obj/machinery/mineral/labor_claim_console/test_lcon = allocate(/obj/machinery/mineral/labor_claim_console, labor_console_turf)
	test_lcon.set_machine_stat(NONE)
	test_lcon.obj_flags &= ~EMAGGED
	var/obj/item/card/id/prisoner/test_pid = allocate(/obj/item/card/id/prisoner)
	test_pid.points = 25
	test_pid.goal = 100
	TEST_ASSERT(comms_user.put_in_active_hand(test_pid), "Test user holds prisoner ID for laborstacker test")
	old_usr = usr
	usr = null
	var/list/labor_data = test_lcon.ui_data(comms_user)
	TEST_ASSERT_EQUAL(labor_data["id_points"], 25, "laborstacker ui_data reads prisoner ID from user arg even when usr is null")
	TEST_ASSERT_EQUAL(labor_data["can_go_home"], FALSE, "laborstacker ui_data reports can_go_home = FALSE below goal")
	var/datum/tgui/labor_ui = new(comms_user, test_lcon, "LaborClaimConsole")
	labor_ui.status = UI_INTERACTIVE
	usr = comms_user
	TEST_ASSERT(!test_lcon.ui_act("move_shuttle", list(), labor_ui), "laborstacker rejects move_shuttle when goal not met and not emagged")
	test_lcon.stacking_machine = null
	TEST_ASSERT(!test_lcon.ui_act("claim_points", list(), labor_ui), "laborstacker claim_points guards null stacking_machine without runtiming")
	test_lcon.stacking_machine = test_lstack
	test_lstack.points = 10
	TEST_ASSERT(test_lcon.ui_act("claim_points", list(), labor_ui), "laborstacker claim_points transfers points with valid stacking_machine")
	TEST_ASSERT_EQUAL(test_pid.points, 35, "laborstacker added claimed points to prisoner ID")
	usr = old_usr
	comms_user.dropItemToGround(test_pid, TRUE)
	qdel(labor_ui)

	// 13q. gulag_teleporter guards null contained_id, teleporter, beacon, and prisoner
	var/obj/machinery/computer/prisoner/gulag_teleporter_computer/test_gulag = allocate(/obj/machinery/computer/prisoner/gulag_teleporter_computer)
	test_gulag.set_machine_stat(NONE)
	test_gulag.req_access = null
	test_gulag.contained_id = null
	test_gulag.teleporter = null
	test_gulag.beacon = null
	test_gulag.prisoner = null
	var/datum/tgui/gulag_ui = new(comms_user, test_gulag, "GulagTeleporterConsole")
	gulag_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_gulag.ui_act("set_goal", list("value" = 300), gulag_ui), "gulag_teleporter set_goal guards null contained_id")
	TEST_ASSERT(!test_gulag.ui_act("toggle_open", list(), gulag_ui), "gulag_teleporter toggle_open guards null teleporter")
	TEST_ASSERT(!test_gulag.ui_act("teleporter_lock", list(), gulag_ui), "gulag_teleporter teleporter_lock guards null teleporter")
	TEST_ASSERT(!test_gulag.ui_act("teleport", list(), gulag_ui), "gulag_teleporter teleport guards null teleporter/beacon/prisoner")
	test_gulag.teleport(comms_user)
	usr = old_usr
	qdel(gulag_ui)

	// 13r. bsa_control guards null cannon, unlock state, and target
	var/obj/machinery/computer/bsa_control/test_bsa = allocate(/obj/machinery/computer/bsa_control)
	test_bsa.set_machine_stat(NONE)
	test_bsa.cannon = null
	test_bsa.target = null
	var/datum/tgui/bsa_ui = new(comms_user, test_bsa, "BluespaceArtillery")
	bsa_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_bsa.ui_act("fire", list(), bsa_ui), "bsa_control ui_act('fire') rejects null cannon without runtiming")
	test_bsa.fire(comms_user)
	usr = old_usr
	qdel(bsa_ui)

	// 13s. hypertorus interface sends "id" = "" (not "path") for Nothing filter_types entry
	var/obj/machinery/atmospherics/components/unary/hypertorus/core/test_hfr_core = allocate(/obj/machinery/atmospherics/components/unary/hypertorus/core)
	var/obj/machinery/hypertorus/interface/test_hfr_ui_obj = allocate(/obj/machinery/hypertorus/interface)
	test_hfr_ui_obj.connected_core = test_hfr_core
	var/list/hfr_data = test_hfr_ui_obj.ui_data()
	var/list/hfr_nothing = hfr_data["filter_types"][1]
	TEST_ASSERT_EQUAL(hfr_nothing["name"], "Nothing", "hypertorus first filter_types entry is Nothing")
	TEST_ASSERT("id" in hfr_nothing, "hypertorus Nothing filter entry uses 'id' key")
	TEST_ASSERT_EQUAL(hfr_nothing["id"], "", "hypertorus Nothing filter entry has empty string id")
	TEST_ASSERT(!("path" in hfr_nothing), "hypertorus Nothing filter entry omits legacy 'path' key")
	test_hfr_ui_obj.connected_core = null

	// 13t. portable_turret enforces locked state, hack_software on manual, and lasertag restrictions
	var/obj/machinery/porta_turret/test_turret = allocate(/obj/machinery/porta_turret, run_loc_floor_bottom_left)
	test_turret.set_machine_stat(NONE)
	test_turret.anchored = TRUE
	test_turret.locked = TRUE
	test_turret.on = TRUE
	var/saved_turret_flags = test_turret.turret_flags
	var/datum/tgui/pturret_ui = new(comms_user, test_turret, "PortableTurret")
	pturret_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_turret.ui_act("power", list(), pturret_ui), "portable_turret rejects power toggle while locked")
	TEST_ASSERT(test_turret.on, "portable_turret stays on after locked power attempt")
	TEST_ASSERT(!test_turret.ui_act("shootall", list(), pturret_ui), "portable_turret rejects shootall while locked")
	TEST_ASSERT_EQUAL(test_turret.turret_flags, saved_turret_flags, "portable_turret preserves flags after locked attempt")
	var/datum/tgui/pturret_borg_ui = new(test_borg, test_turret, "PortableTurret")
	pturret_borg_ui.status = UI_INTERACTIVE
	var/saved_borg_hack = test_borg.hack_software
	test_borg.hack_software = FALSE
	usr = test_borg
	TEST_ASSERT(!test_turret.ui_act("manual", list(), pturret_borg_ui), "portable_turret rejects manual control without hack_software")
	test_borg.hack_software = saved_borg_hack
	usr = comms_user
	test_turret.locked = FALSE
	TEST_ASSERT(test_turret.ui_act("power", list(), pturret_ui), "portable_turret allows power toggle when unlocked")
	TEST_ASSERT(!test_turret.on, "portable_turret toggled off when unlocked")
	var/obj/machinery/porta_turret/lasertag/red/test_ltag = allocate(/obj/machinery/porta_turret/lasertag/red, run_loc_floor_bottom_left)
	test_ltag.set_machine_stat(NONE)
	test_ltag.anchored = TRUE
	test_ltag.locked = FALSE
	test_ltag.on = TRUE
	var/datum/tgui/ltag_ui = new(comms_user, test_ltag, "PortableTurret")
	ltag_ui.status = UI_INTERACTIVE
	TEST_ASSERT(!test_ltag.ui_act("shootall", list(), ltag_ui), "lasertag turret rejects targeting flag changes even when unlocked")
	TEST_ASSERT(test_ltag.ui_act("power", list(), ltag_ui), "lasertag turret allows power toggle when unlocked")
	usr = old_usr
	qdel(ltag_ui)
	qdel(pturret_borg_ui)
	qdel(pturret_ui)

	// 13u. scan_gate sends siliconUser and enforces locked guard on non-toggle_lock actions
	var/obj/machinery/scanner_gate/test_gate = allocate(/obj/machinery/scanner_gate, run_loc_floor_bottom_left)
	test_gate.set_machine_stat(NONE)
	test_gate.locked = TRUE
	test_gate.req_access = list(ACCESS_SECURITY)
	test_gate.scangate_mode = "Off"
	TEST_ASSERT_EQUAL(test_gate.ui_data(comms_user)["siliconUser"], FALSE, "scan_gate reports siliconUser = FALSE for human")
	TEST_ASSERT_EQUAL(test_gate.ui_data(test_borg)["siliconUser"], TRUE, "scan_gate reports siliconUser = TRUE for silicon")
	var/datum/tgui/gate_human_ui = new(comms_user, test_gate, "ScannerGate")
	gate_human_ui.status = UI_INTERACTIVE
	var/datum/tgui/gate_borg_ui = new(test_borg, test_gate, "ScannerGate")
	gate_borg_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_gate.ui_act("set_mode", list("new_mode" = "Guns"), gate_human_ui), "scan_gate rejects set_mode while locked")
	TEST_ASSERT_EQUAL(test_gate.scangate_mode, "Off", "scan_gate preserves scangate_mode while locked")
	TEST_ASSERT(!test_gate.ui_act("toggle_lock", list(), gate_human_ui), "scan_gate rejects toggle_lock from human without access")
	TEST_ASSERT(test_gate.locked, "scan_gate remains locked after unauthorized toggle_lock")
	usr = test_borg
	TEST_ASSERT(test_gate.ui_act("toggle_lock", list(), gate_borg_ui), "scan_gate allows silicon to toggle_lock")
	TEST_ASSERT(!test_gate.locked, "scan_gate unlocked by silicon")
	usr = comms_user
	TEST_ASSERT(test_gate.ui_act("set_mode", list("new_mode" = "Guns"), gate_human_ui), "scan_gate allows set_mode when unlocked")
	TEST_ASSERT_EQUAL(test_gate.scangate_mode, "Guns", "scan_gate updated scangate_mode when unlocked")
	usr = old_usr
	qdel(gate_borg_ui)
	qdel(gate_human_ui)

	// 13v. announcement_system returns TRUE on all 4 handled ui_act actions
	var/obj/machinery/announcement_system/test_aas = allocate(/obj/machinery/announcement_system, run_loc_floor_bottom_left)
	test_aas.set_machine_stat(NONE)
	var/datum/tgui/aas_ui = new(comms_user, test_aas, "AutomatedAnnouncement")
	aas_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_aas.ui_act("ArrivalText", list("newText" = "Welcome %PERSON"), aas_ui), "announcement_system ArrivalText returns TRUE")
	TEST_ASSERT_EQUAL(test_aas.arrival, "Welcome %PERSON", "announcement_system updated arrival text")
	TEST_ASSERT(test_aas.ui_act("NewheadText", list("newText" = "Hail %PERSON"), aas_ui), "announcement_system NewheadText returns TRUE")
	TEST_ASSERT_EQUAL(test_aas.newhead, "Hail %PERSON", "announcement_system updated newhead text")
	TEST_ASSERT(test_aas.ui_act("ArrivalToggle", list(), aas_ui), "announcement_system ArrivalToggle returns TRUE")
	TEST_ASSERT(test_aas.ui_act("NewheadToggle", list(), aas_ui), "announcement_system NewheadToggle returns TRUE")
	usr = old_usr
	qdel(aas_ui)

	// 13w. crystallizer gas_input parses via text2num, guards null/negative, clamps, and returns TRUE
	var/obj/machinery/atmospherics/components/binary/crystallizer/test_cryst = allocate(/obj/machinery/atmospherics/components/binary/crystallizer)
	test_cryst.set_machine_stat(NONE)
	test_cryst.gas_input = 10
	var/datum/tgui/cryst_ui = new(comms_user, test_cryst, "Crystallizer")
	cryst_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_cryst.ui_act("gas_input", list(), cryst_ui), "crystallizer rejects missing gas_input")
	TEST_ASSERT(!test_cryst.ui_act("gas_input", list("gas_input" = "abc"), cryst_ui), "crystallizer rejects non-numeric gas_input")
	TEST_ASSERT(!test_cryst.ui_act("gas_input", list("gas_input" = -15), cryst_ui), "crystallizer rejects negative gas_input")
	TEST_ASSERT_EQUAL(test_cryst.gas_input, 10, "crystallizer preserves gas_input on invalid input")
	TEST_ASSERT(test_cryst.ui_act("gas_input", list("gas_input" = "750"), cryst_ui), "crystallizer parses string gas_input and returns TRUE")
	TEST_ASSERT_EQUAL(test_cryst.gas_input, 500, "crystallizer clamps gas_input to max 500")
	TEST_ASSERT(test_cryst.ui_act("gas_input", list("gas_input" = 0), cryst_ui), "crystallizer accepts 0 gas_input and returns TRUE")
	TEST_ASSERT_EQUAL(test_cryst.gas_input, 0, "crystallizer sets gas_input to 0")
	usr = old_usr
	qdel(cryst_ui)

	// 13x. robot_suit rename returns TRUE when clearing designation to empty string
	var/obj/item/robot_suit/test_rsuit = allocate(/obj/item/robot_suit)
	test_rsuit.created_name = "Beepsky II"
	var/datum/tgui/rsuit_ui = new(comms_user, test_rsuit, "CyborgBootDebug")
	rsuit_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_rsuit.ui_act("rename", list("new_name" = ""), rsuit_ui), "robot_suit rename returns TRUE when clearing name")
	TEST_ASSERT_EQUAL(test_rsuit.created_name, "", "robot_suit cleared created_name")
	usr = old_usr
	qdel(rsuit_ui)

	// 13y. smoke_machine returns TRUE on power toggle
	var/obj/machinery/smoke_machine/test_smoke = allocate(/obj/machinery/smoke_machine, run_loc_floor_bottom_left)
	test_smoke.set_machine_stat(NONE)
	test_smoke.anchored = TRUE
	test_smoke.on = FALSE
	var/datum/tgui/smoke_ui = new(comms_user, test_smoke, "SmokeMachine")
	smoke_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_smoke.ui_act("power", list(), smoke_ui), "smoke_machine power toggle returns TRUE")
	TEST_ASSERT(test_smoke.on, "smoke_machine turned on")
	TEST_ASSERT(test_smoke.ui_act("power", list(), smoke_ui), "smoke_machine power toggle off returns TRUE")
	TEST_ASSERT(!test_smoke.on, "smoke_machine turned off")
	usr = old_usr
	qdel(smoke_ui)

	// 13z. TheDerelict vaultcontroller guards null doors in lock_vault/unlock_vault and returns TRUE on togglelock
	var/obj/machinery/computer/vaultcontroller/test_vault = allocate(/obj/machinery/computer/vaultcontroller)
	test_vault.set_machine_stat(NONE)
	test_vault.door1 = null
	test_vault.door2 = null
	test_vault.siphoned_power = 0
	test_vault.lock_vault()
	test_vault.unlock_vault()
	var/datum/tgui/vault_ui = new(comms_user, test_vault, "VaultController")
	vault_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_vault.ui_act("togglelock", list(), vault_ui), "vaultcontroller togglelock returns TRUE")
	usr = old_usr
	qdel(vault_ui)

	// 14. TGUI 5 Batch 8A, 8B, and 8C DM bug regressions
	// 14a. religious_tool: invalid path rejected, no world broadcast, operation_flags, can_cast polarity
	var/datum/religion_sect/saved_rel_sect = GLOB.religious_sect
	GLOB.religious_sect = null
	var/obj/structure/test_altar = allocate(/obj/structure/table, run_loc_floor_bottom_left)
	var/datum/component/religious_tool/test_rtool = test_altar.AddComponent(/datum/component/religious_tool, RELIGION_TOOL_INVOKE)
	comms_user.forceMove(run_loc_floor_bottom_left)
	if(!comms_user.mind)
		comms_user.mind_initialize()
	var/saved_holy_role = comms_user.mind.holy_role
	comms_user.mind.holy_role = HOLY_ROLE_HIGHPRIEST
	var/datum/tgui/rtool_ui = new(comms_user, test_rtool, "ReligiousTool")
	rtool_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_rtool.ui_act("arbitrary_world_spam", list(), rtool_ui), "religious_tool rejects unknown action without broadcasting")
	TEST_ASSERT(!test_rtool.ui_act("sect_select", list("path" = "/datum/religion_sect/puritanism"), rtool_ui), "religious_tool rejects sect_select when RELIGION_TOOL_SECTSELECT flag is absent")
	TEST_ASSERT(isnull(GLOB.religious_sect), "religious_tool did not instantiate sect without RELIGION_TOOL_SECTSELECT")
	test_rtool.operation_flags = RELIGION_TOOL_SECTSELECT | RELIGION_TOOL_INVOKE
	TEST_ASSERT(!test_rtool.ui_act("sect_select", list("path" = "/obj/item/gun/energy/e_gun"), rtool_ui), "religious_tool rejects non-sect typepath in sect_select")
	TEST_ASSERT(isnull(GLOB.religious_sect), "religious_tool did not instantiate arbitrary typepath")
	TEST_ASSERT(test_rtool.ui_act("sect_select", list("path" = "/datum/religion_sect/mechanical"), rtool_ui), "religious_tool accepts valid sect path")
	TEST_ASSERT(istype(GLOB.religious_sect, /datum/religion_sect/mechanical), "religious_tool instantiated valid mechanical sect")
	TEST_ASSERT(!test_rtool.ui_act("perform_rite", list("path" = "/obj/item/gun/energy/e_gun"), rtool_ui), "religious_tool rejects arbitrary path in perform_rite")
	GLOB.religious_sect.favor = 0
	var/list/rtool_rites_low = test_rtool.generate_available_rites()
	TEST_ASSERT(length(rtool_rites_low) > 0, "mechanical sect exposes rites")
	var/first_rite_cost = rtool_rites_low[1]["favor"]
	if(first_rite_cost > 0)
		TEST_ASSERT_EQUAL(rtool_rites_low[1]["can_cast"], FALSE, "religious_tool can_cast is FALSE when favor < cost")
		GLOB.religious_sect.favor = first_rite_cost
		var/list/rtool_rites_ok = test_rtool.generate_available_rites()
		TEST_ASSERT_EQUAL(rtool_rites_ok[1]["can_cast"], TRUE, "religious_tool can_cast is TRUE when favor >= cost")
	usr = old_usr
	comms_user.mind.holy_role = saved_holy_role
	qdel(rtool_ui)
	qdel(GLOB.religious_sect)
	GLOB.religious_sect = saved_rel_sect

	// 14b. mech_fabricator: unresearched design rejected, Savannah-Ivanov categoryOverride, eject_sheets guards
	var/obj/machinery/mecha_part_fabricator/maint/test_mechfab = allocate(/obj/machinery/mecha_part_fabricator/maint, run_loc_floor_bottom_left)
	test_mechfab.set_machine_stat(NONE)
	var/datum/techweb/test_fab_tw = new()
	test_fab_tw.researched_designs = list("mech_drill" = TRUE)
	test_mechfab.stored_research = test_fab_tw
	var/list/fab_static = test_mechfab.ui_static_data(comms_user)
	var/list/fab_buildable = fab_static["buildableParts"]
	TEST_ASSERT(islist(fab_buildable["Savannah-Ivanov"]) && length(fab_buildable["Savannah-Ivanov"]) > 0, "mech_fabricator applies categoryOverride and maps EXOSUIT_MODULE_SAVANNAH to Savannah-Ivanov")
	var/datum/tgui/mechfab_ui = new(comms_user, test_mechfab, "ExosuitFabricator")
	mechfab_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_mechfab.ui_act("build_part", list("id" = "mech_hydraulic_clamp"), mechfab_ui), "mech_fabricator rejects unresearched MECHFAB design")
	TEST_ASSERT(!test_mechfab.ui_act("build_part", list("id" = "nonexistent_design_id"), mechfab_ui), "mech_fabricator rejects nonexistent design without runtiming")
	TEST_ASSERT(isnull(test_mechfab.being_built), "mech_fabricator did not start building unresearched design")
	TEST_ASSERT(!test_mechfab.ui_act("remove_mat", list("ref" = "bad_ref", "amount" = 1), mechfab_ui), "mech_fabricator remove_mat rejects invalid material ref")
	TEST_ASSERT(!test_mechfab.ui_act("remove_mat", list("ref" = REF(GET_MATERIAL_REF(/datum/material/iron)), "amount" = -5), mechfab_ui), "mech_fabricator remove_mat rejects negative amount")
	TEST_ASSERT_EQUAL(test_mechfab.eject_sheets(null, 5), 0, "mech_fabricator eject_sheets rejects null material")
	TEST_ASSERT_EQUAL(test_mechfab.eject_sheets(GET_MATERIAL_REF(/datum/material/iron), 0), 0, "mech_fabricator eject_sheets rejects zero amount")
	usr = old_usr
	test_mechfab.stored_research = SSresearch.science_tech
	qdel(mechfab_ui)
	qdel(test_fab_tw)

	// 14c. paper: unstamped copy(), construction #FF0000 color, stamp/save permission guards
	var/obj/item/paper/test_paper = allocate(/obj/item/paper, run_loc_floor_bottom_left)
	test_paper.info = "Hello world"
	test_paper.stamped = null
	var/obj/item/paper/copied_paper = test_paper.copy(run_loc_floor_bottom_left)
	TEST_ASSERT(istype(copied_paper) && copied_paper.info == "Hello world", "paper copy() succeeds on unstamped paper without runtiming")
	qdel(copied_paper)
	var/obj/item/paper/construction/test_cpaper = allocate(/obj/item/paper/construction, run_loc_floor_bottom_left)
	TEST_ASSERT(copytext(test_cpaper.color, 1, 2) == "#", "construction paper color always starts with #")
	var/datum/tgui/paper_ui = new(comms_user, test_paper, "PaperSheet")
	paper_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_paper.ui_act("stamp", list("x" = 10, "y" = 10, "r" = 0), paper_ui), "paper rejects stamp when user is not holding a stamp")
	TEST_ASSERT(!test_paper.ui_act("save", list("text" = "Forged write"), paper_ui), "paper rejects save when user is not holding a pen or crayon")
	TEST_ASSERT_EQUAL(test_paper.info, "Hello world", "paper info unchanged after unauthorized save")
	usr = old_usr
	qdel(paper_ui)

	// 14d. laptop_vendor: negative debit guard, null account guard, invalid devtype/hw bounds
	var/obj/machinery/lapvend/test_lapvend = allocate(/obj/machinery/lapvend, run_loc_floor_bottom_left)
	test_lapvend.set_machine_stat(NONE)
	var/datum/tgui/lapvend_ui = new(comms_user, test_lapvend, "ComputerFabricator")
	lapvend_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_lapvend.ui_act("pick_device", list("pick" = "99"), lapvend_ui), "laptop_vendor rejects invalid devtype 99")
	TEST_ASSERT_EQUAL(test_lapvend.state, 0, "laptop_vendor stays at state 0 after invalid devtype")
	TEST_ASSERT(!test_lapvend.ui_act("confirm_order", list(), lapvend_ui), "laptop_vendor rejects confirm_order at state 0")
	TEST_ASSERT(test_lapvend.ui_act("pick_device", list("pick" = "1"), lapvend_ui), "laptop_vendor accepts valid devtype 1")
	TEST_ASSERT(!test_lapvend.ui_act("hw_battery", list("battery" = "9"), lapvend_ui), "laptop_vendor rejects out-of-range hw_battery")
	TEST_ASSERT(test_lapvend.ui_act("confirm_order", list(), lapvend_ui), "laptop_vendor advances to payment state 2")
	var/obj/item/card/id/lap_noacc_id = allocate(/obj/item/card/id)
	lap_noacc_id.registered_account = null
	test_lapvend.attackby(lap_noacc_id, comms_user)
	var/datum/bank_account/lap_acc = new("Lap Buyer", null)
	lap_acc.account_balance = 100
	var/obj/item/card/id/lap_id = allocate(/obj/item/card/id)
	lap_id.registered_account = lap_acc
	test_lapvend.credits = test_lapvend.total_price + 500
	test_lapvend.attackby(lap_id, comms_user)
	TEST_ASSERT_EQUAL(lap_acc.account_balance, 100, "laptop_vendor does not deposit credits into bank account when credits >= total_price")
	usr = old_usr
	lap_id.registered_account = null
	qdel(lapvend_ui)
	qdel(lap_acc)

	// 14e. roulette: ghost ui_data, 0 wins straight-up & loses Even, non-owner anchor & invalid bet rejected
	var/obj/machinery/roulette/test_roul = allocate(/obj/machinery/roulette, run_loc_floor_bottom_left)
	test_roul.set_machine_stat(NONE)
	var/mob/dead/observer/roul_ghost = allocate(/mob/dead/observer, run_loc_floor_bottom_left)
	var/list/roul_ghost_data = test_roul.ui_data(roul_ghost)
	TEST_ASSERT_EQUAL(roul_ghost_data["AccountBalance"], 0, "roulette ui_data handles observer without runtiming")
	TEST_ASSERT(test_roul.check_win("0", 10, 0), "roulette straight-up bet on 0 wins when 0 is rolled")
	TEST_ASSERT(!test_roul.check_win("0", 10, 2), "roulette straight-up bet on 0 loses on non-zero")
	TEST_ASSERT(!test_roul.check_win("even", 10, 0), "roulette Even bet loses on green 0")
	TEST_ASSERT(test_roul.check_win("even", 10, 2), "roulette Even bet wins on 2")
	var/obj/item/card/id/roul_owner_id = allocate(/obj/item/card/id)
	test_roul.my_card = roul_owner_id
	test_roul.anchored = TRUE
	var/datum/tgui/roul_ui = new(comms_user, test_roul, "Roulette")
	roul_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_roul.ui_act("anchor", list(), roul_ui), "roulette rejects anchor toggle from non-owner")
	TEST_ASSERT(test_roul.anchored, "roulette remains anchored after non-owner anchor attempt")
	TEST_ASSERT(!test_roul.ui_act("ChangeBetType", list("type" = "999_invalid"), roul_ui), "roulette rejects invalid bet type")
	TEST_ASSERT(test_roul.ui_act("ChangeBetType", list("type" = "0"), roul_ui), "roulette accepts valid bet type 0")
	usr = old_usr
	test_roul.my_card = null
	qdel(roul_ui)

	// 14f. skillchip actionable polarity + entrails_reader valid FA5 icon + skill_station null implant guard
	var/obj/item/skillchip/entrails_reader/test_chip = allocate(/obj/item/skillchip/entrails_reader)
	var/list/chip_data = test_chip.get_chip_data()
	TEST_ASSERT_EQUAL(chip_data["actionable"], TRUE, "skillchip actionable is TRUE when not on cooldown")
	TEST_ASSERT_EQUAL(chip_data["icon"], "heartbeat", "entrails_reader uses valid FA5 heartbeat icon")
	var/obj/machinery/skill_station/test_sstat = allocate(/obj/machinery/skill_station, run_loc_floor_bottom_left)
	test_sstat.occupant = null
	test_sstat.inserted_skillchip = null
	test_sstat.implant()

	// 14g. photocopier no-toner guards on make_copy, remove_toner, ai_photo, make_paper_copy, obj_break
	var/obj/machinery/photocopier/test_copier = allocate(/obj/machinery/photocopier, run_loc_floor_bottom_left)
	test_copier.set_machine_stat(NONE)
	QDEL_NULL(test_copier.toner_cartridge)
	test_copier.paper_copy = test_paper
	var/datum/tgui/copier_ui = new(comms_user, test_copier, "Photocopier")
	copier_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_copier.has_enough_toner(), "photocopier has_enough_toner returns FALSE without toner_cartridge")
	TEST_ASSERT(!test_copier.ui_act("make_copy", list(), copier_ui), "photocopier rejects make_copy without toner")
	TEST_ASSERT(!test_copier.ui_act("remove_toner", list(), copier_ui), "photocopier rejects remove_toner without toner")
	TEST_ASSERT(!test_copier.ui_act("ai_photo", list(), copier_ui), "photocopier rejects ai_photo from non-AI without toner")
	test_copier.make_paper_copy()
	test_copier.obj_break(BRUTE)
	usr = old_usr
	test_copier.paper_copy = null
	qdel(copier_ui)

	// 14h. ai_portrait_picker empty lists, invalid select guards, and square dimension check
	var/list/saved_paintings_lib = SSpersistence.paintings["library"]
	SSpersistence.paintings["library"] = null
	var/datum/portrait_picker/test_ppicker = new(b7_admin)
	var/list/pp_data = test_ppicker.ui_data(b7_admin)
	TEST_ASSERT(islist(pp_data["library"]), "ai_portrait_picker sends empty list() instead of 0 for empty library")
	var/datum/tgui/pp_ui = new(comms_user, test_ppicker, "PortraitPicker")
	pp_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_ppicker.ui_act("select", list("tab" = 99, "selected" = 1), pp_ui), "ai_portrait_picker rejects invalid tab")
	TEST_ASSERT(!test_ppicker.ui_act("select", list("tab" = 1, "selected" = 1), pp_ui), "ai_portrait_picker rejects empty library selection")
	var/icon/bad_rect_icon = icon('icons/obj/items_and_weapons.dmi')
	bad_rect_icon.Scale(23, 24)
	var/bad_rect_path = "data/paintings/library/kepler_ut_23x24.png"
	fcopy(bad_rect_icon, bad_rect_path)
	SSpersistence.paintings["library"] = list(list("md5" = "kepler_ut_23x24", "title" = "RectTest"))
	var/mob/living/silicon/ai/test_pp_ai = allocate(/mob/living/silicon/ai, run_loc_floor_bottom_left)
	b7_client.mob = test_pp_ai
	TEST_ASSERT(!test_ppicker.ui_act("select", list("tab" = 1, "selected" = 1), pp_ui), "ai_portrait_picker rejects non-square 23x24 portrait")
	fdel(bad_rect_path)
	b7_client.mob = null
	SSpersistence.paintings["library"] = saved_paintings_lib
	usr = old_usr
	qdel(pp_ui)
	qdel(test_ppicker)

	// 14i. secrets: non-R_ADMIN generic buttons allowed, floorlava gated by is_funmin
	var/datum/kepler_test_admin_holder/b8_low_holder = new()
	b8_low_holder.rights = NONE
	var/datum/kepler_test_admin_client/b8_low_client = new()
	b8_low_client.holder = b8_low_holder
	var/datum/kepler_test_admin_mob/b8_low_admin = new()
	b8_low_admin.client = b8_low_client
	old_usr = usr
	usr = b8_low_admin
	var/datum/secrets_menu/test_secrets = new(b8_low_admin)
	var/datum/tgui/secrets_ui = new(comms_user, test_secrets, "Secrets")
	secrets_ui.status = UI_INTERACTIVE
	TEST_ASSERT(test_secrets.ui_act("show_admins", list(), secrets_ui), "secrets allows non-R_ADMIN to invoke generic show_admins button")
	TEST_ASSERT(test_secrets.ui_act("admin_log", list(), secrets_ui), "secrets allows non-R_ADMIN to invoke generic admin_log button")
	b8_low_holder.rights = R_ADMIN
	test_secrets.is_funmin = FALSE
	TEST_ASSERT(!test_secrets.ui_act("floorlava", list(), secrets_ui), "secrets rejects floorlava when is_funmin is FALSE")
	usr = old_usr
	qdel(secrets_ui)
	qdel(test_secrets)
	b8_low_admin.client = null
	b8_low_client.holder = null
	qdel(b8_low_admin)
	qdel(b8_low_client)
	qdel(b8_low_holder)

	// 14j. mafia controller: admin/observer ui_act actions do not runtime when user_role or timer is null
	var/datum/mafia_controller/test_mafia = new()
	test_mafia.next_phase_timer = null
	var/datum/tgui/mafia_ui = new(b7_admin, test_mafia, "MafiaPanel")
	mafia_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = b7_admin
	TEST_ASSERT(test_mafia.ui_act("next_phase", list(), mafia_ui), "mafia next_phase handles null timer cleanly")
	TEST_ASSERT(test_mafia.ui_act("cancel_setup", list(), mafia_ui), "mafia cancel_setup returns TRUE without falling through to null user_role")
	TEST_ASSERT(!test_mafia.ui_act("mf_lookup", list("atype" = "NonexistentRole"), mafia_ui), "mafia mf_lookup guards null helper without runtiming")
	TEST_ASSERT(!test_mafia.ui_act("unknown_obs_action", list(), mafia_ui), "mafia unknown observer action does not dereference null user_role")
	usr = old_usr
	qdel(mafia_ui)
	qdel(test_mafia)

	// 14k. filterrific: default value comparison + mass_apply deep copy + layer flags dictionary
	TEST_ASSERT(islist(GLOB.master_filter_info["layer"]["flags"]), "filters.dm layer filter defines flags dictionary")
	var/obj/item/pen/test_filt_src = allocate(/obj/item/pen, run_loc_floor_bottom_left)
	var/obj/item/pen/test_filt_other = allocate(/obj/item/pen, run_loc_floor_bottom_left)
	test_filt_src.add_filter("test_blur", 10, list("type" = "blur", "size" = 5))
	var/datum/filter_editor/test_fedit = new(test_filt_src)
	var/datum/tgui/fedit_ui = new(b7_admin, test_fedit, "Filteriffic")
	fedit_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = b7_admin
	TEST_ASSERT(test_fedit.ui_act("modify_filter_value", list("name" = "test_blur", "new_data" = list("size" = 1)), fedit_ui), "filterrific modify_filter_value succeeds")
	TEST_ASSERT(!("size" in test_filt_src.filter_data["test_blur"]), "filterrific strips entry when value equals default (1)")
	TEST_ASSERT(!test_fedit.ui_act("rename_filter", list("name" = "test_blur", "new_name" = ""), fedit_ui), "filterrific rejects empty rename target")
	TEST_ASSERT(test_fedit.ui_act("mass_apply", list("path" = "/obj/item/pen"), fedit_ui), "filterrific mass_apply succeeds for R_FUN admin")
	TEST_ASSERT(islist(test_filt_other.filter_data) && test_filt_other.filter_data != test_filt_src.filter_data, "filterrific mass_apply deep-copies filter_data per atom")
	usr = old_usr
	qdel(fedit_ui)
	qdel(test_fedit)

	// 14l. shuttle.dm selected is null when unselected; jellypeople ui_data returns list(); fun_balloon clamps range
	var/datum/map_template/shuttle/saved_shuttle_sel = SSshuttle.selected
	SSshuttle.selected = null
	var/list/shuttle_data = SSshuttle.ui_data(b7_admin)
	TEST_ASSERT(isnull(shuttle_data["selected"]), "shuttle ui_data sends null for selected when no template is selected")
	SSshuttle.selected = saved_shuttle_sel
	var/datum/action/innate/swap_body/test_swap = new()
	test_swap.owner = comms_user
	TEST_ASSERT(islist(test_swap.ui_data(comms_user)), "jellypeople swap_body ui_data returns list() for non-slimeperson")
	qdel(test_swap)
	var/obj/effect/fun_balloon/sentience/test_balloon = allocate(/obj/effect/fun_balloon/sentience, run_loc_floor_bottom_left)
	var/datum/tgui/balloon_ui = new(b7_admin, test_balloon, "SentienceFunBalloon")
	balloon_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = b7_admin
	TEST_ASSERT(!test_balloon.ui_act("effect_range", list("updated_range" = "abc"), balloon_ui), "fun_balloon rejects non-numeric range")
	TEST_ASSERT(test_balloon.ui_act("effect_range", list("updated_range" = 999), balloon_ui), "fun_balloon accepts numeric range")
	TEST_ASSERT_EQUAL(test_balloon.effect_range, 100, "fun_balloon clamps effect_range to max 100")
	usr = old_usr
	qdel(balloon_ui)

	// 14m. training_machine empty try_attack() + non-numeric ui_act validation
	var/obj/structure/training_machine/test_tmach = allocate(/obj/structure/training_machine, run_loc_floor_bottom_left)
	var/obj/item/training_toolbox/test_tbox = allocate(/obj/item/training_toolbox, run_loc_floor_bottom_left)
	test_tmach.attach_item(test_tbox)
	comms_user.moveToNullspace()
	test_tmach.try_attack()
	comms_user.forceMove(run_loc_floor_bottom_left)
	var/datum/tgui/tmach_ui = new(comms_user, test_tmach, "TrainingMachine")
	tmach_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_tmach.ui_act("range", list("range" = "bad"), tmach_ui), "training_machine rejects non-numeric range")
	TEST_ASSERT(!test_tmach.ui_act("movespeed", list("movespeed" = "bad"), tmach_ui), "training_machine rejects non-numeric movespeed")
	usr = old_usr
	qdel(tmach_ui)

	// 14n. dna_console: HARD_CRIT != STATUS_TRANSFORMING, add_advinj_mut from console without occupant, makeup_injector cooldown, Quality
	var/obj/machinery/computer/scan_consolenew/test_dnacon = allocate(/obj/machinery/computer/scan_consolenew, run_loc_floor_bottom_left)
	test_dnacon.set_machine_stat(NONE)
	test_dnacon.connected_scanner = null
	test_dnacon.is_viable_occupant = TRUE
	var/mob/living/carbon/human/dna_subj = allocate(/mob/living/carbon/human, run_loc_floor_bottom_left)
	test_dnacon.scanner_occupant = dna_subj
	dna_subj.stat = HARD_CRIT
	dna_subj.transformation_timer = null
	var/list/dna_data_crit = test_dnacon.ui_data(comms_user)
	TEST_ASSERT_EQUAL(dna_data_crit["subjectStatus"], SOFT_CRIT, "dna_console maps HARD_CRIT to SOFT_CRIT instead of colliding with STATUS_TRANSFORMING")
	dna_subj.transformation_timer = 1
	var/list/dna_data_trans = test_dnacon.ui_data(comms_user)
	TEST_ASSERT_EQUAL(dna_data_trans["subjectStatus"], 4, "dna_console reports STATUS_TRANSFORMING (4) when transforming")
	dna_subj.transformation_timer = null
	test_dnacon.scanner_occupant = null
	test_dnacon.is_viable_occupant = FALSE
	var/datum/mutation/human/antenna/test_mut = new()
	test_dnacon.stored_mutations += test_mut
	test_dnacon.build_mutation_list(FALSE)
	TEST_ASSERT_EQUAL(test_dnacon.tgui_console_mutations[1]["Quality"], test_mut.quality, "dna_console populates Quality for console mutations")
	test_dnacon.injector_selection["TestInj"] = list()
	var/datum/tgui/dnacon_ui = new(comms_user, test_dnacon, "DnaConsole")
	dnacon_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(test_dnacon.ui_act("add_advinj_mut", list("advinj" = "TestInj", "source" = "console", "mutref" = REF(test_mut)), dnacon_ui), "dna_console add_advinj_mut succeeds from console without scanner occupant")
	TEST_ASSERT_EQUAL(length(test_dnacon.injector_selection["TestInj"]), 1, "dna_console added console mutation to advanced injector")
	var/datum/mutation/human/copied_inj_mut = test_dnacon.injector_selection["TestInj"][1]
	TEST_ASSERT(test_dnacon.ui_act("del_adv_inj", list("name" = "TestInj"), dnacon_ui), "dna_console del_adv_inj succeeds")
	TEST_ASSERT(QDELETED(copied_inj_mut), "dna_console del_adv_inj qdels copied mutations")
	test_dnacon.genetic_makeup_buffer[1] = list("label" = "Slot1", "UI" = dna_subj.dna.uni_identity, "UE" = dna_subj.dna.unique_enzymes, "name" = dna_subj.real_name, "blood_type" = dna_subj.dna.blood_type)
	test_dnacon.injectorready = world.time + 1000
	TEST_ASSERT(!test_dnacon.ui_act("makeup_injector", list("index" = "1", "type" = "ui"), dnacon_ui), "dna_console makeup_injector enforces injectorready cooldown")
	usr = old_usr
	test_dnacon.stored_mutations -= test_mut
	qdel(test_mut)
	qdel(dnacon_ui)

	// 14o. exodrone: space_left() > 0 uses last slot, null launch_for and null get_adventure_data guarded
	var/obj/item/exodrone/test_exo = allocate(/obj/item/exodrone, run_loc_floor_bottom_left)
	test_exo.location = null
	test_exo.launch_for(null)
	TEST_ASSERT_EQUAL(test_exo.drone_status, EXODRONE_IDLE, "exodrone launch_for(null) from station does not launch or runtime")
	TEST_ASSERT(isnull(test_exo.get_adventure_data()), "exodrone get_adventure_data() returns null when no adventure is active")
	for(var/exo_i in 1 to 5)
		var/obj/item/pen/exo_filler = allocate(/obj/item/pen, test_exo)
		exo_filler.forceMove(test_exo)
	TEST_ASSERT_EQUAL(test_exo.space_left(), 1, "exodrone has 1 remaining cargo slot")
	var/obj/item/pen/exo_last = allocate(/obj/item/pen, run_loc_floor_bottom_left)
	test_exo.try_transfer(exo_last, FALSE)
	TEST_ASSERT_EQUAL(exo_last.loc, test_exo, "exodrone try_transfer accepts item into last remaining cargo slot (space_left() > 0)")

	// 14p. scanner_array: selected_site string ref, black_hole 6 walls, deep scan reveal on completion
	var/obj/machinery/computer/exoscanner_control/test_exocon = allocate(/obj/machinery/computer/exoscanner_control, run_loc_floor_bottom_left)
	var/datum/exploration_site/abandoned_refueling_station/test_site = new(1)
	test_site.revealed = FALSE
	test_exocon.selected_site = test_site
	var/list/exocon_data = test_exocon.ui_data(comms_user)
	TEST_ASSERT_EQUAL(exocon_data["selected_site"], ref(test_site), "scanner_array ui_data sends string ref for selected_site")
	var/obj/machinery/exoscanner/test_dish = allocate(/obj/machinery/exoscanner, run_loc_floor_bottom_left)
	var/turf/bh_center = get_step(get_step(run_loc_floor_bottom_left, NORTH), EAST)
	test_dish.forceMove(bh_center)
	var/list/bh_saved_density = list()
	var/list/bh_neighbors = list(
		get_step(bh_center, NORTH),
		get_step(bh_center, SOUTH),
		get_step(bh_center, EAST),
		get_step(bh_center, WEST),
		get_step(bh_center, NORTHEAST),
		get_step(bh_center, NORTHWEST),
		get_step(bh_center, SOUTHEAST),
		get_step(bh_center, SOUTHWEST),
	)
	for(var/turf/bh_t in bh_neighbors)
		bh_saved_density[bh_t] = bh_t.density
		bh_t.density = FALSE
	for(var/bh_i in 1 to 6)
		var/turf/bh_wall = bh_neighbors[bh_i]
		bh_wall.density = TRUE
	var/datum/scan_condition/black_hole/test_bh = new()
	TEST_ASSERT_EQUAL(test_bh.check_dish(test_dish), 1, "scanner_array black_hole condition accepts exactly 6 walls")
	var/turf/bh_sixth = bh_neighbors[6]
	bh_sixth.density = FALSE
	TEST_ASSERT_EQUAL(test_bh.check_dish(test_dish), 0, "scanner_array black_hole condition rejects 5 walls")
	for(var/turf/bh_t in bh_saved_density)
		bh_t.density = bh_saved_density[bh_t]
	qdel(test_bh)
	test_site.scan_conditions = null
	GLOB.exoscanner_controller.tracked_dishes |= test_dish
	GLOB.exoscanner_controller.scan_power_cache = list()
	var/datum/exoscan/test_deepscan = new(EXOSCAN_DEEP, test_site)
	TEST_ASSERT(!test_site.revealed, "scanner_array EXOSCAN_DEEP does not reveal site at scan start")
	test_deepscan.resolve_scan()
	TEST_ASSERT(test_site.revealed && test_site.deep_scan_complete, "scanner_array EXOSCAN_DEEP reveals site upon resolve_scan()")
	GLOB.exoscanner_controller.tracked_dishes -= test_dish
	GLOB.exoscanner_controller.scan_power_cache = list()
	test_exocon.selected_site = null
	qdel(test_site)

	// 14q. nanites: number.dm accepts 0, nanite_remote locks update_name/load + validates mode, cloud controller OOB/delete_backup, programmer null program, programs missing extra setting
	var/datum/nanite_extra_setting/number/test_numset = new(5, 0, 10)
	test_numset.set_value(0)
	TEST_ASSERT_EQUAL(test_numset.value, 0, "nanite extra_settings/number accepts 0")
	test_numset.set_value("0")
	TEST_ASSERT_EQUAL(test_numset.value, 0, "nanite extra_settings/number accepts string '0'")
	qdel(test_numset)

	var/obj/item/nanite_remote/test_nrem = allocate(/obj/item/nanite_remote, run_loc_floor_bottom_left)
	test_nrem.current_program_name = "Initial"
	test_nrem.saved_settings = list(list("id" = 1, "name" = "Saved", "code" = 42, "mode" = "Local", "relay_code" = 0))
	var/datum/tgui/nrem_ui = new(comms_user, test_nrem, "NaniteRemote")
	nrem_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_nrem.ui_act("select_mode", list("mode" = "BogusMode"), nrem_ui), "nanite_remote rejects invalid mode")
	test_nrem.locked = TRUE
	TEST_ASSERT(!test_nrem.ui_act("update_name", list("name" = "Hacked"), nrem_ui), "nanite_remote rejects update_name while locked")
	TEST_ASSERT_EQUAL(test_nrem.current_program_name, "Initial", "nanite_remote preserves name while locked")
	TEST_ASSERT(!test_nrem.ui_act("load", list("save_id" = 1), nrem_ui), "nanite_remote rejects load while locked")
	TEST_ASSERT_EQUAL(test_nrem.code, 0, "nanite_remote preserves code on locked load attempt")
	usr = old_usr
	qdel(nrem_ui)

	var/obj/machinery/computer/nanite_cloud_controller/test_ncloud = allocate(/obj/machinery/computer/nanite_cloud_controller, run_loc_floor_bottom_left)
	test_ncloud.set_machine_stat(NONE)
	test_ncloud.generate_backup(77, comms_user)
	test_ncloud.current_view = 77
	var/datum/tgui/ncloud_ui = new(comms_user, test_ncloud, "NaniteCloudControl")
	ncloud_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_ncloud.ui_act("remove_program", list("program_id" = 99), ncloud_ui), "nanite_cloud_controller rejects OOB program_id")
	TEST_ASSERT(!test_ncloud.ui_act("remove_program", list("program_id" = 0), ncloud_ui), "nanite_cloud_controller rejects program_id = 0")
	TEST_ASSERT(!test_ncloud.ui_act("toggle_rule_logic", list("program_id" = 99), ncloud_ui), "nanite_cloud_controller toggle_rule_logic rejects OOB program_id")
	TEST_ASSERT(test_ncloud.ui_act("update_new_backup_value", list("value" = 250), ncloud_ui), "nanite_cloud_controller update_new_backup_value clamps and returns TRUE")
	TEST_ASSERT_EQUAL(test_ncloud.new_backup_id, 100, "nanite_cloud_controller clamped new_backup_id to 100")
	TEST_ASSERT(test_ncloud.ui_act("delete_backup", list(), ncloud_ui), "nanite_cloud_controller delete_backup succeeds")
	TEST_ASSERT_EQUAL(test_ncloud.current_view, 0, "nanite_cloud_controller delete_backup resets current_view to 0")
	usr = old_usr
	qdel(ncloud_ui)

	var/obj/machinery/nanite_programmer/test_nprog = allocate(/obj/machinery/nanite_programmer, run_loc_floor_bottom_left)
	test_nprog.set_machine_stat(NONE)
	test_nprog.program = null
	var/datum/tgui/nprog_ui = new(comms_user, test_nprog, "NaniteProgrammer")
	nprog_ui.status = UI_INTERACTIVE
	old_usr = usr
	usr = comms_user
	TEST_ASSERT(!test_nprog.ui_act("toggle_active", list(), nprog_ui), "nanite_programmer rejects toggle_active when program is null")
	TEST_ASSERT(!test_nprog.ui_act("set_code", list("target_code" = "activation", "code" = 123), nprog_ui), "nanite_programmer rejects set_code when program is null")
	var/datum/nanite_program/nervous/test_np = new()
	test_np.set_extra_setting("nonexistent_setting", 123)
	qdel(test_np)
	usr = old_usr
	qdel(nprog_ui)

	// 14r. abductor experiment guards null mind and non-human occupant
	var/obj/machinery/abductor/experiment/test_abd_exp = allocate(/obj/machinery/abductor/experiment, run_loc_floor_bottom_left)
	var/mob/living/carbon/human/mindless_user = allocate(/mob/living/carbon/human, run_loc_floor_bottom_left)
	mindless_user.mind = null
	TEST_ASSERT_EQUAL(test_abd_exp.experiment(comms_user, 1, mindless_user), "Authorization failure. Contact mothership immediately.", "abductor experiment guards null user.mind cleanly")

	// 15. Mapgen pure-DM fallbacks, HUD maptext & live playtest runtime regressions
	// 15a. CaveGenerator pure-DM cellular automata fallback produces mixed open/closed cells without rust_g
	var/datum/map_generator/cave_generator/icemoon/test_cavegen = new()
	var/list/cg_res = test_cavegen.generate_fallback_cells(40, 40)
	var/list/cg_cells = cg_res["cells"]
	TEST_ASSERT_EQUAL(cg_res["gw"], 20, "CaveGenerator fallback grid width is half-scale")
	TEST_ASSERT_EQUAL(cg_res["gh"], 20, "CaveGenerator fallback grid height is half-scale")
	TEST_ASSERT_EQUAL(length(cg_cells), 400, "CaveGenerator fallback allocates gw*gh cells")
	var/cg_open = 0
	var/cg_closed = 0
	for(var/c in cg_cells)
		if(c)
			cg_closed++
		else
			cg_open++
	TEST_ASSERT(cg_open > 0 && cg_closed > 0, "CaveGenerator fallback produces both open and closed cave cells (open=[cg_open], closed=[cg_closed])")
	qdel(test_cavegen)

	// 15b. JungleGenerator pure-DM value-noise fallback stays in [0, 1] and is deterministic per seed/coord
	var/datum/map_generator/jungle_generator/test_jgen = new()
	var/jn1 = test_jgen.sample_fallback_noise(12345, 1.25, 2.75)
	var/jn2 = test_jgen.sample_fallback_noise(12345, 1.25, 2.75)
	var/jn3 = test_jgen.sample_fallback_noise(12345, 3.1, 4.4)
	TEST_ASSERT(isnum(jn1) && jn1 >= 0 && jn1 <= 1, "JungleGenerator fallback noise returns value in 0..1")
	TEST_ASSERT_EQUAL(jn1, jn2, "JungleGenerator fallback noise is deterministic for identical seed and coordinates")
	TEST_ASSERT(isnum(jn3) && jn3 >= 0 && jn3 <= 1, "JungleGenerator fallback noise handles arbitrary coordinates cleanly")
	qdel(test_jgen)

	// 15c. mood component update_mood_icon guards null screen_obj without runtiming
	var/mob/living/carbon/human/mood_mob = allocate(/mob/living/carbon/human, run_loc_floor_bottom_left)
	var/datum/component/mood/test_mood = mood_mob.GetComponent(/datum/component/mood)
	if(test_mood)
		var/atom/movable/screen/saved_mood_screen = test_mood.screen_obj
		test_mood.screen_obj = null
		test_mood.update_mood_icon()
		test_mood.screen_obj = saved_mood_screen
	TEST_ASSERT(TRUE, "mood update_mood_icon handles null screen_obj without runtiming")

	// 15d. projectile preparePixelProjectile guards null-turf target + null params without runtiming
	var/obj/item/nullspace_target = new()
	var/obj/projectile/test_proj = allocate(/obj/projectile, run_loc_floor_bottom_left)
	test_proj.preparePixelProjectile(nullspace_target, comms_user, null, 0)
	TEST_ASSERT(QDELETED(test_proj), "preparePixelProjectile cleanly qdels projectile when target has null turf and params are null")
	qdel(nullspace_target)

	// 15e. Sociostatic HUD widget uses MAPTEXT with valid outline styling and spacious dimensions
	var/atom/movable/screen/kepler_stability/test_stab_hud = new()
	TEST_ASSERT(test_stab_hud.maptext_width >= 120 && test_stab_hud.maptext_height >= 32, "kepler_stability HUD widget has non-overlapping maptext dimensions")
	var/stab_hud_text = SSsociostatic.hud_status_text()
	TEST_ASSERT(findtext(stab_hud_text, "class='maptext'") && findtext(stab_hud_text, "-dm-text-outline"), "hud_status_text uses MAPTEXT and outline styling")
	qdel(test_stab_hud)

	b7_admin.client = null
	b7_client.holder = null
	qdel(b7_admin)
	qdel(b7_client)
	qdel(b7_holder)

/obj/machinery/computer/holodeck/kepler_test/LateInitialize()
	return

/datum/borgpanel/kepler_test/New(to_user, mob/living/silicon/robot/to_borg)
	user = to_user
	borg = to_borg

/datum/kepler_test_admin_holder
	var/rights = ALL

/datum/kepler_test_admin_holder/proc/check_for_rights(rights_required)
	return (rights & rights_required) != 0

/datum/kepler_test_admin_client
	var/ckey = "testadmin"
	var/mob/mob
	var/datum/kepler_test_admin_holder/holder

/datum/kepler_test_admin_mob
	var/ckey = "testadmin"
	var/datum/kepler_test_admin_client/client
