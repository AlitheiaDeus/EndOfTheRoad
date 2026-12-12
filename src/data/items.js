export const ITEMS = {
  bandage: {
    id: "bandage", name: "Field Bandage", category: "medical", base_value: 12,
    usable_in_combat: true, treatment_for: ["trauma"],
    desc: "Treats Deep Laceration, Cracked Rib, or Plasma Burn; restores +12 duel HP."
  },
  splint: {
    id: "splint", name: "Aluminum Splint", category: "medical", base_value: 16,
    usable_in_combat: false, treatment_for: ["orthopedic"],
    desc: "Sets Sprained Ankle, cutting cap penalties in half and speeding healing."
  },
  antiseptic: {
    id: "antiseptic", name: "Phenol Antiseptic", category: "medical", base_value: 18,
    usable_in_combat: true, treatment_for: ["infection", "toxin"],
    desc: "Clears Spore Cough, Soaked Chill Rash, Necrotic Bite, Venom, and Renal Spasm."
  },
  painkiller: {
    id: "painkiller", name: "Willow-Sal Painkiller", category: "medical", base_value: 14,
    usable_in_combat: true, treatment_for: ["neuro"],
    desc: "Suppresses 25 Ch2 Acute Stress for 6 ticks and treats Gravity Vertigo."
  },
  stim_ampoule: {
    id: "stim_ampoule", name: "Camphor Stim Ampoule", category: "stim", base_value: 20,
    usable_in_combat: true,
    desc: "Injects +28 Ch1 Exertion & buffers drain for 6 ticks. Never restores decayed ceiling."
  },
  canteen_full: {
    id: "canteen_full", name: "Full Canteen", category: "water", base_value: 10,
    usable_in_combat: true,
    desc: "Relieves heat stress (-18 temp), adds +6 Ch4 Fortitude, +12 bladder."
  },
  ration_pack: {
    id: "ration_pack", name: "Tin Ration Pack", category: "food", base_value: 11,
    usable_in_combat: false,
    desc: "Solid calories: +16 Ch1 Exertion and +8 Ch4 Fortitude."
  },
  hot_ration: {
    id: "hot_ration", name: "Self-Heating Stew", category: "food", base_value: 19,
    usable_in_combat: false,
    desc: "Hot meal: -18 Ch2 cold, +18 Ch4 Fortitude, +18 Ch1 Exertion."
  },
  jerrycan: {
    id: "jerrycan", name: "5L Fuel Jerrycan", category: "fuel", base_value: 22,
    usable_in_combat: false,
    desc: "Refills +32 Vehicle Fuel."
  },
  spare_parts: {
    id: "spare_parts", name: "Box of Spare Parts", category: "mech", base_value: 24,
    usable_in_combat: false,
    desc: "Repairs +32 Vehicle Integrity (costs 8 Ch1 Exertion)."
  },
  dry_cloth: {
    id: "dry_cloth", name: "Waxed Dry Cloth", category: "hygiene", base_value: 13,
    usable_in_combat: false,
    desc: "Dries damp skin & spores: +26 Hygiene, -12 Ch2 temp, +5 Ch4."
  },
  hand_warmer: {
    id: "hand_warmer", name: "Charcoal Hand Warmer", category: "heat", base_value: 14,
    usable_in_combat: true,
    desc: "Drops Ch2 cold stress by -24 and lifts +6 Ch4 Fortitude."
  },
  salt_pouch: {
    id: "salt_pouch", name: "Coarse Curing Salt", category: "hygiene", base_value: 12,
    usable_in_combat: false,
    desc: "Pushes back fungal spores (+14 Hygiene, treats damp rash)."
  },
  flare: {
    id: "flare", name: "Magnesium Flare", category: "combat", base_value: 15,
    usable_in_combat: true,
    desc: "Blinds duel opponent (+18 duel damage & guard) or aids clean retreat."
  },
  machete: {
    id: "machete", name: "Leaf-Spring Machete", category: "weapon", base_value: 28,
    usable_in_combat: false, equip_slot: "weapon",
    desc: "Equippable melee blade (+6 strike power when equipped or in Go-Bag)."
  },
  gun_oil: {
    id: "gun_oil", name: "Refined Gun Oil", category: "mech", base_value: 16,
    usable_in_combat: false,
    desc: "Prized in dry dust; maintains gear or trades high across Drogue Basin."
  },
  tobacco_flask: {
    id: "tobacco_flask", name: "Spiced Spirits & Cut", category: "morale", base_value: 17,
    usable_in_combat: false,
    desc: "Steadies nerves (+16 Ch4 Fortitude, -10 Ch2 shock, -6 Hygiene)."
  },
  ammo_box: {
    id: "ammo_box", name: "Mixed Brass Ammo", category: "combat", base_value: 26,
    usable_in_combat: true,
    desc: "Expend in duel for a crisp +24 ranged shot."
  },
  scrap_metal: {
    id: "scrap_metal", name: "Salvaged Alloy Scrap", category: "salvage", base_value: 10,
    usable_in_combat: false,
    desc: "Raw trade weight; patches +12 Vehicle Integrity in a pinch."
  },
  tarp_tent: {
    id: "tarp_tent", name: "Oiled Canvas Tarp-Tent", category: "shelter", base_value: 32,
    usable_in_combat: false, equip_slot: "shelter",
    desc: "Protects outdoor rest from the Exposure Table when carried or strapped to rig."
  },
  cloth_mask: {
    id: "cloth_mask", name: "Stitched Road Mask", category: "concealment", base_value: 20,
    usable_in_combat: false, equip_slot: "mask",
    desc: "Equippable face wrap: hides identity during raids and cuts airborne spore/smoke drift."
  },
  transit_permit: {
    id: "transit_permit", name: "Stamped Transit Permit", category: "permit", base_value: 30,
    usable_in_combat: false,
    desc: "Grants free passage through Skardgrind Gate Checkpoints."
  },
  xenotech_relay: {
    id: "xenotech_relay", name: "Vitreous Relay Coil", category: "relic", base_value: 52,
    usable_in_combat: false,
    desc: "Rare landmark salvage coveted by traders and Authority clerks alike."
  },
  ritual_relic: {
    id: "ritual_relic", name: "Muro Censer Relic", category: "relic", base_value: 28,
    usable_in_combat: false,
    desc: "Carved brass shrine offering; prized across Muro Parish."
  },
  scrap_electronics: {
    id: "scrap_electronics", name: "Salvaged Circuit Board", category: "tech", base_value: 22,
    usable_in_combat: false,
    desc: "Clean silicon and copper traces; repairs +16 Vehicle Integrity or trades high in Valkavarde."
  },
  bio_sample: {
    id: "bio_sample", name: "Sealed Bio-Sample Vial", category: "science", base_value: 24,
    usable_in_combat: false,
    desc: "Cryo-stoppered tissue culture sought by frontier surveyors."
  },
  battery_cell: {
    id: "battery_cell", name: "High-Draw Battery Cell", category: "tech", base_value: 26,
    usable_in_combat: true,
    desc: "Discharges +20 EMP arc damage in combat or tops off +18 Fuel."
  },
  shield_plate: {
    id: "shield_plate", name: "Composite Shield Plate", category: "mech", base_value: 30,
    usable_in_combat: false, equip_slot: "armor",
    desc: "Equip as chest armor (-3 incoming raid dmg, cuts plasma scorch) or bolt onto hull (+42 Integrity)."
  }
};
