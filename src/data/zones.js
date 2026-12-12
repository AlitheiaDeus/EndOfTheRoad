export const FACTIONS = {
  checkpoint_union: { id: "checkpoint_union", name: "Kilnwall Union" },
  iron_marauders: { id: "iron_marauders", name: "Red-Axle Marauders" },
  frontier_folk: { id: "frontier_folk", name: "Roadside Freeholders" },
  ash_cult: { id: "ash_cult", name: "Cinder Choir" }
};

export const ZONE_ORDER = [
  "frosted_over",
  "fungal_overgrowth",
  "infested_ruins",
  "cultist_territories",
  "alien_frontier",
  "alien_occupation",
  "wild_west"
];

export const ZONES = {
  frosted_over: {
    id: "frosted_over",
    name: "Permafrost / Frosted Over",
    shortName: "Permafrost",
    weathers: ["Driving Sleet", "Whiteout Gusts", "Brittle Blue Freeze"],
    ambient_temp_target: 28,
    ambient_hygiene_drain: 0.4,
    integrity_wear_mult: 1.35,
    palette: {
      skyDayTop: "#546b7d", skyDayBot: "#9ab0bd",
      skyNightTop: "#0f1822", skyNightBot: "#203142",
      horizon: "#3b4c5a", mid: "#283540", road: "#2c3138",
      stripe: "#7d93a3", particle: "rgba(226, 240, 250, 0.78)"
    },
    barter_weights: {
      jerrycan: 1.55, hand_warmer: 1.75, hot_ration: 1.5,
      ration_pack: 1.35, dry_cloth: 1.25, tarp_tent: 1.3,
      canteen_full: 0.85, gun_oil: 0.9
    },
    stop_pool: [
      "geothermal_outpost",
      "stranded_snow_convoy",
      "abandoned_ski_lodge",
      "ice_scavenger_camp"
    ],
    landmark: {
      id: "salt_dredge_ostrov",
      name: "Salt-Dredge Ostrov",
      stop_id: "salt_dredge_ostrov"
    },
    exposure_table: [
      { prob: 0.36, cond: "frostnip", msg: "Frost crept inside your cuffs during rough sleep (Frostnip)." },
      { prob: 0.62, cond: "soaked_chill_rash", msg: "Meltwater pooled beneath your coat overnight (Soaked Chill Rash)." },
      { prob: 0.82, ambush: true, msg: "Ice-scavengers stumbled onto your cold camp before dawn!" },
      { prob: 1.0, cond: null, msg: "The wind howled past, leaving you stiff but unharmed." }
    ]
  },

  fungal_overgrowth: {
    id: "fungal_overgrowth",
    name: "Fungal / Botanical Overgrowth",
    shortName: "Fungal",
    weathers: ["Spore Mist", "Warm Canopy Drizzle", "Pollen Haze"],
    ambient_temp_target: 11,
    ambient_hygiene_drain: 2.2,
    integrity_wear_mult: 1.0,
    palette: {
      skyDayTop: "#364f47", skyDayBot: "#6d8873",
      skyNightTop: "#101b18", skyNightBot: "#1e332a",
      horizon: "#294037", mid: "#1b2e26", road: "#292e27",
      stripe: "#6a8061", particle: "rgba(182, 212, 134, 0.65)"
    },
    barter_weights: {
      antiseptic: 1.8, dry_cloth: 1.7, salt_pouch: 1.65,
      flare: 1.4, machete: 1.55, bandage: 1.25,
      hand_warmer: 0.75
    },
    stop_pool: [
      "canopy_stilt_village",
      "overgrown_greenhouse",
      "herbalist_camp",
      "vine_choked_wreck"
    ],
    landmark: {
      id: "bramwell_conservatory",
      name: "Bramwell Conservatory",
      stop_id: "bramwell_conservatory"
    },
    exposure_table: [
      { prob: 0.40, cond: "spore_cough", msg: "Yellow puff-spores drifted into your lungs overnight (Spore Cough)." },
      { prob: 0.72, cond: "soaked_chill_rash", msg: "Wet moss crept through your seams (Soaked Chill Rash)." },
      { prob: 0.86, ambush: true, msg: "Stalker scavengers crept out of the canopy mist!" },
      { prob: 1.0, cond: null, msg: "Damp night, though the fungal tide stayed off your mat." }
    ]
  },

  infested_ruins: {
    id: "infested_ruins",
    name: "Infested / Necrotic Ruins",
    shortName: "Necrotic Ruins",
    weathers: ["Rot Fog", "Bile Drizzle", "Soot Stagnation"],
    ambient_temp_target: 14,
    ambient_hygiene_drain: 1.8,
    integrity_wear_mult: 1.15,
    loud_raid_reinforcement: true,
    palette: {
      skyDayTop: "#3d3f39", skyDayBot: "#6e7164",
      skyNightTop: "#101110", skyNightBot: "#242620",
      horizon: "#2e302a", mid: "#1f211d", road: "#2a2926",
      stripe: "#7a7767", particle: "rgba(190, 198, 162, 0.45)"
    },
    barter_weights: {
      ammo_box: 1.8, bandage: 1.65, antiseptic: 1.75,
      flare: 1.65, painkiller: 1.4, machete: 1.35,
      ritual_relic: 0.8
    },
    stop_pool: [
      "fortified_gas_station",
      "quarantine_barricade",
      "survivor_basement",
      "scavenging_party"
    ],
    landmark: {
      id: "quarantine_hospital",
      name: "Mercy Quarantine Ward",
      stop_id: "quarantine_hospital"
    },
    exposure_table: [
      { prob: 0.45, ambush: true, msg: "Shamblers and nocturnal looters swarmed your unguarded camp!" },
      { prob: 0.76, cond: "necrotic_bite", msg: "Something crawled under your blanket and bit your calf (Necrotic Ruin Bite)." },
      { prob: 0.90, cond: "deep_laceration", msg: "Sharp rebar tore your arm as you scrambled away from prowlers (Deep Laceration)." },
      { prob: 1.0, cond: null, msg: "Distant groans echoed down the blocks, but nothing found your bedroll." }
    ]
  },

  cultist_territories: {
    id: "cultist_territories",
    name: "Cultist Territories",
    shortName: "Cultist Turf",
    weathers: ["Censer Haze", "Ash Flurries", "Red Vigil Dusk"],
    ambient_temp_target: 16,
    ambient_hygiene_drain: 1.2,
    integrity_wear_mult: 1.05,
    rep_swing_mult: 1.5,
    palette: {
      skyDayTop: "#522b36", skyDayBot: "#9a5d54",
      skyNightTop: "#190c12", skyNightBot: "#361822",
      horizon: "#402129", mid: "#2a141a", road: "#2f2426",
      stripe: "#a66d5e", particle: "rgba(235, 160, 118, 0.58)"
    },
    barter_weights: {
      ritual_relic: 1.85, dry_cloth: 1.5, canteen_full: 1.55,
      cloth_mask: 1.65, tobacco_flask: 1.4, salt_pouch: 1.35,
      scrap_electronics: 0.8
    },
    stop_pool: [
      "ritual_compound",
      "roadside_shrine",
      "zealot_patrol",
      "tribute_tollbooth"
    ],
    landmark: {
      id: "ashen_cathedral",
      name: "Ashen Bell Cathedral",
      stop_id: "ashen_cathedral"
    },
    exposure_table: [
      { prob: 0.38, cond: "smoke_inhalation", msg: "Bitter resin smoke drifted from nearby braziers (Incense & Ash Cough)." },
      { prob: 0.74, ambush: true, msg: "Unmasked zealot outriders challenged your camp at lantern-point!" },
      { prob: 0.88, cond: "cracked_rib", msg: "You tumbled down a shrine embankment fleeing torchbearers (Cracked Rib)." },
      { prob: 1.0, cond: null, msg: "Chants faded across the ridge; your camp went unnoticed." }
    ]
  },

  alien_frontier: {
    id: "alien_frontier",
    name: "Alien Frontier (Neutral / Strange)",
    shortName: "Alien Frontier",
    weathers: ["Static Ion Mist", "Upward Dust Shear", "Prism Twilight"],
    ambient_temp_target: 14,
    ambient_hygiene_drain: 0.7,
    integrity_wear_mult: 1.1,
    anomalous_travel: true,
    oopsie_mult: 3.0,
    palette: {
      skyDayTop: "#274e5e", skyDayBot: "#68b0ab",
      skyNightTop: "#0a1820", skyNightBot: "#173842",
      horizon: "#22464f", mid: "#173138", road: "#283238",
      stripe: "#70c7be", particle: "rgba(130, 245, 224, 0.7)"
    },
    barter_weights: {
      scrap_electronics: 1.8, scrap_metal: 1.55, bio_sample: 1.85,
      xenotech_relay: 1.6, battery_cell: 1.45,
      tobacco_flask: 0.75
    },
    stop_pool: [
      "crash_crater",
      "xenotech_salvage_yard",
      "silent_obelisk",
      "alien_trader_skiff"
    ],
    landmark: {
      id: "glass_monolith",
      name: "Harmonic Glass Monolith",
      stop_id: "glass_monolith"
    },
    exposure_table: [
      { prob: 0.42, cond: "anomalous_vertigo", msg: "A midnight gravity wave flipped your stomach sideways (Gravity Shear Vertigo)." },
      { prob: 0.68, cond: "soaked_chill_rash", msg: "Condensing blue dew corroded your outer seams (Soaked Chill Rash)." },
      { prob: 0.84, ambush: true, msg: "Rival xenotech scavengers probed your camp perimeter!" },
      { prob: 1.0, cond: null, msg: "Silent cyan auroras hummed overhead without incident." }
    ]
  },

  alien_occupation: {
    id: "alien_occupation",
    name: "Hostile Alien Occupation",
    shortName: "Occupation",
    weathers: ["Orbital Ashfall", "Ion Searchbeam Haze", "Thermal Scorch"],
    ambient_temp_target: 22,
    ambient_hygiene_drain: 1.4,
    integrity_wear_mult: 1.35,
    patrol_torch_damage: 24,
    palette: {
      skyDayTop: "#26213b", skyDayBot: "#6e3d56",
      skyNightTop: "#0b0914", skyNightBot: "#241428",
      horizon: "#2f2238", mid: "#1d1424", road: "#28232c",
      stripe: "#c95b7a", particle: "rgba(255, 118, 148, 0.65)"
    },
    barter_weights: {
      ammo_box: 1.75, battery_cell: 1.85, shield_plate: 1.9,
      flare: 1.45, stim_ampoule: 1.5, scrap_electronics: 1.35,
      salt_pouch: 0.7
    },
    stop_pool: [
      "suppression_pylon",
      "harvester_drone_wreck",
      "bunker_resistance_cell",
      "scorched_ruins"
    ],
    landmark: {
      id: "orbital_citadel_spire",
      name: "Orbital Relay Spire",
      stop_id: "orbital_citadel_spire"
    },
    exposure_table: [
      { prob: 0.42, ambush: true, msg: "An armored harvester patrol swept your camp and torched your frame!" },
      { prob: 0.74, cond: "plasma_burn", msg: "A stray seeker lance grazed your shelter before dawn (Orbital Plasma Burn)." },
      { prob: 0.88, cond: "deep_laceration", msg: "Falling slag shrapnel sliced your shoulder (Deep Laceration)." },
      { prob: 1.0, cond: null, msg: "You hugged a drainage culvert while searchbeams swept overhead." }
    ]
  },

  wild_west: {
    id: "wild_west",
    name: "Wild West / Dustbowl",
    shortName: "Dustbowl",
    weathers: ["Alkali Heatwave", "Red Grit Gale", "Dry Sundown"],
    ambient_temp_target: 26,
    ambient_hygiene_drain: 1.1,
    integrity_wear_mult: 1.25,
    palette: {
      skyDayTop: "#7d5336", skyDayBot: "#d49a6a",
      skyNightTop: "#1c1317", skyNightBot: "#3a2523",
      horizon: "#5b3b2c", mid: "#422a20", road: "#453328",
      stripe: "#a37b5a", particle: "rgba(218, 168, 118, 0.55)"
    },
    barter_weights: {
      canteen_full: 1.75, gun_oil: 1.65, tobacco_flask: 1.55,
      spare_parts: 1.6, ammo_box: 1.5, jerrycan: 1.3,
      salt_pouch: 0.7
    },
    stop_pool: [
      "dustbowl_saloon",
      "frontier_dry_goods",
      "stagecoach_convoy",
      "windmill_ranchstead",
      "marauder_camp"
    ],
    landmark: {
      id: "sunken_colosseum",
      name: "Sunken Colosseum",
      stop_id: "sunken_colosseum"
    },
    exposure_table: [
      { prob: 0.34, cond: "scorpion_venom", msg: "A pale bark scorpion slipped into your boot (Scorpion Venom)." },
      { prob: 0.64, cond: "heat_exhaustion", msg: "Baked alkali winds dried you out before sunrise (Sunstroke Cramps)." },
      { prob: 0.86, ambush: true, msg: "Outriders spotted your silhouette against the mesa!" },
      { prob: 1.0, cond: null, msg: "Dry stars overhead; you slept through with grit in your teeth." }
    ]
  }
};
