export const EQUIPMENT_SLOTS = [
  { id: "head", label: "Head" },
  { id: "upper_face", label: "Upper Face" },
  { id: "lower_face", label: "Lower Face" },
  { id: "over", label: "Over" },
  { id: "torso", label: "Torso" },
  { id: "legs", label: "Legs" },
  { id: "feet", label: "Feet" },
  { id: "pack", label: "Pack" }
];

export const ITEMS = {
  // --- Grounded Everyday Delivery-Driver Starter Items ---
  water_bottle: {
    id: "water_bottle", name: "Plastic Water Bottle", category: "water", base_value: 5,
    usable_in_combat: true, quick_draw_tag: "pouch",
    desc: "Half-drunk convenience bottle: -10 heat stress, +3 Morale, +8 bladder."
  },
  snack_bar: {
    id: "snack_bar", name: "Oat Snack Bar", category: "food", base_value: 6,
    usable_in_combat: false,
    desc: "Quick sugar & oats: +10 Stamina, +4 Morale."
  },
  adhesive_bandages: {
    id: "adhesive_bandages", name: "Adhesive Strips", category: "medical", base_value: 6,
    usable_in_combat: true, quick_draw_tag: "med", treatment_for: ["minor_cut"],
    desc: "Pocket first-aid strips. Treats Road Scrapes only — useless on deep wounds or burns."
  },
  pocket_lighter: {
    id: "pocket_lighter", name: "Pocket Lighter", category: "tool", base_value: 7,
    usable_in_combat: false,
    desc: "Needed to light camp stoves or cook warm meals at camp."
  },
  undelivered_parcel: {
    id: "undelivered_parcel", name: "Undelivered Parcel", category: "salvage", base_value: 14,
    usable_in_combat: false,
    desc: "Sealed courier package from your last shift. Barter it unopened or rip it open."
  },
  duct_tape: {
    id: "duct_tape", name: "Roll of Duct Tape", category: "mech", base_value: 8,
    usable_in_combat: false,
    desc: "Quick roadside patch (+10 Hull Integrity) or camp gear mend."
  },
  rag: {
    id: "rag", name: "Shop Rag", category: "hygiene", base_value: 5,
    usable_in_combat: false,
    desc: "Wipes off rain, grime, and spores (+14 Hygiene)."
  },
  wild_mushroom: {
    id: "wild_mushroom", name: "Foraged Mycelium Cap", category: "food", base_value: 4,
    usable_in_combat: false,
    desc: "Plentiful in the Mycelium Forest. Restores +14 Stamina — may trigger spore hallucinations."
  },

  // --- Serious Survival & Specialized Medical Items ---
  bandage: {
    id: "bandage", name: "Field Bandage", category: "medical", base_value: 14,
    usable_in_combat: true, quick_draw_tag: "med", treatment_for: ["trauma", "minor_cut"],
    desc: "Treats Deep Lacerations, Cracked Ribs, or Scrapes; restores +12 combat poise."
  },
  burn_gel: {
    id: "burn_gel", name: "Cryo Burn Gel", category: "medical", base_value: 28,
    usable_in_combat: true, quick_draw_tag: "med", treatment_for: ["burn"],
    desc: "Specialized frontier hydrogel. Required to treat Plasma Burns."
  },
  splint: {
    id: "splint", name: "Aluminum Splint", category: "medical", base_value: 16,
    usable_in_combat: false, treatment_for: ["orthopedic"],
    desc: "Sets Sprained Ankle, halving penalties and doubling recovery speed."
  },
  antiseptic: {
    id: "antiseptic", name: "Phenol Antiseptic", category: "medical", base_value: 18,
    usable_in_combat: true, quick_draw_tag: "med", treatment_for: ["infection", "toxin"],
    desc: "Treats Spore Cough, Chill Rash, Z-Virus Scratch, Beast Venom, and Renal Spasm."
  },
  painkiller: {
    id: "painkiller", name: "Willow-Sal Painkiller", category: "medical", base_value: 14,
    usable_in_combat: true, quick_draw_tag: "med", treatment_for: ["neuro"],
    desc: "Suppresses 25 Acute Stress for 3 hours and treats Gravity Vertigo / Hallucinations."
  },
  stim_ampoule: {
    id: "stim_ampoule", name: "Camphor Stim Ampoule", category: "stim", base_value: 20,
    usable_in_combat: true, quick_draw_tag: "med",
    desc: "Injects +28 Stamina & buffers drain for 3 hours. Never restores decayed ceiling."
  },
  canteen_full: {
    id: "canteen_full", name: "Full Canteen", category: "water", base_value: 10,
    usable_in_combat: true, quick_draw_tag: "pouch",
    desc: "Relieves heat stress (-18 temp), lifts +6 Morale, adds +12 bladder."
  },
  ration_pack: {
    id: "ration_pack", name: "Tin Ration Pack", category: "food", base_value: 11,
    usable_in_combat: false,
    desc: "Solid calories: +16 Stamina and +8 Morale. Can be cooked at camp for a hot meal."
  },
  hot_ration: {
    id: "hot_ration", name: "Self-Heating Stew", category: "food", base_value: 19,
    usable_in_combat: false,
    desc: "Hot meal: -18 cold stress, +18 Morale, +18 Stamina."
  },
  jerrycan: {
    id: "jerrycan", name: "5L Fuel Jerrycan", category: "fuel", base_value: 22,
    usable_in_combat: false,
    desc: "Refills +32 Vehicle Fuel."
  },
  spare_parts: {
    id: "spare_parts", name: "Box of Spare Parts", category: "mech", base_value: 24,
    usable_in_combat: false,
    desc: "Repairs +32 Vehicle Integrity (costs 8 Stamina)."
  },
  dry_cloth: {
    id: "dry_cloth", name: "Waxed Dry Cloth", category: "hygiene", base_value: 13,
    usable_in_combat: false,
    desc: "Dries damp skin & spores: +26 Hygiene, -12 temp stress, +5 Morale."
  },
  hand_warmer: {
    id: "hand_warmer", name: "Charcoal Hand Warmer", category: "heat", base_value: 14,
    usable_in_combat: true, quick_draw_tag: "pouch",
    desc: "Drops cold stress by -24 and lifts +6 Morale."
  },
  salt_pouch: {
    id: "salt_pouch", name: "Coarse Curing Salt", category: "hygiene", base_value: 12,
    usable_in_combat: false,
    desc: "Pushes back fungal spores (+14 Hygiene, treats damp rash)."
  },
  flare: {
    id: "flare", name: "Magnesium Flare", category: "combat", base_value: 15,
    usable_in_combat: true, quick_draw_tag: "pouch",
    desc: "Blinds duel opponent (+18 damage & guard) or aids clean retreat."
  },
  gun_oil: {
    id: "gun_oil", name: "Refined Gun Oil", category: "mech", base_value: 16,
    usable_in_combat: false,
    desc: "Maintains gear or trades high in Drought communities."
  },
  tobacco_flask: {
    id: "tobacco_flask", name: "Spiced Spirits & Cut", category: "morale", base_value: 17,
    usable_in_combat: false,
    desc: "Steadies nerves (+16 Morale, -10 Shock, -6 Hygiene)."
  },
  ammo_box: {
    id: "ammo_box", name: "Mixed Brass Ammo", category: "combat", base_value: 26,
    usable_in_combat: true, quick_draw_tag: "holster",
    desc: "Expend in duel for a crisp +24 ranged shot."
  },
  scrap_metal: {
    id: "scrap_metal", name: "Salvaged Alloy Scrap", category: "salvage", base_value: 10,
    usable_in_combat: false,
    desc: "Raw trade weight; patches +12 Vehicle Integrity in a pinch."
  },
  tarp_tent: {
    id: "tarp_tent", name: "Oiled Canvas Tarp-Tent", category: "shelter", base_value: 32,
    usable_in_combat: false,
    desc: "Required to pitch a sheltered roadside camp when pulled over."
  },
  transit_permit: {
    id: "transit_permit", name: "Stamped Transit Permit", category: "permit", base_value: 30,
    usable_in_combat: false,
    desc: "Clears full border checkpoints into walled cities."
  },
  xenotech_relay: {
    id: "xenotech_relay", name: "Vitreous Relay Coil", category: "relic", base_value: 52,
    usable_in_combat: false,
    desc: "High-tier Frontier salvage; also acts as a crude signal translator."
  },
  ritual_relic: {
    id: "ritual_relic", name: "Muro Censer Relic", category: "relic", base_value: 28,
    usable_in_combat: false,
    desc: "Carved brass shrine offering prized by the Muro Order in Urban Ruins."
  },
  scrap_electronics: {
    id: "scrap_electronics", name: "Salvaged Circuit Board", category: "tech", base_value: 22,
    usable_in_combat: false,
    desc: "Repairs +16 Vehicle Integrity or trades high in the Frontier."
  },
  bio_sample: {
    id: "bio_sample", name: "Sealed Bio-Sample Vial", category: "science", base_value: 24,
    usable_in_combat: false,
    desc: "Cryo-stoppered tissue culture sought by frontier enclaves."
  },
  battery_cell: {
    id: "battery_cell", name: "High-Draw Battery Cell", category: "tech", base_value: 26,
    usable_in_combat: true, quick_draw_tag: "pouch",
    desc: "Discharges +20 EMP arc damage in combat or tops off +18 Fuel."
  },

  // --- Universal Entity Equipment (8 Base Slots + Accessories) ---
  moped_helmet: {
    id: "moped_helmet", name: "Visored Moped Helmet", category: "clothing", base_value: 22,
    usable_in_combat: false,
    equip_slots: ["head", "upper_face"],
    stats: { armor: 2, temp_retention: 0.08, waterproof: true },
    desc: "Covers Head + Upper Face. +2 Armor, blocks sleet/rain glare."
  },
  cloth_mask: {
    id: "cloth_mask", name: "Road Bandana", category: "clothing", base_value: 16,
    usable_in_combat: false,
    equip_slots: ["lower_face"],
    stats: { concealment: true, spore_filter: 0.30, temp_retention: 0.04 },
    desc: "Covers Lower Face. Conceals identity during raids & filters airborne spores."
  },
  rain_jacket: {
    id: "rain_jacket", name: "Oiled Rain Jacket", category: "clothing", base_value: 24,
    usable_in_combat: false,
    equip_slots: ["over"],
    stats: { armor: 1, temp_retention: 0.14, waterproof: true },
    desc: "Outerwear layer. Waterproof (non-soak), +1 Armor, retains body heat."
  },
  shield_plate: {
    id: "shield_plate", name: "Composite Chest Plate", category: "clothing", base_value: 30,
    usable_in_combat: false,
    equip_slots: ["over"],
    stats: { armor: 4, temp_retention: 0.04, plasma_shield: true },
    desc: "Outerwear armor (+4 Armor, cuts plasma scorch) or bolt onto hull (+42 Integrity)."
  },
  work_shirt: {
    id: "work_shirt", name: "Flannel Work Shirt", category: "clothing", base_value: 10,
    usable_in_combat: false,
    equip_slots: ["torso"],
    stats: { temp_retention: 0.08 },
    desc: "Base torso layer. Modest insulation under outerwear."
  },
  canvas_trousers: {
    id: "canvas_trousers", name: "Reinforced Canvas Trousers", category: "clothing", base_value: 12,
    usable_in_combat: false,
    equip_slots: ["legs"],
    stats: { armor: 1, temp_retention: 0.08 },
    desc: "Base legwear. +1 Armor and wind resistance."
  },
  work_boots: {
    id: "work_boots", name: "Lugged Work Boots", category: "clothing", base_value: 14,
    usable_in_combat: false,
    equip_slots: ["feet"],
    stats: { armor: 1, waterproof: true, temp_retention: 0.06 },
    desc: "Footwear. Dry traction on sleet, rain, and rubble."
  },
  courier_satchel: {
    id: "courier_satchel", name: "Courier Satchel", category: "clothing", base_value: 20,
    usable_in_combat: false,
    equip_slots: ["pack"],
    stats: { inventory_bonus: 2, quick_draw_slots: 1 },
    desc: "Pack slot. Expands carried Go-Bag by +2 slots & adds 1 quick-draw pocket."
  },
  machete: {
    id: "machete", name: "Leaf-Spring Machete", category: "weapon", base_value: 28,
    usable_in_combat: false,
    accessory_slot: "sheath",
    stats: { melee_bonus: 6, quick_draw_slots: 1 },
    desc: "Auxiliary Sheath weapon. +6 melee strike power in duels."
  },
  thigh_pouch: {
    id: "thigh_pouch", name: "Quick-Draw Thigh Pouch", category: "accessory", base_value: 18,
    usable_in_combat: false,
    accessory_slot: "pouch",
    stats: { inventory_bonus: 1, quick_draw_slots: 2 },
    desc: "Auxiliary Pouch. +1 Go-Bag slot & +2 quick-draw slots for meds/flares in combat."
  },
  registry_band: {
    id: "registry_band", name: "Authority Registry Band", category: "accessory", base_value: 22,
    usable_in_combat: false,
    accessory_slot: "wrist",
    stats: { faction_rep_bonus: 2 },
    desc: "Wristband tag recognized at lawful city checkpoints."
  }
};
