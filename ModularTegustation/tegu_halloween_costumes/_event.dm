/datum/round_event_control/halloween_costumes
	name = "Halloween Costume Drop"
	holidayID = HALLOWEEN
	typepath = /datum/round_event/halloween_costumes
	weight = 80 //super likely to happen
	min_players = 1
	max_occurrences = 1

/datum/round_event/halloween_costumes
	fakeable = FALSE

/datum/round_event/halloween_costumes/start()
	var/list/plasma_costumes = list()
	var/list/all_costumes = list()
	for(var/typepath in subtypesof(/datum/outfit/halloween))
		var/datum/outfit/halloween/B = typepath
		if(!initial(B.event_selectable))
			continue
		all_costumes += B
		if(initial(B.plasma_compatible))
			plasma_costumes += B
	for(var/mob/living/carbon/human/H in GLOB.player_list)
		if(H.stat == DEAD || !(H.client))
			continue
		var/turf/T = get_turf(H)
		if(!T)
			continue
		var/chosen_type
		if(isplasmaman(H))
			if(!length(plasma_costumes))
				continue
			chosen_type = pick(plasma_costumes)
		else
			if(!length(all_costumes))
				continue
			chosen_type = pick(all_costumes)
		var/datum/outfit/halloween/G = new chosen_type()
		if(G.uniform != null)
			new G.uniform(T)
		if(G.suit != null)
			new G.suit(T)
		if(G.back != null)
			new G.back(T)
		if(G.belt != null)
			new G.belt(T)
		if(G.gloves != null)
			new G.gloves(T)
		if(G.shoes != null)
			new G.shoes(T)
		if(G.head != null)
			new G.head(T)
		if(G.mask != null)
			new G.mask(T)
		if(G.neck != null)
			new G.neck(T)
		if(G.ears != null)
			new G.ears(T)
		if(G.glasses != null)
			new G.glasses(T)
		if(G.id != null)
			new G.id(T)
		if(G.l_pocket != null)
			new G.l_pocket(T)
		if(G.r_pocket != null)
			new G.r_pocket(T)
		if(G.suit_store != null)
			new G.suit_store(T)
		if(G.r_hand != null)
			new G.r_hand(T)
		if(G.l_hand != null)
			new G.l_hand(T)
		qdel(G)
		playsound(T, 'sound/magic/summon_magic.ogg', 50, TRUE)

/datum/round_event/halloween_costumes/announce()
	priority_announce("To improve morale, we've utilized our Bluespace Wardrobe technology to send bulk halloween costumes over. Enjoy.", "Its Spooky Time")

