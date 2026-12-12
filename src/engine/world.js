import { CONFIG } from "../config.js";
import { VEHICLES } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { ZONES, ZONE_ORDER } from "../data/zones.js";
import { STOP_ARCHETYPES, CHECKPOINT } from "../data/stops.js";
import { clamp, pushLog } from "./state.js";
import {
  addCh4Delta,
  advanceTicks,
  executeRest,
  recomputeCh2,
  relieveBladder,
  rollOopsie,
  spendCh1
} from "./channels.js";
import { computeBarterValue, handleVehicleDestruction, removeItemAnywhere } from "./cargo_barter.js";

export function generateArea(state, allowCheckpoint = false) {
  const ws = state.world_state;
  const z = ZONES[ws.current_zone];

  if (allowCheckpoint && ws.zone_area_index > ws.zone_length) {
    return {
      is_checkpoint: true,
      weather: z.weathers[Math.floor(Math.random() * z.weathers.length)],
      pois: [
        {
          uid: `cp_${ws.area_counter}`,
          kind: "checkpoint",
          stop_id: CHECKPOINT.id,
          name: CHECKPOINT.name,
          desc: CHECKPOINT.desc
        }
      ]
    };
  }

  const lmTarget = ws.active_landmark_target;
  const pois = [];
  if (lmTarget && lmTarget.zone === ws.current_zone && lmTarget.areas_remaining <= 0) {
    const lmStop = STOP_ARCHETYPES[lmTarget.stop_id];
    pois.push({
      uid: `lm_${ws.area_counter}`,
      kind: "landmark",
      stop_id: lmStop.id,
      name: lmStop.name,
      desc: lmStop.desc
    });
  }

  const pool = [...z.stop_pool];
  const count = 2 + (ws.area_counter % 2);
  for (let i = 0; i < count && pool.length > 0; i++) {
    const pickIdx = Math.floor(Math.random() * pool.length);
    const stopId = pool.splice(pickIdx, 1)[0];
    const stopDef = STOP_ARCHETYPES[stopId];
    pois.push({
      uid: `stop_${ws.area_counter}_${i}`,
      kind: "stop",
      stop_id: stopDef.id,
      name: stopDef.name,
      desc: stopDef.desc
    });
  }

  return {
    is_checkpoint: false,
    weather: z.weathers[Math.floor(Math.random() * z.weathers.length)],
    pois
  };
}

export function discoverLandmarkClue(state, forced = false) {
  const ws = state.world_state;
  const z = ZONES[ws.current_zone];
  if (!z.landmark) return null;
  if (ws.active_landmark_target && ws.active_landmark_target.id === z.landmark.id) return null;
  if (ws.discovered_landmarks.includes(z.landmark.id) && !forced) return null;

  ws.active_landmark_target = {
    id: z.landmark.id,
    name: z.landmark.name,
    stop_id: z.landmark.stop_id,
    zone: ws.current_zone,
    areas_remaining: CONFIG.LANDMARK_CLUE_DISTANCE
  };
  addCh4Delta(state, 5);
  pushLog(
    state,
    `Landmark Clue uncovered: ${z.landmark.name} lies ${CONFIG.LANDMARK_CLUE_DISTANCE} areas off-route!`,
    "atlas"
  );
  return ws.active_landmark_target;
}

