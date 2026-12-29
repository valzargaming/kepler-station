// civ13-core hooks implementation for Kepler Station (KSCC13).
// Do not edit core/ in place; extend core hooks upstream in valzargaming/civ13-core first.

/datum/core_hooks/kepler

/datum/core_hooks/kepler/world_id()
	return "kepler"

/datum/core_hooks/kepler/log_core(message)
	log_world("[message]")

/datum/core_hooks/kepler/caught_error(exception/E, where)
	if(istype(E))
		log_core("[where] failed: [E.name] ([E.file]:[E.line])[E.desc ? "\n[E.desc]" : ""]")
	else
		log_core("[where] failed: [E]")

/datum/core_hooks/kepler/qdel_destroy(datum/D, force)
	return D.Destroy(force)

/datum/core_hooks/kepler/qdel_finish(datum/D, hint)
	return ..()

/datum/core_hooks/kepler/tell(target, message)
	to_chat(target, message)

/datum/core_hooks/kepler/alert_staff(message)
	message_admins("[html_encode(message)]")
	log_core(message)

/datum/core_hooks/kepler/save_in_progress()
	return FALSE

/datum/core_hooks/kepler/load_in_progress()
	return !(Master && Master.current_runlevel && Master.current_runlevel != RUNLEVEL_INIT)

/datum/core_hooks/kepler/http_get(url, list/headers)
	return http_request("GET", url, "", headers)

/datum/core_hooks/kepler/http_post(url, body, list/headers)
	return http_request("POST", url, body, headers)

/datum/core_hooks/kepler/http_request(method, url, body = "", list/headers = null)
	return core_http_client().request(method, url, body, headers)

// ---- Volumetric rolling mist / fog (core/modules/env_sim/fog_view.dm) ----

/datum/core_hooks/kepler/fog_view_icon()
	return 'core/core/icons/weather_fog.dmi'

/datum/core_hooks/kepler/fog_view_plane()
	return FULLSCREEN_PLANE

/datum/core_hooks/kepler/fog_view_density_at(mob/M)
	if(!isliving(M))
		return 0
	var/turf/T = get_turf(M)
	if(!T)
		return 0
	var/area/A = get_area(T)
	if(!A)
		return 0
	if(SSweather)
		var/datum/weather/W = SSweather.get_weather(T.z, A)
		if(W && (W.stage == MAIN_STAGE || W.stage == STARTUP_STAGE))
			return W.stage == MAIN_STAGE ? 0.85 : 0.45
	return 0

/datum/core_hooks/kepler/fog_view_tint(mob/M)
	return "#6c748c"

/datum/core_hooks/kepler/fog_view_light_beam(mob/M)
	if(!isliving(M) || !M.light_range)
		return null
	return list(
		"dir" = M.dir,
		"power" = clamp(M.light_range / 5, 0.5, 1.3),
		"range" = clamp(M.light_range + 1, 3, 10),
		"color" = M.light_color || "#dff6f0",
		"directional" = FALSE,
	)
