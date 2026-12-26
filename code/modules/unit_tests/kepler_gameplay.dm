// Unit tests for KSCC13 in-world gameplay integration (jobs bridge, spawn redirects, machinery).

/datum/unit_test/kepler_gameplay_integration

/datum/unit_test/kepler_gameplay_integration/Run()
	// 1. Character & faction assignment + Low Stability spawn redirect
	var/mob/living/carbon/human/H = allocate(/mob/living/carbon/human)
	H.ckey = "test_soldier_1"
	var/list/res = kepler_assign_character(H, "soldier", KEPLER_ORIGIN_ORBITALIST, "warrior_caste")
	TEST_ASSERT(res["ok"], "Soldier assignment succeeds without whitelist")
	TEST_ASSERT(HAS_TRAIT(H, TRAIT_KEPLER_CALLOUS), "OMMF Callous trait applied")
	TEST_ASSERT(istype(H.kepler_skills, /datum/kepler_skill_set), "Soft skill set attached")

	var/list/co_deny = kepler_assign_character(H, "commanding_officer", KEPLER_ORIGIN_ORBITALIST, null, TRUE)
	TEST_ASSERT(!co_deny["ok"], "Restricted CO requires whitelist")

	var/old_stab = SSsociostatic.stability
	var/old_war = SSsociostatic.total_war_active
	var/old_bleach = SSsociostatic.bleach_protocol_active
	SSsociostatic.total_war_active = FALSE
	SSsociostatic.bleach_protocol_active = FALSE
	SSsociostatic.set_manual_value(150, "unit_test")
	TEST_ASSERT_EQUAL(kepler_effective_spawn_zone("bunker_technician"), KEPLER_ZONE_BATTLECRUISER, "Low stability redirects bunker spawns to Battlecruiser")
	SSsociostatic.total_war_active = old_war
	SSsociostatic.bleach_protocol_active = old_bleach
	SSsociostatic.set_manual_value(old_stab, "unit_test")

	// 2. Reality Anchor, Dealernet, Drill, Ferry & Nuclear Silo wiring
	var/obj/machinery/kepler/reality_anchor/A = allocate(/obj/machinery/kepler/reality_anchor)
	A.set_power_setting(80)
	var/list/adata = A.ui_data(H)
	TEST_ASSERT_EQUAL(adata["power_setting"], 80, "Reality Anchor ui_data reflects power_setting")

	var/obj/machinery/kepler/dealernet_terminal/T = allocate(/obj/machinery/kepler/dealernet_terminal)
	var/list/tdata = T.ui_data(H)
	TEST_ASSERT(islist(tdata["listings"]), "Dealernet ui_data exposes listings")
	var/before_count = kepler_dealernet().listings.len
	TEST_ASSERT(isnull(kepler_dealernet().create_listing(H.ckey, "Bad", -10, 5)), "Negative Dealernet price rejected")
	var/datum/tgui/fake_ui = new(H, T, "KeplerDealernet")
	fake_ui.status = UI_INTERACTIVE
	var/old_usr = usr
	usr = H
	var/act_res = T.ui_act("create_listing", list("item_name" = "Bad", "base_value" = -10, "vendor_price" = 5), fake_ui)
	usr = old_usr
	qdel(fake_ui)
	TEST_ASSERT(!act_res, "Dealernet ui_act rejects negative base_value")
	TEST_ASSERT_EQUAL(kepler_dealernet().listings.len, before_count, "Rejected listing not added")

	var/obj/machinery/kepler/ferry_console/F = allocate(/obj/machinery/kepler/ferry_console)
	var/list/fdata = F.ui_data(H)
	TEST_ASSERT(istext(fdata["current_zone"]), "Ferry console reports current_zone")

	var/obj/machinery/kepler/nuclear_silo/N = allocate(/obj/machinery/kepler/nuclear_silo)
	var/list/ndata = N.ui_data(H)
	TEST_ASSERT(ndata["sazhin_lock"], "Nuclear silo defaults locked under Sazhin directive")

	// 3. Admin verb registration
	TEST_ASSERT(/client/proc/cmd_admin_adjust_sociostatic in GLOB.admin_verbs_admin, "cmd_admin_adjust_sociostatic is registered in GLOB.admin_verbs_admin")

	// 4. SSsociostatic dynamic director wiring
	TEST_ASSERT(istype(SSsociostatic.director, /datum/kepler_dynamic_director), "SSsociostatic.director is initialized")
	TEST_ASSERT(length(SSsociostatic.director.active_modifiers) >= 1, "SSsociostatic.director has at least one active modifier")
	var/saved_streak = SSsociostatic.director.high_stability_streak
	var/list/saved_profile = islist(SSsociostatic.last_threat_profile) ? SSsociostatic.last_threat_profile.Copy() : null
	var/list/profile = SSsociostatic.evaluate_director()
	TEST_ASSERT(islist(profile), "evaluate_director() returns a threat profile list")
	TEST_ASSERT("antag_count" in profile, "Threat profile includes antag_count")
	TEST_ASSERT("antag_budget" in profile, "Threat profile includes antag_budget")
	var/list/exported = SSsociostatic.export_status()
	TEST_ASSERT(islist(exported["active_modifiers"]) && length(exported["active_modifiers"]) >= 1, "export_status() includes active_modifiers")
	TEST_ASSERT(islist(exported["threat_profile"]) && ("antag_count" in exported["threat_profile"]), "export_status() includes threat_profile")
	SSsociostatic.director.high_stability_streak = saved_streak
	SSsociostatic.last_threat_profile = saved_profile

	// 5. Timed ferry transit lifecycle
	var/datum/kepler_ferry/test_ferry = new
	var/dest = test_ferry.launch(H)
	TEST_ASSERT_EQUAL(dest, KEPLER_ZONE_SURFACE, "Ferry launch targets surface from battlecruiser")
	TEST_ASSERT(test_ferry.in_transit, "Ferry enters in_transit state on launch")
	TEST_ASSERT_EQUAL(test_ferry.destination_zone, KEPLER_ZONE_SURFACE, "Ferry records destination_zone")
	TEST_ASSERT(!test_ferry.launch(H), "Concurrent ferry launch rejected while in transit")
	var/arrived = test_ferry.complete_transit()
	TEST_ASSERT_EQUAL(arrived, KEPLER_ZONE_SURFACE, "complete_transit() returns destination zone")
	TEST_ASSERT_EQUAL(test_ferry.current_zone, KEPLER_ZONE_SURFACE, "complete_transit() updates current_zone")
	TEST_ASSERT_EQUAL(test_ferry.trip_count, 1, "complete_transit() increments trip_count")
	TEST_ASSERT(!test_ferry.in_transit, "complete_transit() clears in_transit")
	TEST_ASSERT(isnull(test_ferry.destination_zone), "complete_transit() clears destination_zone")
	TEST_ASSERT_EQUAL(test_ferry.transit_eta, 0, "complete_transit() clears transit_eta")
	qdel(test_ferry)
