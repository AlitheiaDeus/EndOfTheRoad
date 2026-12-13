export const FACTIONS = {
  checkpoint_union: { id: "checkpoint_union", name: "Grind Authority", major: true },
  iron_marauders: { id: "iron_marauders", name: "Ropek Crew", major: true },
  frontier_folk: { id: "frontier_folk", name: "Cleat Runners", major: false },
  ash_cult: { id: "ash_cult", name: "Muro Order", major: true },
  alien_enclave: { id: "alien_enclave", name: "Valkavarde Enclave", major: true, alien_rival: "alien_directorate" },
  alien_directorate: { id: "alien_directorate", name: "Drega Directorate", major: true, alien_rival: "alien_enclave" }
};

export const HOSTILITY_TIERS = {
  calm: { id: "calm", label: "Quiet", enemy_scale: 0.85, ambush_mult: 0.6 },
  tense: { id: "tense", label: "Tense", enemy_scale: 1.0, ambush_mult: 1.0 },
  dangerous: { id: "dangerous", label: "Dangerous", enemy_scale: 1.2, ambush_mult: 1.35 },
  lethal: { id: "lethal", label: "Lethal", enemy_scale: 1.4, ambush_mult: 1.7 }
};

export const SETTLEMENT_TIERS = {
  large_city: {
    id: "large_city",
    label: "Walled City",
    gate_type: "full_checkpoint",
    security: "high",
    uses_faction_points: true,
    hostile_chance: 0.03,
    has_cops_and_jail: true,
    has_pitstop_facilities: true,
    desc: "Fortified lawful city with a full border checkpoint, pitstop facilities, patrols, and faction-point trade."
  },
  faction_town: {
    id: "faction_town",
    label: "Faction Town",
    gate_type: "favor_border",
    security: "medium",
    uses_faction_points: true,
    hostile_chance: 0.14,
    has_cops_and_jail: false,
    has_pitstop_facilities: false,
    desc: "Regional faction town guarded by a simple favor border. Accepts barter, labor, and faction points."
  },
  outpost: {
    id: "outpost",
    label: "Trade Outpost",
    gate_type: "favor_border",
    security: "medium",
    uses_faction_points: true,
    hostile_chance: 0.22,
    has_cops_and_jail: false,
    has_pitstop_facilities: false,
    desc: "Perimeter waystation with light border checks. Moderate security and regional faction traders."
  },
  open_camp: {
    id: "open_camp",
    label: "Open Settlement",
    gate_type: "open",
    security: "low",
    uses_faction_points: false,
    hostile_chance: 0.36,
    has_cops_and_jail: false,
    has_pitstop_facilities: false,
    desc: "Unwalled village or road camp. Completely open entry, pure barter/labor, and stray hostiles still wander in."
  }
};

// 6 Base Environment Zones — ALL eligible on New Game starting roll!
export const ZONE_ORDER = [
  "permafrost",
  "drought",
  "storm",
  "mycelium_forest",
  "urban_ruins",
  "frontier"
];

