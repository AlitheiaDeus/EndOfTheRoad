/**
 * World traversal, zone cycling, landmarks, stop interactions, and Ironwall Gate Checkpoint.
 * Zero DOM dependencies.
 */
import { CONFIG } from '../config.js';
import { OOPSIE_TABLE } from '../data/conditions.js';
import { ITEMS } from '../data/items.js';
import { STOPS } from '../data/stops.js';
import { VEHICLES } from '../data/vehicles.js';
import { CHECKPOINT, LANDMARKS, ZONES, ZONE_ORDER } from '../data/zones.js';
import { addItem, destroyVehicle, getBarterValue, openLootBox, resolveGrid } from './cargo.js';
import { addCondition, applyTimeTick, relieveCh2, sleepRest, spendCh1 } from './channels.js';
import { nextFloat, nextInt, pick } from './rng.js';
import { addLog, buildAreaPois, clamp } from './state.js';
import { startRaid } from './raid.js';

function rollOopsie(state) {
  if (nextFloat(state) >= CONFIG.OOPSIE_RATE) return null;
  const event = pick(state, OOPSIE_TABLE);
  if (!event) return null;
  state.stats.oopsies += 1;
  if (event.type === 'wound') {
    addCondition(state, event.condition, event.log);
  } else if (event.type === 'hull') {
    state.vehicle.hull = Math.max(0, state.vehicle.hull - event.amount);
    addLog(state, 'oopsie', event.log);
  } else if (event.type === 'fuel') {
    state.vehicle.fuel = Math.max(0, state.vehicle.fuel - event.amount);
    addLog(state, 'oopsie', event.log);
  } else if (event.type === 'loot') {
    addItem(state, event.itemId, 'auto');
    addLog(state, 'oopsie', event.log);
  }
  return event;
}

function createLandmarkStop(landmark) {
  return {
    id: landmark.id,
    zone: landmark.zone,
    title: landmark.name,
    sceneType: 'landmark',
    icon: 'compass',
    risk: 'low',
    tell: landmark.tell,
    actions: ['scavenge', 'rest'],
    traderBias: [],
    traderStock: [],
    lootPool: [...landmark.rewardItems],
    defenders: [],
    captureType: 'raider_camp',
    clueChance: 0,
    hasAllyHire: false,
    scavenged: false,
    raided: false,
    rested: false,
    allyHired: false,
    isLandmark: true,
    landmarkRewarded: false,
  };
}

export function canDriveForward(state) {
  const veh = VEHICLES[state.vehicle.id];
  if (veh.id === 'rusty_trike') {
    return { ok: true, mode: 'pedal' };
  }
  if (state.vehicle.fuel < veh.fuelPerArea) {
    return { ok: false, reason: 'Out of fuel. Refuel, scavenge, or abandon to Rusty Trike.' };
  }
  if (state.vehicle.hull <= 0) {
    return { ok: false, reason: 'Chassis wrecked. Repair or abandon to Rusty Trike.' };
  }
  return { ok: true, mode: 'motor' };
}

