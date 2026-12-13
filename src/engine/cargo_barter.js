import { CONFIG } from "../config.js";
import { VEHICLES, MOUNTS } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { FACTIONS, ZONES } from "../data/zones.js";
import { STOP_ARCHETYPES } from "../data/stops.js";
import { clamp, pushLog } from "./state.js";
import {
  addCh2Source,
  addCh3Condition,
  addCh4Delta,
  advanceMinutes,
  applyMedicalTreatment,
  effectiveCh1Max,
  executeRest,
  recomputeCh2,
  spendCh1
} from "./channels.js";

export function getEquipmentBonuses(state) {
  const eq = state.player_state.equipment || { slots: {}, accessories: [] };
  const seen = new Set();
  const ids = [];

  for (const id of Object.values(eq.slots || {})) {
    if (id && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  for (const id of eq.accessories || []) {
    if (id) ids.push(id);
  }

  const totals = {
    armor: 0,
    temp_retention: 0,
    waterproof: false,
    concealment: false,
    spore_filter: 0,
    plasma_shield: false,
    inventory_bonus: 0,
    quick_draw_slots: 0,
    melee_bonus: 0,
    faction_rep_bonus: 0
  };

  for (const id of ids) {
    const s = ITEMS[id]?.stats;
    if (!s) continue;
    if (s.armor) totals.armor += s.armor;
    if (s.temp_retention) totals.temp_retention += s.temp_retention;
    if (s.waterproof) totals.waterproof = true;
    if (s.concealment) totals.concealment = true;
    if (s.spore_filter) totals.spore_filter += s.spore_filter;
    if (s.plasma_shield) totals.plasma_shield = true;
    if (s.inventory_bonus) totals.inventory_bonus += s.inventory_bonus;
    if (s.quick_draw_slots) totals.quick_draw_slots += s.quick_draw_slots;
    if (s.melee_bonus) totals.melee_bonus += s.melee_bonus;
    if (s.faction_rep_bonus) totals.faction_rep_bonus += s.faction_rep_bonus;
  }

  totals.temp_retention = Math.min(0.65, totals.temp_retention);
  totals.spore_filter = Math.min(0.75, totals.spore_filter);
  return totals;
}

export function getEffectiveGoBagSlots(state) {
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  return veh.passenger_slots + getEquipmentBonuses(state).inventory_bonus;
}

export function syncMaskFlag(state) {
  state.player_state.equipped_mask = Boolean(getEquipmentBonuses(state).concealment);
}

export function hasItemAnywhere(state, itemId) {
  const inv = state.player_state.inventory;
  return inv.passenger_go_bag.includes(itemId) || inv.vehicle_trunk.includes(itemId);
}

export function removeItemAnywhere(state, itemId) {
  const inv = state.player_state.inventory;
  let idx = inv.passenger_go_bag.indexOf(itemId);
  if (idx !== -1) { inv.passenger_go_bag.splice(idx, 1); return true; }
  idx = inv.vehicle_trunk.indexOf(itemId);
  if (idx !== -1) { inv.vehicle_trunk.splice(idx, 1); return true; }
  return false;
}

export function canAccessTrunk(state) {
  return state.world_state.travel_state !== "cruising";
}

// Frontier Alien Allegiance Lock: choosing one alien faction permanently locks its rival to Hostile!
export function alignWithAlienFaction(state, factionId) {
  const f = FACTIONS[factionId];
  if (!f?.alien_rival) return { ok: false, msg: "Not a Frontier alien faction." };
  const locked = state.player_state.locked_hostile_factions || [];
  if (locked.includes(factionId)) {
    return { ok: false, msg: `${f.name} is permanently hostile after your rival allegiance.` };
  }
  const rivalId = f.alien_rival;
  state.player_state.alien_allegiance = factionId;
  if (!locked.includes(rivalId)) locked.push(rivalId);
  state.player_state.locked_hostile_factions = locked;
  state.player_state.reputation[factionId] = Math.max(12, (state.player_state.reputation[factionId] || 0) + 12);
  state.player_state.reputation[rivalId] = -50;
  pushLog(
    state,
    `Aligned with ${f.name}. ${FACTIONS[rivalId].name} is now PERMANENTLY hostile!`,
    "warn"
  );
  return { ok: true };
}

export function equipItem(state, containerKey, index) {
  if (containerKey === "vehicle_trunk" && !canAccessTrunk(state)) {
    return { ok: false, msg: "Pull over first to reach gear inside the trunk." };
  }
  const bag = state.player_state.inventory[containerKey];
  if (!bag || index < 0 || index >= bag.length) return { ok: false, msg: "Item not found." };
  const itemId = bag[index];
  const item = ITEMS[itemId];
  if (!item || (!item.equip_slots && !item.accessory_slot)) {
    return { ok: false, msg: `${item?.name || "Item"} cannot be equipped.` };
  }

  if (containerKey === "vehicle_trunk") advanceMinutes(state, CONFIG.MIN_TRUNK_ACTION);

  const eq = state.player_state.equipment;
  if (item.accessory_slot) {
    if (eq.accessories.length >= 4) return { ok: false, msg: "Auxiliary accessory slots full (max 4)." };
    bag.splice(index, 1);
    eq.accessories.push(itemId);
    syncMaskFlag(state);
    pushLog(state, `Equipped ${item.name} in auxiliary ${item.accessory_slot}.`, "good");
    return { ok: true };
  }

  const displaced = new Set();
  for (const s of item.equip_slots) {
    if (eq.slots[s]) displaced.add(eq.slots[s]);
  }
  for (const dId of displaced) {
    for (const key of Object.keys(eq.slots)) {
      if (eq.slots[key] === dId) eq.slots[key] = null;
    }
  }

  bag.splice(index, 1);
  for (const s of item.equip_slots) eq.slots[s] = itemId;

  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxBag = getEffectiveGoBagSlots(state);
  for (const dId of displaced) {
    if (state.player_state.inventory.passenger_go_bag.length < maxBag) {
      state.player_state.inventory.passenger_go_bag.push(dId);
    } else if (canAccessTrunk(state) && state.player_state.inventory.vehicle_trunk.length < veh.trunk_slots) {
      state.player_state.inventory.vehicle_trunk.push(dId);
    } else {
      state.player_state.inventory.passenger_go_bag.push(dId);
    }
  }

  syncMaskFlag(state);
  pushLog(state, `Equipped ${item.name} (${item.equip_slots.join(" + ")}).`, "good");
  return { ok: true };
}

export function unequipSlot(state, slotId) {
  const eq = state.player_state.equipment;
  const itemId = eq?.slots?.[slotId];
  if (!itemId) return { ok: false, msg: "Slot is empty." };

  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const inv = state.player_state.inventory;
  const clearedSlots = [];
  for (const k of Object.keys(eq.slots)) {
    if (eq.slots[k] === itemId) {
      eq.slots[k] = null;
      clearedSlots.push(k);
    }
  }
  const maxBag = getEffectiveGoBagSlots(state);
  if (inv.passenger_go_bag.length < maxBag) {
    inv.passenger_go_bag.push(itemId);
  } else if (canAccessTrunk(state) && inv.vehicle_trunk.length < veh.trunk_slots) {
    inv.vehicle_trunk.push(itemId);
  } else {
    for (const k of clearedSlots) eq.slots[k] = itemId;
    return { ok: false, msg: "No free Go-Bag space (or pull over to stow in Trunk)." };
  }

  syncMaskFlag(state);
  pushLog(state, `Removed ${ITEMS[itemId].name}.`, "normal");
  return { ok: true };
}

export function unequipAccessory(state, accIndex) {
  const eq = state.player_state.equipment;
  if (!eq?.accessories || accIndex < 0 || accIndex >= eq.accessories.length) {
    return { ok: false, msg: "Accessory not found." };
  }
  const itemId = eq.accessories.splice(accIndex, 1)[0];
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const inv = state.player_state.inventory;
  const maxBag = getEffectiveGoBagSlots(state);
  if (inv.passenger_go_bag.length < maxBag) {
    inv.passenger_go_bag.push(itemId);
  } else if (canAccessTrunk(state) && inv.vehicle_trunk.length < veh.trunk_slots) {
    inv.vehicle_trunk.push(itemId);
  } else {
    eq.accessories.splice(accIndex, 0, itemId);
    return { ok: false, msg: "No free Go-Bag space (or pull over to stow in Trunk)." };
  }
  syncMaskFlag(state);
  pushLog(state, `Removed ${ITEMS[itemId].name}.`, "normal");
  return { ok: true };
}

export function useItem(state, containerKey, index) {
  if (containerKey === "vehicle_trunk" && !canAccessTrunk(state)) {
    return { ok: false, msg: "Pull over first before using items from your trunk." };
  }
  const bag = state.player_state.inventory[containerKey];
  if (!bag || index < 0 || index >= bag.length) return { ok: false, msg: "Item not found." };
  const itemId = bag[index];
  const item = ITEMS[itemId];
  if (!item) return { ok: false, msg: "Unknown item." };

  if (containerKey === "vehicle_trunk") advanceMinutes(state, CONFIG.MIN_TRUNK_ACTION);

  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const effMax = effectiveCh1Max(state);
  let consumed = true;
  let msg = `Used ${item.name}.`;

  switch (itemId) {
    case "water_bottle":
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 10);
      ch2.sources.bladder = clamp(ch2.sources.bladder + 8, 0, 45);
      addCh4Delta(state, 3);
      recomputeCh2(state);
      msg = "Drank Plastic Water Bottle (-10 Heat Stress, +3 Morale, +8 Bladder).";
      break;
    case "snack_bar":
      ch1.current = Math.min(effMax, ch1.current + 10);
      addCh4Delta(state, 4);
      msg = "Ate Oat Snack Bar (+10 Stamina, +4 Morale).";
      break;
    case "wild_mushroom":
      ch1.current = Math.min(effMax, ch1.current + 14);
      if (Math.random() < 0.35) {
        addCh3Condition(state, "spore_hallucination");
        msg = "Ate Foraged Mycelium Cap (+14 Stamina — colors warped into Spore Hallucination!).";
      } else {
        msg = "Ate Foraged Mycelium Cap (+14 Stamina; bitter but filling).";
      }
      break;
    case "undelivered_parcel": {
      const pool = ["snack_bar", "duct_tape", "hand_warmer", "dry_cloth", "scrap_electronics", "painkiller"];
      const prize = pool[Math.floor(Math.random() * pool.length)];
      bag.splice(index, 1, prize);
      consumed = false;
      msg = `Tore open Undelivered Parcel -> found ${ITEMS[prize].name}!`;
      break;
    }
    case "duct_tape": {
      const maxInt = VEHICLES[state.vehicle_state.chassis_id].max_integrity;
      state.vehicle_state.integrity = Math.min(maxInt, state.vehicle_state.integrity + 10);
      msg = `Taped up loose panels (+10 Hull -> ${state.vehicle_state.integrity}/${maxInt}).`;
      break;
    }
    case "rag":
      state.player_state.hygiene = clamp(state.player_state.hygiene + 14, 0, 100);
      msg = "Wiped down with Shop Rag (+14 Hygiene).";
      break;
    case "stim_ampoule":
      ch1.current = Math.min(effMax, ch1.current + 28);
      ch1.stim_buffer_minutes = 180;
      msg = "Injected Camphor Stim (+28 Stamina, 3h drain buffer; ceiling unchanged).";
      break;
    case "painkiller": {
      ch2.suppression = 25;
      ch2.suppression_minutes = 180;
      const neuro = state.player_state.channels.ch3_bodily_toll.find(
        (c) => c.category === "neuro" && !c.treated
      );
      if (neuro) neuro.treated = true;
      recomputeCh2(state);
      msg = neuro
        ? `Swallowed Painkiller (-25 Stress for 3h, treated ${neuro.name}).`
        : "Swallowed Painkiller (-25 Stress suppression for 3 hours).";
      break;
    }
    case "adhesive_bandages":
    case "bandage":
    case "burn_gel":
    case "splint":
    case "antiseptic": {
      const treatedOne = applyMedicalTreatment(state, itemId);
      if (!treatedOne) {
        consumed = false;
        msg = `No untreated wound can be treated with ${item.name}.`;
      } else {
        msg = `Treated ${treatedOne.name} with ${item.name} (penalties halved, 2x recovery).`;
      }
      break;
    }
    case "dry_cloth": {
      state.player_state.hygiene = clamp(state.player_state.hygiene + 26, 0, 100);
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 12);
      addCh4Delta(state, 5);
      const rash = state.player_state.channels.ch3_bodily_toll.find((c) => c.id === "soaked_chill_rash" && !c.treated);
      if (rash) rash.treated = true;
      recomputeCh2(state);
      msg = "Dried off with Waxed Cloth (+26 Hygiene, -12 Temp Stress, +5 Morale).";
      break;
    }
    case "salt_pouch": {
      state.player_state.hygiene = clamp(state.player_state.hygiene + 14, 0, 100);
      const rash = state.player_state.channels.ch3_bodily_toll.find((c) => c.id === "soaked_chill_rash" && !c.treated);
      if (rash) rash.treated = true;
      recomputeCh2(state);
      msg = "Dusted gear with Curing Salt (+14 Hygiene).";
      break;
    }
    case "hand_warmer": {
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 24);
      addCh4Delta(state, 6);
      const frost = state.player_state.channels.ch3_bodily_toll.find((c) => c.id === "frostnip" && !c.treated);
      if (frost) frost.treated = true;
      recomputeCh2(state);
      msg = "Cracked Charcoal Hand Warmer (-24 Cold Stress, +6 Morale).";
      break;
    }
    case "canteen_full": {
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 18);
      ch2.sources.bladder = clamp(ch2.sources.bladder + 12, 0, 45);
      addCh4Delta(state, 6);
      const heatOrSmoke = state.player_state.channels.ch3_bodily_toll.find(
        (c) => (c.id === "heat_exhaustion" || c.id === "smoke_inhalation") && !c.treated
      );
      if (heatOrSmoke) heatOrSmoke.treated = true;
      recomputeCh2(state);
      msg = "Drank Full Canteen (-18 Heat Stress, +6 Morale, +12 Bladder).";
      break;
    }
    case "ration_pack":
      ch1.current = Math.min(effMax, ch1.current + 16);
      addCh4Delta(state, 8);
      msg = "Ate Tin Ration Pack (+16 Stamina, +8 Morale).";
      break;
    case "hot_ration":
      ch1.current = Math.min(effMax, ch1.current + 18);
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 18);
      addCh4Delta(state, 18);
      recomputeCh2(state);
      msg = "Ate Hot Meal (+18 Stamina, +18 Morale, -18 Cold Stress).";
      break;
    case "tobacco_flask":
      addCh4Delta(state, 16);
      ch2.sources.shock = Math.max(0, ch2.sources.shock - 10);
      state.player_state.hygiene = Math.max(0, state.player_state.hygiene - 6);
      recomputeCh2(state);
      msg = "Shared a pull of Spiced Spirits (+16 Morale, -10 Shock, -6 Hygiene).";
      break;
    case "jerrycan":
    case "battery_cell": {
      const maxFuel = VEHICLES[state.vehicle_state.chassis_id].max_fuel;
      const gain = itemId === "jerrycan" ? 32 : 18;
      if (maxFuel <= 0) {
        consumed = false;
        msg = "Your Rusty Tricycle takes no fuel.";
      } else {
        state.vehicle_state.fuel = Math.min(maxFuel, state.vehicle_state.fuel + gain);
        msg = `Applied ${item.name} (+${gain} Fuel -> ${state.vehicle_state.fuel}/${maxFuel}).`;
      }
      break;
    }
    case "spare_parts":
    case "scrap_metal":
    case "scrap_electronics":
    case "shield_plate": {
      const maxInt = VEHICLES[state.vehicle_state.chassis_id].max_integrity;
      const gainMap = { spare_parts: 32, scrap_metal: 12, scrap_electronics: 16, shield_plate: 42 };
      const gain = gainMap[itemId];
      if (itemId === "spare_parts") spendCh1(state, 8);
      if (itemId === "shield_plate") spendCh1(state, 6);
      state.vehicle_state.integrity = Math.min(maxInt, state.vehicle_state.integrity + gain);
      msg = `Patched vehicle with ${item.name} (+${gain} Hull -> ${state.vehicle_state.integrity}/${maxInt}).`;
      break;
    }
    default:
      if (item.equip_slots || item.accessory_slot) return equipItem(state, containerKey, index);
      consumed = false;
      msg = `${item.name} is used for barter, camp, or encounters.`;
      break;
  }

  if (consumed) bag.splice(index, 1);
  pushLog(state, msg, consumed || itemId === "undelivered_parcel" ? "good" : "normal");
  return { ok: consumed || itemId === "undelivered_parcel", msg };
}

