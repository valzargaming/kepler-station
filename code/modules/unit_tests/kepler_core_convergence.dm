// Unit tests for converged civ13-core modules (markdown, repository, chat_translate, unloaded_store).

/datum/unit_test/kepler_core_convergence

/datum/unit_test/kepler_core_convergence/Run()
	// 1. markdown_to_html (core/core/datums/markdown.dm)
	var/html = markdown_to_html("Hello **Kepler** `crude_twine`")
	TEST_ASSERT(istext(html) && findtext(html, "<b>Kepler</b>"), "Markdown bold rendered")
	TEST_ASSERT(findtext(html, "crude_twine"), "Markdown preserves literal underscores")
	var/escaped = markdown_to_html("<script>alert(1)</script>")
	TEST_ASSERT(!findtext(escaped, "<script>"), "Markdown escapes raw HTML tags")

	// 2. cache_backend/memory & repository (core/core/datums/repository.dm)
	var/datum/cache_backend/memory/cache = new(0, 2)
	cache.set_value("a", 1)
	cache.set_value("b", 2)
	TEST_ASSERT_EQUAL(cache.get("a"), 1, "Cache returns stored value")
	cache.set_value("c", 3)
	TEST_ASSERT_EQUAL(cache.count(), 2, "Cache enforces max_entries cap")
	qdel(cache)

	var/datum/repository/R = repository("kepler_test_repo")
	TEST_ASSERT(istype(R, /datum/repository), "repository() lazily constructs instance")
	TEST_ASSERT(!atom_repository().exists("missing_id"), "atom_repository exists() fails closed for missing id")

	// 3. chat_translate (core/core/modules/chat/chat_translate.dm)
	var/marked = chat_translate_mark("hi", TRUE)
	TEST_ASSERT(findtext(marked, "chat-tr"), "chat_translate_mark tags translatable speech")
	var/unmarked = chat_translate_mark("x", FALSE)
	TEST_ASSERT(findtext(unmarked, "chat-notr"), "chat_translate_mark excludes non-understood speech")
	TEST_ASSERT(istype(chat_translator(), /datum/chat_translator), "chat_translator() constructs cleanly")

	// 4. unloaded_store fail-closed validation (core/core/modules/persistence/unloaded_store.dm)
	TEST_ASSERT(unloaded_store_key_valid("outpost/sector_1.json"), "Valid relative store key accepted")
	TEST_ASSERT(!unloaded_store_key_valid("../secret"), "Path traversal key rejected")
	TEST_ASSERT(!unloaded_store_key_valid("/abs/key"), "Absolute store key rejected")
	TEST_ASSERT(unloaded_store_loopback_url_valid("http://127.0.0.1:8080/obj"), "Loopback URL accepted")
	TEST_ASSERT(!unloaded_store_loopback_url_valid("http://example.com:8080/obj"), "Non-loopback URL rejected")

	var/datum/unloaded_store/S = new
	TEST_ASSERT(!S.configure(8080, "short"), "unloaded_store refuses short token")
	TEST_ASSERT_EQUAL(S.last_error, "invalid_token", "unloaded_store records invalid_token")
	TEST_ASSERT(S.configure(8080, "0123456789abcdef0123456789abcdef"), "unloaded_store accepts valid loopback config")
	TEST_ASSERT(!S.has("any_key"), "unloaded_store has() shim fails closed")
	qdel(S)

	// 5. /datum/http_request fail-closed behavior when rust_g is unavailable
	var/datum/http_request/req_block = new
	req_block.prepare("get", "http://127.0.0.1:1/health")
	req_block.execute_blocking()
	var/datum/http_response/resp_block = req_block.into_response()
	if(!core_rust_g_available())
		TEST_ASSERT(resp_block.errored == TRUE, "http_request execute_blocking fails closed when rust_g unavailable")
		TEST_ASSERT_EQUAL(resp_block.error, "rust_g unavailable", "http_request records rust_g unavailable")
		var/datum/http_request/req_async = new
		req_async.prepare("get", "http://127.0.0.1:1/health")
		req_async.begin_async()
		TEST_ASSERT(!req_async.in_progress && req_async.is_complete(), "http_request begin_async does not stay in_progress without rust_g")
		var/datum/http_response/resp_async = req_async.into_response()
		TEST_ASSERT(resp_async.errored == TRUE, "http_request begin_async fails closed when rust_g unavailable")
		qdel(req_async)
		qdel(resp_async)
	else
		TEST_ASSERT(istype(resp_block, /datum/http_response), "http_request returns /datum/http_response")
	qdel(req_block)
	qdel(resp_block)

	// 6. /datum/unloaded_store loopback round-trip and error envelope via injected http_transport
	var/datum/kepler_ut_unloaded_store_transport/T = new
	T.expected_token = "0123456789abcdef0123456789abcdef"
	var/datum/unloaded_store/RS = new
	RS.http_transport = CALLBACK(T, /datum/kepler_ut_unloaded_store_transport/proc/handle)
	TEST_ASSERT(RS.configure(45300, T.expected_token), "unloaded_store configures for transport round-trip")
	var/sample_json = "{\"sector\":1,\"power\":true}"
	TEST_ASSERT(RS.put_object("outpost/sector_1.json", sample_json), "unloaded_store PUT succeeds via gateway envelope")
	TEST_ASSERT_EQUAL(T.last_method, "PUT", "unloaded_store PUT invokes PUT method")
	TEST_ASSERT(findtext(T.last_url, "http://127.0.0.1:45300/objects/") == 1, "unloaded_store uses validated loopback URL")
	TEST_ASSERT_EQUAL(RS.get_object("outpost/sector_1.json"), sample_json, "unloaded_store GET unwraps gateway payload_json envelope")
	TEST_ASSERT(isnull(RS.get_object("outpost/missing.json")), "unloaded_store GET returns null when key not found")
	TEST_ASSERT_EQUAL(RS.last_error, "request_refused", "unloaded_store GET records request_refused on error envelope")
	TEST_ASSERT(RS.delete_object("outpost/sector_1.json"), "unloaded_store DELETE removes stored object")
	TEST_ASSERT(isnull(RS.get_object("outpost/sector_1.json")), "unloaded_store GET returns null after DELETE")
	TEST_ASSERT_EQUAL(RS.last_error, "request_refused", "unloaded_store records request_refused after DELETE")
	T.force_refuse = TRUE
	TEST_ASSERT(!RS.put_object("outpost/sector_2.json", "{\"x\":1}"), "unloaded_store PUT fails closed on refused envelope")
	TEST_ASSERT_EQUAL(RS.last_error, "request_refused", "unloaded_store PUT records request_refused")
	TEST_ASSERT(!RS.delete_object("outpost/sector_2.json"), "unloaded_store DELETE fails closed on refused envelope")
	TEST_ASSERT_EQUAL(RS.last_error, "request_refused", "unloaded_store DELETE records request_refused")
	qdel(RS)
	qdel(T)

	// 7. /datum/sidecar_http routing, loopback recursion guard, and /datum/http_request integration
	var/datum/sidecar_http/SH = core_sidecar_http()
	var/datum/kepler_ut_sidecar_http_transport/HT = new
	HT.expected_token = "fedcba9876543210fedcba9876543210"
	SH.disable()
	TEST_ASSERT(!SH.configure(80, HT.expected_token), "sidecar_http refuses privileged port")
	TEST_ASSERT(!SH.configure(45301, "short"), "sidecar_http refuses short token")
	TEST_ASSERT(SH.configure(45301, HT.expected_token), "sidecar_http accepts valid loopback config")
	SH.http_transport = CALLBACK(HT, /datum/kepler_ut_sidecar_http_transport/proc/handle)
	TEST_ASSERT(SH.should_route_url("https://example.invalid/webhook"), "sidecar_http routes outbound https URL")
	TEST_ASSERT(!SH.should_route_url("http://127.0.0.1:45300/objects/a"), "sidecar_http does not recurse on loopback URL")
	TEST_ASSERT(!SH.should_route_url("file:///etc/passwd"), "sidecar_http rejects non-http scheme")
	TEST_ASSERT(isnull(SH.send_request("GET", "file:///etc/passwd")), "sidecar_http send_request refuses file scheme")
	TEST_ASSERT_EQUAL(SH.last_error, "invalid_url", "sidecar_http records invalid_url")

	var/datum/http_request/sreq = new
	sreq.prepare("post", "https://example.invalid/webhook", "{\"msg\":\"hi\"}", list("X-Test" = "1"))
	sreq.execute_blocking()
	var/datum/http_response/sresp = sreq.into_response()
	TEST_ASSERT(!sresp.errored, "http_request routed via sidecar_http succeeds")
	TEST_ASSERT_EQUAL(sresp.status_code, 200, "http_request gets sidecar status_code")
	TEST_ASSERT_EQUAL(sresp.body, "routed-ok", "http_request gets sidecar body")
	TEST_ASSERT_EQUAL(HT.last_target_url, "http://127.0.0.1:45301/request", "sidecar_http posts to loopback /request")
	TEST_ASSERT_EQUAL(HT.call_count, 1, "sidecar_http invoked transport once")
	qdel(sreq)
	qdel(sresp)

	var/datum/http_request/areq = new
	areq.prepare("get", "https://example.invalid/status")
	areq.begin_async()
	TEST_ASSERT(!areq.in_progress && areq.is_complete(), "async http_request completes immediately via sidecar")
	var/datum/http_response/aresp = areq.into_response()
	TEST_ASSERT(!aresp.errored && aresp.status_code == 200, "async http_request routed via sidecar succeeds")
	qdel(areq)
	qdel(aresp)

	var/hook_body = core_hooks().http_post("https://example.invalid/hook", "{\"x\":2}")
	TEST_ASSERT_EQUAL(hook_body, "routed-ok", "core_hooks().http_post() routes via sidecar_http")
	SH.disable()
	qdel(HT)

	// 8. civ13-core asset streaming (asset_manifest, asset_ui, asset_streamer, Kepler hooks)
	TEST_ASSERT_EQUAL(kepler_asset_zone_for_area(/area/shuttle), "shuttle", "shuttle area maps to shuttle zone")
	TEST_ASSERT_EQUAL(kepler_asset_zone_for_area(/area/centcom), "orbit", "centcom area maps to orbit zone")
	TEST_ASSERT_EQUAL(kepler_asset_zone_for_area(/area/space), "space", "space area maps to space zone")
	TEST_ASSERT_EQUAL(kepler_asset_zone_for_area(/area/ruin), "expedition", "ruin area maps to expedition zone")
	TEST_ASSERT_EQUAL(kepler_asset_zone_for_area(/area), "outpost", "default area maps to outpost zone")

	var/datum/asset_manifest/AM = asset_manifest()
	AM.reset()
	var/sample_manifest = json_encode(list(
		"schema" = ASSET_MANIFEST_SCHEMA,
		"base_url" = "https://cdn.example.invalid/kepler",
		"starter_pack" = "starter",
		"packs" = list(
			"starter" = list(
				"file" = "packs/starter_11223344.zip",
				"priority" = 100,
				"keep_time" = -1,
			),
			"outpost" = list(
				"file" = "packs/outpost_55667788.zip",
				"priority" = 80,
				"keep_time" = 600,
				"selectors" = list("regions" = list("airstrip-13"), "zones" = list("outpost")),
			),
			"orbit" = list(
				"file" = "packs/orbit_99aabbcc.zip",
				"priority" = 70,
				"keep_time" = 600,
				"selectors" = list("zones" = list("orbit")),
			),
		),
		"ui_groups" = list(
			"tgui" = list(
				"version" = "deadbeef",
				"files" = list("tgui.html" = "ui/tgui/tgui.deadbeef.html"),
			),
		),
	))
	TEST_ASSERT(AM.load_json(sample_manifest), "asset_manifest loads valid Kepler manifest")
	TEST_ASSERT_EQUAL(AM.starter_pack_url(), "https://cdn.example.invalid/kepler/packs/starter_11223344.zip", "starter_pack_url resolves content-hashed zip")
	TEST_ASSERT(!AM.load_json("{\"schema\":1,\"packs\":{\"bad\":{\"file\":\"../escape.zip\"}}}"), "asset_manifest rejects path traversal atomically")
	TEST_ASSERT(AM.loaded, "failed reload preserves valid loaded manifest")

	var/datum/kepler_ut_asset_client/MC = new
	var/datum/kepler_ut_asset_ui/UI = new
	UI.register_files("tgui", list("tgui.html" = 'tgui/public/tgui.html'), "deadbeef")
	TEST_ASSERT_EQUAL(UI.delivery_mode(MC, "tgui"), ASSET_UI_MODE_WEBROOT, "asset_ui selects webroot when manifest CDN is active")
	TEST_ASSERT_EQUAL(UI.url_for(MC, "tgui", "tgui.html"), "https://cdn.example.invalid/kepler/ui/tgui/tgui.deadbeef.html", "asset_ui resolves webroot URL")
	TEST_ASSERT_EQUAL(UI.ensure_group(MC, "tgui"), 0, "webroot mode emits 0 browse_rsc transfers")

	var/datum/kepler_ut_asset_streamer/ST = new
	ST.per_tick_client = 2
	ST.min_interval_ds = 0
	var/list/sync1 = ST.sync_client(MC, list(ASSET_CTX_REGION = "airstrip-13", ASSET_CTX_ZONE = "outpost"))
	TEST_ASSERT_EQUAL(sync1["preload_rsc"], "https://cdn.example.invalid/kepler/packs/starter_11223344.zip", "initial sync applies starter pack URL")
	TEST_ASSERT(sync1["queued"] > 0, "initial sync queues starter/outpost compiled resource prefetches")
	var/sent1 = ST.process_queue()
	TEST_ASSERT_EQUAL(sent1, 2, "process_queue enforces per_tick_client throttle")
	var/list/sync2 = ST.on_zone_change(MC, "orbit")
	TEST_ASSERT_EQUAL(sync2["preload_rsc"], "https://cdn.example.invalid/kepler/packs/orbit_99aabbcc.zip", "zone change switches preload_rsc to matching pack URL")
	ST.clear_client(MC)
	TEST_ASSERT(isnull(ST.state_for(MC, FALSE)), "clear_client releases per-client state")

	var/prev_cdn = CONFIG_GET(string/asset_cdn_base_url)
	var/prev_manifest = CONFIG_GET(string/asset_manifest_path)
	CONFIG_SET(string/asset_cdn_base_url, "https://cdn.example.invalid/kepler")
	CONFIG_SET(string/asset_manifest_path, "data/assets/manifest.json")
	TEST_ASSERT_EQUAL(core_hooks().asset_cdn_base_url(), "https://cdn.example.invalid/kepler", "ASSET_CDN_BASE_URL drives core_hooks().asset_cdn_base_url()")
	TEST_ASSERT_EQUAL(core_hooks().asset_manifest_path(), "data/assets/manifest.json", "ASSET_MANIFEST_PATH drives core_hooks().asset_manifest_path()")
	TEST_ASSERT(kepler_asset_streaming_active(), "kepler_asset_streaming_active() detects ASSET_CDN_BASE_URL / ASSET_MANIFEST_PATH")
	CONFIG_SET(string/asset_cdn_base_url, prev_cdn)
	CONFIG_SET(string/asset_manifest_path, prev_manifest)

	AM.reset()
	qdel(ST)
	qdel(UI)
	qdel(MC)

