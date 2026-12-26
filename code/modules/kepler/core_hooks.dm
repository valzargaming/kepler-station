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
	if(!istext(url) || !length(url))
		return null
	if(kepler_sidecar_http().should_route_url(url))
		var/list/sidecar_resp = kepler_sidecar_http().send_request(method, url, body, headers)
		if(!islist(sidecar_resp) || !sidecar_resp["ok"])
			return null
		var/sidecar_code = sidecar_resp["status_code"]
		if(!isnum(sidecar_code) || sidecar_code < 200 || sidecar_code >= 300)
			return null
		return sidecar_resp["body"]
	if(!kepler_rust_g_available())
		return null
	var/rust_method = lowertext("[method]")
	if(!(rust_method in list("get", "post", "put", "delete", "patch", "head")))
		return null
	var/hdr = length(headers) ? json_encode(headers) : ""
	var/raw
	try
		var/req_id = rustg_http_request_async(rust_method, url, istext(body) ? body : "[body]", hdr, null)
		if(!istext(req_id) || !length(req_id))
			return null
		var/deadline = world.time + 10 SECONDS
		while(world.time < deadline)
			raw = rustg_http_check_request(req_id)
			if(raw != RUSTG_JOB_NO_RESULTS_YET)
				break
			sleep(1)
		if(raw == RUSTG_JOB_NO_RESULTS_YET)
			return null
	catch
		return null
	if(!istext(raw) || !length(raw))
		return null
	var/list/decoded
	try
		decoded = json_decode(raw)
	catch
		return null
	if(!islist(decoded))
		return null
	var/code = decoded["status_code"]
	if(!isnum(code) || code < 200 || code >= 300)
		return null
	return decoded["body"]