export function moveCargo(state, fromKey, index, toKey) {
  if (fromKey === toKey) return { ok: false };
  if ((fromKey === "vehicle_trunk" || toKey === "vehicle_trunk") && !canAccessTrunk(state)) {
    return { ok: false, msg: "Pull over first before moving items in or out of your trunk." };
  }
  const inv = state.player_state.inventory;
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxSlots = toKey === "passenger_go_bag" ? getEffectiveGoBagSlots(state) : veh.trunk_slots;
  if (inv[toKey].length >= maxSlots) {
    return { ok: false, msg: `${toKey === "passenger_go_bag" ? "Go-Bag" : "Trunk"} is full (${maxSlots} slots).` };
  }
  const item = inv[fromKey].splice(index, 1)[0];
  if (!item) return { ok: false };
  inv[toKey].push(item);
  advanceMinutes(state, CONFIG.MIN_TRUNK_ACTION);
  return { ok: true };
}

export function handleVehicleDestruction(state, reason = "destroyed") {
  const lostCount = state.player_state.inventory.vehicle_trunk.length;
  state.player_state.inventory.vehicle_trunk = [];
  state.vehicle_state = {
    chassis_id: "rusty_tricycle",
    integrity: VEHICLES.rusty_tricycle.max_integrity,
    fuel: 0,
    is_live_in_shelter: false,
    mounts: []
  };
  addCh4Delta(state, -14);
  addCh2Source(state, "shock", 18);
  pushLog(
    state,
    `EVACUATED (${reason})! Worn gear & Go-Bag saved; ${lostCount} Trunk items lost. Dropped to Rusty Tricycle.`,
    "danger"
  );
}

