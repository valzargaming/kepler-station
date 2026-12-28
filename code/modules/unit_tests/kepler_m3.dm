// Unit tests for KSCC13 M3 vertical slice (Sociostatic Stability, factions/roles, core API).

/datum/unit_test/kepler_sociostatic

/datum/unit_test/kepler_sociostatic/Run()
	// Operate on the live SSsociostatic singleton (never new/qdel a subsystem global).
	var/datum/controller/subsystem/sociostatic/S = SSsociostatic
	TEST_ASSERT(istype(S), "SSsociostatic initialized")
	var/old_stab = S.stability
	var/old_band = S.last_band
	var/old_delta = S.last_delta
	var/old_debt = S.recoverable_smuggling_debt
	var/old_war = S.total_war_active
	var/old_bleach = S.bleach_protocol_active
	var/old_bleach_end = S.bleach_end_time
	var/old_anchor = S.reality_anchor_active
	var/list/old_events = S.recent_events.Copy()

	S.total_war_active = FALSE
	S.bleach_protocol_active = FALSE
	S.bleach_end_time = 0
	S.recoverable_smuggling_debt = 0
	S.stability = KEPLER_STABILITY_DEFAULT
	S.last_band = S.get_band()

	TEST_ASSERT_EQUAL(S.get_band(), KEPLER_BAND_CONTESTED, "Default 700 should be CONTESTED")
	TEST_ASSERT(S.outpost_spawns_allowed(), "Spawns open at 700")
	TEST_ASSERT_EQUAL(S.economy_multiplier(), 1.0, "Normal economy multiplier at 700")

	S.adjust_stability(150, "Test high")
	TEST_ASSERT_EQUAL(S.get_band(), KEPLER_BAND_HIGH, "850 should be ABSOLUTE CONTROL")

	S.adjust_stability(-450, "Test strained")
	TEST_ASSERT_EQUAL(S.get_band(), KEPLER_BAND_STRAINED, "400 should be STRAINED")

	S.adjust_stability(-200, "Test low")
	TEST_ASSERT_EQUAL(S.get_band(), KEPLER_BAND_LOW, "200 should be CRITICAL INSTABILITY")
	TEST_ASSERT(!S.outpost_spawns_allowed(), "Outpost spawns locked in low stability")
	TEST_ASSERT_EQUAL(S.economy_multiplier(), KEPLER_LOW_ECONOMY_MULT, "+200% economy boost in low stability")
	TEST_ASSERT_EQUAL(S.equipment_price_multiplier(), KEPLER_LOW_PRICE_MULT, "Cheaper gear in low stability")
	TEST_ASSERT(S.needs_reinforcement_wave(1, 10), "Reinforcement wave triggers below 20% active mil")
	TEST_ASSERT(!S.needs_reinforcement_wave(5, 10), "No reinforcement wave at 50% active mil")

	// Total War floor keeps stability above low
	S.declare_total_war(TRUE)
	TEST_ASSERT(S.stability >= KEPLER_STABILITY_TOTAL_WAR_FLOOR, "Total War raises stability to floor")
	S.adjust_stability(-500, "Under Total War")
	TEST_ASSERT_EQUAL(S.stability, KEPLER_STABILITY_TOTAL_WAR_FLOOR, "Total War prevents dropping into low")
	S.declare_total_war(FALSE)

	// Recoverable smuggling debt
	S.adjust_stability(-40, "Smuggle", KEPLER_LEDGER_ADMIN, TRUE)
	TEST_ASSERT(S.recoverable_smuggling_debt > 0, "Recoverable debt tracked")

	// Nuclear strike triggers Bleach Protocol
	S.trigger_nuclear_strike("test")
	TEST_ASSERT_EQUAL(S.stability, 0, "Nuclear strike drops stability to 0")
	TEST_ASSERT(S.bleach_protocol_active, "Bleach Protocol activates at 0")

	// Non-Romulus deaths raise stability up to half threshold (500)
	for(var/i in 1 to 12)
		S.record_non_romulus_death("test_[i]")
	TEST_ASSERT_EQUAL(S.stability, KEPLER_STABILITY_HALF, "Bleach recovery caps at 500")
	TEST_ASSERT(!S.bleach_protocol_active, "Bleach Protocol clears at half threshold")

	// Nuclear launch sets instant max stability and Total War
	S.trigger_nuclear_launch("test_commander")
	TEST_ASSERT_EQUAL(S.stability, KEPLER_STABILITY_MAX, "Nuclear launch sets stability to 1000")
	TEST_ASSERT(S.total_war_active, "Nuclear launch engages Total War")

	// Restore live SSsociostatic state cleanly
	S.stability = old_stab
	S.last_band = old_band
	S.last_delta = old_delta
	S.recoverable_smuggling_debt = old_debt
	S.total_war_active = old_war
	S.bleach_protocol_active = old_bleach
	S.bleach_end_time = old_bleach_end
	S.reality_anchor_active = old_anchor
	S.recent_events = old_events
	S.update_all_displays()

