
//Portrait picker! It's a tgui window that lets you look through all the portraits, and choose one as your AI.

//very similar to centcom_podlauncher in terms of how this is coded, so i kept a lot of comments from it
//^ wow! it's the second time i've said this! i'm a real coder now, copying my statement of copying other people's stuff.


#define TAB_LIBRARY 1
#define TAB_SECURE 2
#define TAB_PRIVATE 3

/datum/portrait_picker
	var/client/holder //client of whoever is using this datum

/datum/portrait_picker/New(user)//user can either be a client or a mob due to byondcode(tm)
	if (istype(user, /client))
		var/client/user_client = user
		holder = user_client //if its a client, assign it to holder
	else
		var/mob/user_mob = user
		holder = user_mob.client //if its a mob, assign the mob's client to holder

/datum/portrait_picker/ui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PortraitPicker")
		ui.open()

/datum/portrait_picker/ui_close()
	qdel(src)

/datum/portrait_picker/ui_state(mob/user)
	return GLOB.conscious_state

/datum/portrait_picker/ui_assets(mob/user)
	return list(
		get_asset_datum(/datum/asset/simple/portraits/library),
		get_asset_datum(/datum/asset/simple/portraits/library_secure),
		get_asset_datum(/datum/asset/simple/portraits/library_private)
	)

/datum/portrait_picker/ui_data(mob/user)
	var/list/data = list()
	data["library"] = SSpersistence.paintings["library"] ? SSpersistence.paintings["library"] : list()
	data["library_secure"] = SSpersistence.paintings["library_secure"] ? SSpersistence.paintings["library_secure"] : list()
	data["library_private"] = SSpersistence.paintings["library_private"] ? SSpersistence.paintings["library_private"] : list() //i'm gonna regret this, won't i?
	return data

/datum/portrait_picker/ui_act(action, params)
	. = ..()
	if(.)
		return
	switch(action)
		if("select")
			var/alist/tab2key = alist(TAB_LIBRARY = "library", TAB_SECURE = "library_secure", TAB_PRIVATE = "library_private")
			var/tab = text2num(params["tab"])
			if(!isnum(tab))
				return FALSE
			var/folder = tab2key[tab]
			if(!folder)
				return FALSE
			var/list/current_list = SSpersistence.paintings[folder]
			if(!islist(current_list) || !length(current_list))
				return FALSE
			var/selected = text2num(params["selected"])
			if(!isnum(selected) || !ISINTEGER(selected) || selected < 1 || selected > length(current_list))
				return FALSE
			var/list/chosen_portrait = current_list[selected]
			if(!islist(chosen_portrait) || !chosen_portrait["md5"])
				return FALSE
			var/png = "data/paintings/[folder]/[chosen_portrait["md5"]].png"
			if(!fexists(png))
				return FALSE
			var/mob/living/ai = holder?.mob
			if(!ai)
				return FALSE
			var/icon/portrait_icon = new(png)
			var/w = portrait_icon.Width()
			var/h = portrait_icon.Height()
			var/mutable_appearance/MA = mutable_appearance(portrait_icon)
			if(w == 23 && h == 23)
				to_chat(ai, "<span class='notice'>Small note: 23x23 Portraits are accepted, but they do not fit perfectly inside the display frame.</span>")
				MA.pixel_x = 5
				MA.pixel_y = 5
			else if(w == 24 && h == 24)
				to_chat(ai, "<span class='notice'>Portrait Accepted. Enjoy!</span>")
				MA.pixel_x = 4
				MA.pixel_y = 4
			else
				to_chat(ai, "<span class='warning'>Sorry, only 23x23 and 24x24 Portraits are accepted.</span>")
				return FALSE
			ai.cut_overlays() //so people can't keep repeatedly select portraits to add stacking overlays
			ai.icon_state = "ai-portrait-active"//background
			ai.add_overlay(MA)
			return TRUE