export function damageVehicle(state, dmg, source = "impact") {
  state.vehicle_state.integrity = Math.max(0, state.vehicle_state.integrity - dmg);
  if (state.vehicle_state.integrity === 0 && state.vehicle_state.chassis_id !== "rusty_tricycle") {
    handleVehicleDestruction(state, source);
  }
}

export function pryJammedTrunk(state) {
  if (!canAccessTrunk(state)) return { ok: false, msg: "Pull over first to pry the trunk." };
  const inv = state.player_state.inventory;
  if (inv.vehicle_trunk.length === 0) return { ok: false, msg: "Trunk is already empty." };
  const ch1 = state.player_state.channels.ch1_exertion;
  if (ch1.current < 14) return { ok: false, msg: "Too winded (need >=14 Stamina) to pry the jammed latch." };
  spendCh1(state, 22);
  advanceMinutes(state, 15);
  const maxBag = getEffectiveGoBagSlots(state);
  const rescued = [];
  for (let i = 0; i < 2 && inv.vehicle_trunk.length > 0; i++) {
    if (inv.passenger_go_bag.length < maxBag) {
      const item = inv.vehicle_trunk.shift();
      inv.passenger_go_bag.push(item);
      rescued.push(ITEMS[item].name);
    }
  }
  const msg = rescued.length
    ? `Pried open jammed trunk: moved ${rescued.join(", ")} into Go-Bag.`
    : "Pried the trunk open, but your Go-Bag is full!";
  pushLog(state, msg, rescued.length ? "good" : "warn");
  return { ok: rescued.length > 0, rescued, msg };
}

