/// Shared-core 2.5D free_view adapter contract for Kepler Station (KSCC13):
/// verifies core_hooks plane/icon/client bindings, plane master, map_turn,
/// non-limb creature_depth fallback, /turf/closed/wall tile_parts, lighting,
/// solid furniture classification, climb flights, SSfree_view tick, and clean teardown.
/datum/unit_test/kepler_free_view

/datum/unit_test/kepler_free_view/Run()
	var/datum/core_hooks/H = core_hooks()
	TEST_ASSERT(istype(H, /datum/core_hooks/kepler), "core_hooks() uses Kepler subtype")
	TEST_ASSERT_EQUAL(H.free_view_tiles_icon(), 'core/core/icons/free_view_tiles.dmi', "free_view_tiles_icon points at core submodule icon")
	TEST_ASSERT_EQUAL(H.free_view_game_plane(), GAME_PLANE, "free_view_game_plane matches TG GAME_PLANE")
	TEST_ASSERT_EQUAL(H.free_view_hud_plane(), HUD_PLANE, "free_view_hud_plane matches TG HUD_PLANE")
	TEST_ASSERT_EQUAL(H.free_view_tilt_plane(), FREE_VIEW_TILT_PLANE, "free_view_tilt_plane matches FREE_VIEW_TILT_PLANE")
	TEST_ASSERT(isnull(H.free_view_chat_plane()), "free_view_chat_plane stays null on non-turned RUNECHAT_PLANE")
	TEST_ASSERT_EQUAL(H.free_view_clients(), GLOB.clients, "free_view_clients returns GLOB.clients")

	var/atom/movable/screen/plane_master/free_view_tilt/PM = new
	TEST_ASSERT_EQUAL(PM.plane, FREE_VIEW_TILT_PLANE, "tilt plane master uses FREE_VIEW_TILT_PLANE")
	qdel(PM)

	var/datum/map_turn/free_view/kepler/MT = new(null)
	TEST_ASSERT_EQUAL(MT.map_control_id(), "mapwindow.map", "map_control_id targets TG mapwindow.map")
	var/list/planes = MT.turned_planes()
	TEST_ASSERT(GAME_PLANE in planes, "turned_planes includes GAME_PLANE")
	TEST_ASSERT(FLOOR_PLANE in planes, "turned_planes includes FLOOR_PLANE")
	TEST_ASSERT(LIGHTING_PLANE in planes, "turned_planes includes LIGHTING_PLANE")
	TEST_ASSERT(FREE_VIEW_TILT_PLANE in planes, "turned_planes includes FREE_VIEW_TILT_PLANE")
	TEST_ASSERT_EQUAL(map_turn_fold(270), -90, "map_turn_fold folds 270 to -90")
	TEST_ASSERT_EQUAL(map_turn_quarter(46), 90, "map_turn_quarter snaps 46 to 90")
	qdel(MT)

	var/datum/free_view/kepler/V = H.free_view_new_view(null)
	TEST_ASSERT(istype(V), "free_view_new_view constructs /datum/free_view/kepler")
	TEST_ASSERT_EQUAL(V.tilt_plane, FREE_VIEW_TILT_PLANE, "free_view caches FREE_VIEW_TILT_PLANE")
	TEST_ASSERT_EQUAL(V.fv_tiles_ic, 'core/core/icons/free_view_tiles.dmi', "free_view caches core tiles icon")

	var/turf/T = run_loc_floor_bottom_left
	TEST_ASSERT(isturf(T), "test turf available")
	var/list/parts = V.fv_tile_parts(T)
	TEST_ASSERT_EQUAL(length(parts), 6, "fv_tile_parts returns 6-element tuple")
	TEST_ASSERT(istext(V.fv_tile_light(T)), "fv_tile_light returns hex color text")

	// Closed vs open door in fv_is_opening and fv_tile_parts
	var/turf/T_east = get_step(T, EAST)
	TEST_ASSERT(isturf(T_east), "adjacent east turf available")
	var/obj/machinery/door/airlock/dr = allocate(/obj/machinery/door/airlock, T_east)
	dr.density = TRUE
	TEST_ASSERT(V.fv_is_opening(dr), "closed airlock is an opening")
	var/list/door_closed_parts = V.fv_tile_parts(T_east)
	TEST_ASSERT_EQUAL(door_closed_parts[2]["0"], dr, "closed airlock populates openings[0]")
	dr.density = FALSE
	TEST_ASSERT(!V.fv_is_opening(dr), "open airlock is not a closed opening")
	var/list/door_open_parts = V.fv_tile_parts(T_east)
	TEST_ASSERT(isnull(door_open_parts[2]["0"]), "open airlock is excluded from openings[0] so ajar lintels render")
	dr.density = TRUE

	// Solid furniture classification and 3D piece building
	var/obj/structure/table/tbl = allocate(/obj/structure/table, T)
	var/obj/structure/chair/chr = allocate(/obj/structure/chair, T)
	var/obj/structure/closet/cls = allocate(/obj/structure/closet, T)
	var/obj/structure/stairs/str = allocate(/obj/structure/stairs, T)
	var/obj/structure/ladder/lad = allocate(/obj/structure/ladder, T)
	TEST_ASSERT_EQUAL(V.fv_solid_shape(tbl), TILT_SHAPE_TABLE, "table classifies as TILT_SHAPE_TABLE")
	TEST_ASSERT_EQUAL(V.fv_solid_shape(chr), TILT_SHAPE_CHAIR, "chair classifies as TILT_SHAPE_CHAIR")
	TEST_ASSERT_EQUAL(V.fv_solid_shape(cls), TILT_SHAPE_BOX, "closet classifies as TILT_SHAPE_BOX")
	TEST_ASSERT_EQUAL(V.fv_solid_shape(dr), TILT_SHAPE_DOOR, "airlock classifies as TILT_SHAPE_DOOR")
	TEST_ASSERT_EQUAL(V.fv_solid_shape(str), TILT_SHAPE_CLIMB, "stairs classify as TILT_SHAPE_CLIMB")
	TEST_ASSERT_EQUAL(V.fv_solid_shape(lad), TILT_SHAPE_CLIMB, "ladder classifies as TILT_SHAPE_CLIMB")
	var/list/tbl_pieces = V.solid_pieces(tbl, TILT_SHAPE_TABLE, SOUTH)
	TEST_ASSERT(length(tbl_pieces) > 0, "solid_pieces builds 3D table geometry")
	var/list/lad_climb = V.fv_tilt_climb(lad)
	TEST_ASSERT(islist(lad_climb) && lad_climb[CLIMB_KIND] == CLIMB_LADDER, "fv_tilt_climb returns CLIMB_LADDER for ladder")

	// Non-limb creature depth fallback, non-aliasing creature pruning, and subsystem tick sanity
	var/mob/living/carbon/human/M = allocate(/mob/living/carbon/human, T)
	var/mob/living/carbon/human/M2 = allocate(/mob/living/carbon/human, T_east)
	var/image/img1 = image(null, M)
	var/image/img2 = image(null, M2)
	V.creatures[M] = img1
	V.creatures[M2] = img2
	var/list/want = list()
	want[M] = img1
	V.prune_creatures(want)
	TEST_ASSERT(V.creatures != want, "prune_creatures does not alias creatures to want/creature_depth_shown")
	TEST_ASSERT_EQUAL(V.creatures[M], img1, "prune_creatures keeps tracked mob in want")
	TEST_ASSERT(isnull(V.creatures[M2]), "prune_creatures drops mob absent from want")
	TEST_ASSERT(!H.creature_depth_has_limbs(M), "Kepler operates without limbs module (non-limb fallback)")
	TEST_ASSERT(!V.fv_can_direct(M), "fv_can_direct returns FALSE without limbs")
	TEST_ASSERT(V.fv_atom_stands(M), "human mobs stand upright in 2.5D")
	var/depth_n = creature_depth_layer(M, NORTH)
	TEST_ASSERT(isnum(depth_n), "creature_depth_layer computes numeric depth layer")
	TEST_ASSERT(istype(SSfree_view), "SSfree_view subsystem exists")
	SSfree_view.fire()

	qdel(V)
	TEST_ASSERT(QDELETED(V), "free_view tears down cleanly via qdel")
