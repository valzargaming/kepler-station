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