export function travelForward(state, opts = {}) {
  if (state.active_stop) return { ok: false, msg: "Depart the current stop first." };
  if (state.active_raid) return { ok: false, msg: "Finish the active raid first." };
  const veh = VEHICLES[state.vehicle_state.chassis_id];

  if (state.vehicle_state.integrity <= 20 && state.vehicle_state.chassis_id !== "rusty_tricycle") {
    return {
      ok: false,
      msg: "Vehicle hull is crippled (<=20 Integrity). Repair it, or pry the trunk and abandon to Rusty Tricycle."
    };
  }

  const towardLandmark = Boolean(opts.towardLandmark && state.world_state.active_landmark_target);
  let fuelDraw = veh.fuel_per_area;
  if (state.vehicle_state.mounts.includes("roof_solar") && fuelDraw > 0) {
    fuelDraw = Math.max(1, fuelDraw - 2);
  }

  let pushMode = false;
  if (fuelDraw > 0 && state.vehicle_state.fuel < fuelDraw) {
    if (!opts.emergencyPush) {
      return {
        ok: false,
        needs_push: true,
        msg: "Tank too low for motorized cruise! Refuel, use Emergency Push (14 Exertion), or abandon to Tricycle."
      };
    }
    pushMode = true;
    state.vehicle_state.fuel = 0;
    spendCh1(state, 14);
  } else {
    state.vehicle_state.fuel = Math.max(0, state.vehicle_state.fuel - fuelDraw);
    spendCh1(state, veh.travel_exertion);
  }

  const ws = state.world_state;
  const z = ZONES[ws.current_zone];

  const wear = Math.max(1, Math.round(2 * z.integrity_wear_mult));
  state.vehicle_state.integrity = Math.max(0, state.vehicle_state.integrity - wear);
  if (state.vehicle_state.integrity === 0) {
    handleVehicleDestruction(state, "chassis breakdown on rough road");
  }

  let travelTicks = CONFIG.TICKS_PER_AREA_TRAVEL;
  let anomalousShift = 0;
  if (typeof opts.forcedTravelTicks === "number") {
    travelTicks = Math.max(1, opts.forcedTravelTicks);
  } else if (z.anomalous_travel) {
    const r = Math.random();
    if (r < 0.25) anomalousShift = 1;
    else if (r < 0.5) anomalousShift = -1;
    travelTicks = Math.max(1, CONFIG.TICKS_PER_AREA_TRAVEL + anomalousShift);
  }
  advanceTicks(state, travelTicks);

  ws.area_counter += 1;
  if (towardLandmark && ws.active_landmark_target) {
    ws.active_landmark_target.areas_remaining = Math.max(
      0,
      ws.active_landmark_target.areas_remaining - 1
    );
  } else {
    ws.zone_area_index += 1;
  }

  const hitBorder = !towardLandmark && ws.zone_area_index > ws.zone_length;
  state.current_area = generateArea(state, hitBorder);
  ws.weather = state.current_area.weather;

  rollOopsie(state, opts.forcedOopsieRoll ?? null, opts.forcedOopsieIndex ?? null);

  if (anomalousShift !== 0) {
    pushLog(
      state,
      `Gravity-shear anomaly shifted travel duration (${travelTicks} ticks).`,
      "atlas"
    );
  }

  if (towardLandmark && ws.active_landmark_target) {
    if (ws.active_landmark_target.areas_remaining === 0) {
      pushLog(state, `Landmark sighted dead ahead: ${ws.active_landmark_target.name}!`, "atlas");
      ws.discovered_landmarks.push(ws.active_landmark_target.id);
    } else {
      pushLog(
        state,
        `Steered toward ${ws.active_landmark_target.name} (${ws.active_landmark_target.areas_remaining} areas left).`,
        "atlas"
      );
    }
  } else if (hitBorder) {
    pushLog(
      state,
      `Approached ${CHECKPOINT.name} guarding the border out of ${z.shortName}.`,
      "atlas"
    );
  } else {
    pushLog(
      state,
      `${pushMode ? "Pushed rig" : "Cruised"} to Area ${ws.zone_area_index}/${ws.zone_length} in ${z.shortName}.`,
      "normal"
    );
  }

  return { ok: true, travelTicks };
}

export function enterStop(state, poiUid) {
  if (!state.current_area) return { ok: false, msg: "No area loaded." };
  const poi = state.current_area.pois.find((p) => p.uid === poiUid);
  if (!poi) return { ok: false, msg: "Location not found." };

  if (poi.kind === "checkpoint") {
    state.active_stop = {
      uid: poi.uid,
      kind: "checkpoint",
      stop_id: CHECKPOINT.id,
      name: CHECKPOINT.name,
      faction: CHECKPOINT.faction,
      entered_gate: state.world_state.checkpoint_unlocked,
      scavenged: false,
      inspected: false
    };
    pushLog(state, `Pulled up to the concrete gates of ${CHECKPOINT.name}.`, "atlas");
    return { ok: true };
  }

  const def = STOP_ARCHETYPES[poi.stop_id];
  if (poi.visited_state) {
    state.active_stop = {
      ...poi.visited_state,
      stock: [...poi.visited_state.stock]
    };
  } else {
    state.active_stop = {
      uid: poi.uid,
      kind: poi.kind,
      stop_id: def.id,
      name: def.name,
      faction: def.faction,
      archetype: def.archetype,
      stock: [...def.stock],
      scavenged: false,
      inspected: false,
      raided: false,
      clue_rolled: false
    };
  }
  if (poi.kind === "landmark" && !poi.visited_state) {
    addCh4Delta(state, 10);
    if (state.world_state.active_landmark_target?.id === def.id) {
      state.world_state.active_landmark_target = null;
    }
  }
  pushLog(state, `Pulled in at ${def.name}.`, "normal");
  return { ok: true };
}

export function syncActiveStopToPoi(state) {
  if (!state.active_stop || !state.current_area) return;
  const poi = state.current_area.pois.find((p) => p.uid === state.active_stop.uid);
  if (poi && poi.kind !== "checkpoint") {
    poi.visited_state = {
      ...state.active_stop,
      stock: [...(state.active_stop.stock || [])]
    };
  }
}