export function driveForward(state, towardLandmark = false) {
  if (state.gameOver || state.mode !== 'cruise') {
    return { ok: false, reason: 'Not on the open road.' };
  }
  const check = canDriveForward(state);
  if (!check.ok) return check;

  const veh = VEHICLES[state.vehicle.id];
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;

  if (veh.id === 'rusty_trike') {
    spendCh1(state, veh.pedalCh1PerArea);
  } else {
    state.vehicle.fuel = Math.max(0, state.vehicle.fuel - veh.fuelPerArea);
    spendCh1(state, veh.pedalCh1PerArea);
  }

  applyTimeTick(state, CONFIG.MINS_PER_TRAVEL, {
    exposed: veh.id === 'rusty_trike',
    noCh1Recovery: veh.id === 'rusty_trike',
  });

  rollOopsie(state);

  if (state.vehicle.hull <= 0) {
    destroyVehicle(state, 'Chassis gave out on rough pavement.');
  }

  state.world.area += 1;
  state.world.miles += CONFIG.MILES_PER_AREA;

  // Landmark clue tracking
  let spawnedLandmark = false;
  if (state.world.landmarkClue && state.world.landmarkClue.zone === state.world.zoneId) {
    const step = towardLandmark ? 1 : 1;
    state.world.landmarkClue.areasRemaining -= step;
    if (state.world.landmarkClue.areasRemaining <= 0) {
      const lm = LANDMARKS[state.world.landmarkClue.id];
      state.world.landmarkClue = null;
      if (lm) {
        buildAreaPois(state);
        state.world.pois.unshift(createLandmarkStop(lm));
        state.world.pois = state.world.pois.slice(0, 3);
        spawnedLandmark = true;
        addLog(state, 'travel', `Sighted ${lm.name} off the shoulder.`);
      }
    }
  }

  // Checkpoint reached at zone boundary
  if (state.world.area > state.world.areasPerZone) {
    state.mode = 'checkpoint';
    state.world.currentStop = {
      id: CHECKPOINT.id,
      title: CHECKPOINT.name,
      sceneType: 'checkpoint',
      tell: 'Concrete jersey barriers and floodlights cross the highway. Guards wave down rigs.',
    };
    state.world.checkpointCleared = false;
    state.world.checkpointTab = 'market';
    addLog(state, 'travel', `Reached ${CHECKPOINT.name} border crossing.`);
    return { ok: true, reachedCheckpoint: true };
  }

  if (!spawnedLandmark) {
    buildAreaPois(state);
    addLog(state, 'travel', `Drove to Area ${state.world.area} (${zone.name}).`);
  }
  return { ok: true, reachedCheckpoint: false };
}

export function pullOver(state, poiIndex) {
  if (state.mode !== 'cruise') return { ok: false, reason: 'Already stopped.' };
  const poi = state.world.pois[poiIndex];
  if (!poi) return { ok: false, reason: 'Invalid stop.' };

  state.world.currentStop = poi;
  state.mode = 'stop';
  state.stats.stopsVisited += 1;

  // Landmark instant discovery reward when pulled over
  if (poi.isLandmark && !poi.landmarkRewarded) {
    poi.landmarkRewarded = true;
    const lm = LANDMARKS[poi.id];
    if (lm) {
      state.credits += lm.rewardCredits;
      state.channels.ch4 = clamp(state.channels.ch4 + lm.moraleBoost, 0, 100);
      state.stats.landmarksFound += 1;
      for (const itemId of lm.rewardItems) {
        addItem(state, itemId, 'auto');
      }
      addLog(state, 'travel', `Explored ${lm.name}: +${lm.rewardCredits}cr and gear.`);
    }
  } else {
    addLog(state, 'travel', `Pulled into ${poi.title}.`);
  }
  return { ok: true };
}

export function leaveStop(state) {
  if (state.mode !== 'stop') return { ok: false };
  state.world.currentStop = null;
  state.mode = 'cruise';
  return { ok: true };
}

export function scavengeStop(state) {
  const stop = state.world.currentStop;
  if (state.mode !== 'stop' || !stop) return { ok: false, reason: 'Not at a stop.' };
  if (stop.scavenged) return { ok: false, reason: 'Already picked clean.' };

  spendCh1(state, 10);
  applyTimeTick(state, CONFIG.MINS_PER_STOP_ACTION, { exposed: true });
  rollOopsie(state);
  stop.scavenged = true;

  const foundIds = [];
  const found = [];
  const rolls = stop.isLandmark ? 2 : nextInt(state, 1, 2);
  for (let i = 0; i < rolls; i++) {
    const itemId = pick(state, stop.lootPool);
    if (itemId && ITEMS[itemId]) {
      foundIds.push(itemId);
      found.push(ITEMS[itemId].name);
    }
  }
  if (foundIds.length > 0) {
    openLootBox(state, `${stop.title} Cache`, foundIds);
  }

  // Clue discovery
  const zone = ZONES[state.world.zoneId];
  if (!state.world.landmarkClue && zone && nextFloat(state) < (stop.clueChance || 0.35)) {
    const lm = LANDMARKS[zone.landmarkId];
    if (lm && state.world.area < state.world.areasPerZone - 1) {
      const dist = Math.min(nextInt(state, 2, 4), Math.max(1, state.world.areasPerZone - state.world.area));
      state.world.landmarkClue = {
        id: lm.id,
        name: lm.name,
        zone: lm.zone,
        areasRemaining: dist,
      };
      addLog(state, 'travel', `Found map clue: ${lm.name} ${dist} areas ahead.`);
    }
  }

  addLog(
    state,
    'travel',
    found.length > 0 ? `Scavenged ${found.join(', ')}.` : 'Found nothing usable.'
  );

  // High-risk ambush chance
  if (stop.risk === 'high' && !stop.raided && stop.defenders.length > 0 && nextFloat(state) < 0.25) {
    addLog(state, 'combat', 'Ambush! Defenders caught you rummaging.');
    startRaid(state, stop, true);
    return { ok: true, found, ambush: true };
  }

  return { ok: true, found, ambush: false };
}

