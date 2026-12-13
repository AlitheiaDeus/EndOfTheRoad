import { CONFIG } from "../config.js";
import { VEHICLES } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { FACTIONS, SETTLEMENT_TIERS, ZONES, ZONE_ORDER } from "../data/zones.js";
import { STOP_ARCHETYPES, CHECKPOINT } from "../data/stops.js";
import { pushLog } from "./state.js";
import {
  addCh3Condition,
  addCh4Delta,
  advanceMinutes,
  executeRest,
  recomputeCh2,
  relieveBladder,
  rollOopsie,
  spendCh1
} from "./channels.js";
import {
  computeBarterValue,
  getEffectiveGoBagSlots,
  getEquipmentBonuses,
  handleVehicleDestruction,
  hasItemAnywhere,
  removeItemAnywhere
} from "./cargo_barter.js";

const SETTLEMENT_NAMES = {
  large_city: ["Skardgrind City", "Kaarivesi Bastion", "Kovcal Citadel", "Drega Metro"],
  faction_town: ["Listsal Crossing", "Valkavarde Station", "Muro Parish Town", "Drogue Junction"],
  outpost: ["Milepost 14 Outpost", "Timberline Relay", "Cistern Waystation", "Ash-Gate Post"],
  open_camp: ["Driftwood Camp", "Canopy Hollow", "Drywash Village", "Cinder Bend"]
};

function pickSettlement(zoneId, areaCounter) {
  const z = ZONES[zoneId];
  const r = Math.random();
  const tierId = r < 0.22 ? "large_city" : r < 0.50 ? "faction_town" : r < 0.75 ? "outpost" : "open_camp";
  const tier = SETTLEMENT_TIERS[tierId];
  const names = SETTLEMENT_NAMES[tierId];
  const name = names[areaCounter % names.length];

  let faction = z.defaultFaction || "checkpoint_union";
  if (tierId === "large_city" && zoneId !== "frontier") faction = "checkpoint_union";
  else if (tierId === "open_camp") faction = "frontier_folk";
  else if (!FACTIONS[faction]?.major) faction = "checkpoint_union";

  return {
    id: `set_${tierId}_${areaCounter}`,
    name: `${name}`,
    tier: tierId,
    tier_label: tier.label,
    faction,
    security: tier.security,
    gate_type: tier.gate_type,
    uses_faction_points: tier.uses_faction_points && Boolean(FACTIONS[faction]?.major),
    hostile_chance: tier.hostile_chance,
    has_cops_and_jail: tier.has_cops_and_jail,
    has_pitstop_facilities: tier.has_pitstop_facilities,
    desc: tier.desc
  };
}