/datum/unit_test/kepler_factions

/datum/unit_test/kepler_factions/Run()
	var/list/facs = kepler_factions()
	TEST_ASSERT_EQUAL(facs.len, 5, "Must define exactly 5 KSCC13 factions")
	TEST_ASSERT(KEPLER_FACTION_ROMULUS in facs, "Romulus faction present")
	TEST_ASSERT(KEPLER_FACTION_MAINFRAME_MIL in facs, "OMMF faction present")
	TEST_ASSERT(KEPLER_FACTION_BUNKER_CREW in facs, "Bunker Crew faction present")
	TEST_ASSERT(KEPLER_FACTION_SOLARIAN in facs, "Solarian faction present")
	TEST_ASSERT(KEPLER_FACTION_OUTSIDERS in facs, "Outsiders faction present")

	var/list/roles = kepler_roles()
	TEST_ASSERT(roles.len >= 18, "Must define all 18+ KSCC13 roles (got [roles.len])")
	var/datum/kepler_role/dealer = roles["dealer"]
	TEST_ASSERT(dealer && !dealer.solarian_protected, "Dealers are not Solarian-protected")
	var/datum/kepler_role/co = roles["commanding_officer"]
	TEST_ASSERT(co && co.restricted && co.whitelist_tag == "kepler_co", "CO must be restricted & whitelisted")

	var/datum/kepler_faction/ommf = facs[KEPLER_FACTION_MAINFRAME_MIL]
	TEST_ASSERT(TRAIT_KEPLER_CALLOUS in ommf.role_quirk_traits, "OMMF has Callous role quirk")

/datum/unit_test/kepler_core_api

/datum/unit_test/kepler_core_api/Run()
	TEST_ASSERT(istype(core_hooks(), /datum/core_hooks/kepler), "Kepler core hooks installed")
	TEST_ASSERT(istype(host_lifecycle(), /datum/host_lifecycle/kepler), "Kepler host lifecycle installed")
	var/list/lc_snap = host_lifecycle().snapshot()
	TEST_ASSERT_EQUAL(lc_snap["persistence_mode"], FALSE, "Kepler host lifecycle reports unsaved persistence_mode")
	var/datum/region_directory/kepler/RD = new
	var/list/rd_cfg = list(
		"group" = "kepler-station",
		"region" = "station",
		"regions" = list(list(
			"id" = "station",
			"name" = "Kepler Station",
			"kind" = "KEPLER_STATION",
			"address" = "127.0.0.1:1925",
		)),
	)
	TEST_ASSERT(RD.configure(rd_cfg), "Kepler region_directory configures from shard_region shape")
	TEST_ASSERT(RD.enabled, "Kepler region_directory enabled after configure")
	TEST_ASSERT_EQUAL(RD.group, "kepler-station", "Kepler region_directory group")
	TEST_ASSERT_EQUAL(RD.region, "station", "Kepler region_directory region")
	var/datum/agent_api/kepler/API = agent_api()
	TEST_ASSERT(istype(API, /datum/agent_api/kepler), "Kepler agent API installed")
	var/list/scopes = API.scopes()
	TEST_ASSERT("discord_watch" in scopes, "discord_watch scope registered")
	TEST_ASSERT("discord_play" in scopes, "discord_play scope registered")
	var/list/actions = API.actions()
	TEST_ASSERT("discord_watch" in actions, "discord_watch action registered")
	TEST_ASSERT("discord_play" in actions, "discord_play action registered")

/datum/unit_test/kepler_projectile_nullspace

/datum/unit_test/kepler_projectile_nullspace/Run()
	var/obj/projectile/bullet/pellet/shotgun_buckshot/P = new(null)
	P.fire()
	TEST_ASSERT(QDELETED(P), "Nullspace projectile fire() qdels safely without runtime")
	var/turf/T = locate(1, 1, 1)
	var/mob/living/carbon/human/shooter = allocate(/mob/living/carbon/human, T)
	var/obj/item/ammo_casing/shotgun/buckshot/shell = allocate(/obj/item/ammo_casing/shotgun/buckshot, T)
	var/obj/effect/dummy_target = new(null)
	var/result = shell.throw_proj(dummy_target, T, shooter, null, 0)
	TEST_ASSERT_EQUAL(result, FALSE, "throw_proj returns FALSE for nullspaced target")
	qdel(dummy_target)
