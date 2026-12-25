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
