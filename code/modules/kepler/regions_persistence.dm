// Multi-region (Orbital Battlecruiser <-> Airstrip 13) & opt-in persistence wiring
// built on civ13-core/core/modules/regions/region_directory.dm.

/datum/region_directory/kepler
	var/config_path = "config/regions.json"
	var/shard_config_path = "config/shard_region.json"
	var/unloaded_store_url = null
	var/unloaded_store_token_env = "KEPLER_UNLOADED_STORE_TOKEN"

/datum/region_directory/kepler/describe_game(list/answer)
	answer["map"] = SSmapping?.config?.map_name || "Loading..."

/datum/region_directory/kepler/proc/load_regions_file()
	if(fexists(shard_config_path))
		var/shard_raw = file2text(shard_config_path)
		if(istext(shard_raw) && length(shard_raw))
			var/list/shard_data
			try
				shard_data = json_decode(shard_raw)
			catch
				core_hooks().log_core("kepler regions: invalid JSON in [shard_config_path]")
				shard_data = null
			if(islist(shard_data) && shard_data["group"] && shard_data["region"] && islist(shard_data["regions"]))
				return configure(shard_data)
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
	return configure(data)

/datum/region_directory/kepler/proc/configure_unloaded_store(url, token)
	if(!unloaded_store_loopback_url_valid(url))
		core_hooks().log_core("kepler unloaded_store: refused non-loopback or invalid URL")
		return FALSE
	if(!istext(token) || length(token) < 32)
		core_hooks().log_core("kepler unloaded_store: token must be at least 32 chars")
		return FALSE
	var/slash = findtext(url, "/", 18)
	var/port_num = text2num(slash ? copytext(url, 18, slash) : copytext(url, 18))
	if(!lazy_ref_unloaded_store().configure(port_num, token))
		return FALSE
	unloaded_store_url = url
	return TRUE