/datum/kepler_ut_asset_client
	var/last_preload_rsc = null
	var/list/loaded_resources = list()
	var/list/browsed = list()

/datum/kepler_ut_asset_ui
	parent_type = /datum/asset_ui_registry

/datum/kepler_ut_asset_ui/send_browse_rsc(C, file_ref, filename)
	var/datum/kepler_ut_asset_client/MC = C
	if(!istype(MC))
		return FALSE
	MC.browsed += filename
	return TRUE

/datum/kepler_ut_asset_streamer
	parent_type = /datum/asset_streamer

/datum/kepler_ut_asset_streamer/apply_preload_rsc(C, value)
	var/datum/kepler_ut_asset_client/MC = C
	if(!istype(MC))
		return FALSE
	MC.last_preload_rsc = value
	return TRUE

/datum/kepler_ut_asset_streamer/send_load_resource(C, file_ref, keep_time = ASSET_PREFETCH_DEFAULT_KEEP)
	var/datum/kepler_ut_asset_client/MC = C
	if(!istype(MC) || !file_ref)
		return FALSE
	MC.loaded_resources += "[file_ref]"
	return TRUE

/datum/kepler_ut_sidecar_http_transport
	var/expected_token = ""
	var/last_target_url = ""
	var/call_count = 0

/datum/kepler_ut_sidecar_http_transport/proc/handle(method, url, body, list/headers)
	call_count++
	last_target_url = url
	if(method != "POST" || url != "http://127.0.0.1:45301/request")
		return json_encode(list("ok" = FALSE, "error" = "bad_target"))
	if(!islist(headers) || headers["X-Service-Token"] != expected_token)
		return json_encode(list("ok" = FALSE, "error" = "unauthorized"))
	return json_encode(list("ok" = TRUE, "stubbed" = TRUE, "status" = 200, "body" = "routed-ok"))

