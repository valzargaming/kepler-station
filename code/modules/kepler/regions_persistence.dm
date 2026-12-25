// Multi-region (Orbital Battlecruiser <-> Airstrip 13) & opt-in persistence wiring
// built on civ13-core/core/modules/regions/region_directory.dm.

/datum/region_directory/kepler
	var/config_path = "config/regions.json"
	var/unloaded_store_url = null
	var/unloaded_store_token_env = "KEPLER_UNLOADED_STORE_TOKEN"

/datum/region_directory/kepler/proc/load_regions_file()
	if(!fexists(config_path))
		return FALSE
	var/raw = file2text(config_path)
	if(!istext(raw) || !length(raw))
		return FALSE
	var/list/data
	try
		data = json_decode(raw)
	catch
		core_hooks().log_core("kepler regions: invalid JSON in [config_path]")
		return FALSE
	if(!islist(data) || !data["enabled"])
		return FALSE
	return TRUE

/datum/region_directory/kepler/proc/configure_unloaded_store(url, token)
	if(!istext(url) || !length(url))
		return FALSE
	// Require strict literal IPv4 loopback for unloaded_store HTTP transport.
	if(!findtext(url, "http://127.0.0.1:", 1, 18))
		core_hooks().log_core("kepler unloaded_store: refused non-loopback URL")
		return FALSE
	if(!istext(token) || length(token) < 32)
		core_hooks().log_core("kepler unloaded_store: token must be at least 32 chars")
		return FALSE
	unloaded_store_url = url
	return TRUE
