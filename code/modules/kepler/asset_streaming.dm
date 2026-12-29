// Shared-core asset streaming adapter for Kepler Station (KSCC13).
//
// Wires core/core/modules/assets/ into Kepler's /datum/core_hooks/kepler, config entries,
// region directory, SSsociostatic ruleset state, area transitions, and client lifecycle.
// Compiled .dmi and .ogg literals stay compiled; never replace them with fcopy_rsc().

SUBSYSTEM_DEF(asset_prefetch)
	name = "Asset Prefetch"
	wait = 0.5 SECONDS
	priority = FIRE_PRIORITY_SERVER_MAINT
	flags = SS_NO_INIT | SS_BACKGROUND

/datum/controller/subsystem/asset_prefetch/fire(resumed = FALSE)
	if(!asset_streamer_instance || !length(asset_streamer_instance.queued_clients))
		return
	asset_streamer_instance.process_queue()

// ---- Core hooks ----

/datum/core_hooks/kepler/asset_cdn_base_url()
	if(!config)
		return null
	var/url = CONFIG_GET(string/asset_cdn_base_url)
	if(!istext(url) || !length(url))
		url = CONFIG_GET(string/asset_stream_cdn_url)
	if(!istext(url) || !length(url))
		return null
	if(lowertext(url) == "off")
		return ""
	return url

/datum/core_hooks/kepler/asset_manifest_path()
	if(!config)
		return null
	var/path = CONFIG_GET(string/asset_manifest_path)
	if(!istext(path) || !length(path))
		path = CONFIG_GET(string/asset_stream_manifest)
	return (istext(path) && length(path)) ? path : null

/datum/core_hooks/kepler/asset_preload_policy()
	if(config)
		var/configured = CONFIG_GET(number/asset_preload_policy)
		if(!isnum(configured) || configured < ASSET_PRELOAD_NONE || configured > ASSET_PRELOAD_ALL)
			configured = CONFIG_GET(number/asset_stream_preload_policy)
		if(isnum(configured) && configured >= ASSET_PRELOAD_NONE && configured <= ASSET_PRELOAD_ALL)
			return configured
	return asset_preload_policy_normalize(PRELOAD_RSC)

/datum/core_hooks/kepler/asset_ui_mode(client/C, group_id)
	if(config)
		var/mode = CONFIG_GET(string/asset_ui_mode)
		if(!istext(mode) || !length(mode))
			mode = CONFIG_GET(string/asset_stream_ui_mode)
		if(istext(mode) && length(mode))
			return mode
	return ASSET_UI_MODE_AUTO

/datum/core_hooks/kepler/asset_client_context(client/C)
	var/list/ctx = list()
	var/region_id = "airstrip-13"
	var/datum/region_directory/RD = region_directory()
	if(RD?.enabled && istext(RD.region) && length(RD.region))
		region_id = RD.region
	ctx[ASSET_CTX_REGION] = region_id

	var/ruleset_id = "outpost"
	if(SSsociostatic)
		if(SSsociostatic.bleach_protocol_active)
			ruleset_id = "bleach"
		else if(SSsociostatic.total_war_active)
			ruleset_id = "total_war"
	ctx[ASSET_CTX_RULESET] = ruleset_id

	if(istype(C) && C.mob)
		var/zone_id = kepler_asset_zone_for_area(get_area(C.mob))
		if(zone_id)
			ctx[ASSET_CTX_ZONE] = zone_id
	return ctx

/datum/core_hooks/kepler/asset_pack_ids_for_context(client/C, list/context)
	return asset_manifest().match_packs(context)

/datum/core_hooks/kepler/asset_files_for_pack(pack_id)
	switch(pack_id)
		if("starter")
			return list(
				'icons/turf/floors.dmi',
				'icons/turf/walls.dmi',
				'icons/mob/human.dmi',
				'icons/hud/screen_midnight.dmi',
				'icons/obj/doors/airlocks/station/public.dmi',
				'sound/ambience/shipambience.ogg',
				'sound/machines/airlock.ogg',
				'sound/effects/footstep/floor1.ogg',
			)
		if("outpost")
			return list(
				'ModularBungalow/project_kepler/kepler_machinery.dmi',
				'icons/turf/snow.dmi',
				'sound/machines/airlockopen.ogg',
				'sound/machines/airlockclose.ogg',
				'sound/machines/alarm.ogg',
			)
		if("orbit")
			return list(
				'icons/turf/space.dmi',
				'icons/turf/shuttle.dmi',
				'sound/ambience/ambiatm1.ogg',
			)
		if("expedition")
			return list(
				'icons/turf/mining.dmi',
				'icons/turf/smoothrocks.dmi',
				'sound/ambience/ambicave.ogg',
			)
		if("combat")
			return list(
				'sound/weapons/beam_sniper.ogg',
				'sound/weapons/batonextend.ogg',
				'sound/weapons/armbomb.ogg',
			)
	return null

