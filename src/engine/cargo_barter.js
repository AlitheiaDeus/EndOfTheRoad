import { VEHICLES, MOUNTS } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { ZONES } from "../data/zones.js";
import { STOP_ARCHETYPES } from "../data/stops.js";
import { clamp, pushLog } from "./state.js";
import {
  addCh2Source,
  addCh4Delta,
  advanceTicks,
  applyMedicalTreatment,
  effectiveCh1Max,
  executeRest,
  recomputeCh2,
  spendCh1
} from "./channels.js";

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

export function toggleMask(state) {
  if (!state.player_state.equipped_gear) {
    state.player_state.equipped_gear = { mask: false, weapon: null, armor: null, shelter: null };
  }
  if (!state.player_state.equipped_mask && !hasItemAnywhere(state, "cloth_mask") && !state.player_state.equipped_gear.mask) {
    return { ok: false, msg: "No Stitched Road Mask in Go-Bag or Trunk." };
  }
  state.player_state.equipped_mask = !state.player_state.equipped_mask;
  state.player_state.equipped_gear.mask = state.player_state.equipped_mask;
  pushLog(
    state,
    state.player_state.equipped_mask
      ? "Equipped Stitched Road Mask (conceals faction identity & filters airborne spores)."
      : "Removed Road Mask.",
    "normal"
  );
  return { ok: true };
}

export function equipGear(state, containerKey, index) {
  const bag = state.player_state.inventory[containerKey];
  if (!bag || index < 0 || index >= bag.length) return { ok: false, msg: "Item not found." };
  const itemId = bag[index];
  const item = ITEMS[itemId];
  if (!item?.equip_slot) return { ok: false, msg: `${item?.name || "Item"} cannot be equipped.` };
  if (!state.player_state.equipped_gear) {
    state.player_state.equipped_gear = { mask: Boolean(state.player_state.equipped_mask), weapon: null, armor: null, shelter: null };
  }
  const slot = item.equip_slot;
  if (slot === "mask") {
    state.player_state.equipped_mask = true;
    state.player_state.equipped_gear.mask = true;
    pushLog(state, `Equipped ${item.name} over face.`, "good");
    return { ok: true };
  }
  const prev = state.player_state.equipped_gear[slot];
  bag.splice(index, 1);
  if (prev) bag.push(prev);
  state.player_state.equipped_gear[slot] = itemId;
  pushLog(state, `Equipped ${item.name} in ${slot} slot.`, "good");
  return { ok: true };
}

export function unequipGear(state, slot) {
  if (!state.player_state.equipped_gear) return { ok: false };
  if (slot === "mask") {
    state.player_state.equipped_mask = false;
    state.player_state.equipped_gear.mask = false;
    pushLog(state, "Removed Road Mask.", "normal");
    return { ok: true };
  }
  const itemId = state.player_state.equipped_gear[slot];
  if (!itemId) return { ok: false, msg: "Slot is already empty." };
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const inv = state.player_state.inventory;
  if (inv.passenger_go_bag.length < veh.passenger_slots) {
    inv.passenger_go_bag.push(itemId);
  } else if (inv.vehicle_trunk.length < veh.trunk_slots) {
    inv.vehicle_trunk.push(itemId);
  } else {
    return { ok: false, msg: "No free Go-Bag or Trunk slot to stow gear." };
  }
  state.player_state.equipped_gear[slot] = null;
  pushLog(state, `Stowed ${ITEMS[itemId].name}.`, "normal");
  return { ok: true };
}

