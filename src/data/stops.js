export const STOP_ARCHETYPES = {
  // Permafrost / Frosted Over
  geothermal_outpost: {
    id: "geothermal_outpost",
    name: "Geothermal Pump Outpost",
    npc: "Maren (Pipewright)",
    faction: "frontier_folk",
    archetype: "engineers",
    vignette: "geothermal",
    clue_chance: 0.55,
    desc: "Hissing steam vents warm a corrugated shed. Maren trades warmth, repairs, and spare parts.",
    services: ["warm_up", "bath", "repair", "rest_rented", "labor_trade"],
    stock: ["hand_warmer", "jerrycan", "spare_parts", "hot_ration", "dry_cloth"],
    price_bias: { spare_parts: 1.35, jerrycan: 1.35, hand_warmer: 1.2 },
    defenders: [
      { name: "Pipewright Guard", hp: 38, atk: 9, def: 3 },
      { name: "Boiler Hand", hp: 32, atk: 7, def: 2 }
    ],
    loot: ["spare_parts", "jerrycan", "hand_warmer", "hot_ration"]
  },
  stranded_snow_convoy: {
    id: "stranded_snow_convoy",
    name: "Stranded Snow-Convoy",
    npc: "Tomasz (Convoy Master)",
    faction: "checkpoint_union",
    archetype: "convoy",
    vignette: "convoy",
    clue_chance: 0.65,
    desc: "Two half-tracks jackknifed in drift snow. Willing to barter rations or hire hands.",
    services: ["rest_rough_safe", "hire_convoy", "labor_trade"],
    stock: ["ration_pack", "canteen_full", "bandage", "ammo_box", "transit_permit"],
    price_bias: { jerrycan: 1.5, spare_parts: 1.5, hand_warmer: 1.4 },
    defenders: [
      { name: "Convoy Rifleman", hp: 44, atk: 11, def: 4 },
      { name: "Convoy Driver", hp: 34, atk: 8, def: 3 },
      { name: "Union Outrider", hp: 40, atk: 10, def: 3 }
    ],
    loot: ["ammo_box", "ration_pack", "transit_permit", "bandage", "jerrycan"]
  },
  abandoned_ski_lodge: {
    id: "abandoned_ski_lodge",
    name: "Abandoned Timber Lodge",
    npc: "Empty Hearth",
    faction: "frontier_folk",
    archetype: "ruin",
    vignette: "lodge",
    clue_chance: 0.7,
    desc: "Shattered veranda glass overlooking dead pines. Quiet shelter, scavengable lockers, stray squatters.",
    services: ["rest_rented", "bathroom"],
    stock: ["dry_cloth", "tarp_tent"],
    price_bias: {},
    defenders: [
      { name: "Lodge Squatter", hp: 30, atk: 8, def: 2 },
      { name: "Desperate Looter", hp: 34, atk: 9, def: 2 }
    ],
    loot: ["dry_cloth", "hand_warmer", "tarp_tent", "cloth_mask", "tobacco_flask"]
  },
  ice_scavenger_camp: {
    id: "ice_scavenger_camp",
    name: "Ice-Scavenger Camp",
    npc: "Hector (Scrapper)",
    faction: "iron_marauders",
    archetype: "scavengers",
    vignette: "camp",
    clue_chance: 0.45,
    desc: "Oil drums burning blue over frozen asphalt. Tough crowd; hires out raiding hands.",
    services: ["hire_convoy", "warm_up"],
    stock: ["cloth_mask", "flare", "machete", "scrap_metal", "painkiller"],
    price_bias: { ration_pack: 1.55, hot_ration: 1.65, ammo_box: 1.35 },
    defenders: [
      { name: "Red-Axle Bruiser", hp: 42, atk: 11, def: 3 },
      { name: "Ice Scav", hp: 33, atk: 9, def: 2 },
      { name: "Sledge Sentry", hp: 46, atk: 10, def: 4 }
    ],
    loot: ["machete", "flare", "cloth_mask", "ammo_box", "jerrycan"]
  },

  // Fungal / Botanical Overgrowth
  canopy_stilt_village: {
    id: "canopy_stilt_village",
    name: "Canopy Stilt-Village",
    npc: "Bess (Steward)",
    faction: "frontier_folk",
    archetype: "settlement",
    vignette: "canopy",
    clue_chance: 0.65,
    desc: "Plank walkways lashed above damp fern-rot. Clean towels, dry bunks, and pest-clearing work.",
    services: ["bath", "bathroom", "rest_rented", "labor_trade", "clinic_light"],
    stock: ["dry_cloth", "salt_pouch", "antiseptic", "hot_ration", "cloth_mask"],
    price_bias: { antiseptic: 1.5, dry_cloth: 1.45, flare: 1.35 },
    defenders: [
      { name: "Stilt Watchman", hp: 38, atk: 9, def: 3 },
      { name: "Canopy Slinger", hp: 34, atk: 10, def: 2 }
    ],
    loot: ["dry_cloth", "antiseptic", "salt_pouch", "bandage"]
  },
  overgrown_greenhouse: {
    id: "overgrown_greenhouse",
    name: "Overgrown Glasshouse",
    npc: "Sora (Botanist)",
    faction: "frontier_folk",
    archetype: "botanists",
    vignette: "greenhouse",
    clue_chance: 0.75,
    desc: "Condensation drips off cracked iron ribs. Rich in medicine, rich in spores.",
    services: ["clinic_light", "labor_trade"],
    stock: ["antiseptic", "painkiller", "stim_ampoule", "splint", "bio_sample"],
    price_bias: { salt_pouch: 1.6, dry_cloth: 1.5, machete: 1.45 },
    defenders: [
      { name: "Glasshouse Keeper", hp: 36, atk: 9, def: 3 },
      { name: "Spore Harvester", hp: 35, atk: 10, def: 2 }
    ],
    loot: ["antiseptic", "stim_ampoule", "splint", "painkiller", "bio_sample"]
  },
  herbalist_camp: {
    id: "herbalist_camp",
    name: "Herbalist Smoke-Camp",
    npc: "Dr. Lin (Field Medic)",
    faction: "checkpoint_union",
    archetype: "medic",
    vignette: "camp",
    clue_chance: 0.5,
    desc: "Juniper smoke keeps the mold off tarps. Offers proper wound dressing and stims.",
    services: ["clinic_light", "bath", "warm_up"],
    stock: ["bandage", "antiseptic", "splint", "painkiller", "stim_ampoule"],
    price_bias: { ration_pack: 1.4, dry_cloth: 1.5, scrap_metal: 1.2 },
    defenders: [
      { name: "Union Orderly", hp: 36, atk: 8, def: 3 },
      { name: "Camp Escort", hp: 42, atk: 10, def: 4 }
    ],
    loot: ["bandage", "antiseptic", "stim_ampoule", "transit_permit"]
  },
  vine_choked_wreck: {
    id: "vine_choked_wreck",
    name: "Vine-Choked Wreck",
    npc: "Unclaimed Hull",
    faction: "iron_marauders",
    archetype: "ruin",
    vignette: "wreck",
    clue_chance: 0.6,
    desc: "A cargo lorry swallowed by creepers. Opportunists camp near the rear doors.",
    services: ["rest_rough_safe"],
    stock: ["scrap_metal", "spare_parts"],
    price_bias: {},
    defenders: [
      { name: "Vine Crawler", hp: 34, atk: 10, def: 2 },
      { name: "Rust Picker", hp: 38, atk: 9, def: 3 }
    ],
    loot: ["spare_parts", "jerrycan", "machete", "scrap_metal", "flare"]
  },

  // Infested / Necrotic Ruins
  fortified_gas_station: {
    id: "fortified_gas_station",
    name: "Fortified Gas Station",
    npc: "Rocco (Pump Warden)",
    faction: "frontier_folk",
    archetype: "fortified_post",
    vignette: "ruins_station",
    clue_chance: 0.55,
    desc: "Welded tanker shutters guard hand-pumped fuel and dry cots above the forecourt.",
    services: ["repair", "rest_rented", "bathroom"],
    stock: ["jerrycan", "ammo_box", "flare", "bandage", "spare_parts"],
    price_bias: { ammo_box: 1.6, bandage: 1.5, flare: 1.45 },
    defenders: [
      { name: "Forecourt Watchman", hp: 42, atk: 11, def: 3 },
      { name: "Shutter Gunner", hp: 38, atk: 10, def: 3 }
    ],
    loot: ["jerrycan", "ammo_box", "flare", "bandage"]
  },
  quarantine_barricade: {
    id: "quarantine_barricade",
    name: "Quarantine Barricade",
    npc: "Sgt. Vane (Triage Lead)",
    faction: "checkpoint_union",
    archetype: "medic",
    vignette: "barricade",
    clue_chance: 0.6,
    desc: "Sandbagged checkpoint cordoning off the dead district. Trades antiseptics and transit papers.",
    services: ["clinic_light", "bath", "labor_trade"],
    stock: ["antiseptic", "bandage", "painkiller", "transit_permit", "cloth_mask"],
    price_bias: { ammo_box: 1.5, stim_ampoule: 1.4, antiseptic: 1.35 },
    defenders: [
      { name: "Quarantine Trooper", hp: 48, atk: 12, def: 4 },
      { name: "Triage Guard", hp: 38, atk: 9, def: 3 },
      { name: "Barricade Spotter", hp: 36, atk: 10, def: 2 }
    ],
    loot: ["antiseptic", "transit_permit", "ammo_box", "painkiller"]
  },
  survivor_basement: {
    id: "survivor_basement",
    name: "Reinforced Survivor Basement",
    npc: "Mina (Holdout)",
    faction: "frontier_folk",
    archetype: "settlement",
    vignette: "basement",
    clue_chance: 0.7,
    desc: "Heavy cellar doors behind collapsed masonry. Quiet, cramped, and desperate for flares and meds.",
    services: ["rest_rented", "bathroom", "warm_up"],
    stock: ["ration_pack", "canteen_full", "dry_cloth", "tarp_tent"],
    price_bias: { flare: 1.65, antiseptic: 1.6, ration_pack: 1.35 },
    defenders: [
      { name: "Cellar Holdout", hp: 36, atk: 9, def: 3 },
      { name: "Basement Look-out", hp: 32, atk: 9, def: 2 }
    ],
    loot: ["ration_pack", "tarp_tent", "bandage", "canteen_full"]
  },
  scavenging_party: {
    id: "scavenging_party",
    name: "Street Scavenging Party",
    npc: "Bram (Runner)",
    faction: "iron_marauders",
    archetype: "scavengers",
    vignette: "camp",
    clue_chance: 0.45,
    desc: "Armed looters sorting crates under a shattered overpass. Loud fights here draw shamblers.",
    services: ["hire_convoy", "labor_trade"],
    stock: ["ammo_box", "machete", "flare", "scrap_electronics", "cloth_mask"],
    price_bias: { antiseptic: 1.6, bandage: 1.5, ration_pack: 1.4 },
    defenders: [
      { name: "Overpass Raider", hp: 44, atk: 12, def: 3 },
      { name: "Ruins Runner", hp: 36, atk: 10, def: 2 }
    ],
    loot: ["ammo_box", "machete", "flare", "scrap_electronics"]
  },

  // Cultist Territories
  ritual_compound: {
    id: "ritual_compound",
    name: "Walled Ritual Compound",
    npc: "Cantor Sol",
    faction: "ash_cult",
    archetype: "cult",
    vignette: "cult_compound",
    clue_chance: 0.6,
    desc: "Whitewashed cinder-blocks draped in dyed cloth. Values offerings, clean water, and linen.",
    services: ["bath", "bathroom", "rest_rented"],
    stock: ["ritual_relic", "cloth_mask", "dry_cloth", "hot_ration", "tobacco_flask"],
    price_bias: { ritual_relic: 1.7, dry_cloth: 1.45, canteen_full: 1.4 },
    defenders: [
      { name: "Choir Acolyte", hp: 38, atk: 10, def: 3 },
      { name: "Censer Zealot", hp: 44, atk: 12, def: 3 },
      { name: "Bell Warden", hp: 46, atk: 11, def: 4 }
    ],
    loot: ["ritual_relic", "cloth_mask", "dry_cloth", "tobacco_flask"]
  },
  roadside_shrine: {
    id: "roadside_shrine",
    name: "Ashen Roadside Shrine",
    npc: "Sister Vera",
    faction: "ash_cult",
    archetype: "shrine",
    vignette: "shrine",
    clue_chance: 0.75,
    desc: "Stacked cairns and smoking oil lamps. Quiet reflection calms nerves and yields horizon rumors.",
    services: ["warm_up", "clinic_light", "rest_rough_safe"],
    stock: ["ritual_relic", "canteen_full", "bandage", "salt_pouch"],
    price_bias: { canteen_full: 1.5, ritual_relic: 1.55, dry_cloth: 1.4 },
    defenders: [
      { name: "Shrine Keeper", hp: 36, atk: 9, def: 3 },
      { name: "Pilgrim Guard", hp: 34, atk: 9, def: 2 }
    ],
    loot: ["ritual_relic", "bandage", "canteen_full", "salt_pouch"]
  },
  zealot_patrol: {
    id: "zealot_patrol",
    name: "Zealot Torch Patrol",
    npc: "Preacher Kael",
    faction: "ash_cult",
    archetype: "patrol",
    vignette: "camp",
    clue_chance: 0.4,
    desc: "Mounted watchers checking travelers' faces. Masks conceal identity unless torn loose.",
    services: ["hire_convoy", "labor_trade"],
    stock: ["cloth_mask", "flare", "ammo_box", "ritual_relic"],
    price_bias: { ritual_relic: 1.65, cloth_mask: 1.5, jerrycan: 1.35 },
    defenders: [
      { name: "Torch Rider", hp: 42, atk: 11, def: 3 },
      { name: "Zealot Pikeman", hp: 40, atk: 10, def: 3 }
    ],
    loot: ["cloth_mask", "ritual_relic", "ammo_box", "flare"]
  },
  tribute_tollbooth: {
    id: "tribute_tollbooth",
    name: "Choir Tribute Tollbooth",
    npc: "Toll Deacon",
    faction: "ash_cult",
    archetype: "toll",
    vignette: "barricade",
    clue_chance: 0.5,
    desc: "Chain-link barrier hung with chimes. Barter clean cloth and relics for fuel and permits.",
    services: ["bathroom", "repair"],
    stock: ["jerrycan", "spare_parts", "transit_permit", "ritual_relic"],
    price_bias: { dry_cloth: 1.5, canteen_full: 1.5, ritual_relic: 1.6 },
    defenders: [
      { name: "Gate Deacon", hp: 44, atk: 11, def: 4 },
      { name: "Chime Sentinel", hp: 38, atk: 10, def: 3 }
    ],
    loot: ["jerrycan", "transit_permit", "ritual_relic", "spare_parts"]
  },

  // Alien Frontier (Neutral / Strange)
  crash_crater: {
    id: "crash_crater",
    name: "Glassed Crash Crater",
    npc: "Survey Beacon",
    faction: "frontier_folk",
    archetype: "ruin",
    vignette: "crater",
    clue_chance: 0.7,
    desc: "Vitreous slag ringed by humming struts. Rich in circuits, alloy scrap, and relay coils.",
    services: ["rest_rough_safe"],
    stock: ["scrap_electronics", "scrap_metal", "battery_cell"],
    price_bias: { scrap_electronics: 1.5, bio_sample: 1.4 },
    defenders: [
      { name: "Crater Claim-Jumper", hp: 40, atk: 10, def: 3 },
      { name: "Arc Scavenger", hp: 36, atk: 10, def: 2 }
    ],
    loot: ["scrap_electronics", "battery_cell", "xenotech_relay", "scrap_metal"]
  },
  xenotech_salvage_yard: {
    id: "xenotech_salvage_yard",
    name: "Xenotech Salvage Yard",
    npc: "Ivo (Tinker)",
    faction: "checkpoint_union",
    archetype: "engineers",
    vignette: "garage",
    clue_chance: 0.55,
    desc: "Suspended hull plates and soldering rigs. Buys electronics and bio-vials; welds any chassis.",
    services: ["repair", "labor_trade", "rest_rented"],
    stock: ["spare_parts", "scrap_electronics", "battery_cell", "shield_plate", "jerrycan"],
    price_bias: { scrap_electronics: 1.65, scrap_metal: 1.5, bio_sample: 1.5 },
    defenders: [
      { name: "Yard Welder", hp: 40, atk: 10, def: 4 },
      { name: "Union Inspector", hp: 46, atk: 11, def: 4 }
    ],
    loot: ["spare_parts", "scrap_electronics", "battery_cell", "shield_plate"]
  },
  silent_obelisk: {
    id: "silent_obelisk",
    name: "Silent Resonance Obelisk",
    npc: "Dr. Kess (Xenobiologist)",
    faction: "frontier_folk",
    archetype: "science",
    vignette: "obelisk",
    clue_chance: 0.8,
    desc: "A hovering basalt needle that stills the wind. Dr. Kess trades meds for sealed bio-samples.",
    services: ["clinic_light", "warm_up", "bathroom"],
    stock: ["bio_sample", "painkiller", "stim_ampoule", "antiseptic", "xenotech_relay"],
    price_bias: { bio_sample: 1.75, scrap_electronics: 1.5, xenotech_relay: 1.5 },
    defenders: [
      { name: "Field Guard", hp: 40, atk: 10, def: 3 },
      { name: "Survey Tech", hp: 34, atk: 8, def: 3 }
    ],
    loot: ["bio_sample", "painkiller", "stim_ampoule", "xenotech_relay"]
  },
  alien_trader_skiff: {
    id: "alien_trader_skiff",
    name: "Enigmatic Trader Skiff",
    npc: "Vesh-9 (Silent Broker)",
    faction: "frontier_folk",
    archetype: "alien_trader",
    vignette: "alien_skiff",
    clue_chance: 0.65,
    desc: "An angular silver skiff resting three inches above the asphalt. Exchanges pure tech for samples.",
    services: ["bath"],
    stock: ["battery_cell", "shield_plate", "xenotech_relay", "bio_sample", "tarp_tent"],
    price_bias: { bio_sample: 1.85, scrap_electronics: 1.7, scrap_metal: 1.55 },
    defenders: [
      { name: "Skiff Ward-Drone", hp: 50, atk: 12, def: 5 },
      { name: "Broker Escort", hp: 42, atk: 11, def: 4 }
    ],
    loot: ["xenotech_relay", "battery_cell", "shield_plate", "bio_sample"]
  },

  // Hostile Alien Occupation
  suppression_pylon: {
    id: "suppression_pylon",
    name: "Active Suppression Pylon",
    npc: "Dead-Drop Relay",
    faction: "iron_marauders",
    archetype: "hostile_outpost",
    vignette: "pylon",
    clue_chance: 0.5,
    desc: "Humming black lattice tower sweeping red arcs. High-risk raid target packed with batteries and plating.",
    services: ["rest_rough_safe"],
    stock: ["battery_cell", "shield_plate"],
    price_bias: { battery_cell: 1.6, shield_plate: 1.6 },
    defenders: [
      { name: "Pylon Sentinel", hp: 50, atk: 13, def: 5 },
      { name: "Seeker Drone", hp: 38, atk: 12, def: 3 },
      { name: "Lancer Unit", hp: 48, atk: 14, def: 4 }
    ],
    loot: ["battery_cell", "shield_plate", "xenotech_relay", "ammo_box"]
  },
  harvester_drone_wreck: {
    id: "harvester_drone_wreck",
    name: "Downed Harvester Drone",
    npc: "Salvage Crew",
    faction: "frontier_folk",
    archetype: "wreck",
    vignette: "wreck",
    clue_chance: 0.65,
    desc: "A cracked carapace smoking in a crater. Resistance scrappers strip cells and plating before patrols return.",
    services: ["repair", "labor_trade"],
    stock: ["battery_cell", "scrap_electronics", "shield_plate", "spare_parts"],
    price_bias: { battery_cell: 1.65, ammo_box: 1.5, stim_ampoule: 1.4 },
    defenders: [
      { name: "Wreck Scav", hp: 40, atk: 10, def: 3 },
      { name: "Patrol Skimmer", hp: 44, atk: 12, def: 4 }
    ],
    loot: ["battery_cell", "shield_plate", "scrap_electronics", "spare_parts"]
  },
  bunker_resistance_cell: {
    id: "bunker_resistance_cell",
    name: "Bunker Resistance Cell",
    npc: "Cmdr. Reyes",
    faction: "checkpoint_union",
    archetype: "resistance",
    vignette: "basement",
    clue_chance: 0.7,
    desc: "Reinforced storm culvert hidden beneath scorched concrete. Safe bunks, wound care, and ordnance.",
    services: ["rest_rented", "clinic_light", "bathroom", "hire_convoy", "labor_trade"],
    stock: ["ammo_box", "shield_plate", "battery_cell", "bandage", "flare"],
    price_bias: { battery_cell: 1.7, shield_plate: 1.7, ammo_box: 1.6 },
    defenders: [
      { name: "Bunker Sapper", hp: 46, atk: 12, def: 4 },
      { name: "Resistance Gunner", hp: 44, atk: 12, def: 3 }
    ],
    loot: ["ammo_box", "shield_plate", "battery_cell", "transit_permit"]
  },
  scorched_ruins: {
    id: "scorched_ruins",
    name: "Scorched Highway Ruins",
    npc: "Ash-Runner",
    faction: "iron_marauders",
    archetype: "ruin",
    vignette: "ruins_station",
    clue_chance: 0.55,
    desc: "Fused rebar and melted tarmac. Marauder cells barter ordnance and fuel in the shadows.",
    services: ["hire_convoy", "warm_up"],
    stock: ["jerrycan", "ammo_box", "stim_ampoule", "cloth_mask", "flare"],
    price_bias: { shield_plate: 1.65, stim_ampoule: 1.5, jerrycan: 1.4 },
    defenders: [
      { name: "Scorched Marauder", hp: 44, atk: 12, def: 3 },
      { name: "Patrol Heavy", hp: 52, atk: 13, def: 5 }
    ],
    loot: ["ammo_box", "jerrycan", "stim_ampoule", "shield_plate"]
  },

  // Wild West / Dustbowl
  dustbowl_saloon: {
    id: "dustbowl_saloon",
    name: "Tin-Roof Dustbowl Saloon",
    npc: "Cal (Barkeep)",
    faction: "frontier_folk",
    archetype: "tavern",
    vignette: "saloon",
    clue_chance: 0.7,
    desc: "Swinging louvre doors, warm lamps, cold well water, and trail rumors.",
    services: ["bathroom", "rest_rented", "bath", "labor_trade"],
    stock: ["canteen_full", "tobacco_flask", "hot_ration", "painkiller", "ammo_box"],
    price_bias: { gun_oil: 1.55, canteen_full: 1.45, tobacco_flask: 1.35 },
    defenders: [
      { name: "Saloon Bouncer", hp: 46, atk: 11, def: 4 },
      { name: "Armed Patron", hp: 36, atk: 10, def: 2 },
      { name: "Trail Hand", hp: 34, atk: 9, def: 2 }
    ],
    loot: ["tobacco_flask", "canteen_full", "ammo_box", "hot_ration"]
  },
  frontier_dry_goods: {
    id: "frontier_dry_goods",
    name: "Frontier Dry-Goods & Garage",
    npc: "Nadia (Machinist)",
    faction: "checkpoint_union",
    archetype: "merchant",
    vignette: "garage",
    clue_chance: 0.55,
    desc: "Air hoses and axle jacks under corrugated iron. Buys salvage, fixes frames.",
    services: ["repair", "bathroom", "labor_trade"],
    stock: ["spare_parts", "gun_oil", "jerrycan", "tarp_tent", "transit_permit"],
    price_bias: { scrap_metal: 1.45, xenotech_relay: 1.5, canteen_full: 1.4 },
    defenders: [
      { name: "Garage Mechanic", hp: 40, atk: 9, def: 3 },
      { name: "Union Marshal", hp: 48, atk: 12, def: 4 }
    ],
    loot: ["spare_parts", "gun_oil", "jerrycan", "transit_permit"]
  },
  stagecoach_convoy: {
    id: "stagecoach_convoy",
    name: "Armored Stagecoach Convoy",
    npc: "Otis (Wagon Boss)",
    faction: "frontier_folk",
    archetype: "convoy",
    vignette: "convoy",
    clue_chance: 0.6,
    desc: "Welded flatbed wagons ringed for shade. Looking for escorts or parts.",
    services: ["labor_trade", "hire_convoy"],
    stock: ["ammo_box", "canteen_full", "ration_pack", "bandage"],
    price_bias: { spare_parts: 1.6, gun_oil: 1.5, canteen_full: 1.5 },
    defenders: [
      { name: "Shotgun Guard", hp: 45, atk: 12, def: 3 },
      { name: "Outrider", hp: 38, atk: 10, def: 3 }
    ],
    loot: ["ammo_box", "canteen_full", "spare_parts", "bandage"]
  },
  windmill_ranchstead: {
    id: "windmill_ranchstead",
    name: "Windmill Ranchstead",
    npc: "Garrick (Rancher)",
    faction: "frontier_folk",
    archetype: "farmers",
    vignette: "ranch",
    clue_chance: 0.5,
    desc: "Creaking iron blades pump cold cistern water. Pays well for pest-clearing labor.",
    services: ["bathroom", "bath", "rest_rented", "labor_trade"],
    stock: ["canteen_full", "ration_pack", "splint", "dry_cloth"],
    price_bias: { machete: 1.45, antiseptic: 1.4, gun_oil: 1.35 },
    defenders: [
      { name: "Ranch Hand", hp: 36, atk: 9, def: 2 },
      { name: "Rancher with Carbine", hp: 44, atk: 11, def: 3 }
    ],
    loot: ["canteen_full", "ration_pack", "splint", "scrap_metal"]
  },
  marauder_camp: {
    id: "marauder_camp",
    name: "Red-Axle Outrider Camp",
    npc: "Red-Axle Quartermaster",
    faction: "iron_marauders",
    archetype: "raiders",
    vignette: "camp",
    clue_chance: 0.45,
    desc: "Spiked tires and rifle racks in a dry wash. Hire a raiding crew or take their stash.",
    services: ["hire_convoy"],
    stock: ["cloth_mask", "ammo_box", "machete", "flare", "tobacco_flask"],
    price_bias: { jerrycan: 1.5, ammo_box: 1.4, canteen_full: 1.5 },
    defenders: [
      { name: "Red-Axle Captain", hp: 50, atk: 13, def: 4 },
      { name: "Red-Axle Gunner", hp: 40, atk: 11, def: 3 },
      { name: "Red-Axle Knife", hp: 34, atk: 10, def: 2 }
    ],
    loot: ["ammo_box", "cloth_mask", "machete", "jerrycan", "xenotech_relay"]
  },

  // Unique Landmark Set-Pieces (One per Zone)
  salt_dredge_ostrov: {
    id: "salt_dredge_ostrov",
    name: "Salt-Dredge Ostrov (Landmark)",
    npc: "Old Dredge Archive",
    faction: "checkpoint_union",
    archetype: "landmark",
    vignette: "landmark_ostrov",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "A half-buried icebreaker dredge locked in blue salt-ice. Holds pristine relays, warm bunks, and fuel.",
    services: ["warm_up", "rest_rented", "repair"],
    stock: ["xenotech_relay", "hot_ration", "jerrycan", "transit_permit"],
    price_bias: { scrap_metal: 1.4, flare: 1.4 },
    defenders: [
      { name: "Archive Warden", hp: 48, atk: 12, def: 4 },
      { name: "Hull Automaton", hp: 42, atk: 10, def: 5 }
    ],
    loot: ["xenotech_relay", "jerrycan", "hot_ration", "transit_permit"]
  },
  bramwell_conservatory: {
    id: "bramwell_conservatory",
    name: "Bramwell Conservatory (Landmark)",
    npc: "Botanical Vault",
    faction: "frontier_folk",
    archetype: "landmark",
    vignette: "landmark_conservatory",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "A vaulted cast-iron dome towering above the fungal canopy. Rich medical stores and clean cisterns.",
    services: ["bath", "bathroom", "clinic_light", "rest_rented"],
    stock: ["antiseptic", "stim_ampoule", "xenotech_relay", "tarp_tent"],
    price_bias: { dry_cloth: 1.5, salt_pouch: 1.5 },
    defenders: [
      { name: "Conservatory Guard", hp: 46, atk: 11, def: 4 },
      { name: "Canopy Sentinel", hp: 42, atk: 11, def: 3 }
    ],
    loot: ["xenotech_relay", "antiseptic", "stim_ampoule", "tarp_tent"]
  },
  quarantine_hospital: {
    id: "quarantine_hospital",
    name: "Mercy Quarantine Ward (Landmark)",
    npc: "Wing Chief",
    faction: "checkpoint_union",
    archetype: "landmark",
    vignette: "landmark_hospital",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "An intact brick hospital island sealed behind steel blast gates. Clean surgery rooms and locked med-vaults.",
    services: ["clinic_light", "bath", "bathroom", "rest_rented"],
    stock: ["antiseptic", "stim_ampoule", "painkiller", "xenotech_relay", "ammo_box"],
    price_bias: { flare: 1.5, ammo_box: 1.45 },
    defenders: [
      { name: "Ward Marshall", hp: 50, atk: 12, def: 4 },
      { name: "Containment Guard", hp: 44, atk: 11, def: 4 }
    ],
    loot: ["xenotech_relay", "antiseptic", "stim_ampoule", "ammo_box"]
  },
  ashen_cathedral: {
    id: "ashen_cathedral",
    name: "Ashen Bell Cathedral (Landmark)",
    npc: "High Cantor",
    faction: "ash_cult",
    archetype: "landmark",
    vignette: "landmark_cathedral",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "Twin scorched bell-towers rising over soot dunes. Trades sacred relics, clean robes, and safe cloister bunks.",
    services: ["bath", "rest_rented", "warm_up"],
    stock: ["ritual_relic", "xenotech_relay", "cloth_mask", "dry_cloth"],
    price_bias: { ritual_relic: 1.8, canteen_full: 1.5 },
    defenders: [
      { name: "Cathedral Templar", hp: 52, atk: 13, def: 4 },
      { name: "Censer Guard", hp: 44, atk: 11, def: 3 }
    ],
    loot: ["ritual_relic", "xenotech_relay", "cloth_mask", "dry_cloth"]
  },
  glass_monolith: {
    id: "glass_monolith",
    name: "Harmonic Glass Monolith (Landmark)",
    npc: "Observatory Node",
    faction: "frontier_folk",
    archetype: "landmark",
    vignette: "landmark_monolith",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "A towering prism hums with blue arcs above concentric rings of salvage. Houses rare relays and batteries.",
    services: ["warm_up", "rest_rented", "repair"],
    stock: ["xenotech_relay", "battery_cell", "bio_sample", "scrap_electronics"],
    price_bias: { bio_sample: 1.7, scrap_electronics: 1.6 },
    defenders: [
      { name: "Prism Sentinel", hp: 50, atk: 12, def: 5 },
      { name: "Node Warden", hp: 44, atk: 11, def: 4 }
    ],
    loot: ["xenotech_relay", "battery_cell", "bio_sample", "scrap_electronics"]
  },
  orbital_citadel_spire: {
    id: "orbital_citadel_spire",
    name: "Orbital Relay Spire (Landmark)",
    npc: "Resistance Recon",
    faction: "checkpoint_union",
    archetype: "landmark",
    vignette: "landmark_spire",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "A severed orbital drop-spire embedded in obsidian glass. Dense with shield plates, batteries, and heavy arms.",
    services: ["repair", "clinic_light", "rest_rented"],
    stock: ["shield_plate", "battery_cell", "xenotech_relay", "ammo_box"],
    price_bias: { battery_cell: 1.75, shield_plate: 1.75 },
    defenders: [
      { name: "Citadel Enforcer", hp: 58, atk: 14, def: 5 },
      { name: "Harvester Overseer", hp: 50, atk: 13, def: 4 },
      { name: "Drone Escort", hp: 40, atk: 11, def: 3 }
    ],
    loot: ["shield_plate", "battery_cell", "xenotech_relay", "ammo_box"]
  },
  sunken_colosseum: {
    id: "sunken_colosseum",
    name: "Sunken Colosseum (Landmark)",
    npc: "Ringmaster Ledger",
    faction: "iron_marauders",
    archetype: "landmark",
    vignette: "landmark_colosseum",
    is_landmark: true,
    clue_chance: 0.0,
    desc: "Half-swallowed sandstone tiers rising out of the red dustbowl. Pit-bounties, spare chassis parts, and relics.",
    services: ["rest_rented", "hire_convoy", "repair"],
    stock: ["xenotech_relay", "ammo_box", "machete", "spare_parts"],
    price_bias: { gun_oil: 1.5, tobacco_flask: 1.4 },
    defenders: [
      { name: "Arena Champion", hp: 56, atk: 13, def: 4 },
      { name: "Pit Houndmaster", hp: 42, atk: 11, def: 3 },
      { name: "Gate Crossbow", hp: 38, atk: 11, def: 2 }
    ],
    loot: ["xenotech_relay", "ammo_box", "spare_parts", "machete"]
  }
};

export const CHECKPOINT = {
  id: "checkpoint_kilnwall",
  name: "Kilnwall Gate (Fortified Checkpoint)",
  faction: "checkpoint_union",
  vignette: "checkpoint",
  toll_marks: 40,
  toll_barter_value: 35,
  rep_threshold: 15,
  labor_exertion_cost: 28,
  desc: "Reinforced slag-concrete walls sealing off macro-zones. Trade here uses Kiln Marks & Union Scrip, unlocking chassis upgrades, clinic beds, and safe lodging.",
  defenders: [
    { name: "Kilnwall Pikeman", hp: 52, atk: 12, def: 5 },
    { name: "Gate Carbineer", hp: 48, atk: 13, def: 4 },
    { name: "Tower Spotter", hp: 42, atk: 11, def: 3 }
  ],
  loot: ["transit_permit", "ammo_box", "spare_parts", "stim_ampoule"]
};
