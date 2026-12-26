// Shared-core 2.5D / arbitrary-angle view adapter for Kepler Station (KSCC13).
//
// Wires core/core/modules/free_view/ into Kepler's /tg/station plane masters,
// /datum/view_data viewport wrapper, /turf/closed/wall geometry, dynamic lighting
// corners, multi-z helpers, and non-limb creature depth ordering.

/// Plane master for 2.5D raised walls, furniture, and upright pictures.
/// Sits above world/lighting/atmos planes (<= 21) and below fullscreen/HUD (>= 31).
/atom/movable/screen/plane_master/free_view_tilt
	name = "free view tilt plane master"
	plane = FREE_VIEW_TILT_PLANE
	appearance_flags = PLANE_MASTER
	blend_mode = BLEND_OVERLAY

// ---- Core hooks ----

/datum/core_hooks/kepler/free_view_tiles_icon()
	return 'core/core/icons/free_view_tiles.dmi'

/datum/core_hooks/kepler/free_view_clients()
	return GLOB.clients

/datum/core_hooks/kepler/free_view_game_plane()
	return GAME_PLANE

/datum/core_hooks/kepler/free_view_hud_plane()
	return HUD_PLANE

/datum/core_hooks/kepler/free_view_tilt_plane()
	return FREE_VIEW_TILT_PLANE

/datum/core_hooks/kepler/free_view_chat_plane()
	return null

/datum/core_hooks/kepler/free_view_new_view(client/C)
	return new /datum/free_view/kepler(C)

/datum/core_hooks/kepler/map_turn_on_zoom_released(client/C)
	if(C?.view_size)
		C.view_size.safeApplyFormat()

/datum/core_hooks/kepler/creature_depth_turned(client/C)
	return C && (C.dir != NORTH || C.free_view_turned())

/datum/core_hooks/kepler/creature_depth_top(client/C)
	return C ? (C.free_view ? map_turn_angle2dir(C.free_view.quarter) : C.dir) : NORTH

/datum/core_hooks/kepler/creature_depth_resolve_mob(client/C, mob/M, d, list/blanked)
	if(blanked && blanked[M] && !C.free_view?.creature_leaves(M))
		return null
	if(C.free_view)
		return C.free_view.creature_picture(M)
	return M.creature_depth_image(d)

/datum/core_hooks/kepler/creature_depth_on_retarget(client/C, mob/M, image/I)
	if(C.free_view && C.free_view.creatures[M] == I)
		C.free_view.aim_person(M, I)
		return TRUE
	return FALSE

/datum/core_hooks/kepler/creature_depth_on_refresh_done(client/C, list/want)
	var/datum/free_view/kepler/V = C?.free_view
	if(istype(V))
		V.prune_creatures(want)

// ---- TG plane-master map turner ----

/datum/map_turn/free_view/kepler

/datum/map_turn/free_view/kepler/map_control_id()
	return "mapwindow.map"

/datum/map_turn/free_view/kepler/turned_planes()
	return list(
		PLANE_SPACE,
		PLANE_SPACE_PARALLAX,
		OPENSPACE_PLANE,
		OPENSPACE_BACKDROP_PLANE,
		FLOOR_PLANE,
		GAME_PLANE,
		BLACKNESS_PLANE,
		LIGHTING_PLANE,
		O_LIGHTING_VISUAL_PLANE,
		ABOVE_LIGHTING_PLANE,
		BYOND_LIGHTING_PLANE,
		CAMERA_STATIC_PLANE,
		ATMOS_GROUP_PLANE,
		FREE_VIEW_TILT_PLANE,
	)

/datum/map_turn/free_view/kepler/existing_plane_master(mob/M, plane_num)
	return M?.hud_used?.plane_masters["[plane_num]"]