// ---- Kepler helpers ----

/// TRUE when opt-in shared-core asset streaming is configured or a manifest is loaded.
/proc/kepler_asset_streaming_active()
	if(asset_manifest_instance?.loaded)
		return TRUE
	if(!config)
		return FALSE
	var/manifest_path = core_hooks().asset_manifest_path()
	if(istext(manifest_path) && length(manifest_path))
		return TRUE
	var/cdn_url = core_hooks().asset_cdn_base_url()
	if(istext(cdn_url) && length(cdn_url))
		return TRUE
	var/policy = CONFIG_GET(number/asset_preload_policy)
	if(!isnum(policy) || policy < ASSET_PRELOAD_NONE || policy > ASSET_PRELOAD_ALL)
		policy = CONFIG_GET(number/asset_stream_preload_policy)
	if(isnum(policy) && policy >= ASSET_PRELOAD_NONE && policy <= ASSET_PRELOAD_ALL)
		return TRUE
	return FALSE

/// Maps a Kepler area instance or typepath to a coarse asset-streaming zone id.
/proc/kepler_asset_zone_for_area(area/A)
	if(!A)
		return null
	var/path_text = ispath(A) ? "[A]" : "[A.type]"
	if(findtext(path_text, "/area/shuttle"))
		return "shuttle"
	if(findtext(path_text, "/area/centcom"))
		return "orbit"
	if(findtext(path_text, "/area/space"))
		return "space"
	if(findtext(path_text, "/area/ruin") || findtext(path_text, "/area/lavaland") || findtext(path_text, "/area/mine") || findtext(path_text, "/area/awaymission"))
		return "expedition"
	return "outpost"

/// Reloads the configured asset manifest on config load when ASSET_MANIFEST_PATH is set.
/proc/kepler_asset_reload_manifest()
	if(!config)
		return FALSE
	var/path = core_hooks().asset_manifest_path()
	if(!istext(path) || !length(path))
		return FALSE
	var/datum/asset_manifest/M = asset_manifest()
	M.reset()
	return M.load_file(path)

/// Synchronizes client.preload_rsc and predictive prefetches for C when streaming is active.
/proc/kepler_asset_sync_client(client/C, list/extra_context = null)
	if(!istype(C) || !kepler_asset_streaming_active())
		return null
	return asset_streamer().sync_client(C, extra_context)

/// Notifies the asset streamer when a player-controlled mob enters a different zone.
/proc/kepler_asset_on_area_change(mob/M, area/A)
	if(!istype(M) || !M.client || !A || !kepler_asset_streaming_active())
		return null
	var/zone_id = kepler_asset_zone_for_area(A)
	if(!zone_id)
		return null
	var/datum/asset_client_state/S = asset_streamer().state_for(M.client, FALSE)
	if(S && islist(S.context) && S.context[ASSET_CTX_ZONE] == zone_id)
		return null
	return asset_streamer().on_zone_change(M.client, zone_id)

/// Cleans up per-client streaming and UI browse_rsc state on disconnect.
/proc/kepler_asset_on_disconnect(client/C)
	if(!C)
		return
	if(asset_streamer_instance)
		asset_streamer_instance.clear_client(C)
	else if(asset_ui_instance)
		asset_ui_instance.clear_client(C)

/// Returns operator telemetry for asset streaming and UI offload without eagerly allocating singletons.
/proc/kepler_asset_telemetry()
	var/list/stream_stats = asset_streamer_instance ? asset_streamer_instance.stats() : list(
		"clients" = 0,
		"queued_clients" = 0,
		"pending" = 0,
		"total_sent" = 0,
		"total_dedup_skipped" = 0,
		"total_dropped" = 0,
		"total_preload_switches" = 0,
	)
	var/list/ui_stats = list(
		"browse_sent_count" = asset_ui_instance ? asset_ui_instance.browse_sent_count : 0,
		"browse_dedup_count" = asset_ui_instance ? asset_ui_instance.browse_dedup_count : 0,
		"webroot_resolved_count" = asset_ui_instance ? asset_ui_instance.webroot_resolved_count : 0,
		"default_mode" = asset_ui_instance ? asset_ui_instance.default_mode : ASSET_UI_MODE_AUTO,
	)
	return list(
		"active" = kepler_asset_streaming_active(),
		"manifest_loaded" = asset_manifest_instance ? (asset_manifest_instance.loaded ? TRUE : FALSE) : FALSE,
		"streamer" = stream_stats,
		"ui" = ui_stats,
	)
