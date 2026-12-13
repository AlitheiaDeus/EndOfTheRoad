// Plain descriptive names for generic procedural road stops;
// proper names reserved strictly for unique Landmarks and major Settlements.

export const STOP_ARCHETYPES = {
  // Human Collapse (Permafrost / Drought / Storm)
  pump_shed: {
    id: "pump_shed", name: "Pump Shed", npc: "Pipewright", faction: "frontier_folk",
    archetype: "engineers", vignette: "geothermal", clue_chance: 0.55,
    desc: "Corrugated shed over warm steam pipes. Trades heat, welds, and spare parts.",
    services: ["warm_up", "bath", "repair", "rest_rented", "labor_trade"],
    stock: ["hand_warmer", "jerrycan", "spare_parts", "hot_ration", "dry_cloth"],
    price_bias: { spare_parts: 1.35, jerrycan: 1.35, hand_warmer: 1.2 },
    defenders: [
      { name: "Pipewright Guard", hp: 38, atk: 9, def: 3 },
      { name: "Boiler Hand", hp: 32, atk: 7, def: 2 }
    ],
    loot: ["spare_parts", "duct_tape", "hand_warmer", "rag"]
  },
  stranded_convoy: {
    id: "stranded_convoy", name: "Stranded Convoy", npc: "Convoy Master", faction: "checkpoint_union",
    archetype: "convoy", vignette: "convoy", clue_chance: 0.65,
    desc: "Two half-tracks stalled on the shoulder. Willing to barter rations or trade labor.",
    services: ["rest_rough_safe", "hire_convoy", "labor_trade"],
    stock: ["ration_pack", "canteen_full", "bandage", "ammo_box", "transit_permit"],
    price_bias: { jerrycan: 1.5, spare_parts: 1.5, hand_warmer: 1.4 },
    defenders: [
      { name: "Convoy Rifleman", hp: 44, atk: 11, def: 4 },
      { name: "Convoy Driver", hp: 34, atk: 8, def: 3 }
    ],
    loot: ["ammo_box", "ration_pack", "transit_permit", "bandage"]
  },
  timber_lodge: {
    id: "timber_lodge", name: "Abandoned Lodge", npc: "Empty Hearth", faction: "frontier_folk",
    archetype: "ruin", vignette: "lodge", clue_chance: 0.7,
    desc: "Shattered veranda glass overlooking dead pines. Quiet shelter, mostly picked clean.",
    services: ["rest_rented", "bathroom"],
    stock: ["dry_cloth", "tarp_tent"],
    price_bias: {},
    defenders: [
      { name: "Lodge Squatter", hp: 30, atk: 8, def: 2 },
      { name: "Road Looter", hp: 34, atk: 9, def: 2 }
    ],
    loot: ["rag", "hand_warmer", "tarp_tent", "snack_bar"]
  },
  scavenger_camp: {
    id: "scavenger_camp", name: "Roadside Scavenger Camp", npc: "Scrapper", faction: "iron_marauders",
    archetype: "scavengers", vignette: "camp", clue_chance: 0.45,
    desc: "Burning oil drums by the tarmac. Tough crowd; hires out raiding hands for loot shares.",
    services: ["hire_convoy", "warm_up"],
    stock: ["cloth_mask", "flare", "machete", "scrap_metal", "painkiller"],
    price_bias: { ration_pack: 1.55, hot_ration: 1.65, ammo_box: 1.35 },
    defenders: [
      { name: "Ropek Bruiser", hp: 42, atk: 11, def: 3 },
      { name: "Road Scav", hp: 33, atk: 9, def: 2 }
    ],
    loot: ["machete", "flare", "cloth_mask", "scrap_metal"]
  },
  storm_shelter: {
    id: "storm_shelter", name: "Concrete Storm Shelter", npc: "Shelter Warden", faction: "checkpoint_union",
    archetype: "fortified_post", vignette: "basement", clue_chance: 0.6,
    desc: "Drainage bunker out of the gale. Dry bunks, hot tea, and patched tarps.",
    services: ["warm_up", "bath", "bathroom", "rest_rented", "repair"],
    stock: ["tarp_tent", "dry_cloth", "rain_jacket", "hot_ration", "duct_tape"],
    price_bias: { tarp_tent: 1.5, dry_cloth: 1.45, jerrycan: 1.3 },
    defenders: [
      { name: "Shelter Guard", hp: 40, atk: 10, def: 3 },
      { name: "Warden", hp: 44, atk: 11, def: 4 }
    ],
    loot: ["tarp_tent", "dry_cloth", "duct_tape", "hot_ration"]
  },
  saloon: {
    id: "saloon", name: "Roadside Saloon", npc: "Barkeep", faction: "frontier_folk",
    archetype: "tavern", vignette: "saloon", clue_chance: 0.7,
    desc: "Swinging louvre doors, shade, cold well water, and road rumors.",
    services: ["bathroom", "rest_rented", "bath", "labor_trade"],
    stock: ["canteen_full", "tobacco_flask", "hot_ration", "painkiller", "ammo_box"],
    price_bias: { gun_oil: 1.55, canteen_full: 1.45, tobacco_flask: 1.35 },
    defenders: [
      { name: "Saloon Bouncer", hp: 46, atk: 11, def: 4 },
      { name: "Armed Patron", hp: 36, atk: 10, def: 2 }
    ],
    loot: ["tobacco_flask", "canteen_full", "ammo_box", "snack_bar"]
  },
  dry_goods_garage: {
    id: "dry_goods_garage", name: "Dry-Goods Garage", npc: "Machinist", faction: "checkpoint_union",
    archetype: "merchant", vignette: "garage", clue_chance: 0.55,
    desc: "Air hoses and axle jacks under corrugated iron. Trades salvage and welds frames.",
    services: ["repair", "bathroom", "labor_trade"],
    stock: ["spare_parts", "gun_oil", "jerrycan", "tarp_tent", "transit_permit"],
    price_bias: { scrap_metal: 1.45, canteen_full: 1.4 },
    defenders: [
      { name: "Garage Mechanic", hp: 40, atk: 9, def: 3 },
      { name: "Marshal", hp: 48, atk: 12, def: 4 }
    ],
    loot: ["spare_parts", "gun_oil", "duct_tape", "scrap_metal"]
  },
  wagon_convoy: {
    id: "wagon_convoy", name: "Armored Convoy", npc: "Wagon Boss", faction: "frontier_folk",
    archetype: "convoy", vignette: "convoy", clue_chance: 0.6,
    desc: "Welded flatbed trucks ringed for shade. Looking for escorts or parts.",
    services: ["labor_trade", "hire_convoy"],
    stock: ["ammo_box", "canteen_full", "ration_pack", "bandage"],
    price_bias: { spare_parts: 1.6, gun_oil: 1.5, canteen_full: 1.5 },
    defenders: [
      { name: "Shotgun Guard", hp: 45, atk: 12, def: 3 },
      { name: "Outrider", hp: 38, atk: 10, def: 3 }
    ],
    loot: ["ammo_box", "canteen_full", "spare_parts", "bandage"]
  },
  ranchstead: {
    id: "ranchstead", name: "Windmill Ranchstead", npc: "Rancher", faction: "frontier_folk",
    archetype: "farmers", vignette: "ranch", clue_chance: 0.5,
    desc: "Creaking iron blades pump cold cistern water. Trades supplies for labor.",
    services: ["bathroom", "bath", "rest_rented", "labor_trade"],
    stock: ["canteen_full", "ration_pack", "splint", "dry_cloth"],
    price_bias: { machete: 1.45, antiseptic: 1.4, gun_oil: 1.35 },
    defenders: [
      { name: "Ranch Hand", hp: 36, atk: 9, def: 2 },
      { name: "Rancher", hp: 44, atk: 11, def: 3 }
    ],
    loot: ["canteen_full", "ration_pack", "splint", "scrap_metal"]
  },
  raider_camp: {
    id: "raider_camp", name: "Outrider Camp", npc: "Quartermaster", faction: "iron_marauders",
    archetype: "raiders", vignette: "camp", clue_chance: 0.45,
    desc: "Spiked tires and rifle racks in a dry wash. Hire raiders for loot share or raid their stash.",
    services: ["hire_convoy"],
    stock: ["cloth_mask", "ammo_box", "machete", "flare", "tobacco_flask"],
    price_bias: { jerrycan: 1.5, ammo_box: 1.4, canteen_full: 1.5 },
    defenders: [
      { name: "Ropek Captain", hp: 50, atk: 13, def: 4 },
      { name: "Ropek Gunner", hp: 40, atk: 11, def: 3 }
    ],
    loot: ["ammo_box", "cloth_mask", "machete", "jerrycan"]
  },

  // Mycelium Forest (Hallucinogenic Spores, Poisonous Beasts, High-Gear Communities)
  stilt_village: {
    id: "stilt_village", name: "High-Gear Stilt Community", npc: "Steward", faction: "frontier_folk",
    archetype: "settlement", vignette: "canopy", clue_chance: 0.65,
    desc: "Plank walkways lashed high above the spore floor. Well-armed locals who know how to drive off beasts.",
    services: ["bath", "bathroom", "rest_rented", "labor_trade", "clinic_light"],
    stock: ["dry_cloth", "salt_pouch", "antiseptic", "shield_plate", "machete", "cloth_mask"],
    price_bias: { antiseptic: 1.5, dry_cloth: 1.45, flare: 1.35 },
    defenders: [
      { name: "Stilt Warden", hp: 46, atk: 12, def: 4 },
      { name: "Beast Hunter", hp: 42, atk: 11, def: 3 }
    ],
    loot: ["dry_cloth", "antiseptic", "salt_pouch", "shield_plate"]
  },
  overgrown_greenhouse: {
    id: "overgrown_greenhouse", name: "Overgrown Glasshouse", npc: "Botanist", faction: "frontier_folk",
    archetype: "botanists", vignette: "greenhouse", clue_chance: 0.75,
    desc: "Condensation drips off cracked iron ribs. Rich in medicine and sealed anti-venom vials.",
    services: ["clinic_light", "labor_trade"],
    stock: ["antiseptic", "painkiller", "stim_ampoule", "splint", "bio_sample"],
    price_bias: { salt_pouch: 1.6, dry_cloth: 1.5, machete: 1.45 },
    defenders: [
      { name: "Glasshouse Keeper", hp: 38, atk: 9, def: 3 },
      { name: "Spore Trapper", hp: 36, atk: 10, def: 2 }
    ],
    loot: ["antiseptic", "stim_ampoule", "splint", "painkiller", "bio_sample"]
  },
  herbalist_camp: {
    id: "herbalist_camp", name: "Smoke-Ring Camp", npc: "Field Medic", faction: "checkpoint_union",
    archetype: "medic", vignette: "camp", clue_chance: 0.5,
    desc: "Juniper smoke keeps spores and beasts away. Offers wound dressing and anti-venom.",
    services: ["clinic_light", "bath", "warm_up"],
    stock: ["bandage", "antiseptic", "splint", "painkiller", "stim_ampoule"],
    price_bias: { ration_pack: 1.4, dry_cloth: 1.5, scrap_metal: 1.2 },
    defenders: [
      { name: "Camp Escort", hp: 42, atk: 10, def: 4 },
      { name: "Medic Guard", hp: 38, atk: 9, def: 3 }
    ],
    loot: ["bandage", "antiseptic", "stim_ampoule", "painkiller"]
  },
  vine_wreck: {
    id: "vine_wreck", name: "Vine-Choked Wreck", npc: "Beast Lair", faction: "iron_marauders",
    archetype: "ruin", vignette: "wreck", clue_chance: 0.6,
    desc: "Cargo truck swallowed by creepers. Venomous beasts nest around the rear doors.",
    services: ["rest_rough_safe"],
    stock: ["scrap_metal", "spare_parts"],
    price_bias: {},
    defenders: [
      { name: "Spore Crawler", hp: 36, atk: 11, def: 2 },
      { name: "Venom Stalker", hp: 40, atk: 12, def: 3 }
    ],
    loot: ["spare_parts", "jerrycan", "machete", "antiseptic", "flare"]
  },

  // Urban Ruins (Z-Virus Abandoned Malls, Abundant Supplies, Muro Order Cultists)
  gas_station: {
    id: "gas_station", name: "Abandoned Mall Forecourt", npc: "Pump Warden", faction: "frontier_folk",
    archetype: "fortified_post", vignette: "ruins_station", clue_chance: 0.55,
    desc: "Collapsed shopping center and welded tanker shutters. Packed with abandoned survival supplies.",
    services: ["repair", "rest_rented", "bathroom"],
    stock: ["jerrycan", "ammo_box", "flare", "bandage", "ration_pack", "spare_parts"],
    price_bias: { ammo_box: 1.6, bandage: 1.5, flare: 1.45 },
    defenders: [
      { name: "Forecourt Watchman", hp: 42, atk: 11, def: 3 },
      { name: "Shutter Gunner", hp: 38, atk: 10, def: 3 }
    ],
    loot: ["jerrycan", "ammo_box", "bandage", "ration_pack", "spare_parts"]
  },
  barricade: {
    id: "barricade", name: "Quarantine Barricade", npc: "Triage Lead", faction: "checkpoint_union",
    archetype: "medic", vignette: "barricade", clue_chance: 0.6,
    desc: "Sandbagged cordon sealing off an infected block. Stocked with antiseptics and transit papers.",
    services: ["clinic_light", "bath", "labor_trade"],
    stock: ["antiseptic", "bandage", "painkiller", "transit_permit", "cloth_mask"],
    price_bias: { ammo_box: 1.5, stim_ampoule: 1.4, antiseptic: 1.35 },
    defenders: [
      { name: "Quarantine Trooper", hp: 48, atk: 12, def: 4 },
      { name: "Triage Guard", hp: 38, atk: 9, def: 3 }
    ],
    loot: ["antiseptic", "transit_permit", "ammo_box", "bandage", "painkiller"]
  },
  basement_holdout: {
    id: "basement_holdout", name: "Basement Holdout", npc: "Holdout", faction: "frontier_folk",
    archetype: "settlement", vignette: "basement", clue_chance: 0.7,
    desc: "Heavy cellar doors behind collapsed masonry. Quiet, cramped, and stocked with canned goods.",
    services: ["rest_rented", "bathroom", "warm_up"],
    stock: ["ration_pack", "canteen_full", "dry_cloth", "tarp_tent", "bandage"],
    price_bias: { flare: 1.65, antiseptic: 1.6, ration_pack: 1.35 },
    defenders: [
      { name: "Cellar Holdout", hp: 36, atk: 9, def: 3 },
      { name: "Basement Look-out", hp: 32, atk: 9, def: 2 }
    ],
    loot: ["ration_pack", "tarp_tent", "bandage", "canteen_full"]
  },
  cult_compound: {
    id: "cult_compound", name: "Immortalist Compound", npc: "Cantor", faction: "ash_cult",
    archetype: "cult", vignette: "cult_compound", clue_chance: 0.6,
    desc: "Muro Order cultists worshipping the Z-Virus immortals inside a fortified plaza.",
    services: ["bath", "bathroom", "rest_rented"],
    stock: ["ritual_relic", "cloth_mask", "dry_cloth", "hot_ration", "tobacco_flask"],
    price_bias: { ritual_relic: 1.7, dry_cloth: 1.45, canteen_full: 1.4 },
    defenders: [
      { name: "Choir Acolyte", hp: 38, atk: 10, def: 3 },
      { name: "Censer Zealot", hp: 44, atk: 12, def: 3 }
    ],
    loot: ["ritual_relic", "cloth_mask", "dry_cloth", "tobacco_flask"]
  },
  roadside_shrine: {
    id: "roadside_shrine", name: "Roadside Shrine", npc: "Shrine Keeper", faction: "ash_cult",
    archetype: "shrine", vignette: "shrine", clue_chance: 0.75,
    desc: "Stacked cairns and smoking oil lamps among ruined storefronts.",
    services: ["warm_up", "clinic_light", "rest_rough_safe"],
    stock: ["ritual_relic", "canteen_full", "bandage", "salt_pouch"],
    price_bias: { canteen_full: 1.5, ritual_relic: 1.55, dry_cloth: 1.4 },
    defenders: [
      { name: "Shrine Keeper", hp: 36, atk: 9, def: 3 },
      { name: "Pilgrim Guard", hp: 34, atk: 9, def: 2 }
    ],
    loot: ["ritual_relic", "bandage", "canteen_full", "salt_pouch"]
  },

  // Frontier (Warring Alien Factions, High-Gear Communities, Language Barrier)
  crash_crater: {
    id: "crash_crater", name: "Crash Crater", npc: "Survey Beacon", faction: "frontier_folk",
    archetype: "ruin", vignette: "crater", clue_chance: 0.7,
    desc: "Vitreous slag ringed by humming struts. Rich in circuits, relays, and cryo burn gel.",
    services: ["rest_rough_safe"],
    stock: ["scrap_electronics", "battery_cell", "burn_gel"],
    price_bias: { scrap_electronics: 1.5, bio_sample: 1.4 },
    defenders: [
      { name: "Crater Claim-Jumper", hp: 40, atk: 10, def: 3 },
      { name: "Arc Scavenger", hp: 36, atk: 10, def: 2 }
    ],
    loot: ["scrap_electronics", "battery_cell", "xenotech_relay", "burn_gel"]
  },
  salvage_yard: {
    id: "salvage_yard", name: "High-Tech Salvage Yard", npc: "Tinker", faction: "frontier_folk",
    archetype: "engineers", vignette: "garage", clue_chance: 0.55,
    desc: "Suspended alien hull plates and welding rigs. Trades advanced plates and cryo-meds.",
    services: ["repair", "labor_trade", "rest_rented"],
    stock: ["spare_parts", "scrap_electronics", "battery_cell", "shield_plate", "burn_gel"],
    price_bias: { scrap_electronics: 1.65, scrap_metal: 1.5, bio_sample: 1.5 },
    defenders: [
      { name: "Yard Welder", hp: 42, atk: 10, def: 4 },
      { name: "Tech Guard", hp: 46, atk: 11, def: 4 }
    ],
    loot: ["spare_parts", "scrap_electronics", "battery_cell", "shield_plate", "burn_gel"]
  },
  enclave_skiff: {
    id: "enclave_skiff", name: "Valkavarde Enclave Skiff", npc: "Enclave Broker", faction: "alien_enclave",
    archetype: "alien_trader", vignette: "alien_skiff", clue_chance: 0.65,
    desc: "Hovering silver skiff of the Valkavarde Enclave. Half the crew cannot parse human speech; siding with them permanently angers the Drega Directorate.",
    services: ["bath", "clinic_light"],
    stock: ["battery_cell", "shield_plate", "xenotech_relay", "burn_gel", "bio_sample"],
    price_bias: { bio_sample: 1.85, scrap_electronics: 1.7, xenotech_relay: 1.5 },
    defenders: [
      { name: "Enclave Ward-Drone", hp: 52, atk: 13, def: 5 },
      { name: "Enclave Escort", hp: 44, atk: 11, def: 4 }
    ],
    loot: ["xenotech_relay", "battery_cell", "shield_plate", "burn_gel"]
  },
  directorate_pylon: {
    id: "directorate_pylon", name: "Drega Directorate Pylon", npc: "Directorate Liaison", faction: "alien_directorate",
    archetype: "hostile_outpost", vignette: "pylon", clue_chance: 0.55,
    desc: "Black lattice relay of the Drega Directorate. Insanely high-gear ordnance; siding with them permanently turns the Valkavarde Enclave hostile.",
    services: ["repair", "hire_convoy"],
    stock: ["shield_plate", "battery_cell", "burn_gel", "ammo_box", "stim_ampoule"],
    price_bias: { battery_cell: 1.7, shield_plate: 1.7, xenotech_relay: 1.6 },
    defenders: [
      { name: "Directorate Sentinel", hp: 54, atk: 14, def: 5 },
      { name: "Seeker Drone", hp: 40, atk: 12, def: 3 }
    ],
    loot: ["battery_cell", "shield_plate", "burn_gel", "xenotech_relay"]
  },
  drone_wreck: {
    id: "drone_wreck", name: "Downed Patrol Drone", npc: "Salvage Crew", faction: "frontier_folk",
    archetype: "wreck", vignette: "wreck", clue_chance: 0.65,
    desc: "Cracked carapace smoking beside the road. Strip cells, plating, and burn gel before patrols return.",
    services: ["repair", "labor_trade"],
    stock: ["battery_cell", "scrap_electronics", "shield_plate", "burn_gel"],
    price_bias: { battery_cell: 1.65, ammo_box: 1.5 },
    defenders: [
      { name: "Wreck Scav", hp: 40, atk: 10, def: 3 },
      { name: "Patrol Skimmer", hp: 44, atk: 12, def: 4 }
    ],
    loot: ["battery_cell", "shield_plate", "burn_gel", "scrap_electronics"]
  },

  // Unique Named Landmarks (One per Base Environment Zone)
  salt_dredge_ostrov: {
    id: "salt_dredge_ostrov", name: "Kaarivesi Salt-Dredge (Landmark)", npc: "Dredge Archive",
    faction: "checkpoint_union", archetype: "landmark", vignette: "landmark_ostrov", is_landmark: true, clue_chance: 0,
    desc: "Half-buried icebreaker dredge locked in blue salt-ice. Holds pristine relays, warm bunks, and fuel.",
    services: ["warm_up", "rest_rented", "repair"],
    stock: ["xenotech_relay", "hot_ration", "jerrycan", "transit_permit"],
    price_bias: { scrap_metal: 1.4, flare: 1.4 },
    defenders: [{ name: "Archive Warden", hp: 48, atk: 12, def: 4 }, { name: "Hull Automaton", hp: 42, atk: 10, def: 5 }],
    loot: ["xenotech_relay", "jerrycan", "hot_ration", "transit_permit"]
  },
  sunken_colosseum: {
    id: "sunken_colosseum", name: "Drogue Pit (Landmark)", npc: "Ringmaster",
    faction: "iron_marauders", archetype: "landmark", vignette: "landmark_colosseum", is_landmark: true, clue_chance: 0,
    desc: "Half-swallowed sandstone tiers rising out of the drought basin. Pit bounties, spare parts, and relics.",
    services: ["rest_rented", "hire_convoy", "repair"],
    stock: ["xenotech_relay", "ammo_box", "machete", "spare_parts"],
    price_bias: { gun_oil: 1.5, tobacco_flask: 1.4 },
    defenders: [{ name: "Arena Champion", hp: 56, atk: 13, def: 4 }, { name: "Pit Houndmaster", hp: 42, atk: 11, def: 3 }],
    loot: ["xenotech_relay", "ammo_box", "spare_parts", "machete"]
  },
  squall_lighthouse: {
    id: "squall_lighthouse", name: "Listsal Breakwater (Landmark)", npc: "Lighthouse Keeper",
    faction: "checkpoint_union", archetype: "landmark", vignette: "landmark_ostrov", is_landmark: true, clue_chance: 0,
    desc: "A concrete sea-wall lighthouse cutting through the storm squall. Dry bunks, fuel reserves, and storm gear.",
    services: ["warm_up", "bath", "rest_rented", "repair"],
    stock: ["tarp_tent", "rain_jacket", "jerrycan", "transit_permit", "xenotech_relay"],
    price_bias: { dry_cloth: 1.5, duct_tape: 1.5 },
    defenders: [{ name: "Breakwater Guard", hp: 48, atk: 12, def: 4 }, { name: "Signal Tech", hp: 40, atk: 10, def: 3 }],
    loot: ["tarp_tent", "jerrycan", "xenotech_relay", "transit_permit"]
  },
  bramwell_conservatory: {
    id: "bramwell_conservatory", name: "Rootstock Glasshouse (Landmark)", npc: "Botanical Vault",
    faction: "frontier_folk", archetype: "landmark", vignette: "landmark_conservatory", is_landmark: true, clue_chance: 0,
    desc: "Vaulted cast-iron dome towering above the mycelium canopy. Rich medical stores and clean cisterns.",
    services: ["bath", "bathroom", "clinic_light", "rest_rented"],
    stock: ["antiseptic", "stim_ampoule", "xenotech_relay", "tarp_tent"],
    price_bias: { dry_cloth: 1.5, salt_pouch: 1.5 },
    defenders: [{ name: "Conservatory Guard", hp: 46, atk: 11, def: 4 }, { name: "Canopy Sentinel", hp: 42, atk: 11, def: 3 }],
    loot: ["xenotech_relay", "antiseptic", "stim_ampoule", "tarp_tent"]
  },
  quarantine_hospital: {
    id: "quarantine_hospital", name: "Kovcal Triage Block (Landmark)", npc: "Wing Chief",
    faction: "checkpoint_union", archetype: "landmark", vignette: "landmark_hospital", is_landmark: true, clue_chance: 0,
    desc: "Intact brick hospital sealed behind blast gates. Abundant medical vaults and surgery bays.",
    services: ["clinic_light", "bath", "bathroom", "rest_rented"],
    stock: ["antiseptic", "stim_ampoule", "painkiller", "bandage", "burn_gel", "xenotech_relay"],
    price_bias: { flare: 1.5, ammo_box: 1.45 },
    defenders: [{ name: "Ward Marshal", hp: 50, atk: 12, def: 4 }, { name: "Containment Guard", hp: 44, atk: 11, def: 4 }],
    loot: ["xenotech_relay", "antiseptic", "stim_ampoule", "burn_gel", "ammo_box"]
  },
  glass_monolith: {
    id: "glass_monolith", name: "Valkavarde Cairn (Landmark)", npc: "Observatory Node",
    faction: "alien_enclave", archetype: "landmark", vignette: "landmark_monolith", is_landmark: true, clue_chance: 0,
    desc: "Towering prism humming with blue arcs above concentric salvage rings. Houses relays, burn gel, and high-draw cells.",
    services: ["warm_up", "rest_rented", "repair"],
    stock: ["xenotech_relay", "battery_cell", "burn_gel", "shield_plate", "bio_sample"],
    price_bias: { bio_sample: 1.7, scrap_electronics: 1.6 },
    defenders: [{ name: "Prism Sentinel", hp: 52, atk: 13, def: 5 }, { name: "Node Warden", hp: 46, atk: 12, def: 4 }],
    loot: ["xenotech_relay", "battery_cell", "burn_gel", "shield_plate"]
  }
};

export const CHECKPOINT = {
  id: "checkpoint_kilnwall",
  name: "Border Checkpoint",
  faction: "checkpoint_union",
  vignette: "checkpoint",
  toll_marks: 40,
  toll_barter_value: 35,
  rep_threshold: 15,
  labor_exertion_cost: 28,
  desc: "Reinforced concrete border post guarding a walled city. Offers pitstop facilities and inspects transit permits, standing, or barter tariffs.",
  defenders: [
    { name: "Border Pikeman", hp: 52, atk: 12, def: 5 },
    { name: "Gate Carbineer", hp: 48, atk: 13, def: 4 }
  ],
  loot: ["transit_permit", "ammo_box", "spare_parts", "stim_ampoule"]
};