export function abandonCrippledVehicle(state) {
  if (state.vehicle_state.chassis_id === "rusty_tricycle") return { ok: false };
  handleVehicleDestruction(state, "abandoned crippled frame");
  return { ok: true };
}

export function computeBarterValue(state, itemId, stopObj, isSellingToNpc = true) {
  const item = ITEMS[itemId];
  if (!item) return 0;
  const z = ZONES[state.world_state.current_zone];
  const zoneMult = (z.barter_weights && z.barter_weights[itemId]) || 1.0;
  const stopDef = stopObj ? STOP_ARCHETYPES[stopObj.stop_id] : null;
  const npcMult = (stopDef && stopDef.price_bias && stopDef.price_bias[itemId]) || 1.0;

  const ch4 = state.player_state.channels.ch4_mental_fortitude.current;
  const hyg = state.player_state.hygiene;
  let playerLeverage = 1.0;
  if (ch4 >= 70) playerLeverage += 0.08;
  else if (ch4 < 35) playerLeverage -= 0.15;
  if (hyg < 30) playerLeverage -= 0.1;

  // Frontier Language Barrier: half of alien traders can't parse human speech without a Relay translator or >=10 rep
  const isAlienStop = Boolean(stopObj && FACTIONS[stopObj.faction]?.alien_rival);
  if (isAlienStop && !hasItemAnywhere(state, "xenotech_relay") && (state.player_state.reputation[stopObj.faction] || 0) < 10) {
    playerLeverage -= 0.25;
  }

  if (isSellingToNpc) {
    return Math.max(2, Math.round(item.base_value * zoneMult * npcMult * playerLeverage));
  }
  const askMult = 1.15 / Math.max(0.65, playerLeverage);
  return Math.max(3, Math.round(item.base_value * zoneMult * npcMult * askMult));
}

