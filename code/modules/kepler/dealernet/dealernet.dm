// Cargo Dead Drop & Dealernet marketplace for KSCC13.
// - Anti-laundering floor: price = base_value + vendor_price.
// - Random drop coordinates with rough direction hint.
// - Protected from theft until retrieved once by the buyer; lootable thereafter.
// - Private Rear Echelon Technician <-> Dealer channel & Supply Dead Drop smuggling bundles.

/datum/kepler_dealernet_listing
	var/id = 0
	var/seller_key
	var/item_name
	var/base_value = 0
	var/vendor_price = 0
	var/sold = FALSE
	var/buyer_key = null
	var/drop_x = 0
	var/drop_y = 0
	var/drop_direction = "N"
	var/retrieved = FALSE

/datum/kepler_dealernet_listing/proc/final_price()
	return max(0, base_value) + max(0, vendor_price)

/datum/kepler_supply_contract
	var/id = 0
	var/dealer_key
	var/logistics_key
	var/target_x = 0
	var/target_y = 0
	var/target_secure = FALSE
	var/payout = 250
	var/instability_loss = KEPLER_STAB_LOSS_MINOR
	var/completed = FALSE

/datum/kepler_dealernet
	var/next_id = 1
	var/max_listings = 64
	var/max_messages = 100
	var/list/listings = list()
	var/list/contracts = list()
	var/list/private_messages = list() // list of list(from, to, text)

/datum/kepler_dealernet/proc/create_listing(seller_key, item_name, base_value, vendor_price)
	if(!seller_key || !item_name)
		return null
	if(base_value < 0 || vendor_price < 0 || (base_value + vendor_price) <= 0)
		return null
	if(listings.len >= max_listings)
		return null
	var/datum/kepler_dealernet_listing/L = new
	L.id = next_id++
	L.seller_key = seller_key
	L.item_name = item_name
	L.base_value = base_value
	L.vendor_price = vendor_price
	listings["[L.id]"] = L
	return L

/datum/kepler_dealernet/proc/buy_listing(listing_id, buyer_key, buyer_credits, buyer_x = 128, buyer_y = 128)
	var/datum/kepler_dealernet_listing/L = listings["[listing_id]"]
	if(!L || L.sold || !buyer_key)
		return list("ok" = FALSE, "error" = "unavailable")
	if(L.seller_key == buyer_key)
		return list("ok" = FALSE, "error" = "self_purchase")
	var/price = L.final_price()
	if(buyer_credits < price)
		return list("ok" = FALSE, "error" = "insufficient_funds", "price" = price)
	L.sold = TRUE
	L.buyer_key = buyer_key
	L.drop_x = clamp(buyer_x + rand(-25, 25), 1, max(1, world.maxx))
	L.drop_y = clamp(buyer_y + rand(-25, 25), 1, max(1, world.maxy))
	L.drop_direction = rough_direction(buyer_x, buyer_y, L.drop_x, L.drop_y)
	if(SSsociostatic)
		SSsociostatic.record_trigger(KEPLER_TRIG_DEAD_DROP, L.item_name)
	return list("ok" = TRUE, "price" = price, "drop_x" = L.drop_x, "drop_y" = L.drop_y, "direction" = L.drop_direction)

/// Enforces anti-theft until first retrieval by the buyer; anyone may steal it afterwards.
/datum/kepler_dealernet/proc/can_access_drop(listing_id, actor_key)
	var/datum/kepler_dealernet_listing/L = listings["[listing_id]"]
	if(!L || !L.sold)
		return FALSE
	if(!L.retrieved)
		return actor_key == L.buyer_key
	return TRUE

/datum/kepler_dealernet/proc/retrieve_drop(listing_id, actor_key)
	if(!can_access_drop(listing_id, actor_key))
		return FALSE
	var/datum/kepler_dealernet_listing/L = listings["[listing_id]"]
	L.retrieved = TRUE
	return TRUE

/datum/kepler_dealernet/proc/send_private_message(from_key, to_key, text)
	if(!from_key || !to_key || !length(trim("[text]")))
		return FALSE
	private_messages += list(list("from" = from_key, "to" = to_key, "text" = copytext(trim("[text]"), 1, 256)))
	if(private_messages.len > max_messages)
		private_messages.Cut(1, 2)
	return TRUE

/datum/kepler_dealernet/proc/issue_supply_contract(dealer_key, logistics_key, tx, ty, is_secure = FALSE)
	if(is_secure)
		return null // Supply dead drops are never placed inside secure areas.
	var/datum/kepler_supply_contract/C = new
	C.id = next_id++
	C.dealer_key = dealer_key
	C.logistics_key = logistics_key
	C.target_x = tx
	C.target_y = ty
	C.target_secure = FALSE
	contracts["[C.id]"] = C
	return C