export function useItem(state, containerKey, index) {
  const bag = state.player_state.inventory[containerKey];
  if (!bag || index < 0 || index >= bag.length) return { ok: false, msg: "Item not found." };
  const itemId = bag[index];
  const item = ITEMS[itemId];
  if (!item) return { ok: false, msg: "Unknown item." };

  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const effMax = effectiveCh1Max(state);
  let consumed = true;
  let msg = `Used ${item.name}.`;

  switch (itemId) {
    case "stim_ampoule":
      ch1.current = Math.min(effMax, ch1.current + 28);
      ch1.stim_buffer_ticks = 6;
      msg = "Injected Camphor Stim (+28 Exertion, 6-tick drain buffer; ceiling unchanged).";
      break;
    case "painkiller": {
      ch2.suppression = 25;
      ch2.suppression_ticks = 6;
      const vertigo = state.player_state.channels.ch3_bodily_toll.find(
        (c) => c.id === "anomalous_vertigo" && !c.treated
      );
      if (vertigo) vertigo.treated = true;
      recomputeCh2(state);
      msg = vertigo
        ? "Swallowed Willow-Sal Painkiller (-25 Acute Stress for 6t, treated Gravity Vertigo)."
        : "Swallowed Willow-Sal Painkiller (-25 Acute Stress suppression for 6 ticks).";
      break;
    }
    case "bandage":
    case "splint":
    case "antiseptic": {
      const treatedOne = applyMedicalTreatment(state, itemId);
      if (!treatedOne) {
        consumed = false;
        msg = `No untreated Condition needs ${item.name}.`;
      } else {
        msg = `Treated ${treatedOne.name} with ${item.name} (penalties halved, healing 2x).`;
      }
      break;
    }
    case "dry_cloth": {
      state.player_state.hygiene = clamp(state.player_state.hygiene + 26, 0, 100);
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 12);
      addCh4Delta(state, 5);
      const rash = state.player_state.channels.ch3_bodily_toll.find(
        (c) => c.id === "soaked_chill_rash" && !c.treated
      );
      if (rash) rash.treated = true;
      recomputeCh2(state);
      msg = "Dried off with Waxed Cloth (+26 Hygiene, -12 Temp Stress, +5 Fortitude).";
      break;
    }
    case "salt_pouch": {
      state.player_state.hygiene = clamp(state.player_state.hygiene + 14, 0, 100);
      const rash = state.player_state.channels.ch3_bodily_toll.find(
        (c) => c.id === "soaked_chill_rash" && !c.treated
      );
      if (rash) rash.treated = true;
      recomputeCh2(state);
      msg = "Dusted gear with Curing Salt (+14 Hygiene).";
      break;
    }
    case "hand_warmer": {
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 24);
      addCh4Delta(state, 6);
      const frost = state.player_state.channels.ch3_bodily_toll.find(
        (c) => c.id === "frostnip" && !c.treated
      );
      if (frost) frost.treated = true;
      recomputeCh2(state);
      msg = "Cracked Charcoal Hand Warmer (-24 Cold Stress, +6 Fortitude).";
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
      msg = "Drank Full Canteen (-18 Heat Stress, +6 Fortitude, +12 Bladder).";
      break;
    }
    case "ration_pack":
      ch1.current = Math.min(effMax, ch1.current + 16);
      addCh4Delta(state, 8);
      msg = "Ate Tin Ration Pack (+16 Exertion, +8 Fortitude).";
      break;
    case "hot_ration":
      ch1.current = Math.min(effMax, ch1.current + 18);
      ch2.sources.temperature = Math.max(0, ch2.sources.temperature - 18);
      addCh4Delta(state, 18);
      recomputeCh2(state);
      msg = "Ate Self-Heating Stew (+18 Exertion, +18 Fortitude, -18 Cold Stress).";
      break;
    case "tobacco_flask":
      addCh4Delta(state, 16);
      ch2.sources.shock = Math.max(0, ch2.sources.shock - 10);
      state.player_state.hygiene = Math.max(0, state.player_state.hygiene - 6);
      recomputeCh2(state);
      msg = "Shared a pull of Spiced Spirits (+16 Fortitude, -10 Shock, -6 Hygiene).";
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
      msg = `Patched vehicle with ${item.name} (+${gain} Integrity -> ${state.vehicle_state.integrity}/${maxInt}).`;
      break;
    }
    case "cloth_mask":
      state.player_state.equipped_mask = !state.player_state.equipped_mask;
      consumed = false;
      msg = state.player_state.equipped_mask ? "Mask equipped." : "Mask removed.";
      break;
    default:
      consumed = false;
      msg = `${item.name} is used for trade, raids, or shelter.`;
      break;
  }

  if (consumed) bag.splice(index, 1);
  pushLog(state, msg, consumed ? "good" : "normal");
  return { ok: consumed, msg };
}