export function generateArea(state, opts = {}) {
  const ws = state.world_state;
  const z = ZONES[ws.current_zone];
  const weather = z.weathers[Math.floor(Math.random() * z.weathers.length)];

  if (ws.settlement) {
    const set = ws.settlement;
    const pois = [];
    const pool = [...z.stop_pool];
    const peacefulPool = pool.filter((id) => {
      const a = STOP_ARCHETYPES[id]?.archetype;
      return a !== "hostile_outpost" && a !== "raiders";
    });
    const pickFrom = peacefulPool.length > 0 ? peacefulPool : pool;
    const count = set.tier === "large_city" ? 2 : 1;
    for (let i = 0; i < count && pickFrom.length > 0; i++) {
      const idx = Math.floor(Math.random() * pickFrom.length);
      const stopId = pickFrom.splice(idx, 1)[0];
      const stopDef = STOP_ARCHETYPES[stopId];
      pois.push({
        uid: `civ_stop_${ws.area_counter}_${i}`,
        kind: "stop",
        stop_id: stopDef.id,
        name: stopDef.name,
        desc: stopDef.desc,
        on_road_encounter: stopDef.archetype === "convoy"
      });
    }

    if (Math.random() < set.hostile_chance) {
      const hostileId = pool.find((id) => {
        const a = STOP_ARCHETYPES[id]?.archetype;
        return a === "raiders" || a === "scavengers" || a === "hostile_outpost";
      });
      if (hostileId) {
        const hDef = STOP_ARCHETYPES[hostileId];
        pois.push({
          uid: `civ_hostile_${ws.area_counter}`,
          kind: "stop",
          stop_id: hDef.id,
          name: `Stray ${hDef.name}`,
          desc: `A stray hostile group slipped past the ${set.tier_label.toLowerCase()} perimeter.`,
          on_road_encounter: true
        });
      }
    }

    return {
      is_settlement: true,
      weather,
      pois,
      exits: [
        {
          uid: `exit_wild_${ws.area_counter}`,
          kind: "leave_settlement",
          name: `Outbound Road to ${z.name}`,
          desc: set.gate_type === "full_checkpoint"
            ? "Pass through the outbound checkpoint back onto the open road."
            : `Leave ${set.name} and return to ${z.name}.`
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
      desc: lmStop.desc,
      on_road_encounter: false
    });
  }

  const pool = [...z.stop_pool];
  const count = 2 + (ws.area_counter % 2);
  for (let i = 0; i < count && pool.length > 0; i++) {
    const pickIdx = Math.floor(Math.random() * pool.length);
    const stopId = pool.splice(pickIdx, 1)[0];
    const stopDef = STOP_ARCHETYPES[stopId];
    const isOnRoad =
      stopDef.archetype === "convoy" ||
      stopDef.archetype === "raiders" ||
      stopDef.archetype === "hostile_outpost";
    pois.push({
      uid: `stop_${ws.area_counter}_${i}`,
      kind: "stop",
      stop_id: stopDef.id,
      name: stopDef.name,
      desc: stopDef.desc,
      on_road_encounter: isOnRoad
    });
  }

  const exits = [];
  const forceFork = opts.forceWildFork === true;
  const forceCiv = opts.forceSettlementTier || null;

  if (forceFork || (ws.zone_area_index >= 2 && Math.random() < 0.44)) {
    const otherZones = ZONE_ORDER.filter((id) => id !== ws.current_zone);
    const nextZId = otherZones[Math.floor(Math.random() * otherZones.length)];
    const nextZ = ZONES[nextZId];
    const hostOpts = ["calm", "tense", "dangerous"];
    const nextHost = hostOpts[Math.floor(Math.random() * hostOpts.length)];
    exits.push({
      uid: `fork_${ws.area_counter}_${nextZId}`,
      kind: "wild_fork",
      target_zone: nextZId,
      target_hostility: nextHost,
      name: `Route Fork -> ${nextZ.name}`,
      desc: `Highway fork leading directly into ${nextZ.name} (${nextZ.biomeTag}).`
    });
  }

  if (forceCiv || (ws.zone_area_index >= 2 && Math.random() < 0.40)) {
    const settlement = forceCiv
      ? (() => {
          const base = pickSettlement(ws.current_zone, ws.area_counter);
          const tier = SETTLEMENT_TIERS[forceCiv] || SETTLEMENT_TIERS.large_city;
          return {
            ...base,
            tier: tier.id,
            tier_label: tier.label,
            gate_type: tier.gate_type,
            security: tier.security,
            uses_faction_points: tier.uses_faction_points,
            hostile_chance: tier.hostile_chance,
            has_cops_and_jail: tier.has_cops_and_jail,
            has_pitstop_facilities: tier.has_pitstop_facilities,
            desc: tier.desc
          };
        })()
      : pickSettlement(ws.current_zone, ws.area_counter);

    exits.push({
      uid: `civ_${ws.area_counter}`,
      kind: "settlement_approach",
      settlement,
      name: `${settlement.name} [${settlement.tier_label}]`,
      desc:
        settlement.gate_type === "full_checkpoint"
          ? `Border checkpoint with pitstop facilities guarding ${settlement.name}.`
          : settlement.gate_type === "favor_border"
            ? `Border post (${FACTIONS[settlement.faction]?.name}) guarding ${settlement.name}.`
            : `Open road directly into ${settlement.name}.`
    });
  }

  return {
    is_settlement: false,
    weather,
    pois,
    exits
  };
}

// --- Pull Over / Roll Out / Camp Setup / Cooking & Crafting ---
export function pullOver(state) {
  if (state.active_stop || state.active_raid) return { ok: false, msg: "Finish current activity first." };
  if (state.world_state.travel_state !== "cruising") return { ok: false, msg: "Already pulled over." };
  advanceMinutes(state, CONFIG.MIN_PULL_OVER);
  state.world_state.travel_state = "pulled_over";
  pushLog(state, `Pulled over onto the shoulder (${CONFIG.MIN_PULL_OVER} min). Trunk & camp access unlocked.`, "normal");
  return { ok: true };
}

export function rollOut(state) {
  if (state.active_raid) return { ok: false, msg: "Finish active encounter first." };
  if (state.world_state.travel_state === "camped") {
    return { ok: false, msg: "Break camp first before rolling out." };
  }
  if (state.world_state.travel_state === "cruising") return { ok: false };
  advanceMinutes(state, CONFIG.MIN_ROLL_OUT);
  state.world_state.travel_state = "cruising";
  pushLog(state, `Rolled back onto the road (${CONFIG.MIN_ROLL_OUT} min).`, "normal");
  return { ok: true };
}

export function setupCamp(state) {
  if (state.world_state.travel_state !== "pulled_over") {
    return { ok: false, msg: "Pull over first before setting up camp." };
  }
  const hasShelter = state.vehicle_state.is_live_in_shelter || hasItemAnywhere(state, "tarp_tent");
  spendCh1(state, 8);
  advanceMinutes(state, CONFIG.MIN_CAMP_SETUP);
  state.world_state.travel_state = "camped";
  state.world_state.camp_sheltered = hasShelter;
  pushLog(
    state,
    hasShelter
      ? `Pitched sheltered camp (${CONFIG.MIN_CAMP_SETUP} min).`
      : `Laid out an exposed rough bedroll (${CONFIG.MIN_CAMP_SETUP} min — no tarp-tent).`,
    hasShelter ? "good" : "warn"
  );
  return { ok: true, sheltered: hasShelter };
}

export function breakCamp(state) {
  if (state.world_state.travel_state !== "camped") return { ok: false, msg: "No camp set up." };
  spendCh1(state, 4);
  advanceMinutes(state, CONFIG.MIN_CAMP_BREAK);
  state.world_state.travel_state = "pulled_over";
  state.world_state.camp_sheltered = false;
  pushLog(state, `Packed up camp (${CONFIG.MIN_CAMP_BREAK} min).`, "normal");
  return { ok: true };
}

export function campAction(state, actionId) {
  if (state.world_state.travel_state !== "camped") {
    return { ok: false, msg: "Set up camp first." };
  }
  const inv = state.player_state.inventory;
  const maxBag = getEffectiveGoBagSlots(state);

  if (actionId === "cook_meal") {
    if (!hasItemAnywhere(state, "pocket_lighter")) {
      return { ok: false, msg: "Need a Pocket Lighter to cook a warm meal." };
    }
    const food =
      (removeItemAnywhere(state, "ration_pack") && "ration_pack") ||
      (removeItemAnywhere(state, "wild_mushroom") && "wild_mushroom") ||
      (removeItemAnywhere(state, "snack_bar") && "snack_bar");
    if (!food) return { ok: false, msg: "Need a Ration Pack, Snack Bar, or Mushroom to cook." };
    advanceMinutes(state, CONFIG.MIN_CAMP_COOK_CRAFT, { sheltered: state.world_state.camp_sheltered });
    if (inv.passenger_go_bag.length < maxBag) inv.passenger_go_bag.push("hot_ration");
    else inv.vehicle_trunk.push("hot_ration");
    pushLog(state, `Cooked ${ITEMS[food].name} into a Hot Meal (${CONFIG.MIN_CAMP_COOK_CRAFT} min).`, "good");
    return { ok: true };
  }

  if (actionId === "craft_dressing") {
    const hasRag = hasItemAnywhere(state, "rag") || hasItemAnywhere(state, "dry_cloth");
    if (!hasRag || !hasItemAnywhere(state, "antiseptic")) {
      return { ok: false, msg: "Need a Shop Rag/Dry Cloth + Antiseptic to craft a sterile Field Bandage." };
    }
    if (!removeItemAnywhere(state, "rag")) removeItemAnywhere(state, "dry_cloth");
    removeItemAnywhere(state, "antiseptic");
    advanceMinutes(state, CONFIG.MIN_CAMP_COOK_CRAFT, { sheltered: state.world_state.camp_sheltered });
    if (inv.passenger_go_bag.length < maxBag) inv.passenger_go_bag.push("bandage");
    else inv.vehicle_trunk.push("bandage");
    pushLog(state, `Crafted sterile Field Bandage (${CONFIG.MIN_CAMP_COOK_CRAFT} min).`, "good");
    return { ok: true };
  }

  if (actionId === "sleep") {
    const mode = state.vehicle_state.is_live_in_shelter
      ? "rv"
      : state.world_state.camp_sheltered
        ? "tent"
        : "rough";
    return executeRest(state, mode);
  }

  return { ok: false };
}

// Mycelium Forest: "Infinite food, if you dare"
export function forageMycelium(state) {
  if (state.world_state.current_zone !== "mycelium_forest") {
    return { ok: false, msg: "Mycelium foraging is only available in the Mycelium Forest." };
  }
  if (state.world_state.travel_state === "cruising") {
    return { ok: false, msg: "Pull over first to forage mushrooms." };
  }
  const inv = state.player_state.inventory;
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxBag = getEffectiveGoBagSlots(state);
  if (inv.passenger_go_bag.length >= maxBag && inv.vehicle_trunk.length >= veh.trunk_slots) {
    return { ok: false, msg: "All cargo slots are full." };
  }
  spendCh1(state, 6);
  advanceMinutes(state, 15);
  if (inv.passenger_go_bag.length < maxBag) inv.passenger_go_bag.push("wild_mushroom");
  else inv.vehicle_trunk.push("wild_mushroom");

  const eq = getEquipmentBonuses(state);
  if ((eq.spore_filter || 0) < 0.25 && Math.random() < 0.35) {
    addCh3Condition(state, "spore_hallucination");
    pushLog(state, "Foraged a Mycelium Cap (15 min), but inhaled unfiltered spores (Hallucination)!", "warn");
  } else {
    pushLog(state, "Foraged a Mycelium Cap from the forest floor (15 min).", "good");
  }
  return { ok: true };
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
  pushLog(state, `Landmark Clue: ${z.landmark.name} lies ${CONFIG.LANDMARK_CLUE_DISTANCE} stretches off-route.`, "atlas");
  return ws.active_landmark_target;
}

export function travelForward(state, opts = {}) {
  if (state.active_stop) return { ok: false, msg: "Depart the current stop first." };
  if (state.active_raid) return { ok: false, msg: "Finish the active encounter first." };
  if (state.world_state.travel_state === "camped") return { ok: false, msg: "Break camp first." };
  if (state.world_state.travel_state === "pulled_over") {
    advanceMinutes(state, CONFIG.MIN_ROLL_OUT);
    state.world_state.travel_state = "cruising";
  }

  const veh = VEHICLES[state.vehicle_state.chassis_id];
  if (state.vehicle_state.integrity <= 20 && state.vehicle_state.chassis_id !== "rusty_tricycle") {
    return { ok: false, msg: "Vehicle hull is crippled (<=20). Pull over to repair or abandon to Tricycle." };
  }

  const towardLandmark = Boolean(opts.towardLandmark && state.world_state.active_landmark_target);
  let fuelDraw = veh.fuel_per_area;
  if (state.vehicle_state.mounts.includes("roof_solar") && fuelDraw > 0) fuelDraw = Math.max(1, fuelDraw - 2);
  if (state.world_state.settlement && fuelDraw > 0) fuelDraw = Math.max(1, Math.round(fuelDraw * 0.5));

  let pushMode = false;
  if (fuelDraw > 0 && state.vehicle_state.fuel < fuelDraw) {
    if (!opts.emergencyPush) {
      return { ok: false, needs_push: true, msg: "Tank too low! Pull over to refuel, or Emergency Push." };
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
  const wearMult = ws.settlement ? 0.4 : z.integrity_wear_mult;
  const wear = Math.max(1, Math.round(2 * wearMult));
  state.vehicle_state.integrity = Math.max(0, state.vehicle_state.integrity - wear);
  if (state.vehicle_state.integrity === 0) handleVehicleDestruction(state, "chassis breakdown on rough road");

  let travelMinutes = CONFIG.MIN_AREA_TRAVEL;
  let anomalousShift = 0;
  if (typeof opts.forcedTravelMinutes === "number") {
    travelMinutes = Math.max(5, Math.round(opts.forcedTravelMinutes));
  } else if (z.anomalous_travel && !ws.settlement) {
    const r = Math.random();
    if (r < 0.25) anomalousShift = 15;
    else if (r < 0.5) anomalousShift = -15;
    travelMinutes = Math.max(10, CONFIG.MIN_AREA_TRAVEL + anomalousShift);
  }
  advanceMinutes(state, travelMinutes);

  ws.area_counter += 1;
  if (towardLandmark && ws.active_landmark_target) {
    ws.active_landmark_target.areas_remaining = Math.max(0, ws.active_landmark_target.areas_remaining - 1);
  } else if (!ws.settlement) {
    ws.zone_area_index += 1;
    if (ws.zone_area_index >= 5 && ws.hostility === "calm") ws.hostility = "tense";
  }

  state.current_area = generateArea(state, opts);
  ws.weather = state.current_area.weather;
  rollOopsie(state, opts.forcedOopsieRoll ?? null, opts.forcedOopsieIndex ?? null);

  if (anomalousShift !== 0) pushLog(state, `Gravity-shear shifted travel time (${travelMinutes} min).`, "atlas");

  if (towardLandmark && ws.active_landmark_target) {
    if (ws.active_landmark_target.areas_remaining === 0) {
      pushLog(state, `Landmark sighted dead ahead: ${ws.active_landmark_target.name}!`, "atlas");
      ws.discovered_landmarks.push(ws.active_landmark_target.id);
    } else {
      pushLog(state, `Headed toward ${ws.active_landmark_target.name} (${ws.active_landmark_target.areas_remaining} left).`, "atlas");
    }
  } else if (ws.settlement) {
    pushLog(state, `Cruised another block inside ${ws.settlement.name} (${travelMinutes} min).`, "normal");
  } else {
    pushLog(state, `${pushMode ? "Pushed rig" : "Cruised"} deeper into ${z.name} (${travelMinutes} min).`, "normal");
  }

  return { ok: true, travelMinutes };
}

export function takeWildFork(state, exitUid) {
  if (state.active_stop || state.active_raid) return { ok: false, msg: "Finish current activity first." };
  if (state.world_state.travel_state === "camped") return { ok: false, msg: "Break camp first." };
  const exit = state.current_area?.exits?.find((e) => e.uid === exitUid && e.kind === "wild_fork");
  if (!exit) return { ok: false, msg: "Route fork not found." };

  const ws = state.world_state;
  ws.current_zone = exit.target_zone;
  ws.hostility = exit.target_hostility || "tense";
  ws.zone_cycle_index = ZONE_ORDER.indexOf(exit.target_zone);
  ws.zone_area_index = 1;
  ws.area_counter += 1;
  ws.settlement = null;
  ws.travel_state = "cruising";
  ws.active_landmark_target = null;

  advanceMinutes(state, CONFIG.MIN_AREA_TRAVEL);
  state.current_area = generateArea(state);
  ws.weather = state.current_area.weather;
  pushLog(state, `Took the fork into ${ZONES[exit.target_zone].name} (${CONFIG.MIN_AREA_TRAVEL} min).`, "atlas");
  return { ok: true, nextZone: exit.target_zone };
}

export function approachCivilization(state, exitUid) {
  if (state.active_stop || state.active_raid) return { ok: false, msg: "Finish current activity first." };
  if (state.world_state.travel_state === "camped") return { ok: false, msg: "Break camp first." };
  const exit = state.current_area?.exits?.find((e) => e.uid === exitUid && e.kind === "settlement_approach");
  if (!exit) return { ok: false, msg: "Civilization route not found." };

  const set = exit.settlement;
  advanceMinutes(state, CONFIG.MIN_PULL_IN);
  if (set.gate_type === "open") return enterSettlement(state, set);

  state.world_state.travel_state = "at_stop";
  state.active_stop = {
    uid: exit.uid,
    kind: "border_checkpoint",
    stop_id: CHECKPOINT.id,
    name: `${set.name} Border`,
    faction: set.faction,
    settlement_target: set,
    gate_type: set.gate_type,
    has_pitstop_facilities: set.has_pitstop_facilities,
    entered_gate: false
  };
  pushLog(state, `Pulled up to ${set.name} border (${CONFIG.MIN_PULL_IN} min).`, "atlas");
  return { ok: true, border: true };
}

export function clearBorderCheckpoint(state, method = "reputation", offerEntries = []) {
  const stop = state.active_stop;
  if (!stop || stop.kind !== "border_checkpoint") return { ok: false, msg: "Not at a border checkpoint." };
  const set = stop.settlement_target;
  const fId = set.faction;
  if ((state.player_state.locked_hostile_factions || []).includes(fId)) {
    return { ok: false, msg: `${FACTIONS[fId].name} refuses entry to an enemy.` };
  }
  const fName = FACTIONS[fId]?.name || fId;
  const bonus = getEquipmentBonuses(state).faction_rep_bonus || 0;
  const rep = (state.player_state.reputation[fId] || 0) + bonus;

  if (method === "reputation") {
    const req = set.gate_type === "full_checkpoint" ? CHECKPOINT.rep_threshold : 0;
    if (rep < req) return { ok: false, msg: `Requires ${req}+ standing with ${fName} (currently ${rep}).` };
  } else if (method === "permit") {
    if (!removeItemAnywhere(state, "transit_permit")) return { ok: false, msg: "No Stamped Transit Permit." };
  } else if (method === "faction_points") {
    const pts = state.faction_points[fId] || 0;
    if (pts < 25) return { ok: false, msg: `Requires 25 ${fName} credit.` };
    state.faction_points[fId] = pts - 25;
  } else if (method === "barter") {
    if (!Array.isArray(offerEntries) || offerEntries.length === 0) return { ok: false, msg: "Select barter items." };
    let total = 0;
    for (const e of offerEntries) {
      const id = state.player_state.inventory[e.container]?.[e.index];
      if (!id) return { ok: false, msg: "Invalid item." };
      total += computeBarterValue(state, id, null, true);
    }
    if (total < CHECKPOINT.toll_barter_value) return { ok: false, msg: `Tariff too low (${total}/${CHECKPOINT.toll_barter_value}).` };
    const byCont = { passenger_go_bag: [], vehicle_trunk: [] };
    for (const e of offerEntries) byCont[e.container].push(e.index);
    for (const cKey of ["passenger_go_bag", "vehicle_trunk"]) {
      byCont[cKey].sort((a, b) => b - a);
      for (const idx of byCont[cKey]) state.player_state.inventory[cKey].splice(idx, 1);
    }
  } else if (method === "labor") {
    spendCh1(state, CHECKPOINT.labor_exertion_cost);
    advanceMinutes(state, CONFIG.MIN_LABOR_SHIFT);
  } else {
    return { ok: false, msg: "Unknown entry method." };
  }

  state.active_stop = null;
  return enterSettlement(state, set);
}

export function enterSettlement(state, settlementObj) {
  const ws = state.world_state;
  ws.settlement = settlementObj;
  ws.travel_state = "pulled_over";
  ws.area_counter += 1;
  state.active_stop = null;
  advanceMinutes(state, 15, { sheltered: true });
  state.current_area = generateArea(state);
  ws.weather = state.current_area.weather;
  addCh4Delta(state, 6);
  pushLog(state, `Entered ${settlementObj.name} (${settlementObj.tier_label}).`, "atlas");
  return { ok: true, settlement: settlementObj };
}

export function leaveSettlement(state) {
  if (!state.world_state.settlement) return { ok: false };
  if (state.active_stop || state.active_raid) return { ok: false, msg: "Finish current activity first." };
  const name = state.world_state.settlement.name;
  state.world_state.settlement = null;
  state.world_state.travel_state = "cruising";
  state.world_state.area_counter += 1;
  advanceMinutes(state, CONFIG.MIN_LEAVE_STOP);
  state.current_area = generateArea(state);
  state.world_state.weather = state.current_area.weather;
  pushLog(state, `Exited ${name} back onto the open road (${CONFIG.MIN_LEAVE_STOP} min).`, "atlas");
  return { ok: true };
}

export function enterStop(state, poiUid) {
  if (!state.current_area) return { ok: false, msg: "No area loaded." };
  if (state.world_state.travel_state === "camped") return { ok: false, msg: "Break camp first." };
  const poi = state.current_area.pois.find((p) => p.uid === poiUid);
  if (!poi) return { ok: false, msg: "Location not found." };

  advanceMinutes(state, CONFIG.MIN_PULL_IN);
  state.world_state.travel_state = "at_stop";

  const def = STOP_ARCHETYPES[poi.stop_id];
  if (poi.visited_state) {
    state.active_stop = { ...poi.visited_state, stock: [...poi.visited_state.stock] };
  } else {
    state.active_stop = {
      uid: poi.uid,
      kind: poi.kind,
      stop_id: def.id,
      name: poi.name || def.name,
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
    if (state.world_state.active_landmark_target?.id === def.id) state.world_state.active_landmark_target = null;
  }
  pushLog(state, `Pulled in at ${state.active_stop.name} (${CONFIG.MIN_PULL_IN} min).`, "normal");
  return { ok: true };
}

export function syncActiveStopToPoi(state) {
  if (!state.active_stop || !state.current_area) return;
  const poi = state.current_area.pois.find((p) => p.uid === state.active_stop.uid);
  if (poi) {
    poi.visited_state = { ...state.active_stop, stock: [...(state.active_stop.stock || [])] };
  }
}

export function leaveStop(state) {
  if (!state.active_stop) return { ok: false };
  if (state.active_raid) return { ok: false, msg: "Cannot leave during an active encounter." };
  syncActiveStopToPoi(state);
  const name = state.active_stop.name;
  state.active_stop = null;
  advanceMinutes(state, CONFIG.MIN_LEAVE_STOP);
  state.world_state.travel_state = state.world_state.settlement ? "pulled_over" : "cruising";
  pushLog(state, `Rolled out from ${name} (${CONFIG.MIN_LEAVE_STOP} min).`, "normal");
  return { ok: true };
}

export function useStopService(state, serviceId) {
  if (!state.active_stop) return { ok: false };
  const stop = state.active_stop;
  const def = STOP_ARCHETYPES[stop.stop_id];
  const z = ZONES[state.world_state.current_zone];
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxBag = getEffectiveGoBagSlots(state);

  if (serviceId === "inspect") {
    if (stop.inspected) return { ok: false, msg: "Already surveyed this stop." };
    stop.inspected = true;
    advanceMinutes(state, CONFIG.MIN_SERVICE_SHORT);
    if (def && Math.random() <= (def.clue_chance || 0.5)) {
      const clue = discoverLandmarkClue(state);
      if (clue) return { ok: true, clue };
    }
    addCh4Delta(state, 3);
    pushLog(state, `Surveyed perimeter around ${stop.name} (${CONFIG.MIN_SERVICE_SHORT} min).`, "normal");
    return { ok: true };
  }

  if (serviceId === "scavenge") {
    if (stop.scavenged) return { ok: false, msg: "Already picked clean." };
    stop.scavenged = true;
    spendCh1(state, 14);
    advanceMinutes(state, 30);
    rollOopsie(state);
    const lootPool = def?.loot || ["scrap_metal"];
    // Urban Ruins have abundant supplies (2 drops); sparse human-collapse zones yield 1 (or occasionally nothing)
    const dropCount = z.scarcity === "abundant" ? 2 : (z.scarcity === "sparse" && Math.random() < 0.25 ? 0 : 1);
    const inv = state.player_state.inventory;
    const foundList = [];
    for (let i = 0; i < dropCount; i++) {
      const found = lootPool[Math.floor(Math.random() * lootPool.length)];
      if (inv.passenger_go_bag.length < maxBag) { inv.passenger_go_bag.push(found); foundList.push(ITEMS[found].name); }
      else if (inv.vehicle_trunk.length < veh.trunk_slots) { inv.vehicle_trunk.push(found); foundList.push(ITEMS[found].name); }
    }
    pushLog(
      state,
      foundList.length > 0
        ? `Scavenged ${foundList.join(" + ")} from ${stop.name} (30 min).`
        : `Combed through ${stop.name} (30 min), but it was picked clean.`,
      foundList.length > 0 ? "good" : "warn"
    );
    return { ok: true, found: foundList };
  }

  if (serviceId === "bathroom") return relieveBladder(state, "stop");

  if (serviceId === "warm_up") {
    ch2.sources.temperature = 0;
    recomputeCh2(state);
    addCh4Delta(state, 4);
    advanceMinutes(state, CONFIG.MIN_SERVICE_SHORT, { sheltered: true });
    pushLog(state, `Warmed up at ${stop.name} (${CONFIG.MIN_SERVICE_SHORT} min).`, "good");
    return { ok: true };
  }

  if (serviceId === "bath") {
    state.player_state.hygiene = Math.min(100, state.player_state.hygiene + 35);
    addCh4Delta(state, 6);
    advanceMinutes(state, CONFIG.MIN_SERVICE_SHORT, { sheltered: true });
    pushLog(state, `Washed off grime & spores (+35 Hygiene, ${CONFIG.MIN_SERVICE_SHORT} min).`, "good");
    return { ok: true };
  }

  if (serviceId === "rest_rented") { executeRest(state, "rented"); return { ok: true }; }
  if (serviceId === "rest_rough_safe") { executeRest(state, "auto"); return { ok: true }; }

  if (serviceId === "labor_trade") {
    if (state.player_state.channels.ch1_exertion.current < 18) return { ok: false, msg: "Too winded for shift labor." };
    spendCh1(state, 20);
    advanceMinutes(state, CONFIG.MIN_LABOR_SHIFT);
    const rewardPool = ["ration_pack", "canteen_full", "scrap_metal", "bandage"];
    const reward = rewardPool[Math.floor(Math.random() * rewardPool.length)];
    const inv = state.player_state.inventory;
    if (inv.vehicle_trunk.length < veh.trunk_slots) inv.vehicle_trunk.push(reward);
    else if (inv.passenger_go_bag.length < maxBag) inv.passenger_go_bag.push(reward);
    const set = state.world_state.settlement;
    if (set?.uses_faction_points && FACTIONS[set.faction]?.major) {
      state.faction_points[set.faction] = (state.faction_points[set.faction] || 0) + 14;
      pushLog(state, `Worked shift (${CONFIG.MIN_LABOR_SHIFT} min): +14 ${FACTIONS[set.faction].name} credit & ${ITEMS[reward].name}.`, "good");
    } else {
      if (!(state.player_state.locked_hostile_factions || []).includes(stop.faction)) {
        state.player_state.reputation[stop.faction] = (state.player_state.reputation[stop.faction] || 0) + 1;
      }
      pushLog(state, `Worked shift (${CONFIG.MIN_LABOR_SHIFT} min) for ${ITEMS[reward].name}.`, "good");
    }
    return { ok: true };
  }

  if (serviceId === "repair") {
    if (state.vehicle_state.integrity >= veh.max_integrity) return { ok: false, msg: "Hull is already full." };
    const costItem = removeItemAnywhere(state, "scrap_metal") || removeItemAnywhere(state, "spare_parts");
    if (!costItem) {
      if (state.player_state.channels.ch1_exertion.current < 16) return { ok: false, msg: "Need Scrap/Spare Parts or labor." };
      spendCh1(state, 16);
      advanceMinutes(state, 40);
    } else {
      spendCh1(state, 8);
      advanceMinutes(state, 25);
    }
    state.vehicle_state.integrity = Math.min(veh.max_integrity, state.vehicle_state.integrity + 35);
    pushLog(state, `Shop repaired rig (+35 Hull via ${costItem ? "salvage" : "labor"}).`, "good");
    return { ok: true };
  }

  if (serviceId === "clinic_light") {
    if (state.player_state.channels.ch3_bodily_toll.length === 0) return { ok: false, msg: "No active wounds." };
    const medTrade = removeItemAnywhere(state, "bandage") || removeItemAnywhere(state, "antiseptic");
    if (!medTrade) {
      if (state.player_state.channels.ch1_exertion.current < 14) return { ok: false, msg: "Medic asks Bandage/Antiseptic or light labor." };
      spendCh1(state, 14);
    }
    advanceMinutes(state, 25, { sheltered: true });
    for (const tok of state.player_state.channels.ch3_bodily_toll) tok.treated = true;
    recomputeCh2(state);
    pushLog(state, "Field medic dressed all active wounds (25 min).", "good");
    return { ok: true };
  }

  return { ok: false };
}
