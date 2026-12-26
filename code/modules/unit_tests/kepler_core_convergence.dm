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
	TEST_ASSERT(!atom_repository().exists("missing_id"), "atom_repository exists() fails closed without lazy_ref")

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
	if(!kepler_rust_g_available())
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