export function executeBarter(state, offerEntries, askItemIds, laborExertion = 0) {
  if (!state.active_stop) return { ok: false, msg: "Not at a trading stop." };
  const stopObj = state.active_stop;
  if ((state.player_state.locked_hostile_factions || []).includes(stopObj.faction)) {
    return { ok: false, msg: `${FACTIONS[stopObj.faction].name} refuses to trade with an enemy.` };
  }

  let offerTotal = laborExertion > 0 ? Math.round(laborExertion * 0.75) : 0;
  for (const e of offerEntries) {
    const id = state.player_state.inventory[e.container]?.[e.index];
    if (!id) return { ok: false, msg: "Invalid offered item." };
    offerTotal += computeBarterValue(state, id, stopObj, true);
  }

  const tempStock = [...(stopObj.stock || [])];
  let askTotal = 0;
  for (const id of askItemIds) {
    const idx = tempStock.indexOf(id);
    if (idx === -1) return { ok: false, msg: `${ITEMS[id]?.name} unavailable.` };
    tempStock.splice(idx, 1);
    askTotal += computeBarterValue(state, id, stopObj, false);
  }

  if (askItemIds.length === 0 && offerEntries.length === 0) return { ok: false, msg: "Select items to trade." };
  if (offerTotal < askTotal) return { ok: false, msg: `Offer too low (${offerTotal} vs ${askTotal}).` };

  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxBag = getEffectiveGoBagSlots(state);
  const bagCounts = {
    passenger_go_bag: state.player_state.inventory.passenger_go_bag.length,
    vehicle_trunk: state.player_state.inventory.vehicle_trunk.length
  };
  for (const e of offerEntries) bagCounts[e.container] -= 1;
  const freeTotal = (maxBag - bagCounts.passenger_go_bag) + (veh.trunk_slots - bagCounts.vehicle_trunk);
  if (askItemIds.length > freeTotal) return { ok: false, msg: "Not enough Go-Bag + Trunk slots." };

  if (laborExertion > 0) {
    spendCh1(state, laborExertion);
    advanceMinutes(state, 30);
  } else {
    advanceMinutes(state, 10);
  }

  const byCont = { passenger_go_bag: [], vehicle_trunk: [] };
  for (const e of offerEntries) byCont[e.container].push(e.index);
  for (const cKey of ["passenger_go_bag", "vehicle_trunk"]) {
    byCont[cKey].sort((a, b) => b - a);
    for (const idx of byCont[cKey]) state.player_state.inventory[cKey].splice(idx, 1);
  }

  for (const id of askItemIds) {
    const sIdx = stopObj.stock.indexOf(id);
    if (sIdx !== -1) stopObj.stock.splice(sIdx, 1);
    if (state.player_state.inventory.passenger_go_bag.length < maxBag) {
      state.player_state.inventory.passenger_go_bag.push(id);
    } else {
      state.player_state.inventory.vehicle_trunk.push(id);
    }
  }

  pushLog(
    state,
    `Bartered at ${stopObj.name}: traded for ${askItemIds.map((id) => ITEMS[id].name).join(", ") || "goodwill"}.`,
    "good"
  );
  return { ok: true, offerTotal, askTotal };
}