export function leaveStop(state) {
  if (!state.active_stop) return { ok: false };
  if (state.active_raid) return { ok: false, msg: "Cannot leave during an active raid." };
  syncActiveStopToPoi(state);
  const name = state.active_stop.name;
  state.active_stop = null;
  pushLog(state, `Pulled back onto the road from ${name}.`, "normal");
  return { ok: true };
}

export function enterCheckpoint(state, method = "marks", offerEntries = []) {
  const cp = CHECKPOINT;
  if (!state.active_stop || state.active_stop.kind !== "checkpoint") {
    return { ok: false, msg: "Not at a Checkpoint gate." };
  }
  if (state.active_stop.entered_gate) return { ok: true, msg: "Already cleared gate." };

  if (method === "reputation") {
    if ((state.player_state.reputation.checkpoint_union || 0) < cp.rep_threshold) {
      return { ok: false, msg: `Requires ${cp.rep_threshold}+ Grind Authority reputation.` };
    }
  } else if (method === "permit") {
    if (!removeItemAnywhere(state, "transit_permit")) {
      return { ok: false, msg: "No Stamped Transit Permit in cargo." };
    }
  } else if (method === "marks") {
    if (state.currencies.kiln_marks < cp.toll_marks) {
      return { ok: false, msg: `Need ${cp.toll_marks} Chits.` };
    }
    state.currencies.kiln_marks -= cp.toll_marks;
  } else if (method === "barter") {
    if (!Array.isArray(offerEntries) || offerEntries.length === 0) {
      return { ok: false, msg: `Select cargo worth at least ${cp.toll_barter_value} trade value.` };
    }
    let total = 0;
    for (const e of offerEntries) {
      const id = state.player_state.inventory[e.container]?.[e.index];
      if (!id) return { ok: false, msg: "Invalid offered item." };
      total += computeBarterValue(state, id, null, true);
    }
    if (total < cp.toll_barter_value) {
      return { ok: false, msg: `Barter tariff too low (${total} vs ${cp.toll_barter_value} required).` };
    }
    const byCont = { passenger_go_bag: [], vehicle_trunk: [] };
    for (const e of offerEntries) byCont[e.container].push(e.index);
    for (const cKey of ["passenger_go_bag", "vehicle_trunk"]) {
      byCont[cKey].sort((a, b) => b - a);
      for (const idx of byCont[cKey]) state.player_state.inventory[cKey].splice(idx, 1);
    }
  } else if (method === "labor") {
    spendCh1(state, cp.labor_exertion_cost);
    advanceTicks(state, 2);
  } else {
    return { ok: false, msg: "Unknown gate entry method." };
  }

  state.active_stop.entered_gate = true;
  state.world_state.checkpoint_unlocked = true;
  addCh4Delta(state, 6);
  pushLog(state, `Cleared ${cp.name} entry (${method}).`, "good");
  return { ok: true };
}

export function crossCheckpointToNextZone(state) {
  if (!state.active_stop || state.active_stop.kind !== "checkpoint" || !state.active_stop.entered_gate) {
    return { ok: false, msg: "Clear the Skardgrind Gate entry check first." };
  }
  const ws = state.world_state;
  ws.zone_cycle_index = (ws.zone_cycle_index + 1) % ZONE_ORDER.length;
  const nextZoneId = ZONE_ORDER[ws.zone_cycle_index];
  const [minA, maxA] = CONFIG.ZONE_AREA_RANGE;
  ws.current_zone = nextZoneId;
  ws.zone_area_index = 1;
  ws.zone_length = minA + (ws.area_counter % (maxA - minA + 1));
  ws.checkpoint_unlocked = false;
  ws.active_landmark_target = null;

  state.active_stop = null;
  advanceTicks(state, CONFIG.TICKS_PER_AREA_TRAVEL);
  state.current_area = generateArea(state, false);
  ws.weather = state.current_area.weather;
  pushLog(state, `Crossed Skardgrind Gate into ${ZONES[nextZoneId].name}!`, "atlas");
  return { ok: true, nextZone: nextZoneId };
}

