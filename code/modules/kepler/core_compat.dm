// Minimal compatibility bridge allowing selective civ13-core modules to compile
// inside Kepler Station before full core_base.dme / core.dme convergence (M5).

#ifndef PROC_REF
#define PROC_REF(X) (nameof(.proc/##X))
#endif

/// Temporary flat-level same_storey() shim for core modules (e.g. discord_voice.dm)
/// until Kepler adopts core/core/datums/places.dm.
/proc/same_storey(atom/a, atom/b)
	var/turf/ta = get_turf(a)
	var/turf/tb = get_turf(b)
	return ta && tb && ta.z == tb.z

/// Fail-safe lazy_ref shims allowing core/core/datums/repository.dm and
/// core/core/modules/chat/chat_translate.dm to compile before full core_base.dme
/// adoption of lazy_ref.dm (blocked on storey_of, COMSIG_QDELETED, and upstream typo).
/proc/persistent_id_of(atom/movable/A)
	return null

/proc/lazy_ref_live_object(id)
	return null

/proc/lazy_ref_unloaded_store()
	var/static/datum/unloaded_store/instance
	if(!instance)
		instance = new
	return instance

/// Default unloaded-store existence check for /datum/repository/atoms/exists().
/datum/unloaded_store/proc/has(store_key)
	return FALSE
