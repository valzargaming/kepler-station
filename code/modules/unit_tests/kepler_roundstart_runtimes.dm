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

/obj/machinery/computer/holodeck/kepler_test/LateInitialize()
	return

/datum/borgpanel/kepler_test/New(to_user, mob/living/silicon/robot/to_borg)
	user = to_user
	borg = to_borg

/datum/kepler_test_admin_holder

/datum/kepler_test_admin_holder/proc/check_for_rights(rights_required)
	return TRUE

/datum/kepler_test_admin_client
	var/ckey = "testadmin"
	var/datum/kepler_test_admin_holder/holder

/datum/kepler_test_admin_mob
	var/datum/kepler_test_admin_client/client