/datum/kepler_ut_unloaded_store_transport
	var/expected_token = ""
	var/list/objects = list()
	var/last_method = ""
	var/last_url = ""
	var/force_refuse = FALSE

/datum/kepler_ut_unloaded_store_transport/proc/handle(method, url, body, list/headers)
	last_method = method
	last_url = url
	if(force_refuse || !islist(headers) || headers["X-Storage-Token"] != expected_token)
		return json_encode(list("ok" = FALSE, "error" = "unauthorized"))
	var/prefix = "http://127.0.0.1:45300/objects/"
	if(findtext(url, prefix) != 1)
		return json_encode(list("ok" = FALSE, "error" = "invalid_key"))
	var/key = url_decode(copytext(url, length(prefix) + 1))
	if(method == "PUT")
		objects[key] = body
		return json_encode(list("ok" = TRUE, "key" = key, "bytes" = length(body)))
	if(method == "GET")
		if(!(key in objects))
			return json_encode(list("ok" = FALSE, "error" = "not_found"))
		return json_encode(list("ok" = TRUE, "key" = key, "payload_json" = objects[key]))
	if(method == "DELETE")
		var/existed = (key in objects)
		objects -= key
		return json_encode(list("ok" = TRUE, "deleted" = existed))
	return json_encode(list("ok" = FALSE, "error" = "method_not_allowed"))