export function useStopService(state, serviceId) {
  if (!state.active_stop) return { ok: false };
  const stop = state.active_stop;
  const def = STOP_ARCHETYPES[stop.stop_id];
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const veh = VEHICLES[state.vehicle_state.chassis_id];

  if (serviceId === "inspect") {
    if (stop.inspected) return { ok: false, msg: "Already surveyed this stop's horizon." };
    stop.inspected = true;
    advanceTicks(state, 1);
    const roll = Math.random();
    if (def && roll <= (def.clue_chance || 0.5)) {
      const clue = discoverLandmarkClue(state);
      if (clue) return { ok: true, clue };
    }
    addCh4Delta(state, 3);
    pushLog(state, `Surveyed the perimeter around ${stop.name}.`, "normal");
    return { ok: true };
  }

  if (serviceId === "scavenge") {
    if (stop.scavenged) return { ok: false, msg: "Already combed through the scrap here." };
    stop.scavenged = true;
    spendCh1(state, 14);
    advanceTicks(state, 1);
    rollOopsie(state);
    const lootPool = def?.loot || ["scrap_metal"];
    const found = lootPool[Math.floor(Math.random() * lootPool.length)];
    const inv = state.player_state.inventory;
    if (inv.passenger_go_bag.length < veh.passenger_slots) inv.passenger_go_bag.push(found);
    else if (inv.vehicle_trunk.length < veh.trunk_slots) inv.vehicle_trunk.push(found);
    else {
      pushLog(state, `Found ${ITEMS[found].name}, but all cargo slots are full!`, "warn");
      return { ok: true, found: null };
    }
    pushLog(state, `Scavenged ${ITEMS[found].name} from ${stop.name}.`, "good");
    return { ok: true, found };
  }

  if (serviceId === "bathroom") {
    return relieveBladder(state, "stop");
  }

  if (serviceId === "warm_up") {
    ch2.sources.temperature = 0;
    recomputeCh2(state);
    addCh4Delta(state, 4);
    advanceTicks(state, 1, { sheltered: true });
    pushLog(state, `Warmed up by the vents at ${stop.name}.`, "good");
    return { ok: true };
  }

  if (serviceId === "bath") {
    state.player_state.hygiene = clamp(state.player_state.hygiene + 35, 0, 100);
    addCh4Delta(state, 6);
    advanceTicks(state, 1, { sheltered: true });
    pushLog(state, "Washed grime & spores off (+35 Hygiene, +6 Fortitude).", "good");
    return { ok: true };
  }

  if (serviceId === "rest_rented") {
    executeRest(state, "rented");
    return { ok: true };
  }

  if (serviceId === "rest_rough_safe") {
    executeRest(state, "auto");
    return { ok: true };
  }

  if (serviceId === "labor_trade") {
    if (state.player_state.channels.ch1_exertion.current < 18) {
      return { ok: false, msg: "Too exhausted for heavy shift labor (need >=18 Ch1)." };
    }
    spendCh1(state, 20);
    advanceTicks(state, 2);
    state.currencies.kiln_marks += 14;
    const rewardPool = ["ration_pack", "canteen_full", "scrap_metal", "bandage"];
    const reward = rewardPool[Math.floor(Math.random() * rewardPool.length)];
    const inv = state.player_state.inventory;
    if (inv.vehicle_trunk.length < veh.trunk_slots) inv.vehicle_trunk.push(reward);
    else if (inv.passenger_go_bag.length < veh.passenger_slots) inv.passenger_go_bag.push(reward);
    pushLog(state, `Worked a haul/pest shift: earned 14 Chits + ${ITEMS[reward].name}.`, "good");
    return { ok: true };
  }

  if (serviceId === "repair") {
    if (state.vehicle_state.integrity >= veh.max_integrity) {
      return { ok: false, msg: "Vehicle integrity is already full." };
    }
    const costItem = removeItemAnywhere(state, "scrap_metal") || removeItemAnywhere(state, "spare_parts");
    if (!costItem && state.currencies.kiln_marks < 12) {
      return { ok: false, msg: "Need 1 Scrap/Spare Parts or 12 Chits for shop weld." };
    }
    if (!costItem) state.currencies.kiln_marks -= 12;
    spendCh1(state, 10);
    state.vehicle_state.integrity = Math.min(veh.max_integrity, state.vehicle_state.integrity + 35);
    pushLog(state, "Shop repaired rig (+35 Integrity).", "good");
    return { ok: true };
  }

  if (serviceId === "clinic_light") {
    if (state.player_state.channels.ch3_bodily_toll.length === 0) {
      return { ok: false, msg: "No active Ch3 Bodily Toll tokens." };
    }
    const medTrade = removeItemAnywhere(state, "bandage") || removeItemAnywhere(state, "antiseptic");
    if (!medTrade && state.currencies.kiln_marks < 10) {
      return { ok: false, msg: "Medic asks 1 Bandage/Antiseptic or 10 Chits." };
    }
    if (!medTrade) state.currencies.kiln_marks -= 10;
    for (const tok of state.player_state.channels.ch3_bodily_toll) tok.treated = true;
    recomputeCh2(state);
    pushLog(state, "Field medic dressed all active wounds (penalties halved, healing 2x).", "good");
    return { ok: true };
  }

  return { ok: false };
}