export function settlementAction(state, action, arg) {
  const settlement = state.world_state.settlement;
  if (!settlement || !settlement.uses_faction_points || !FACTIONS[settlement.faction]?.major) {
    return { ok: false, msg: "Faction-point trade is only available inside major-faction Civilization zones." };
  }
  const fId = settlement.faction;
  if ((state.player_state.locked_hostile_factions || []).includes(fId)) {
    return { ok: false, msg: `${FACTIONS[fId].name} is permanently hostile.` };
  }
  const fName = FACTIONS[fId].name;
  const pts = state.faction_points[fId] || 0;
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxBag = getEffectiveGoBagSlots(state);

  if (action === "sell_item") {
    const { container, index } = arg;
    const id = state.player_state.inventory[container]?.[index];
    if (!id) return { ok: false };
    const gain = Math.max(4, Math.round(ITEMS[id].base_value * 0.9));
    state.player_state.inventory[container].splice(index, 1);
    state.faction_points[fId] = pts + gain;
    advanceMinutes(state, 10, { sheltered: true });
    pushLog(state, `Turned in ${ITEMS[id].name} for +${gain} ${fName} credit.`, "good");
    return { ok: true };
  }

  if (action === "buy_item") {
    const item = ITEMS[arg];
    if (!item) return { ok: false };
    const cost = Math.round(item.base_value * 1.15);
    if (pts < cost) return { ok: false, msg: `Need ${cost} ${fName} credit.` };
    if (state.player_state.inventory.vehicle_trunk.length < veh.trunk_slots) {
      state.player_state.inventory.vehicle_trunk.push(arg);
    } else if (state.player_state.inventory.passenger_go_bag.length < maxBag) {
      state.player_state.inventory.passenger_go_bag.push(arg);
    } else {
      return { ok: false, msg: "All cargo slots full." };
    }
    state.faction_points[fId] = pts - cost;
    advanceMinutes(state, 10, { sheltered: true });
    pushLog(state, `Requisitioned ${item.name}.`, "good");
    return { ok: true };
  }

  if (action === "buy_vehicle") {
    const target = VEHICLES[arg];
    if (!target) return { ok: false };
    const tradeIn = Math.round(veh.price * 0.5);
    const net = Math.max(0, target.price - tradeIn);
    if (pts < net) return { ok: false, msg: `Need ${net} ${fName} credit (after ${tradeIn} trade-in).` };
    state.faction_points[fId] = pts - net;
    const allItems = [...state.player_state.inventory.passenger_go_bag, ...state.player_state.inventory.vehicle_trunk];
    const newBagCap = target.passenger_slots + getEquipmentBonuses(state).inventory_bonus;
    state.player_state.inventory.passenger_go_bag = allItems.slice(0, newBagCap);
    state.player_state.inventory.vehicle_trunk = allItems.slice(newBagCap, newBagCap + target.trunk_slots);
    state.vehicle_state = {
      chassis_id: target.id,
      integrity: target.max_integrity,
      fuel: Math.round(target.max_fuel * 0.75),
      is_live_in_shelter: target.is_live_in_shelter,
      mounts: []
    };
    advanceMinutes(state, 30, { sheltered: true });
    pushLog(state, `Acquired ${target.name} chassis!`, "atlas");
    return { ok: true };
  }

  if (action === "buy_mount") {
    if (!state.vehicle_state.is_live_in_shelter) return { ok: false, msg: "Mounts require a Live-In RV chassis." };
    const m = MOUNTS[arg];
    if (!m || state.vehicle_state.mounts.includes(arg)) return { ok: false };
    if (pts < m.price) return { ok: false, msg: `Need ${m.price} ${fName} credit.` };
    state.faction_points[fId] = pts - m.price;
    state.vehicle_state.mounts.push(arg);
    advanceMinutes(state, 45, { sheltered: true });
    pushLog(state, `Installed ${m.name} on Live-In RV.`, "good");
    return { ok: true };
  }

  if (action === "clinic_heal") {
    if (pts < 22) return { ok: false, msg: `Civic Clinic requires 22 ${fName} credit.` };
    state.faction_points[fId] = pts - 22;
    state.player_state.channels.ch3_bodily_toll = [];
    state.player_state.channels.ch2_acute_stress.acute_pain = 0;
    recomputeCh2(state);
    advanceMinutes(state, 60, { sheltered: true });
    pushLog(state, "Civic Clinic cleared all active wounds (60 min).", "good");
    return { ok: true };
  }

  if (action === "inn_sleep") {
    if (pts < 14) return { ok: false, msg: `Secure Inn requires 14 ${fName} credit.` };
    state.faction_points[fId] = pts - 14;
    state.player_state.hygiene = Math.min(100, state.player_state.hygiene + 30);
    executeRest(state, "inn");
    return { ok: true };
  }

  if (action === "faction_work") {
    if (state.player_state.channels.ch1_exertion.current < 18) return { ok: false, msg: "Too winded for faction shift labor." };
    spendCh1(state, 20);
    advanceMinutes(state, CONFIG.MIN_LABOR_SHIFT, { sheltered: true });
    state.faction_points[fId] = pts + 18;
    state.player_state.reputation[fId] = (state.player_state.reputation[fId] || 0) + 2;
    pushLog(state, `Completed ${fName} shift (+18 credit, +2 Standing).`, "good");
    return { ok: true };
  }

  return { ok: false };
}