export function useStopService(state, serviceType) {
  const stop = state.world.currentStop;
  if (state.mode !== 'stop' || !stop) return { ok: false, reason: 'Not at a stop.' };

  if (serviceType === 'wash') {
    applyTimeTick(state, CONFIG.MINS_PER_STOP_ACTION, { sheltered: true, toiletRelieved: true });
    relieveCh2(state, 'bladder', 55);
    state.channels.hygiene = clamp(state.channels.hygiene + 22, 0, 100);
    addLog(state, 'travel', 'Used latrine and basin. Stress relieved.');
    return { ok: true };
  }

  if (serviceType === 'warmth') {
    applyTimeTick(state, CONFIG.MINS_PER_STOP_ACTION, { sheltered: true, warmed: true });
    relieveCh2(state, 'temperature', 45);
    state.channels.ch4 = clamp(state.channels.ch4 + 4, 0, 100);
    addLog(state, 'travel', 'Settled by stove/shade. Body temp normalized.');
    return { ok: true };
  }

  if (serviceType === 'hire_ally') {
    return { ok: false, reason: 'No companions available.' };
  }

  return { ok: false, reason: 'Service unavailable.' };
}

export function campOnRoad(state) {
  if (state.mode !== 'cruise') return { ok: false, reason: 'Can only set up camp on the road.' };
  applyTimeTick(state, 30, { sheltered: true });
  state.mode = 'stop';
  state.world.currentStop = {
    id: 'roadside_camp',
    zone: state.world.zoneId,
    title: 'Roadside Camp',
    sceneType: 'camp',
    icon: 'camp',
    risk: 'low',
    tell: 'Tarp rigged off the shoulder. Safe enough to rest or tend gear.',
    actions: ['rest'],
    traderStock: [],
    lootPool: [],
    defenders: [],
    scavenged: true,
    raided: true,
    rested: false,
    isLandmark: false,
  };
  addLog(state, 'travel', 'Set up camp off the shoulder (30m).');
  return { ok: true };
}

export function scavengeArea(state) {
  if (state.mode !== 'cruise') return { ok: false, reason: 'Can only scavenge on the road.' };
  spendCh1(state, 12);
  applyTimeTick(state, 35, { exposed: true });

  // Chance to find a Rusty Trike when stranded on foot
  if (state.vehicle.id === 'on_foot' && nextFloat(state) < 0.28) {
    const trike = VEHICLES.rusty_trike;
    state.vehicle = {
      id: trike.id,
      fuel: 0,
      hull: trike.maxHull,
    };
    addLog(state, 'travel', 'Scavenged a working Rusty Trike off the shoulder!');
    return { ok: true, foundVehicle: trike.name };
  }

  const pool = ['scrap_parts', 'ration_pack', 'clean_water', 'field_bandage', 'hand_warmer', 'soap_bar', 'fuel_can'];
  const pickedId = pick(state, pool);
  const bonusId = nextFloat(state) < 0.45 ? pick(state, pool) : null;
  const foundIds = bonusId ? [pickedId, bonusId] : [pickedId];
  openLootBox(state, 'Roadside Salvage Box', foundIds);
  addLog(state, 'travel', `Opened roadside salvage box (${foundIds.map((id) => ITEMS[id]?.name || id).join(', ')}).`);
  return { ok: true, itemId: pickedId };
}