export function moveCargo(state, fromKey, index, toKey) {
  if (fromKey === toKey) return { ok: false };
  const inv = state.player_state.inventory;
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxSlots = toKey === "passenger_go_bag" ? veh.passenger_slots : veh.trunk_slots;
  if (inv[toKey].length >= maxSlots) {
    return { ok: false, msg: `${toKey === "passenger_go_bag" ? "Go-Bag" : "Trunk"} is full (${maxSlots} slots).` };
  }
  const item = inv[fromKey].splice(index, 1)[0];
  if (!item) return { ok: false };
  inv[toKey].push(item);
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
    `EVACUATED (${reason})! Go-Bag saved; ${lostCount} Trunk items lost. Dropped to Rusty Tricycle.`,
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
  const inv = state.player_state.inventory;
  if (inv.vehicle_trunk.length === 0) {
    return { ok: false, msg: "Trunk is already empty." };
  }
  const ch1 = state.player_state.channels.ch1_exertion;
  if (ch1.current < 14) {
    return { ok: false, msg: "Not enough Exertion (need >=14) to pry the jammed latch." };
  }
  spendCh1(state, 22);
  advanceTicks(state, 1);
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const rescued = [];
  for (let i = 0; i < 2 && inv.vehicle_trunk.length > 0; i++) {
    if (inv.passenger_go_bag.length < veh.passenger_slots) {
      const item = inv.vehicle_trunk.shift();
      inv.passenger_go_bag.push(item);
      rescued.push(ITEMS[item].name);
    }
  }
  const msg = rescued.length
    ? `Pried open jammed trunk: moved ${rescued.join(", ")} into Go-Bag.`
    : "Pried the trunk open, but your Go-Bag is full! Drop/use Go-Bag items first.";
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

  if (isSellingToNpc) {
    return Math.max(2, Math.round(item.base_value * zoneMult * npcMult * playerLeverage));
  }
  const askMult = 1.15 / Math.max(0.75, playerLeverage);
  return Math.max(3, Math.round(item.base_value * zoneMult * npcMult * askMult));
}

export function executeBarter(state, offerEntries, askItemIds, laborExertion = 0) {
  if (!state.active_stop || state.active_stop.kind === "checkpoint") {
    return { ok: false, msg: "Use Chits inside Skardgrind Gate." };
  }
  const stopObj = state.active_stop;
  let offerTotal = laborExertion > 0 ? Math.round(laborExertion * 0.75) : 0;
  for (const e of offerEntries) {
    const id = state.player_state.inventory[e.container]?.[e.index];
    if (!id) return { ok: false, msg: "Invalid offered item." };
    offerTotal += computeBarterValue(state, id, stopObj, true);
  }

  const tempStock = [...stopObj.stock];
  let askTotal = 0;
  for (const id of askItemIds) {
    const idx = tempStock.indexOf(id);
    if (idx === -1) return { ok: false, msg: `${ITEMS[id]?.name} unavailable.` };
    tempStock.splice(idx, 1);
    askTotal += computeBarterValue(state, id, stopObj, false);
  }

  if (askItemIds.length === 0 && offerEntries.length === 0) {
    return { ok: false, msg: "Select items to trade." };
  }
  if (offerTotal < askTotal) {
    return { ok: false, msg: `Offer too low (${offerTotal} vs ${askTotal} trade weight).` };
  }

  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const bagCounts = {
    passenger_go_bag: state.player_state.inventory.passenger_go_bag.length,
    vehicle_trunk: state.player_state.inventory.vehicle_trunk.length
  };
  for (const e of offerEntries) bagCounts[e.container] -= 1;
  const freeTotal =
    (veh.passenger_slots - bagCounts.passenger_go_bag) +
    (veh.trunk_slots - bagCounts.vehicle_trunk);
  if (askItemIds.length > freeTotal) {
    return { ok: false, msg: "Not enough Go-Bag + Trunk slots for received items." };
  }

  if (laborExertion > 0) {
    spendCh1(state, laborExertion);
    advanceTicks(state, 1);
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
    if (state.player_state.inventory.passenger_go_bag.length < veh.passenger_slots) {
      state.player_state.inventory.passenger_go_bag.push(id);
    } else {
      state.player_state.inventory.vehicle_trunk.push(id);
    }
  }

  pushLog(
    state,
    `Bartered at ${stopObj.name}: gave ${offerTotal} value for ${askItemIds.map((id) => ITEMS[id].name).join(", ") || "goodwill"}.`,
    "good"
  );
  return { ok: true, offerTotal, askTotal };
}