/datum/map_turn/free_view/kepler/configure_own_plane(atom/movable/map_turn_plane/P, plane_num)
	if(plane_num == BLACKNESS_PLANE)
		P.blend_mode = BLEND_MULTIPLY
		P.mouse_opacity = MOUSE_OPACITY_TRANSPARENT
		P.appearance_flags = PLANE_MASTER | NO_CLIENT_COLOR | PIXEL_SCALE

/datum/map_turn/free_view/kepler/shown_view_string()
	if(!owner)
		return null
	if(owner.view_shown)
		return owner.view_shown
	return owner.view_size ? owner.view_size.getView() : owner.view

/datum/map_turn/free_view/kepler/apply_view_string(view_str, is_grown = FALSE)
	if(!owner)
		return
	if(is_grown)
		owner.view = view_str
		owner.apply_clickcatcher()
		owner.mob?.reload_fullscreen()
		return
	if(owner.view_size)
		owner.view_size.apply()
	else
		owner.change_view(view_str)

// ---- Kepler 2.5D view adapter ----

/datum/free_view/kepler

/datum/free_view/kepler/fv_make_turner()
	if(!turner && owner)
		turner = new /datum/map_turn/free_view/kepler(owner)
	if(owner && turner)
		owner.map_turn = turner
	return turner

/datum/free_view/kepler/fv_on_cross(next)
	if(owner)
		var/d = map_turn_angle2dir(next)
		if(owner.dir != d)
			owner.dir = d

/datum/free_view/kepler/fv_on_leg_drawn()
	if(owner)
		var/d = map_turn_angle2dir(quarter)
		if(owner.dir != d)
			owner.dir = d

/datum/free_view/kepler/fv_on_destroy(client/C)
	if(C && C.dir != NORTH)
		C.dir = NORTH

/// Prunes mobs no longer in creature_depth's want map without aliasing creatures to creature_depth_shown.
/datum/free_view/kepler/proc/prune_creatures(list/want)
	if(!creatures)
		return
	for(var/mob/M in creatures)
		if(!want || !want[M])
			creatures -= M

/datum/free_view/kepler/fv_is_inside_area(area/A)
	return istype(A) && !A.outdoors && !istype(A, /area/space)

/datum/free_view/kepler/fv_is_wall_turf(turf/T)
	return istype(T, /turf/closed)

/datum/free_view/kepler/fv_is_floor_turf(turf/T)
	return istype(T, /turf/open) && !isopenspaceturf(T) && !isspaceturf(T)

/datum/free_view/kepler/fv_turf_shows(turf/T)
	return istype(T, /turf/closed)

/datum/free_view/kepler/fv_is_opening(atom/A)
	return (istype(A, /obj/machinery/door) && A.density) || istype(A, /obj/structure/window)

/datum/free_view/kepler/fv_is_door_atom(atom/A)
	return istype(A, /obj/machinery/door)

/datum/free_view/kepler/fv_is_window_frame(atom/A)
	return istype(A, /obj/structure/window)

/datum/free_view/kepler/fv_door_closed_state(atom/A)
	return initial(A.icon_state)

/datum/free_view/kepler/fv_is_item(atom/A)
	return isitem(A)

/datum/free_view/kepler/fv_atom_stands(atom/A)
	if(ismob(A))
		return TRUE
	if(!isobj(A))
		return FALSE
	if(isitem(A) || istype(A, /obj/effect/decal))
		return FALSE
	var/atom/movable/AM = A
	if(AM.layer <= LOW_OBJ_LAYER || AM.bound_width > 32 || AM.bound_height > 32)
		return FALSE
	return TRUE

/datum/free_view/kepler/fv_tile_parts(turf/T)
	var/list/walls = list()
	var/list/openings = list()
	var/list/floors = list()
	var/atom/ground = T
	if(istype(T, /turf/closed))
		walls["0"] = T
	for(var/atom/movable/A in T)
		if(A.loc != T)
			continue
		if((istype(A, /obj/machinery/door) && A.density) || istype(A, /obj/structure/window))
			openings["0"] = A
	if(openings["0"] && !walls["0"])
		walls["0"] = fv_wall_beside(T, 0)
	return list(walls, openings, floors, 0, null, ground)