export function restAtStop(state, hours = 7) {
  const stop = state.world.currentStop;
  if (state.mode !== 'stop' || !stop) return { ok: false, reason: 'Not at a stop.' };
  if (stop.rested) return { ok: false, reason: 'Already rested at this stop.' };
  stop.rested = true;

  const veh = VEHICLES[state.vehicle.id];
  const mode = veh.shelter ? 'camper' : stop.risk === 'low' ? 'inn' : 'rough';
  const res = sleepRest(state, mode, hours);
  if (res.ambush && stop.defenders?.length > 0 && !stop.raided) {
    startRaid(state, stop, true);
  }
  return { ok: true, ...res };
}

export function enterCheckpoint(state, method, barterRefs = []) {
  if (state.mode !== 'checkpoint') return { ok: false, reason: 'Not at Checkpoint.' };
  if (state.world.checkpointCleared) return { ok: true };

  if (method === 'permit') {
    const idxGo = state.cargo.goBag.items.findIndex((i) => i.id === 'transit_permit');
    const idxTr = state.cargo.trunk.items.findIndex((i) => i.id === 'transit_permit');
    if (idxGo >= 0) state.cargo.goBag.items.splice(idxGo, 1);
    else if (idxTr >= 0) state.cargo.trunk.items.splice(idxTr, 1);
    else return { ok: false, reason: 'No Transit Permit carried.' };
    state.world.checkpointCleared = true;
    addLog(state, 'travel', 'Stamped Transit Permit at Ironwall Gate.');
    return { ok: true };
  }

  if (method === 'rep') {
    const unionRep = state.reputation.checkpoint_union || 0;
    if (unionRep < CHECKPOINT.repPassThreshold) {
      return { ok: false, reason: `Need ${CHECKPOINT.repPassThreshold} Union Rep.` };
    }
    state.world.checkpointCleared = true;
    addLog(state, 'travel', 'Waved through on Gate Union standing.');
    return { ok: true };
  }

  if (method === 'barter') {
    let total = 0;
    for (const ref of barterRefs) {
      const list = ref.container === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
      const itemId = list[ref.index];
      if (!itemId) return { ok: false, reason: 'Invalid item.' };
      total += getBarterValue(state, itemId, 'player', null);
    }
    if (total < CHECKPOINT.tariffBarterValue) {
      return { ok: false, reason: `Tariff requires ${CHECKPOINT.tariffBarterValue} barter value (got ${total}).` };
    }
    const goIndices = barterRefs.filter((r) => r.container === 'goBag').map((r) => r.index).sort((a, b) => b - a);
    const trIndices = barterRefs.filter((r) => r.container === 'trunk').map((r) => r.index).sort((a, b) => b - a);
    for (const idx of goIndices) state.cargo.goBag.splice(idx, 1);
    for (const idx of trIndices) state.cargo.trunk.splice(idx, 1);
    state.world.checkpointCleared = true;
    addLog(state, 'trade', 'Cleared gate tariff with goods.');
    return { ok: true };
  }

  return { ok: false, reason: 'Unknown clearance method.' };
}

