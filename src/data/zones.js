export const FACTIONS = {
  checkpoint_union: { id: "checkpoint_union", name: "Grind Authority" },
  iron_marauders: { id: "iron_marauders", name: "Ropek Crew" },
  frontier_folk: { id: "frontier_folk", name: "Cleat Runners" },
  ash_cult: { id: "ash_cult", name: "Muro Order" }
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
    name: "Listsal Flats",
    shortName: "Listsal",
    biomeTag: "Frozen",
    weathers: ["Driving Sleet", "Whiteout Gusts", "Brittle Blue Freeze"],
    ambient_temp_target: 28,
    ambient_hygiene_drain: 0.4,
    integrity_wear_mult: 1.35,
    // Palettes: Listsal + Frozen (color_swatches.html)
    palette: {
      skyDayTop: "#7eb2cc",
      skyDayBot: "#eef8fc",
      skyNightTop: "#0f1c2e",
      skyNightBot: "#1f3a52",
      horizon: "#8ea4ae",
      mid: "#5d737e",
      road: "#36454f",
      stripe: "#c8d6db",
      particle: "rgba(238, 248, 252, 0.88)"
    },
    ui: {
      polarity: "light",
      bg: "#dce7ec",
      surface: "#e9eff1",
      elevated: "#eef8fc",
      inset: "#c8d6db",
      border: "#8ea4ae",
      borderStrong: "#5d737e",
      ink: "#1b232a",
      inkDim: "#36454f",
      accent: "#3d6b8c",
      accentInk: "#eef8fc"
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
      name: "Kaarivesi Salt-Dredge",
      stop_id: "salt_dredge_ostrov"
    },
    exposure_table: [
      { prob: 0.36, cond: "frostnip", msg: "Frost crept inside your cuffs during rough sleep (Frostnip)." },
      { prob: 0.62, cond: "soaked_chill_rash", msg: "Meltwater pooled beneath your coat overnight (Soaked Chill Rash)." },
      { prob: 0.82, ambush: true, msg: "Ropek ice-scavengers stumbled onto your cold camp before dawn!" },
      { prob: 1.0, cond: null, msg: "The wind howled past, leaving you stiff but unharmed." }
    ]
  },

  fungal_overgrowth: {
    id: "fungal_overgrowth",
    name: "Cambium Reach",
    shortName: "Cambium",
    biomeTag: "Fungal",
    weathers: ["Spore Mist", "Warm Canopy Drizzle", "Pollen Haze"],
    ambient_temp_target: 11,
    ambient_hygiene_drain: 2.2,
    integrity_wear_mult: 1.0,
    // Palettes: Cambium + Fungal (color_swatches.html)
    palette: {
      skyDayTop: "#5a6338",
      skyDayBot: "#b8a378",
      skyNightTop: "#1e191c",
      skyNightBot: "#3d2c3e",
      horizon: "#594a3c",
      mid: "#3d3322",
      road: "#221c14",
      stripe: "#a3b856",
      particle: "rgba(163, 184, 86, 0.72)"
    },
    ui: {
      polarity: "dark",
      bg: "#1e191c",
      surface: "#221c14",
      elevated: "#3d3322",
      inset: "#17130f",
      border: "#594a3c",
      borderStrong: "#889456",
      ink: "#e6dcc5",
      inkDim: "#b8a378",
      accent: "#a3b856",
      accentInk: "#1e191c"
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
      name: "Rootstock Glasshouse",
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
    name: "Kovcal Ward",
    shortName: "Kovcal",
    biomeTag: "Ruins",
    weathers: ["Rot Fog", "Bile Drizzle", "Soot Stagnation"],
    ambient_temp_target: 14,
    ambient_hygiene_drain: 1.8,
    integrity_wear_mult: 1.15,
    loud_raid_reinforcement: true,
    // Palettes: Kovcal + Ruins (color_swatches.html)
    palette: {
      skyDayTop: "#544943",
      skyDayBot: "#b8aa93",
      skyNightTop: "#16171a",
      skyNightBot: "#2c2a29",
      horizon: "#4d483f",
      mid: "#4c5942",
      road: "#262420",
      stripe: "#c97b42",
      particle: "rgba(222, 214, 198, 0.52)"
    },
    ui: {
      polarity: "dark",
      bg: "#16171a",
      surface: "#262420",
      elevated: "#2c2a29",
      inset: "#1b1a18",
      border: "#544943",
      borderStrong: "#8f563b",
      ink: "#ded6c6",
      inkDim: "#b8aa93",
      accent: "#c97b42",
      accentInk: "#16171a"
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
      name: "Kovcal Triage Block",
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
    name: "Muro Parish",
    shortName: "Muro",
    biomeTag: "Parish",
    weathers: ["Censer Haze", "Ash Flurries", "Red Vigil Dusk"],
    ambient_temp_target: 16,
    ambient_hygiene_drain: 1.2,
    integrity_wear_mult: 1.05,
    rep_swing_mult: 1.5,
    // Palettes: Muro + Parish (color_swatches.html)
    palette: {
      skyDayTop: "#4a1e24",
      skyDayBot: "#b5b2a8",
      skyNightTop: "#1d181a",
      skyNightBot: "#4a1e24",
      horizon: "#52514e",
      mid: "#524d47",
      road: "#2b2b2b",
      stripe: "#bfa87a",
      particle: "rgba(237, 228, 211, 0.58)"
    },
    ui: {
      polarity: "dark",
      bg: "#1d181a",
      surface: "#2b2b2b",
      elevated: "#4a1e24",
      inset: "#171415",
      border: "#524d47",
      borderStrong: "#8f7744",
      ink: "#ede4d3",
      inkDim: "#b5b2a8",
      accent: "#bfa87a",
      accentInk: "#1d181a"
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
      name: "Muro Bell-House",
      stop_id: "ashen_cathedral"
    },
    exposure_table: [
      { prob: 0.38, cond: "smoke_inhalation", msg: "Bitter resin smoke drifted from nearby braziers (Incense & Ash Cough)." },
      { prob: 0.74, ambush: true, msg: "Unmasked Muro outriders challenged your camp at lantern-point!" },
      { prob: 0.88, cond: "cracked_rib", msg: "You tumbled down a shrine embankment fleeing torchbearers (Cracked Rib)." },
      { prob: 1.0, cond: null, msg: "Chants faded across the ridge; your camp went unnoticed." }
    ]
  },

  alien_frontier: {
    id: "alien_frontier",
    name: "Valkavarde",
    shortName: "Valkavarde",
    biomeTag: "Frontier",
    weathers: ["Static Ion Mist", "Upward Dust Shear", "Quartz Twilight"],
    ambient_temp_target: 14,
    ambient_hygiene_drain: 0.7,
    integrity_wear_mult: 1.1,
    anomalous_travel: true,
    oopsie_mult: 3.0,
    // Palettes: Frontier + mineral sky-quartz (color_swatches.html)
    palette: {
      skyDayTop: "#2d5d9f",
      skyDayBot: "#dce8f2",
      skyNightTop: "#12192c",
      skyNightBot: "#1d3566",
      horizon: "#964b32",
      mid: "#5c2c22",
      road: "#291916",
      stripe: "#9abed9",
      particle: "rgba(154, 190, 217, 0.78)"
    },
    ui: {
      polarity: "dark",
      bg: "#12192c",
      surface: "#291916",
      elevated: "#5c2c22",
      inset: "#1a1314",
      border: "#964b32",
      borderStrong: "#588ec9",
      ink: "#e6d7bd",
      inkDim: "#bfa273",
      accent: "#588ec9",
      accentInk: "#12192c"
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
      name: "Valkavarde Cairn",
      stop_id: "glass_monolith"
    },
    exposure_table: [
      { prob: 0.42, cond: "anomalous_vertigo", msg: "A midnight gravity wave flipped your stomach sideways (Gravity Shear Vertigo)." },
      { prob: 0.68, cond: "soaked_chill_rash", msg: "Condensing blue dew corroded your outer seams (Soaked Chill Rash)." },
      { prob: 0.84, ambush: true, msg: "Rival salvage crews probed your camp perimeter!" },
      { prob: 1.0, cond: null, msg: "Silent blue arcs hummed overhead without incident." }
    ]
  },

  alien_occupation: {
    id: "alien_occupation",
    name: "Drega Grid",
    shortName: "Drega",
    biomeTag: "Sector",
    weathers: ["Orbital Ashfall", "Searchbeam Haze", "Thermal Scorch"],
    ambient_temp_target: 22,
    ambient_hygiene_drain: 1.4,
    integrity_wear_mult: 1.35,
    patrol_torch_damage: 24,
    // Palettes: Sector + touchstone steel (color_swatches.html)
    palette: {
      skyDayTop: "#31383d",
      skyDayBot: "#9cb4bf",
      skyNightTop: "#121316",
      skyNightBot: "#25272c",
      horizon: "#4b5748",
      mid: "#31383d",
      road: "#181b1e",
      stripe: "#d4942a",
      particle: "rgba(212, 148, 42, 0.70)"
    },
    ui: {
      polarity: "dark",
      bg: "#121316",
      surface: "#181b1e",
      elevated: "#31383d",
      inset: "#101214",
      border: "#434750",
      borderStrong: "#6b7a85",
      ink: "#e6e7e8",
      inkDim: "#9cb4bf",
      accent: "#d4942a",
      accentInk: "#121316"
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
      name: "Drega Relay Tower",
      stop_id: "orbital_citadel_spire"
    },
    exposure_table: [
      { prob: 0.42, ambush: true, msg: "An armored patrol swept your camp and torched your frame!" },
      { prob: 0.74, cond: "plasma_burn", msg: "A stray seeker lance grazed your shelter before dawn (Orbital Plasma Burn)." },
      { prob: 0.88, cond: "deep_laceration", msg: "Falling slag shrapnel sliced your shoulder (Deep Laceration)." },
      { prob: 1.0, cond: null, msg: "You hugged a drainage culvert while searchbeams swept overhead." }
    ]
  },

  wild_west: {
    id: "wild_west",
    name: "Drogue Basin",
    shortName: "Drogue",
    biomeTag: "Basin",
    weathers: ["Alkali Heatwave", "Red Grit Gale", "Dry Sundown"],
    ambient_temp_target: 26,
    ambient_hygiene_drain: 1.1,
    integrity_wear_mult: 1.25,
    // Palettes: Drogue + Basin (color_swatches.html)
    palette: {
      skyDayTop: "#5b7876",
      skyDayBot: "#ede6da",
      skyNightTop: "#1a222b",
      skyNightBot: "#364352",
      horizon: "#8c7862",
      mid: "#57493a",
      road: "#2b241d",
      stripe: "#c95126",
      particle: "rgba(196, 178, 153, 0.65)"
    },
    ui: {
      polarity: "dark",
      bg: "#1a222b",
      surface: "#2b241d",
      elevated: "#364352",
      inset: "#1d1813",
      border: "#57493a",
      borderStrong: "#8c7862",
      ink: "#ede6da",
      inkDim: "#c4b299",
      accent: "#c95126",
      accentInk: "#ede6da"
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
      name: "Drogue Pit",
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