/datum/free_view/kepler/fv_tile_light(turf/T)
	if(!T || !T.lighting_object)
		return "#ffffff"
	var/r = 0
	var/g = 0
	var/b = 0
	if(T.corners)
		for(var/datum/lighting_corner/L as anything in T.corners)
			if(!L)
				continue
			r += L.lum_r
			g += L.lum_g
			b += L.lum_b
	var/dyn = T.dynamic_lumcount
	r = clamp(r * 0.25 + dyn, 0, 1)
	g = clamp(g * 0.25 + dyn, 0, 1)
	b = clamp(b * 0.25 + dyn, 0, 1)
	return rgb(round(r * 255), round(g * 255), round(b * 255))

/datum/free_view/kepler/fv_tile_has_lighting(turf/T)
	return !!(T && T.lighting_object)

/datum/free_view/kepler/fv_solid_shape(atom/A)
	if(istype(A, /obj/structure/table))
		return TILT_SHAPE_TABLE
	if(istype(A, /obj/structure/chair))
		return TILT_SHAPE_CHAIR
	if(istype(A, /obj/structure/bed) || istype(A, /obj/structure/closet))
		return TILT_SHAPE_BOX
	if(istype(A, /obj/machinery/door))
		return TILT_SHAPE_DOOR
	if(istype(A, /obj/structure/stairs) || istype(A, /obj/structure/ladder))
		return TILT_SHAPE_CLIMB
	return 0

/datum/free_view/kepler/fv_solid_is_table(atom/A)
	return istype(A, /obj/structure/table)

/datum/free_view/kepler/fv_tilt_climb(atom/A)
	if(istype(A, /obj/structure/stairs))
		return tilt_flight(A, CLIMB_STEPS)
	if(istype(A, /obj/structure/ladder))
		return list(CLIMB_LADDER, 0, TILT_STOREY, tilt_way(A.dir), TRUE)
	return null

/datum/free_view/kepler/fv_climb_leads_up(atom/A, turf/beyond)
	var/turf/above = get_step_multiz(A, UP)
	if(above && isopenspaceturf(above))
		return TRUE
	if(beyond && isopenspaceturf(beyond))
		return TRUE
	return FALSE

// ---- Subsystem, cleanup, and player verbs ----

/// Advances active 2.5D straight-plane views and per-screen creature depth ordering.
SUBSYSTEM_DEF(free_view)
	name = "Free View"
	wait = 1
	flags = SS_NO_INIT | SS_TICKER
	priority = FIRE_PRIORITY_VIS
	runlevels = RUNLEVEL_LOBBY | RUNLEVEL_SETUP | RUNLEVEL_GAME | RUNLEVEL_POSTGAME

/datum/controller/subsystem/free_view/fire(resumed)
	if(free_view_straights)
		free_view_straight_tick()
	creature_depth_update()

/// Releases any active free_view, film camera, map turner, and creature depth images on client teardown.
/client/proc/free_view_cleanup()
	QDEL_NULL(film_camera)
	QDEL_NULL(free_view)
	QDEL_NULL(map_turn_made)
	creature_depth_clear()

/client/verb/toggle_tilted_view()
	set name = "Toggle 2.5D Tilted View"
	set category = "OOC"
	free_view_tilt(view_squash == 1)

/client/verb/turn_view_left()
	set name = "Turn View Left"
	set category = "OOC"
	var/datum/free_view/V = free_view_get()
	if(V)
		V.turn_by(-45)

/client/verb/turn_view_right()
	set name = "Turn View Right"
	set category = "OOC"
	var/datum/free_view/V = free_view_get()
	if(V)
		V.turn_by(45)

/client/verb/square_view()
	set name = "Reset View North"
	set category = "OOC"
	free_view_square()