export function checkpointAction(state, action, payload = {}) {
  if (state.mode !== 'checkpoint') return { ok: false, reason: 'Not at Checkpoint.' };
  if (!state.world.checkpointCleared) {
    return { ok: false, reason: 'Clear the Ironwall Gate entry check first.' };
  }

  if (action === 'buy') {
    const itemId = payload.itemId;
    const item = ITEMS[itemId];
    if (!item) return { ok: false, reason: 'Unknown item.' };
    const added = addItem(state, itemId, 'auto');
    if (!added.ok) return added;
    addLog(state, 'trade', `Requisitioned ${item.name}.`);
    return { ok: true };
  }

  if (action === 'sell') {
    const { container, index } = payload;
    const grid = resolveGrid(state, container)?.grid;
    const entry = grid?.items?.[index];
    const itemId = entry?.id;
    const item = ITEMS[itemId];
    if (!item) return { ok: false, reason: 'Invalid item.' };
    const repGain = Math.max(1, Math.round(getBarterValue(state, itemId, 'player', null) / 5));
    grid.items.splice(index, 1);
    state.reputation.checkpoint_union = (state.reputation.checkpoint_union || 0) + repGain;
    addLog(state, 'trade', `Donated ${item.name} (+${repGain} Union Rep).`);
    return { ok: true };
  }

  if (action === 'clinic') {
    if (state.channels.ch3.length === 0 && state.channels.ch2.pain === 0) {
      return { ok: false, reason: 'No injuries to treat.' };
    }
    const rep = state.reputation.checkpoint_union || 0;
    if (rep < 10) {
      const bartered = state.cargo.goBag.items.shift()?.id || state.cargo.trunk.items.shift()?.id;
      if (!bartered) {
        return { ok: false, reason: 'Need 1 cargo item to barter (or 10+ Union Rep) for clinic.' };
      }
    }
    state.channels.ch3 = [];
    relieveCh2(state, 'all', 50);
    applyTimeTick(state, CONFIG.MINS_PER_STOP_ACTION, { sheltered: true });
    addLog(state, 'trauma', 'Checkpoint Clinic cleared all wounds.');
    return { ok: true };
  }

  if (action === 'repair') {
    const veh = VEHICLES[state.vehicle.id];
    const missing = veh.maxHull - state.vehicle.hull;
    if (missing <= 0) return { ok: false, reason: 'Hull already at 100%.' };
    const bartered = state.cargo.goBag.shift() || state.cargo.trunk.shift();
    if (!bartered) return { ok: false, reason: 'Need 1 cargo item to barter for hull repair.' };
    state.vehicle.hull = veh.maxHull;
    addLog(state, 'travel', `Garage welded hull to 100% (bartered ${ITEMS[bartered]?.name || 'cargo'}).`);
    return { ok: true };
  }

  if (action === 'refuel') {
    const veh = VEHICLES[state.vehicle.id];
    if (veh.maxFuel <= 0) return { ok: false, reason: 'Trike has no tank.' };
    const missing = veh.maxFuel - state.vehicle.fuel;
    if (missing <= 0) return { ok: false, reason: 'Tank full.' };
    const bartered = state.cargo.goBag.shift() || state.cargo.trunk.shift();
    if (!bartered) return { ok: false, reason: 'Need 1 cargo item to barter for fuel.' };
    state.vehicle.fuel = veh.maxFuel;
    addLog(state, 'travel', `Topped up tank (bartered ${ITEMS[bartered]?.name || 'cargo'}).`);
    return { ok: true };
  }

  if (action === 'upgrade_vehicle') {
    const targetId = payload.vehicleId;
    const target = VEHICLES[targetId];
    if (!target || targetId === state.vehicle.id) {
      return { ok: false, reason: 'Invalid chassis upgrade.' };
    }
    state.vehicle = {
      id: target.id,
      fuel: target.maxFuel,
      hull: target.maxHull,
    };
    addLog(state, 'trade', `Upgraded rig to ${target.name}.`);
    return { ok: true };
  }

  if (action === 'inn') {
    const rep = state.reputation.checkpoint_union || 0;
    if (rep < 10) {
      const bartered = state.cargo.goBag.items.shift()?.id || state.cargo.trunk.items.shift()?.id;
      if (!bartered) {
        return { ok: false, reason: 'Need 1 cargo item to barter (or 10+ Union Rep) for bunk.' };
      }
    }
    state.channels.hygiene = clamp(state.channels.hygiene + 35, 0, 100);
    sleepRest(state, 'inn');
    return { ok: true };
  }

  if (action === 'depart_gate') {
    state.world.zoneIndex = (state.world.zoneIndex + 1) % ZONE_ORDER.length;
    state.world.zoneId = ZONE_ORDER[state.world.zoneIndex];
    state.world.area = 1;
    state.world.currentStop = null;
    state.world.landmarkClue = null;
    state.world.checkpointCleared = false;
    state.reputation.checkpoint_union = (state.reputation.checkpoint_union || 0) + 6;
    state.mode = 'cruise';
    buildAreaPois(state);
    const nextZone = ZONES[state.world.zoneId];
    addLog(state, 'travel', `Cleared Ironwall Gate into ${nextZone.name}.`);
    return { ok: true };
  }

  return { ok: false, reason: 'Unknown checkpoint action.' };
}