/datum/kepler_dealernet/proc/deliver_supply_bundle(contract_id, placed_x, placed_y, in_secure_area = FALSE)
	var/datum/kepler_supply_contract/C = contracts["[contract_id]"]
	if(!C || C.completed || in_secure_area)
		return list("ok" = FALSE, "error" = "invalid_drop")
	if(abs(placed_x - C.target_x) > 1 || abs(placed_y - C.target_y) > 1)
		return list("ok" = FALSE, "error" = "wrong_coords")
	C.completed = TRUE
	if(SSsociostatic)
		SSsociostatic.adjust_stability(C.instability_loss, "Supply dead drop #[C.id]", KEPLER_LEDGER_ADMIN, TRUE)
	return list("ok" = TRUE, "payout" = C.payout, "dealer_key" = C.dealer_key, "logistics_key" = C.logistics_key)

/datum/kepler_dealernet/proc/rough_direction(ox, oy, tx, ty)
	var/dx = tx - ox
	var/dy = ty - oy
	var/ns = (dy > 3) ? "N" : ((dy < -3) ? "S" : "")
	var/ew = (dx > 3) ? "E" : ((dx < -3) ? "W" : "")
	return "[ns][ew]" || "NEARBY"

/proc/kepler_dealernet()
	var/static/datum/kepler_dealernet/instance
	if(!instance)
		instance = new
	return instance

/obj/machinery/kepler/dealernet_terminal
	name = "Dealernet dead-drop terminal"
	desc = "Encrypted terminal for buying dead-drop gear and coordinating supply smuggling."
	icon = 'ModularBungalow/project_kepler/kepler_machinery.dmi'
	icon_state = "keplervending"
	density = TRUE
	anchored = TRUE
	var/zone_id = KEPLER_ZONE_BUNKER

/obj/machinery/kepler/dealernet_terminal/ui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "KeplerDealernet", name)
		ui.open()

/obj/machinery/kepler/dealernet_terminal/ui_data(mob/user)
	var/datum/kepler_dealernet/DN = kepler_dealernet()
	var/actor = user ? (user.ckey || "[user]") : ""
	var/list/items = list()
	for(var/id in DN.listings)
		var/datum/kepler_dealernet_listing/L = DN.listings[id]
		var/is_buyer = L.sold && L.buyer_key == actor
		items += list(list(
			"id" = L.id,
			"item_name" = L.item_name,
			"base_value" = L.base_value,
			"vendor_price" = L.vendor_price,
			"price" = L.final_price(),
			"sold" = L.sold ? TRUE : FALSE,
			"retrieved" = L.retrieved ? TRUE : FALSE,
			"direction" = is_buyer ? L.drop_direction : null,
			"drop_x" = is_buyer ? L.drop_x : null,
			"drop_y" = is_buyer ? L.drop_y : null,
		))
	var/list/visible_msgs = list()
	for(var/list/msg in DN.private_messages)
		if(msg["from"] == actor || msg["to"] == actor)
			visible_msgs += list(msg)
	var/balance = 0
	if(isliving(user))
		var/mob/living/Luser = user
		var/datum/bank_account/acc = Luser.get_bank_account()
		if(acc)
			balance = acc.account_balance
	return list(
		"zone_id" = zone_id,
		"balance" = balance,
		"listings" = items,
		"messages" = visible_msgs,
		"stability" = SSsociostatic ? SSsociostatic.stability : 0,
	)

/obj/machinery/kepler/dealernet_terminal/ui_act(action, list/params)
	. = ..()
	if(.)
		return
	if(!usr || !Adjacent(usr) || machine_stat || !powered())
		return FALSE
	var/datum/kepler_dealernet/DN = kepler_dealernet()
	var/actor = usr.ckey || "[usr]"
	switch(action)
		if("create_listing")
			var/name_in = strip_html_simple(copytext(trim("[params["item_name"]]"), 1, 65))
			var/base_v = text2num("[params["base_value"]]")
			var/vend_v = text2num("[params["vendor_price"]]")
			if(!length(name_in) || !isnum(base_v) || !isnum(vend_v) || base_v < 0 || vend_v < 0 || (round(base_v) + round(vend_v)) <= 0)
				return FALSE
			return DN.create_listing(actor, name_in, round(base_v), round(vend_v)) ? TRUE : FALSE
		if("buy_listing")
			var/lid = text2num("[params["id"]]")
			if(!isnum(lid) || !isliving(usr))
				return FALSE
			var/mob/living/Lbuyer = usr
			var/datum/bank_account/acc = Lbuyer.get_bank_account()
			if(!acc)
				return FALSE
			var/list/res = DN.buy_listing(round(lid), actor, acc.account_balance, x, y)
			if(!res["ok"])
				return FALSE
			acc.adjust_money(-res["price"])
			return TRUE
		if("retrieve_drop")
			var/lid = text2num("[params["id"]]")
			return isnum(lid) ? DN.retrieve_drop(round(lid), actor) : FALSE
		if("send_message")
			var/to_key = strip_html_simple(copytext(trim("[params["to"]]"), 1, 33))
			var/body = strip_html_simple(copytext(trim("[params["text"]]"), 1, 200))
			return DN.send_private_message(actor, to_key, body)
	return FALSE
