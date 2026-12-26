// Loopback proc-http sidecar client for routing outbound HTTP requests out of DreamDaemon.
//
// Posts JSON envelopes to http://127.0.0.1:<port>/request with X-Service-Token.
// Never routes loopback (127.0.0.1) URLs through itself to prevent recursion with
// proc-db or proc-http. Fails closed when unconfigured, invalid, or oversized.

#define KEPLER_SIDECAR_HTTP_DEFAULT_MAX_BYTES 131072
#define KEPLER_SIDECAR_HTTP_HARD_MAX_BYTES 4194304
#define KEPLER_SIDECAR_HTTP_MIN_TOKEN_LEN 32

GLOBAL_DATUM(kepler_sidecar_http_singleton, /datum/kepler_sidecar_http)

/proc/kepler_sidecar_http()
	if(!GLOB.kepler_sidecar_http_singleton)
		GLOB.kepler_sidecar_http_singleton = new /datum/kepler_sidecar_http
	return GLOB.kepler_sidecar_http_singleton

/datum/kepler_sidecar_http
	var/host = "127.0.0.1"
	var/port = 0
	var/token = null
	var/max_payload_bytes = KEPLER_SIDECAR_HTTP_DEFAULT_MAX_BYTES
	// Optional injected transport callback: Invoke(method, url, body, list/headers) -> response JSON text or null.
	var/datum/callback/http_transport = null
	var/last_error = null

/datum/kepler_sidecar_http/proc/configure(new_port, new_token, new_max_payload_bytes = KEPLER_SIDECAR_HTTP_DEFAULT_MAX_BYTES)
	port = 0
	token = null
	last_error = null
	if(host != "127.0.0.1")
		last_error = "non_loopback_host"
		return FALSE
	if(!isnum(new_port) || new_port < 1024 || new_port > 65535 || new_port != round(new_port))
		last_error = "invalid_port"
		return FALSE
	var/cleaned_token = trim(new_token)
	if(!istext(cleaned_token) || length(cleaned_token) < KEPLER_SIDECAR_HTTP_MIN_TOKEN_LEN)
		last_error = "invalid_token"
		return FALSE
	if(!isnum(new_max_payload_bytes) || new_max_payload_bytes < 1 || new_max_payload_bytes > KEPLER_SIDECAR_HTTP_HARD_MAX_BYTES || new_max_payload_bytes != round(new_max_payload_bytes))
		last_error = "invalid_max_payload_bytes"
		return FALSE
	port = new_port
	token = cleaned_token
	max_payload_bytes = new_max_payload_bytes
	return TRUE

/datum/kepler_sidecar_http/proc/disable()
	port = 0
	token = null
	http_transport = null
	last_error = null

/datum/kepler_sidecar_http/proc/is_ready()
	if(host != "127.0.0.1")
		return FALSE
	if(!isnum(port) || port < 1024 || port > 65535 || port != round(port))
		return FALSE
	if(!istext(token) || length(token) < KEPLER_SIDECAR_HTTP_MIN_TOKEN_LEN)
		return FALSE
	if(!isnum(max_payload_bytes) || max_payload_bytes < 1 || max_payload_bytes > KEPLER_SIDECAR_HTTP_HARD_MAX_BYTES || max_payload_bytes != round(max_payload_bytes))
		return FALSE
	return TRUE

/datum/kepler_sidecar_http/proc/request_url()
	if(!is_ready())
		return null
	return "http://[host]:[port]/request"

/datum/kepler_sidecar_http/proc/should_route_url(url)
	if(!is_ready() || !istext(url) || !length(url))
		return FALSE
	var/lower_url = lowertext(url)
	if(copytext(lower_url, 1, 8) != "http://" && copytext(lower_url, 1, 9) != "https://")
		return FALSE
	// Avoid recursing into local loopback sidecars (proc-db / proc-http).
	if(unloaded_store_loopback_url_valid(lower_url))
		return FALSE
	return TRUE

/datum/kepler_sidecar_http/proc/send_request(method, url, body = "", list/headers = null, timeout_ms = 10000)
	last_error = null
	if(!is_ready())
		last_error = "not_ready"
		return null
	var/req_method = uppertext("[method]")
	if(!(req_method in list("GET", "POST", "PUT", "DELETE", "PATCH", "HEAD")))
		last_error = "invalid_method"
		return null
	if(!istext(url) || !length(url))
		last_error = "invalid_url"
		return null
	var/lower_url = lowertext(url)
	if(copytext(lower_url, 1, 8) != "http://" && copytext(lower_url, 1, 9) != "https://")
		last_error = "invalid_url"
		return null
	var/list/spec = list(
		"method" = req_method,
		"url" = url,
		"body" = istext(body) ? body : "[body]",
		"timeout_ms" = (isnum(timeout_ms) && timeout_ms > 0) ? min(round(timeout_ms), 60000) : 10000,
	)
	if(islist(headers) && length(headers))
		spec["headers"] = headers
	var/encoded = json_encode(spec)
	if(length(encoded) > max_payload_bytes)
		last_error = "payload_too_large"
		return null
	var/target_url = request_url()
	var/list/envelope_headers = list(
		"Content-Type" = "application/json",
		"X-Service-Token" = token,
	)
	var/raw = null
	if(http_transport)
		try
			raw = http_transport.Invoke("POST", target_url, encoded, envelope_headers)
		catch
			last_error = "transport_error"
			return null
	else
		if(!kepler_rust_g_available())
			last_error = "rust_g unavailable"
			return null
		var/raw_rust = null
		try
			var/req_id = rustg_http_request_async("post", target_url, encoded, json_encode(envelope_headers), null)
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
		raw = rust_decoded["body"]
	if(!istext(raw) || !length(raw))
		last_error = "invalid_response"
		return null
	var/list/decoded
	try
		decoded = json_decode(raw)
	catch
		last_error = "invalid_response"
		return null
	if(!islist(decoded) || !decoded["ok"])
		last_error = "request_refused"
		return null
	return list(
		"ok" = TRUE,
		"status_code" = isnum(decoded["status"]) ? decoded["status"] : 200,
		"body" = istext(decoded["body"]) ? decoded["body"] : "",
		"stubbed" = decoded["stubbed"] ? TRUE : FALSE,
	)
