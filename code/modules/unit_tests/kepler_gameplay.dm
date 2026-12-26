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

	// 6. RomulusFacility.dmm KSCC13 machinery placements (static DMM contract + live world check when Romulus Facility is loaded)
	var/dmm_path = "_maps/map_files/RomulusFacility/RomulusFacility.dmm"
	TEST_ASSERT(fexists(dmm_path), "RomulusFacility.dmm exists")
	var/dmm_text = file2text(dmm_path)
	TEST_ASSERT(length(dmm_text) > 0, "RomulusFacility.dmm is readable")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/kepler/reality_anchor") >= 1, "RomulusFacility.dmm places at least 1 reality_anchor")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/kepler/drill_site") >= 1, "RomulusFacility.dmm places at least 1 drill_site")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/kepler/dealernet_terminal") >= 2, "RomulusFacility.dmm places at least 2 dealernet_terminal instances")
	TEST_ASSERT(findtextEx(dmm_text, "zone_id = \"[KEPLER_ZONE_SURFACE]\"") || findtextEx(dmm_text, "zone_id = \"[KEPLER_ZONE_RUINS]\""), "RomulusFacility.dmm configures an exterior Dealernet terminal zone_id")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/kepler/ferry_console") >= 1, "RomulusFacility.dmm places at least 1 ferry_console")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/kepler/nuclear_silo") >= 1, "RomulusFacility.dmm places at least 1 nuclear_silo")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/kepler/anti_air") >= 1, "RomulusFacility.dmm places at least 1 anti_air")
	TEST_ASSERT(count_occurrences(dmm_text, "/obj/machinery/status_display/kepler_stability") >= 3, "RomulusFacility.dmm places at least 3 kepler_stability status displays")

	if(SSmapping?.config?.map_name == "Romulus Facility")
		var/anchors = 0
		var/drills = 0
		var/dealernets_bunker = 0
		var/dealernets_exterior = 0
		var/ferries = 0
		var/silos = 0
		var/anti_airs = 0
		var/displays = 0
		var/test_z = run_loc_floor_bottom_left.z

		for(var/obj/machinery/M in GLOB.machines)
			if(QDELETED(M) || M.z == test_z || !is_station_level(M.z))
				continue
			if(istype(M, /obj/machinery/kepler/reality_anchor))
				TEST_ASSERT(isfloorturf(get_turf(M)), "Mapped reality_anchor at [AREACOORD(M)] must sit on an open floor")
				TEST_ASSERT(M.powered() && !(M.machine_stat & NOPOWER), "Mapped reality_anchor at [AREACOORD(M)] must be powered")
				anchors++
			else if(istype(M, /obj/machinery/kepler/drill_site))
				TEST_ASSERT(isfloorturf(get_turf(M)), "Mapped drill_site at [AREACOORD(M)] must sit on an open floor")
				TEST_ASSERT(M.powered() && !(M.machine_stat & NOPOWER), "Mapped drill_site at [AREACOORD(M)] must be powered")
				drills++
			else if(istype(M, /obj/machinery/kepler/dealernet_terminal))
				var/obj/machinery/kepler/dealernet_terminal/DT = M
				TEST_ASSERT(isfloorturf(get_turf(DT)), "Mapped dealernet_terminal at [AREACOORD(DT)] must sit on an open floor")
				TEST_ASSERT(DT.powered() && !(DT.machine_stat & NOPOWER), "Mapped dealernet_terminal at [AREACOORD(DT)] must be powered")
				if(DT.zone_id == KEPLER_ZONE_BUNKER)
					dealernets_bunker++
				else if(DT.zone_id == KEPLER_ZONE_SURFACE || DT.zone_id == KEPLER_ZONE_RUINS)
					dealernets_exterior++
			else if(istype(M, /obj/machinery/kepler/ferry_console))
				TEST_ASSERT(isfloorturf(get_turf(M)), "Mapped ferry_console at [AREACOORD(M)] must sit on an open floor")
				TEST_ASSERT(M.powered() && !(M.machine_stat & NOPOWER), "Mapped ferry_console at [AREACOORD(M)] must be powered")
				ferries++
			else if(istype(M, /obj/machinery/kepler/nuclear_silo))
				TEST_ASSERT(isfloorturf(get_turf(M)), "Mapped nuclear_silo at [AREACOORD(M)] must sit on an open floor")
				TEST_ASSERT(M.powered() && !(M.machine_stat & NOPOWER), "Mapped nuclear_silo at [AREACOORD(M)] must be powered")
				silos++
			else if(istype(M, /obj/machinery/kepler/anti_air))
				TEST_ASSERT(isfloorturf(get_turf(M)), "Mapped anti_air at [AREACOORD(M)] must sit on an open floor")
				TEST_ASSERT(M.powered() && !(M.machine_stat & NOPOWER), "Mapped anti_air at [AREACOORD(M)] must be powered")
				anti_airs++
			else if(istype(M, /obj/machinery/status_display/kepler_stability))
				TEST_ASSERT(isfloorturf(get_turf(M)), "Mapped kepler_stability display at [AREACOORD(M)] must sit on an open floor")
				TEST_ASSERT(M.powered() && !(M.machine_stat & NOPOWER), "Mapped kepler_stability display at [AREACOORD(M)] must be powered")
				TEST_ASSERT(M.pixel_x != 0 || M.pixel_y != 0, "Mapped kepler_stability display at [AREACOORD(M)] must use wall-mount pixel offset")
				TEST_ASSERT(M in SSsociostatic.wall_displays, "Mapped kepler_stability display at [AREACOORD(M)] must register in SSsociostatic.wall_displays")
				displays++

		TEST_ASSERT(anchors >= 1, "Romulus Facility instantiated at least 1 reality_anchor")
		TEST_ASSERT(drills >= 1, "Romulus Facility instantiated at least 1 drill_site")
		TEST_ASSERT(dealernets_bunker >= 1, "Romulus Facility instantiated at least 1 bunker dealernet_terminal")
		TEST_ASSERT(dealernets_exterior >= 1, "Romulus Facility instantiated at least 1 exterior (surface/ruins) dealernet_terminal")
		TEST_ASSERT(ferries >= 1, "Romulus Facility instantiated at least 1 ferry_console")
		TEST_ASSERT(silos >= 1, "Romulus Facility instantiated at least 1 nuclear_silo")
		TEST_ASSERT(anti_airs >= 1, "Romulus Facility instantiated at least 1 anti_air")
		TEST_ASSERT(displays >= 3, "Romulus Facility instantiated at least 3 kepler_stability displays")

/datum/unit_test/kepler_gameplay_integration/proc/count_occurrences(haystack, needle)
	if(!istext(haystack) || !istext(needle) || !length(needle))
		return 0
	var/count = 0
	var/pos = 1
	var/step = length(needle)
	while(TRUE)
		pos = findtextEx(haystack, needle, pos)
		if(!pos)
			break
		count++
		pos += step
	return count