export function checkpointAction(state, action, arg) {
  if (!state.active_stop || state.active_stop.kind !== "checkpoint" || !state.active_stop.entered_gate) {
    return { ok: false, msg: "Must be inside Skardgrind Gate." };
  }
  const cur = state.currencies;
  const veh = VEHICLES[state.vehicle_state.chassis_id];

  if (action === "sell_item") {
    const { container, index } = arg;
    const id = state.player_state.inventory[container]?.[index];
    if (!id) return { ok: false };
    const marks = Math.max(4, Math.round(ITEMS[id].base_value * 0.9));
    state.player_state.inventory[container].splice(index, 1);
    cur.kiln_marks += marks;
    pushLog(state, `Sold ${ITEMS[id].name} for ${marks} Chits.`, "good");
    return { ok: true };
  }

  if (action === "buy_item") {
    const item = ITEMS[arg];
    if (!item) return { ok: false };
    const cost = Math.round(item.base_value * 1.15);
    if (cur.kiln_marks < cost) return { ok: false, msg: `Need ${cost} Chits.` };
    if (state.player_state.inventory.vehicle_trunk.length < veh.trunk_slots) {
      state.player_state.inventory.vehicle_trunk.push(arg);
    } else if (state.player_state.inventory.passenger_go_bag.length < veh.passenger_slots) {
      state.player_state.inventory.passenger_go_bag.push(arg);
    } else {
      return { ok: false, msg: "All cargo slots full." };
    }
    cur.kiln_marks -= cost;
    pushLog(state, `Bought ${item.name} for ${cost} Chits.`, "good");
    return { ok: true };
  }

  if (action === "buy_vehicle") {
    const target = VEHICLES[arg];
    if (!target) return { ok: false };
    const tradeIn = Math.round(veh.price * 0.5);
    const net = Math.max(0, target.price - tradeIn);
    if (cur.kiln_marks + cur.union_scrip < net) {
      return { ok: false, msg: `Need ${net} Chits/Tags (after ${tradeIn} trade-in).` };
    }
    let rem = net;
    const fromMarks = Math.min(cur.kiln_marks, rem);
    cur.kiln_marks -= fromMarks;
    rem -= fromMarks;
    cur.union_scrip -= rem;

    const allItems = [
      ...state.player_state.inventory.passenger_go_bag,
      ...state.player_state.inventory.vehicle_trunk
    ];
    state.player_state.inventory.passenger_go_bag = allItems.slice(0, target.passenger_slots);
    state.player_state.inventory.vehicle_trunk = allItems.slice(
      target.passenger_slots,
      target.passenger_slots + target.trunk_slots
    );
    state.vehicle_state = {
      chassis_id: target.id,
      integrity: target.max_integrity,
      fuel: Math.round(target.max_fuel * 0.75),
      is_live_in_shelter: target.is_live_in_shelter,
      mounts: []
    };
    pushLog(state, `Purchased ${target.name} chassis for ${net} Chits!`, "atlas");
    return { ok: true };
  }

  if (action === "buy_mount") {
    if (!state.vehicle_state.is_live_in_shelter) {
      return { ok: false, msg: "Mounts require a Live-In RV chassis." };
    }
    const m = MOUNTS[arg];
    if (!m || state.vehicle_state.mounts.includes(arg)) return { ok: false };
    if (cur.kiln_marks < m.price) return { ok: false, msg: `Need ${m.price} Chits.` };
    cur.kiln_marks -= m.price;
    state.vehicle_state.mounts.push(arg);
    pushLog(state, `Installed ${m.name} on Live-In RV.`, "good");
    return { ok: true };
  }

  if (action === "clinic_heal") {
    if (cur.kiln_marks < 22) return { ok: false, msg: "Civic Clinic costs 22 Chits." };
    cur.kiln_marks -= 22;
    state.player_state.channels.ch3_bodily_toll = [];
    state.player_state.channels.ch2_acute_stress.acute_pain = 0;
    recomputeCh2(state);
    pushLog(state, "Civic Clinic cleared all Ch3 Bodily Toll conditions.", "good");
    return { ok: true };
  }

  if (action === "inn_sleep") {
    if (cur.kiln_marks < 14) return { ok: false, msg: "Walled Inn costs 14 Chits." };
    cur.kiln_marks -= 14;
    state.player_state.hygiene = Math.min(100, state.player_state.hygiene + 30);
    executeRest(state, "inn");
    return { ok: true };
  }

  if (action === "exchange_scrip") {
    if (cur.kiln_marks < 10) return { ok: false, msg: "Need 10 Chits to mint Authority Tags." };
    cur.kiln_marks -= 10;
    cur.union_scrip += 12;
    state.player_state.reputation.checkpoint_union += 2;
    pushLog(state, "Exchanged 10 Chits for 12 Authority Tags (+2 Authority Rep).", "good");
    return { ok: true };
  }

  return { ok: false };
}