export const ZONES = {
  permafrost: {
    id: "permafrost",
    name: "Permafrost",
    shortName: "Permafrost",
    biomeTag: "Frozen",
    ecology: "human_collapse",
    scarcity: "sparse",
    defaultFaction: "checkpoint_union",
    weathers: ["Driving Sleet", "Whiteout Gusts", "Brittle Blue Freeze"],
    ambient_temp_target: 28,
    ambient_hygiene_drain: 0.4,
    integrity_wear_mult: 1.35,
    palette: {
      skyDayTop: "#7eb2cc", skyDayBot: "#eef8fc",
      skyNightTop: "#0f1c2e", skyNightBot: "#1f3a52",
      horizon: "#8ea4ae", mid: "#5d737e", road: "#36454f",
      stripe: "#c8d6db", particle: "rgba(238, 248, 252, 0.88)"
    },
    uiDark: {
      bg: "#0f1c2e", surface: "#1b232a", elevated: "#1f3a52", inset: "#0b1420",
      border: "#36454f", borderStrong: "#5d737e", ink: "#e9eff1", inkDim: "#8ea4ae",
      accent: "#7eb2cc", accentInk: "#0f1c2e"
    },
    uiLight: {
      bg: "#dce7ec", surface: "#e9eff1", elevated: "#eef8fc", inset: "#c8d6db",
      border: "#8ea4ae", borderStrong: "#5d737e", ink: "#1b232a", inkDim: "#36454f",
      accent: "#3d6b8c", accentInk: "#eef8fc"
    },
    barter_weights: {
      jerrycan: 1.6, hand_warmer: 1.8, hot_ration: 1.55,
      ration_pack: 1.4, dry_cloth: 1.25, tarp_tent: 1.35,
      canteen_full: 0.85, gun_oil: 0.9
    },
    stop_pool: ["pump_shed", "stranded_convoy", "timber_lodge", "scavenger_camp"],
    landmark: { id: "salt_dredge_ostrov", name: "Kaarivesi Salt-Dredge", stop_id: "salt_dredge_ostrov" },
    exposure_table: [
      { prob: 0.36, cond: "frostnip", msg: "Frost crept inside your cuffs overnight (Frostnip)." },
      { prob: 0.62, cond: "soaked_chill_rash", msg: "Meltwater pooled beneath your coat overnight (Soaked Chill Rash)." },
      { prob: 0.82, ambush: true, msg: "Roadside bandits stumbled onto your cold camp before dawn!" },
      { prob: 1.0, cond: null, msg: "The wind howled past, leaving you stiff but unharmed." }
    ]
  },

  drought: {
    id: "drought",
    name: "Drought",
    shortName: "Drought",
    biomeTag: "Arid",
    ecology: "human_collapse",
    scarcity: "sparse",
    defaultFaction: "iron_marauders",
    weathers: ["Alkali Heatwave", "Red Grit Gale", "Dry Sundown"],
    ambient_temp_target: 28,
    ambient_hygiene_drain: 1.1,
    integrity_wear_mult: 1.25,
    palette: {
      skyDayTop: "#5b7876", skyDayBot: "#ede6da",
      skyNightTop: "#1a222b", skyNightBot: "#364352",
      horizon: "#8c7862", mid: "#57493a", road: "#2b241d",
      stripe: "#c95126", particle: "rgba(196, 178, 153, 0.65)"
    },
    uiDark: {
      bg: "#1a222b", surface: "#2b241d", elevated: "#364352", inset: "#16120e",
      border: "#57493a", borderStrong: "#8c7862", ink: "#ede6da", inkDim: "#c4b299",
      accent: "#c95126", accentInk: "#ede6da"
    },
    uiLight: {
      bg: "#ede6da", surface: "#f5f0e6", elevated: "#fbf8f1", inset: "#dcd2c0",
      border: "#8c7862", borderStrong: "#57493a", ink: "#2b241d", inkDim: "#57493a",
      accent: "#c95126", accentInk: "#fbf8f1"
    },
    barter_weights: {
      canteen_full: 1.85, water_bottle: 1.7, gun_oil: 1.65,
      tobacco_flask: 1.55, spare_parts: 1.6, ammo_box: 1.5, jerrycan: 1.35
    },
    stop_pool: ["saloon", "dry_goods_garage", "wagon_convoy", "ranchstead", "raider_camp"],
    landmark: { id: "sunken_colosseum", name: "Drogue Pit", stop_id: "sunken_colosseum" },
    exposure_table: [
      { prob: 0.36, cond: "heat_exhaustion", msg: "Baked alkali winds dried you out before sunrise (Sunstroke Cramps)." },
      { prob: 0.62, cond: "minor_scrape", msg: "Wind-blown grit abraded exposed skin overnight (Road Scrape)." },
      { prob: 0.84, ambush: true, msg: "Marauder outriders spotted your silhouette against the mesa!" },
      { prob: 1.0, cond: null, msg: "Dry stars overhead; you slept through with grit in your teeth." }
    ]
  },

  storm: {
    id: "storm",
    name: "Storm",
    shortName: "Storm",
    biomeTag: "Squall",
    ecology: "human_collapse",
    scarcity: "sparse",
    defaultFaction: "checkpoint_union",
    weathers: ["Gale Downpour", "Crosswind Squall", "Flooded Tarmac"],
    ambient_temp_target: 20,
    ambient_hygiene_drain: 1.5,
    integrity_wear_mult: 1.3,
    palette: {
      skyDayTop: "#36454f", skyDayBot: "#8ea4ae",
      skyNightTop: "#0e151a", skyNightBot: "#1b232a",
      horizon: "#36454f", mid: "#1b232a", road: "#161c20",
      stripe: "#8ea4ae", particle: "rgba(191, 227, 242, 0.72)"
    },
    uiDark: {
      bg: "#12191e", surface: "#1b232a", elevated: "#28353f", inset: "#0d1216",
      border: "#36454f", borderStrong: "#5d737e", ink: "#e9eff1", inkDim: "#8ea4ae",
      accent: "#5b7876", accentInk: "#e9eff1"
    },
    uiLight: {
      bg: "#c8d6db", surface: "#dce5e8", elevated: "#e9eff1", inset: "#b4c5cc",
      border: "#5d737e", borderStrong: "#36454f", ink: "#1b232a", inkDim: "#36454f",
      accent: "#36454f", accentInk: "#e9eff1"
    },
    barter_weights: {
      tarp_tent: 1.85, dry_cloth: 1.75, rain_jacket: 1.7,
      hot_ration: 1.5, spare_parts: 1.55, duct_tape: 1.5
    },
    stop_pool: ["storm_shelter", "stranded_convoy", "pump_shed", "scavenger_camp"],
    landmark: { id: "squall_lighthouse", name: "Listsal Breakwater", stop_id: "squall_lighthouse" },
    exposure_table: [
      { prob: 0.45, cond: "soaked_chill_rash", msg: "Driving rain soaked through your bedroll overnight (Soaked Chill Rash)." },
      { prob: 0.68, cond: "sprained_ankle", msg: "Slick mud gave way as you scrambled from a flash culvert (Sprained Ankle)." },
      { prob: 0.84, ambush: true, msg: "Military deserters rushed your tarp under cover of thunder!" },
      { prob: 1.0, cond: null, msg: "Rain hammered all night, but your rig stayed upright." }
    ]
  },

  mycelium_forest: {
    id: "mycelium_forest",
    name: "Mycelium Forest",
    shortName: "Mycelium",
    biomeTag: "Spores",
    ecology: "mycelium",
    scarcity: "infinite_forage",
    hallucinogenic_spores: true,
    defaultFaction: "frontier_folk",
    weathers: ["Hallucinogenic Spore Drift", "Warm Canopy Drizzle", "Pollen Haze"],
    ambient_temp_target: 11,
    ambient_hygiene_drain: 2.3,
    integrity_wear_mult: 1.0,
    palette: {
      skyDayTop: "#5a6338", skyDayBot: "#b8a378",
      skyNightTop: "#1e191c", skyNightBot: "#3d2c3e",
      horizon: "#594a3c", mid: "#3d3322", road: "#221c14",
      stripe: "#a3b856", particle: "rgba(163, 184, 86, 0.75)"
    },
    uiDark: {
      bg: "#171412", surface: "#221c14", elevated: "#3d3322", inset: "#120f0d",
      border: "#594a3c", borderStrong: "#889456", ink: "#e6dcc5", inkDim: "#b8a378",
      accent: "#a3b856", accentInk: "#171412"
    },
    uiLight: {
      bg: "#e6dcc5", surface: "#efe9dc", elevated: "#f7f3ea", inset: "#d6cab0",
      border: "#8c7a6b", borderStrong: "#5a6338", ink: "#221c14", inkDim: "#594a3c",
      accent: "#4a6449", accentInk: "#f7f3ea"
    },
    barter_weights: {
      antiseptic: 1.85, dry_cloth: 1.7, salt_pouch: 1.65,
      flare: 1.45, machete: 1.6, painkiller: 1.5, hand_warmer: 0.75
    },
    stop_pool: ["stilt_village", "overgrown_greenhouse", "herbalist_camp", "vine_wreck"],
    landmark: { id: "bramwell_conservatory", name: "Rootstock Glasshouse", stop_id: "bramwell_conservatory" },
    exposure_table: [
      { prob: 0.34, cond: "spore_hallucination", msg: "Bright yellow spores seeped into your sleep (Spore Hallucination)." },
      { prob: 0.58, cond: "spore_cough", msg: "Dense puff-spores clogged your lungs overnight (Spore Cough)." },
      { prob: 0.78, cond: "scorpion_venom", msg: "A venomous mutated crawler stung your wrist in the dark (Beast Venom)." },
      { prob: 0.90, ambush: true, msg: "Poisonous fungal beasts lunged out of the undergrowth!" },
      { prob: 1.0, cond: null, msg: "Damp night, though the beasts stayed clear of your camp." }
    ]
  },

  urban_ruins: {
    id: "urban_ruins",
    name: "Urban Ruins",
    shortName: "Ruins",
    biomeTag: "Z-Virus",
    ecology: "z_virus_and_cult",
    scarcity: "abundant",
    loud_raid_reinforcement: true,
    rep_swing_mult: 1.4,
    defaultFaction: "ash_cult",
    weathers: ["Rot Fog", "Soot Drizzle", "Censer Haze"],
    ambient_temp_target: 14,
    ambient_hygiene_drain: 1.7,
    integrity_wear_mult: 1.15,
    palette: {
      skyDayTop: "#544943", skyDayBot: "#b8aa93",
      skyNightTop: "#16171a", skyNightBot: "#2c2a29",
      horizon: "#4d483f", mid: "#4c5942", road: "#262420",
      stripe: "#c97b42", particle: "rgba(222, 214, 198, 0.52)"
    },
    uiDark: {
      bg: "#16171a", surface: "#262420", elevated: "#2c2a29", inset: "#121214",
      border: "#544943", borderStrong: "#8f563b", ink: "#ded6c6", inkDim: "#b8aa93",
      accent: "#c97b42", accentInk: "#16171a"
    },
    uiLight: {
      bg: "#ded6c6", surface: "#ebe6d8", elevated: "#f5f1e8", inset: "#ccc2ae",
      border: "#8c7f6a", borderStrong: "#544943", ink: "#262420", inkDim: "#4d483f",
      accent: "#8f563b", accentInk: "#f5f1e8"
    },
    barter_weights: {
      ammo_box: 1.8, bandage: 1.65, antiseptic: 1.75,
      flare: 1.65, ritual_relic: 1.7, cloth_mask: 1.55
    },
    stop_pool: ["gas_station", "barricade", "basement_holdout", "cult_compound", "roadside_shrine"],
    landmark: { id: "quarantine_hospital", name: "Kovcal Triage Block", stop_id: "quarantine_hospital" },
    exposure_table: [
      { prob: 0.42, ambush: true, msg: "Z-Virus infected swarmed your unguarded camp!" },
      { prob: 0.72, cond: "necrotic_bite", msg: "An infected hand clawed through your tarp (Z-Virus Scratch)." },
      { prob: 0.88, cond: "smoke_inhalation", msg: "Cultist braziers filled the alley with bitter ash (Incense & Ash Cough)." },
      { prob: 1.0, cond: null, msg: "Distant groans and bells echoed across the mall roof, but nothing found you." }
    ]
  },

  frontier: {
    id: "frontier",
    name: "Frontier",
    shortName: "Frontier",
    biomeTag: "Alien",
    ecology: "warring_aliens",
    scarcity: "high_tech",
    anomalous_travel: true,
    language_barrier: true,
    patrol_torch_damage: 18,
    oopsie_mult: 2.2,
    defaultFaction: "alien_enclave",
    weathers: ["Static Ion Mist", "Upward Dust Shear", "Orbital Searchbeam Haze"],
    ambient_temp_target: 16,
    ambient_hygiene_drain: 0.9,
    integrity_wear_mult: 1.15,
    palette: {
      skyDayTop: "#2d5d9f", skyDayBot: "#dce8f2",
      skyNightTop: "#12192c", skyNightBot: "#1d3566",
      horizon: "#964b32", mid: "#5c2c22", road: "#291916",
      stripe: "#9abed9", particle: "rgba(154, 190, 217, 0.78)"
    },
    uiDark: {
      bg: "#12192c", surface: "#181b1e", elevated: "#291916", inset: "#0e1320",
      border: "#434750", borderStrong: "#588ec9", ink: "#e6d7bd", inkDim: "#9abed9",
      accent: "#588ec9", accentInk: "#12192c"
    },
    uiLight: {
      bg: "#dce8f2", surface: "#e6e7e8", elevated: "#f2f4f5", inset: "#c4d4e0",
      border: "#588ec9", borderStrong: "#2d5d9f", ink: "#12192c", inkDim: "#31383d",
      accent: "#2d5d9f", accentInk: "#f2f4f5"
    },
    barter_weights: {
      scrap_electronics: 1.85, bio_sample: 1.9, xenotech_relay: 1.75,
      battery_cell: 1.75, shield_plate: 1.85, burn_gel: 1.8
    },
    stop_pool: ["crash_crater", "salvage_yard", "enclave_skiff", "directorate_pylon", "drone_wreck"],
    landmark: { id: "glass_monolith", name: "Valkavarde Cairn", stop_id: "glass_monolith" },
    exposure_table: [
      { prob: 0.34, cond: "anomalous_vertigo", msg: "A midnight gravity wave flipped your stomach sideways (Gravity Vertigo)." },
      { prob: 0.62, cond: "plasma_burn", msg: "A stray orbital lance scorched your shelter before dawn (Plasma Burn)." },
      { prob: 0.82, ambush: true, msg: "An alien patrol swept your perimeter!" },
      { prob: 1.0, cond: null, msg: "Silent blue arcs hummed overhead without incident." }
    ]
  }
};
