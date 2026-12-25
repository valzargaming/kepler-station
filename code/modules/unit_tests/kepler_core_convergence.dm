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
