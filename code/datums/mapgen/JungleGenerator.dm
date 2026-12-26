//the random offset applied to square coordinates, causes intermingling at biome borders
#define BIOME_RANDOM_SQUARE_DRIFT 2

/datum/map_generator/jungle_generator

	///2D list of all biomes based on heat and humidity combos.
	var/list/possible_biomes = list(
	BIOME_LOW_HEAT = list(
		BIOME_LOW_HUMIDITY = /datum/biome/plains,
		BIOME_LOWMEDIUM_HUMIDITY = /datum/biome/mudlands,
		BIOME_HIGHMEDIUM_HUMIDITY = /datum/biome/mudlands,
		BIOME_HIGH_HUMIDITY = /datum/biome/water
		),
	BIOME_LOWMEDIUM_HEAT = list(
		BIOME_LOW_HUMIDITY = /datum/biome/plains,
		BIOME_LOWMEDIUM_HUMIDITY = /datum/biome/jungle,
		BIOME_HIGHMEDIUM_HUMIDITY = /datum/biome/jungle,
		BIOME_HIGH_HUMIDITY = /datum/biome/mudlands
		),
	BIOME_HIGHMEDIUM_HEAT = list(
		BIOME_LOW_HUMIDITY = /datum/biome/plains,
		BIOME_LOWMEDIUM_HUMIDITY = /datum/biome/plains,
		BIOME_HIGHMEDIUM_HUMIDITY = /datum/biome/jungle/deep,
		BIOME_HIGH_HUMIDITY = /datum/biome/jungle
		),
	BIOME_HIGH_HEAT = list(
		BIOME_LOW_HUMIDITY = /datum/biome/wasteland,
		BIOME_LOWMEDIUM_HUMIDITY = /datum/biome/plains,
		BIOME_HIGHMEDIUM_HUMIDITY = /datum/biome/jungle,
		BIOME_HIGH_HUMIDITY = /datum/biome/jungle/deep
		)
	)
	///Used to select "zoom" level into the perlin noise, higher numbers result in slower transitions
	var/perlin_zoom = 65

/datum/map_generator/jungle_generator/proc/hash_grid_2d(seed, ix, iy)
	var/s = ((seed % 2053) + 2053) % 2053
	var/h = (((ix * 373 + iy * 977 + s * 53) % 2053) + 2053) % 2053
	h = (((h * h + h * 17 + 131) % 2053) + 2053) % 2053
	return h / 2053

/datum/map_generator/jungle_generator/proc/sample_fallback_noise(seed, x, y)
	var/ix = round(x)
	if(x < ix)
		ix--
	var/iy = round(y)
	if(y < iy)
		iy--
	var/fx = x - ix
	var/fy = y - iy
	var/ux = fx * fx * (3 - 2 * fx)
	var/uy = fy * fy * (3 - 2 * fy)
	var/n00 = hash_grid_2d(seed, ix, iy)
	var/n10 = hash_grid_2d(seed, ix + 1, iy)
	var/n01 = hash_grid_2d(seed, ix, iy + 1)
	var/n11 = hash_grid_2d(seed, ix + 1, iy + 1)
	var/nx0 = n00 + (n10 - n00) * ux
	var/nx1 = n01 + (n11 - n01) * ux
	return clamp(nx0 + (nx1 - nx0) * uy, 0, 1)

///Seeds the rust-g perlin noise with a random number (with a pure-DM value-noise fallback when rust_g is unavailable).
/datum/map_generator/jungle_generator/generate_terrain(list/turfs)
	. = ..()
	var/height_seed = rand(0, 50000)
	var/humidity_seed = rand(0, 50000)
	var/heat_seed = rand(0, 50000)
	var/use_rust_g = core_rust_g_available()

	for(var/t in turfs) //Go through all the turfs and generate them
		var/turf/gen_turf = t
		var/drift_x = (gen_turf.x + rand(-BIOME_RANDOM_SQUARE_DRIFT, BIOME_RANDOM_SQUARE_DRIFT)) / perlin_zoom
		var/drift_y = (gen_turf.y + rand(-BIOME_RANDOM_SQUARE_DRIFT, BIOME_RANDOM_SQUARE_DRIFT)) / perlin_zoom

		var/height = use_rust_g ? clamp(text2num(rustg_noise_get_at_coordinates("[height_seed]", "[drift_x]", "[drift_y]")) || 0, 0, 1) : sample_fallback_noise(height_seed, drift_x, drift_y)


		var/datum/biome/selected_biome
		if(height <= 0.85) //If height is less than 0.85, we generate biomes based on the heat and humidity of the area.
			var/humidity = use_rust_g ? clamp(text2num(rustg_noise_get_at_coordinates("[humidity_seed]", "[drift_x]", "[drift_y]")) || 0, 0, 1) : sample_fallback_noise(humidity_seed, drift_x, drift_y)
			var/heat = use_rust_g ? clamp(text2num(rustg_noise_get_at_coordinates("[heat_seed]", "[drift_x]", "[drift_y]")) || 0, 0, 1) : sample_fallback_noise(heat_seed, drift_x, drift_y)
			var/heat_level //Type of heat zone we're in LOW-MEDIUM-HIGH
			var/humidity_level  //Type of humidity zone we're in LOW-MEDIUM-HIGH

			switch(heat)
				if(0 to 0.25)
					heat_level = BIOME_LOW_HEAT
				if(0.25 to 0.5)
					heat_level = BIOME_LOWMEDIUM_HEAT
				if(0.5 to 0.75)
					heat_level = BIOME_HIGHMEDIUM_HEAT
				else
					heat_level = BIOME_HIGH_HEAT
			switch(humidity)
				if(0 to 0.25)
					humidity_level = BIOME_LOW_HUMIDITY
				if(0.25 to 0.5)
					humidity_level = BIOME_LOWMEDIUM_HUMIDITY
				if(0.5 to 0.75)
					humidity_level = BIOME_HIGHMEDIUM_HUMIDITY
				else
					humidity_level = BIOME_HIGH_HUMIDITY
			selected_biome = possible_biomes[heat_level][humidity_level]
		else //Over 0.85; It's a mountain
			selected_biome = /datum/biome/mountain
		selected_biome = SSmapping.biomes[selected_biome] //Get the instance of this biome from SSmapping
		selected_biome?.generate_turf(gen_turf)
		CHECK_TICK

/turf/open/genturf
	name = "ungenerated turf"
	desc = "If you see this, and you're not a ghost, yell at coders"
	icon = 'icons/turf/debug.dmi'
	icon_state = "genturf"

/area/mine/junglegeneration
	name = "planet generation area"
	map_generator = /datum/map_generator/jungle_generator
	outdoors = TRUE

/area/mine/junglebase
	name = "jungle base area"
	outdoors = TRUE

