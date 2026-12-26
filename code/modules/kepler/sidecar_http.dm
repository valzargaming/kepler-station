// Kepler Station specialization of civ13-core's /datum/sidecar_http.
// Inherits all loopback validation, non-recursion guards, and JSON envelope handling
// from core/core/modules/host/sidecar_http.dm. Overrides send_http() only to fall back
// to rustg_http_request_async when no http_transport callback is injected.

GLOBAL_DATUM(kepler_sidecar_http_singleton, /datum/kepler_sidecar_http)

/proc/kepler_sidecar_http()
	if(!GLOB.kepler_sidecar_http_singleton)
		GLOB.kepler_sidecar_http_singleton = new /datum/kepler_sidecar_http
	return GLOB.kepler_sidecar_http_singleton

/datum/kepler_sidecar_http
	parent_type = /datum/sidecar_http

/datum/kepler_sidecar_http/send_http(target_url, encoded_body, list/envelope_headers)
	if(http_transport)
		return ..()
	if(!kepler_rust_g_available())
		last_error = "rust_g unavailable"
		return null
	var/raw_rust = null
	try
		var/req_id = rustg_http_request_async("post", target_url, encoded_body, json_encode(envelope_headers), null)
		if(!istext(req_id) || !length(req_id))
			last_error = "transport_error"
			return null
		var/deadline = world.time + 10 SECONDS
		while(world.time < deadline)
			raw_rust = rustg_http_check_request(req_id)
			if(raw_rust != RUSTG_JOB_NO_RESULTS_YET)
				break
			sleep(1)
		if(raw_rust == RUSTG_JOB_NO_RESULTS_YET)
			last_error = "timeout"
			return null
	catch
		last_error = "transport_error"
		return null
	if(!istext(raw_rust) || !length(raw_rust))
		last_error = "transport_error"
		return null
	var/list/rust_decoded
	try
		rust_decoded = json_decode(raw_rust)
	catch
		last_error = "invalid_response"
		return null
	if(!islist(rust_decoded))
		last_error = "invalid_response"
		return null
	var/http_code = rust_decoded["status_code"]
	if(!isnum(http_code) || http_code < 200 || http_code >= 300)
		last_error = "sidecar_http_error"
		return null
	return rust_decoded["body"]
