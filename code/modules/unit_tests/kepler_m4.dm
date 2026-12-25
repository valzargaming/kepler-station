// Unit tests for KSCC13 M4 core gameplay loop systems.

/datum/unit_test/kepler_character_and_skills

/datum/unit_test/kepler_character_and_skills/Run()
	var/datum/kepler_skill_set/S = new
	var/datum/kepler_origin/settler = kepler_origins()[KEPLER_ORIGIN_SETTLER]
	var/datum/kepler_background/duelist = kepler_backgrounds()["glass_cannon_duelist"]
	TEST_ASSERT(settler && duelist, "Origins and backgrounds loaded")
	S.apply_origin(settler)
	S.apply_background(duelist)
	TEST_ASSERT(S.can_attempt("medical"), "Soft skills never hard-lock actions")
	S.levels["medical"] = 0
	TEST_ASSERT(S.can_attempt("medical"), "Even level 0 allows attempt")
	TEST_ASSERT(S.delay_multiplier("medical") > S.delay_multiplier("melee"), "Low skill is slower than high skill")
	TEST_ASSERT(S.yield_multiplier("melee") > S.yield_multiplier("medical"), "High skill yields higher quality")
	TEST_ASSERT(S.failure_chance("medical") > S.failure_chance("melee"), "Low skill has higher failure risk")

	var/datum/kepler_custom_species/CS = new
	CS.species_name = "Ashborn"
	CS.selected_trait_ids = list("apex_melee")
	TEST_ASSERT(CS.validate() != null, "Unbalanced positive-only species rejected")
	CS.selected_trait_ids += "hyper_flammable"
	TEST_ASSERT(isnull(CS.validate()), "Balanced species (+3 / -3 = 0) accepted")

/datum/unit_test/kepler_outpost_machinery

/datum/unit_test/kepler_outpost_machinery/Run()
	var/old_stab = SSsociostatic ? SSsociostatic.stability : KEPLER_STABILITY_DEFAULT
	var/old_war = SSsociostatic ? SSsociostatic.total_war_active : FALSE
	var/old_bleach = SSsociostatic ? SSsociostatic.bleach_protocol_active : FALSE
	var/old_anchor = SSsociostatic ? SSsociostatic.reality_anchor_active : TRUE
	var/old_debt = SSsociostatic ? SSsociostatic.recoverable_smuggling_debt : 0
	var/list/old_events = SSsociostatic ? SSsociostatic.recent_events.Copy() : list()

	var/obj/machinery/kepler/reality_anchor/A = new
	A.set_machine_stat(NONE)
	A.set_power_setting(100)
	TEST_ASSERT_EQUAL(A.magic_dampening(), 1.0, "100% power gives full magic suppression")
	TEST_ASSERT(A.economy_research_multiplier() <= 0.2, "100% power throttles econ/research heavily")
	A.set_power_setting(0)
	TEST_ASSERT_EQUAL(A.magic_dampening(), 0.0, "0% power gives no suppression")
	TEST_ASSERT_EQUAL(A.economy_research_multiplier(), 1.0, "0% power leaves econ/research unthrottled")
	A.set_machine_stat(NOPOWER)
	A.set_power_setting(100)
	TEST_ASSERT_EQUAL(A.magic_dampening(), 0.0, "Unpowered anchor provides no suppression")

	var/obj/machinery/kepler/drill_site/D = new
	D.set_machine_stat(NONE)
	D.drilling = TRUE
	var/gain = D.run_cycle(TRUE)
	TEST_ASSERT(gain > 0, "Powered drill produces materials")
	D.disrupt("test_raiders")
	TEST_ASSERT(!D.drilling, "Disrupted drill stops")
	D.repair_online()
	TEST_ASSERT(D.drilling, "Repaired drill resumes")

	var/obj/machinery/kepler/anti_air/AA = new
	AA.set_machine_stat(NONE)
	TEST_ASSERT(AA.intercept_attack("test_sortie"), "Armed AA intercepts attack")
	TEST_ASSERT_EQUAL(AA.intercepts, 1, "Intercept counter incremented")

	var/obj/machinery/kepler/nuclear_silo/N = new
	TEST_ASSERT(!N.launch("test"), "Sazhin standing order blocks launch")
	TEST_ASSERT(N.override_lock("SAZHIN-OVERRIDE", "test"), "Override clears lock")
	TEST_ASSERT(N.launch("test"), "Launch succeeds after override")
	if(SSsociostatic)
		SSsociostatic.total_war_active = old_war
		SSsociostatic.bleach_protocol_active = old_bleach
		SSsociostatic.bleach_end_time = 0
		SSsociostatic.stability = old_stab
		SSsociostatic.reality_anchor_active = old_anchor
		SSsociostatic.recoverable_smuggling_debt = old_debt
		SSsociostatic.recent_events = old_events
		SSsociostatic.last_band = SSsociostatic.get_band()
		SSsociostatic.update_all_displays()
	qdel(A); qdel(D); qdel(AA); qdel(N)

/datum/unit_test/kepler_dealernet_and_director

/datum/unit_test/kepler_dealernet_and_director/Run()
	var/datum/kepler_dealernet/DN = new
	var/datum/kepler_dealernet_listing/L = DN.create_listing("dealer1", "Rifle Crate", 100, 50)
	TEST_ASSERT_EQUAL(L.final_price(), 150, "Dealernet uses base_value + vendor_price anti-laundering floor")
	var/list/fail_buy = DN.buy_listing(L.id, "buyer1", 100)
	TEST_ASSERT(!fail_buy["ok"], "Underpaid purchase rejected")
	var/list/ok_buy = DN.buy_listing(L.id, "buyer1", 200, 50, 50)
	TEST_ASSERT(ok_buy["ok"], "Valid purchase accepted")
	TEST_ASSERT(!DN.can_access_drop(L.id, "thief"), "Drop protected from theft before first retrieval")
	TEST_ASSERT(DN.retrieve_drop(L.id, "buyer1"), "Buyer can retrieve drop")
	TEST_ASSERT(DN.can_access_drop(L.id, "thief"), "Drop lootable after first retrieval")

	TEST_ASSERT(isnull(DN.issue_supply_contract("d", "l", 10, 10, TRUE)), "Secure area contract refused")
	var/datum/kepler_supply_contract/C = DN.issue_supply_contract("d", "l", 10, 10, FALSE)
	var/list/bad_drop = DN.deliver_supply_bundle(C.id, 10, 10, TRUE)
	TEST_ASSERT(!bad_drop["ok"], "Delivery inside secure area refused")
	var/list/good_drop = DN.deliver_supply_bundle(C.id, 10, 10, FALSE)
	TEST_ASSERT(good_drop["ok"], "Valid smuggling dead drop pays out")

	var/datum/kepler_dynamic_director/DD = new
	DD.population_count = 24
	DD.high_stability_streak = 4
	var/list/high_prof = DD.compute_threat_profile(900, 0.8)
	var/list/low_prof = DD.compute_threat_profile(150, 0.0)
	TEST_ASSERT(high_prof["prefer_non_crew"], "High stability favors non-crew antags")
	TEST_ASSERT(high_prof["antag_budget"] > low_prof["antag_budget"], "High stability raises antag budget")
	TEST_ASSERT(low_prof["antag_count"] > high_prof["antag_count"], "Low stability spawns more antags")
	TEST_ASSERT(low_prof["occult_pressure"] > high_prof["occult_pressure"], "Inactive anchor raises occult pressure")
	qdel(DN); qdel(DD)
