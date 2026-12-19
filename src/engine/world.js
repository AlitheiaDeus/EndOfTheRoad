/**
 * World traversal, zone cycling, landmarks, stop interactions, and Ironwall Gate Checkpoint.
 * Zero DOM dependencies.
 */
import { CONFIG } from '../config.js';
import { BACKGROUNDS } from '../data/backgrounds.js';
import { OOPSIE_TABLE } from '../data/conditions.js';
import { ENCOUNTERS } from '../data/encounters.js';
import { ITEMS } from '../data/items.js';
import { OFFROAD_VEHICLES, ROUTES } from '../data/routes.js';
import { STOPS } from '../data/stops.js';
import { FACTIONS, HOSTILITY_MAX, HOSTILITY_THRESHOLD, getFactionStanding } from '../data/factions.js';
import { HINDRANCE_LABELS, MAX_VEHICLE_HINDRANCES, VEHICLE_HINDRANCES, VEHICLE_ORDER, VEHICLES } from '../data/vehicles.js';
import { CHECKPOINT, LANDMARKS, ZONES, ZONE_ORDER } from '../data/zones.js';
import { addItem, closeLootBox, destroyVehicle, getBarterValue, openLootBox, repairHindrance, resolveGrid } from './cargo.js';
import { addCondition, applyTimeTick, relieveCh2, sleepRest, spendCh1 } from './channels.js';
import { nextFloat, nextInt, pick, shuffle } from './rng.js';
import { addLog, buildAreaPois, clamp, formatClock } from './state.js';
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

export function rigFitsStop(veh, stop, garagePaid = false) {
  if (!veh || veh.id === 'on_foot' || veh.sizeTier === 'person') return true;
  if (!stop) return false;
  if (veh.sizeTier === 'garage_required') {
    return Boolean(stop.hasGarage && garagePaid);
  }
  const space = stop.space || 'comfortable';
  if (veh.sizeTier === 'two_wheel') {
    return space === 'comfortable' || space === 'spacious' || Boolean(stop.hasGarage && garagePaid);
  }
  if (veh.sizeTier === 'trike') {
    return space === 'spacious' || Boolean(stop.hasGarage && garagePaid);
  }
  return Boolean(stop.hasGarage && garagePaid);
}

export function adjustHostility(state, factionId, delta, reason = '') {
  if (!factionId || !FACTIONS[factionId]) return 0;
  if (!state.hostility || typeof state.hostility !== 'object') state.hostility = {};
  const prev = Number(state.hostility[factionId] || 0);
  const next = clamp(prev + delta, 0, HOSTILITY_MAX);
  state.hostility[factionId] = next;
  if (delta > 0 && prev < HOSTILITY_THRESHOLD && next >= HOSTILITY_THRESHOLD) {
    addLog(state, 'trauma', `${FACTIONS[factionId].name} is now HOSTILE on sight.${reason ? ` (${reason})` : ''}`);
  } else if (delta < 0 && prev >= HOSTILITY_THRESHOLD && next < HOSTILITY_THRESHOLD) {
    addLog(state, 'travel', `${FACTIONS[factionId].name} stood down to neutral.${reason ? ` (${reason})` : ''}`);
  }
  return next;
}

export function expireEphemeralStops(state, surgeWarningActive = false) {
  const now = state.clock.totalMinutes;
  const expiredIds = new Set();
  const kept = [];
  for (const poi of (state.world.pois || [])) {
    if (!poi.ephemeral) {
      kept.push(poi);
      continue;
    }
    const timerExpired = Number.isFinite(poi.expiresAtMinutes) && now >= poi.expiresAtMinutes;
    const surgeEvict = surgeWarningActive && !poi.survivesSurge;
    if (timerExpired || surgeEvict) {
      expiredIds.add(poi);
      addLog(state, 'travel', `${poi.title} packed up and left the road.`);
    } else {
      kept.push(poi);
    }
  }
  state.world.pois = kept;

  const cur = state.world.currentStop;
  if (state.mode === 'stop' && cur && expiredIds.has(cur)) {
    if (state.lootBox) closeLootBox(state);
    state.world.currentStop = null;
    state.shelter = null;
    state.mode = 'cruise';
    addLog(state, 'trauma', `Kicked onto the road — ${cur.title} broke camp!`);
    return { kicked: true, title: cur.title };
  }
  return { kicked: false };
}

export function advanceSurgeClock(state, minutes) {
  if (!state.surge) {
    state.surge = { phase: 'calm', minutesLeft: 210, count: 0, lastResult: null };
  }
  const clock = formatClock(state.clock.totalMinutes);
  const isNight = clock.hour >= 20 || clock.hour < 5;
  const mult = isNight ? 1.35 : 1.0;
  state.surge.minutesLeft -= Math.round(minutes * mult);

  if (state.surge.minutesLeft <= 90 && state.surge.minutesLeft > 0) {
    if (state.surge.phase !== 'warning') {
      const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
      addLog(state, 'trauma', `WARNING: ${zone.surgeName} approaching (${state.surge.minutesLeft}m). Seek Covered or Protected shelter!`);
    }
    state.surge.phase = 'warning';
    expireEphemeralStops(state, true);
    return { impacted: false };
  }

  expireEphemeralStops(state, false);

  if (state.surge.minutesLeft <= 0) {
    const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
    const stop = state.world.currentStop;
    const exposure = stop?.exposure || (stop?.isDedicatedShelter ? 'protected' : 'exposed');
    const sheltered = state.mode === 'stop' && exposure !== 'exposed';

    if (!sheltered) {
      state.gameOver = true;
      state.gameOverReason = `Caught outside in the open by the ${zone.surgeName}.`;
      state.surge.lastResult = {
        zoneName: zone.name,
        surgeName: zone.surgeName,
        survived: false,
        rigLost: false,
        message: state.gameOverReason,
      };
      addLog(state, 'trauma', state.gameOverReason);
      return { impacted: true, permadeath: true };
    }

    // Covered shelter survives the surge, but environment still drains you.
    if (exposure === 'covered') {
      applyTimeTick(state, 45, { exposed: true, sheltered: false });
    }

    // Check rig fit / garage bay protection; apply 1 zone hindrance per unprotected surge.
    let rigLost = false;
    let hindranceAdded = null;
    if (state.vehicle.id !== 'on_foot') {
      const veh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
      const fits = rigFitsStop(veh, stop, Boolean(state.shelter?.garagePaid));
      if (!fits) {
        if (!Array.isArray(state.vehicle.hindrances)) state.vehicle.hindrances = [];
        const zoneMap = VEHICLE_HINDRANCES[zone.id] || VEHICLE_HINDRANCES.permafrost;
        const pool = zoneMap[veh.sizeTier] || zoneMap.two_wheel || ['frozen_ignition'];
        hindranceAdded = pick(state, pool);
        state.vehicle.hindrances.push(hindranceAdded);
        const label = HINDRANCE_LABELS[hindranceAdded] || hindranceAdded;
        if (state.vehicle.hindrances.length >= MAX_VEHICLE_HINDRANCES) {
          rigLost = true;
          destroyVehicle(state, `${zone.surgeName} dealt ${label} — ${MAX_VEHICLE_HINDRANCES} hindrances wrecked your rig.`);
        } else {
          addLog(state, 'trauma', `${veh.name} hit by ${label} (${state.vehicle.hindrances.length}/${MAX_VEHICLE_HINDRANCES}).`);
        }
      }
    }

    state.surge.count += 1;
    state.surge.phase = 'calm';
    state.surge.minutesLeft = nextInt(state, 180, 260);
    const hindranceLabel = hindranceAdded ? (HINDRANCE_LABELS[hindranceAdded] || hindranceAdded) : null;
    state.surge.lastResult = {
      zoneName: zone.name,
      surgeName: zone.surgeName,
      survived: true,
      exposure,
      rigLost,
      hindranceAdded,
      message: rigLost
        ? `Survived ${zone.surgeName} inside ${stop.title}, but your rig broke under too many hindrances!`
        : hindranceLabel
          ? `Survived ${zone.surgeName} inside ${stop.title} (${exposure}). Rig took ${hindranceLabel}.`
          : `Rode out ${zone.surgeName} safely inside ${stop.title} (${exposure}).`,
    };
    addLog(state, 'travel', state.surge.lastResult.message);
    return { impacted: true, permadeath: false, rigLost, hindranceAdded };
  }

  return { impacted: false };
}

export function canDriveForward(state, routeId = 'main_highway') {
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.on_foot;
  const route = ROUTES[routeId] || ROUTES.main_highway;
  if (route.requiresOffroad && !OFFROAD_VEHICLES.has(veh.id)) {
    return { ok: false, reason: `${route.name} requires an off-road capable rig (Trail Runner, Tourer, Hauler, Freighter, or On Foot).` };
  }
  if (veh.maxFuel <= 0) {
    return { ok: true, mode: 'pedal' };
  }
  const fuelNeed = Math.max(1, Math.round(veh.fuelPerArea * (route.fuelMult || 1)));
  if (state.vehicle.fuel < fuelNeed) {
    return { ok: false, reason: `Need ${fuelNeed} fuel for ${route.name}.` };
  }
  if (state.vehicle.broken) {
    return { ok: false, reason: 'Rig broken down. Repair with Scrap Parts or trade at a shelter.' };
  }
  return { ok: true, mode: 'motor', fuelNeed };
}

export function driveForward(state, routeOrLandmark = 'main_highway') {
  if (state.gameOver || state.mode !== 'cruise') {
    return { ok: false, reason: 'Not on the open road.' };
  }
  const routeId = typeof routeOrLandmark === 'string'
    ? routeOrLandmark
    : (routeOrLandmark ? 'landmark' : 'main_highway');
  const route = ROUTES[routeId] || ROUTES.main_highway;

  const check = canDriveForward(state, routeId);
  if (!check.ok) return check;

  const veh = VEHICLES[state.vehicle.id] || VEHICLES.on_foot;
  const travelMins = Math.max(15, Math.round(CONFIG.MINS_PER_TRAVEL * (route.timeMult || 1)));

  if (veh.maxFuel <= 0) {
    spendCh1(state, veh.pedalCh1PerArea);
  } else {
    state.vehicle.fuel = Math.max(0, state.vehicle.fuel - check.fuelNeed);
    spendCh1(state, veh.pedalCh1PerArea);
  }

  applyTimeTick(state, travelMins, {
    exposed: !veh.shelter,
    noCh1Recovery: veh.maxFuel <= 0,
  });

  const surgeRes = advanceSurgeClock(state, travelMins);
  if (surgeRes.permadeath) {
    return { ok: true, permadeath: true };
  }

  state.world.area += 1;
  state.world.miles += CONFIG.MILES_PER_AREA;
  state.world.areaSalvageLoot = [];
  state.lootBox = null;

  // Landmark clue tracking
  let spawnedLandmark = false;
  if (state.world.landmarkClue && state.world.landmarkClue.zone === state.world.zoneId) {
    const step = routeId === 'landmark' ? 2 : 1;
    state.world.landmarkClue.areasRemaining -= step;
    if (state.world.landmarkClue.areasRemaining <= 0) {
      const lm = LANDMARKS[state.world.landmarkClue.id];
      state.world.landmarkClue = null;
      if (lm) {
        buildAreaPois(state, { scavengeBias: route.scavengeBias });
        state.world.pois.unshift(createLandmarkStop(lm));
        state.world.pois = state.world.pois.slice(0, 3);
        spawnedLandmark = true;
        addLog(state, 'travel', `Sighted ${lm.name} off the shoulder.`);
      }
    }
  }

  // Seamless Zone Crossover at end of zone (no forced Ironwall Gate!)
  if (state.world.area > state.world.areasPerZone) {
    checkBackgroundEvolution(state);
    if (!state.endlessMode && state.world.zoneIndex >= CONFIG.CAMPAIGN_ZONES - 1) {
      return resolveCampaignFinale(state);
    }
    state.world.zoneIndex = (state.world.zoneIndex + 1) % ZONE_ORDER.length;
    state.world.zoneId = ZONE_ORDER[state.world.zoneIndex];
    state.world.area = 1;
    state.world.landmarkClue = null;
    const nextZone = ZONES[state.world.zoneId];
    buildAreaPois(state, { scavengeBias: route.scavengeBias });
    addLog(state, 'travel', `Crossed seamlessly into ${nextZone.name}.`);
    return { ok: true, zoneChanged: true };
  }

  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  state.world.isCityArea = Boolean(route.isCityRoute);
  if (!spawnedLandmark) {
    buildAreaPois(state, { scavengeBias: route.scavengeBias, isCityArea: state.world.isCityArea });
    addLog(
      state,
      'travel',
      state.world.isCityArea
        ? `Entered City ward ${zone.cityProfile?.name || zone.name} (Area ${state.world.area}).`
        : `Took ${route.name} to Area ${state.world.area} (${zone.name}).`
    );
    if (!state.world.isCityArea && nextFloat(state) < (route.eventChance ?? 0.55)) {
      triggerRoadEncounter(state, null, route.eventPool);
    }
  }
  return { ok: true, reachedCheckpoint: false };
}

export function hasItemInCargo(state, itemId) {
  return state.cargo.goBag.items.some((i) => i.id === itemId)
    || state.cargo.trunk.items.some((i) => i.id === itemId)
    || state.cargo.pockets.items.some((i) => i.id === itemId);
}

export function triggerRoadEncounter(state, forcedZone = null, eventPool = null) {
  const z = forcedZone || state.world.zoneId;
  const seen = new Set(state.world.seenEncounters || []);
  let pool = ENCOUNTERS.filter((e) => (e.zone === z || e.zone === 'any') && !seen.has(e.id));
  if (Array.isArray(eventPool) && eventPool.length > 0) {
    const catMatch = pool.filter((e) => eventPool.includes(e.eventCategory) || eventPool.includes('any'));
    if (catMatch.length > 0) pool = catMatch;
  }
  if (pool.length === 0) {
    pool = ENCOUNTERS.filter((e) => e.zone === z || e.zone === 'any');
  }
  const chosen = pick(state, pool);
  if (!chosen) return null;
  if (!Array.isArray(state.world.seenEncounters)) state.world.seenEncounters = [];
  if (!state.world.seenEncounters.includes(chosen.id)) {
    state.world.seenEncounters.push(chosen.id);
  }
  state.world.activeEncounter = {
    ...chosen,
    resolution: null,
  };
  state.mode = 'encounter';
  addLog(state, 'travel', `Encounter: ${chosen.title}.`);
  return state.world.activeEncounter;
}

export function checkBackgroundEvolution(state) {
  if (state.evolved) return null;
  const curBg = BACKGROUNDS[state.backgroundId];
  if (!curBg || !curBg.evolvesTo) return null;
  const ready = state.encountersResolved >= CONFIG.EVOLUTION_ENCOUNTER_THRESHOLD || state.world.zoneIndex >= 1;
  if (!ready) return null;

  const nextBg = BACKGROUNDS[curBg.evolvesTo];
  if (!nextBg) return null;
  state.backgroundId = nextBg.id;
  state.evolved = true;
  state.channels.ch4 = clamp(state.channels.ch4 + 15, 0, 100);
  addLog(state, 'travel', `EVOLVED: ${curBg.name} → ${nextBg.name}!`);
  return nextBg;
}

export function resolveEncounterChoice(state, choiceId) {
  const enc = state.world.activeEncounter;
  if (state.mode !== 'encounter' || !enc) return { ok: false, reason: 'No active encounter.' };
  if (enc.resolution) {
    // Already resolved -> return to cruise
    state.world.activeEncounter = null;
    state.mode = 'cruise';
    return { ok: true, closed: true };
  }

  const choice = enc.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, reason: 'Invalid choice.' };
  if (choice.requireItem && !hasItemInCargo(state, choice.requireItem)) {
    return { ok: false, reason: `Requires ${ITEMS[choice.requireItem]?.name || choice.requireItem}.` };
  }

  const bg = BACKGROUNDS[state.backgroundId] || BACKGROUNDS.delivery_rider;
  let passed = true;
  let checkNote = '';

  if (choice.skillCheck) {
    const skillVal = bg.skills?.[choice.skillCheck.skill] || 1;
    const roll = nextInt(state, 0, 2);
    const total = skillVal + roll;
    passed = total >= choice.skillCheck.dc;
    checkNote = `[${choice.skillCheck.skill.toUpperCase()} ${total} vs DC ${choice.skillCheck.dc}]`;
  }

  const outcome = passed ? choice.onSuccess : (choice.onFail || choice.onSuccess);
  state.encountersResolved = (state.encountersResolved || 0) + 1;

  if (outcome.triggerRaid) {
    const raidStub = {
      id: enc.id,
      title: outcome.triggerRaid.title || enc.title,
      captureType: outcome.triggerRaid.captureType || 'raider_camp',
      defenders: outcome.triggerRaid.defenders.map((d) => ({ ...d })),
      lootPool: ['scrap_parts', 'fuel_can', 'ration_pack', 'field_bandage'],
      raided: false,
    };
    state.world.activeEncounter = null;
    addLog(state, 'combat', `${checkNote} ${outcome.text}`.trim());
    startRaid(state, raidStub, true);
    checkBackgroundEvolution(state);
    return { ok: true, raidStarted: true };
  }

  // Apply costs
  const c = outcome.costs || {};
  if (c.fuel) state.vehicle.fuel = Math.max(0, state.vehicle.fuel - c.fuel);
  if (c.broken) state.vehicle.broken = true;
  if (c.stamina) spendCh1(state, c.stamina);
  if (c.morale) state.channels.ch4 = clamp(state.channels.ch4 - c.morale, 0, 100);
  if (c.wound) addCondition(state, c.wound, `${enc.title}: suffered ${c.wound}.`);

  // Apply rewards
  const r = outcome.rewards || {};
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.on_foot;
  if (r.fuel && veh.maxFuel > 0) state.vehicle.fuel = Math.min(veh.maxFuel, state.vehicle.fuel + r.fuel);
  if (r.morale) state.channels.ch4 = clamp(state.channels.ch4 + r.morale, 0, 100);
  if (r.rep) {
    state.reputation[r.rep.faction] = (state.reputation[r.rep.faction] || 0) + r.rep.amount;
  }
  if (r.items && r.items.length > 0) {
    openLootBox(state, `${enc.title} Rewards`, r.items);
  }
  if (r.clue && !state.world.landmarkClue) {
    const zone = ZONES[state.world.zoneId];
    const lm = zone ? LANDMARKS[zone.landmarkId] : null;
    if (lm) {
      state.world.landmarkClue = { id: lm.id, name: lm.name, zone: lm.zone, areasRemaining: 2 };
    }
  }

  const evolvedTo = checkBackgroundEvolution(state);
  enc.resolution = {
    passed,
    checkNote,
    text: outcome.text,
    evolvedTo: evolvedTo ? evolvedTo.name : null,
  };
  addLog(state, 'travel', `${enc.title}: ${passed ? 'Resolved' : 'Complication'}.`);
  return { ok: true, passed, evolvedTo: evolvedTo?.id || null };
}

export function closeEncounter(state) {
  if (state.mode !== 'encounter') return { ok: false };
  state.world.activeEncounter = null;
  state.mode = 'cruise';
  return { ok: true };
}

const TRAVELLER_NAMES = ['Greg', 'Marta', 'Kenji', 'Dario', 'Sonia', 'Pete', 'Lin', 'Hector'];
const TRAVELLER_ROLES = ['Scrap Runner', 'Convoy Medic', 'Parts Peddler', 'Signal Tech', 'Rig Broker'];

export function getRigTradeInValue(state) {
  if (!state.vehicle || state.vehicle.id === 'on_foot') return 0;
  const veh = VEHICLES[state.vehicle.id];
  if (!veh) return 0;
  const mult = state.vehicle.broken ? 0.15 : 0.25;
  return Math.max(15, Math.round((veh.costCredits || 100) * mult));
}

export function getRigBarterPrice(veh) {
  if (!veh) return 40;
  return Math.max(25, Math.round((veh.costCredits || 110) * 0.35));
}

function consumeOfferRefs(state, offerRefs, requiredValue, stop) {
  const refs = Array.isArray(offerRefs) ? offerRefs : [];
  let total = 0;
  const valid = [];
  const seen = new Set();
  for (const r of refs) {
    const key = `${r.container}:${r.index}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const grid = resolveGrid(state, r.container)?.grid;
    const entry = grid?.items?.[r.index];
    if (!entry) return { ok: false, reason: 'Invalid cargo selection.' };
    total += getBarterValue(state, entry.id, 'player', stop);
    valid.push({ container: r.container, index: r.index, name: ITEMS[entry.id]?.name || entry.id });
  }
  if (total < requiredValue) {
    return { ok: false, reason: `Offered value ${total} is below required ${requiredValue}. Select more cargo.` };
  }
  const byContainer = { goBag: [], trunk: [], pockets: [] };
  for (const v of valid) {
    if (byContainer[v.container]) byContainer[v.container].push(v.index);
  }
  for (const [c, indices] of Object.entries(byContainer)) {
    const grid = resolveGrid(state, c)?.grid;
    if (!grid) continue;
    indices.sort((a, b) => b - a);
    for (const idx of indices) grid.items.splice(idx, 1);
  }
  return { ok: true, total, names: valid.map((v) => v.name) };
}

export function generateShelterTravellers(state) {
  const count = nextInt(state, 1, 2);
  const pool = ['fuel_can', 'scrap_parts', 'steel_plate', 'ration_pack', 'clean_water', 'field_bandage', 'antiseptic_vial', 'painkillers', 'duct_tape'];
  const travellers = [];
  for (let i = 0; i < count; i++) {
    const stock = [pick(state, pool), pick(state, pool), pick(state, pool)];
    const offersRig = nextFloat(state) < 0.55;
    const rigPool = VEHICLE_ORDER.slice(0, 6).filter((id) => id !== state.vehicle.id);
    const offerVehicleId = offersRig && rigPool.length > 0 ? pick(state, rigPool) : null;
    travellers.push({
      id: `trv_${state.nextUid++}`,
      name: pick(state, TRAVELLER_NAMES),
      role: pick(state, TRAVELLER_ROLES),
      stock,
      offerVehicleId,
    });
  }
  return travellers;
}

export function pullOver(state, poiIndex) {
  if (state.mode !== 'cruise') return { ok: false, reason: 'Already stopped.' };
  const poi = state.world.pois[poiIndex];
  if (!poi) return { ok: false, reason: 'Invalid stop.' };

  state.world.currentStop = poi;
  state.mode = 'stop';
  state.stats.stopsVisited += 1;

  if (poi.factionId) {
    poi.hostile = getFactionStanding(state, poi.factionId).isHostile;
  }

  const clock = formatClock(state.clock.totalMinutes);
  const currentDay = clock.day;
  const isNewDay = currentDay !== state.world.travellerDay;
  if (isNewDay) state.world.travellerDay = currentDay;

  const isSheltered = (poi.exposure || (poi.isDedicatedShelter ? 'protected' : 'exposed')) !== 'exposed';
  if (isSheltered && poi.order !== 'wild') {
    const isNight = clock.hour >= 20 || clock.hour < 5;
    const prevTravellers = state.shelter?.travellers;
    state.shelter = {
      cyclePhase: isNight ? 'night' : 'day',
      stayPaid: false,
      garagePaid: false,
      defendedTonight: false,
      travellers: (!prevTravellers || isNewDay || poi.factionId === 'travellers')
        ? generateShelterTravellers(state)
        : prevTravellers,
    };
  } else {
    state.shelter = null;
  }

  // Landmark instant discovery reward when pulled over
  if (poi.isLandmark && !poi.landmarkRewarded) {
    poi.landmarkRewarded = true;
    const lm = LANDMARKS[poi.id];
    if (lm) {
      state.channels.ch4 = clamp(state.channels.ch4 + lm.moraleBoost, 0, 100);
      state.stats.landmarksFound += 1;
      openLootBox(state, `${lm.name} Cache`, lm.rewardItems);
      addLog(state, 'travel', `Explored ${lm.name} and uncovered cache.`);
    }
  } else {
    addLog(state, 'travel', `Pulled into ${poi.title}.`);
  }
  return { ok: true };
}

export function leaveStop(state) {
  if (state.mode !== 'stop') return { ok: false };
  if (state.lootBox) closeLootBox(state);
  state.world.currentStop = null;
  state.shelter = null;
  state.mode = 'cruise';
  return { ok: true };
}

export function shelterAction(state, action, payload = {}) {
  const stop = state.world.currentStop;
  if (state.mode !== 'stop' || !stop?.isDedicatedShelter || !state.shelter) {
    return { ok: false, reason: 'Not inside a Dedicated Shelter.' };
  }

  if (action === 'pay_stay') {
    if (state.shelter.stayPaid && (!stop.hasGarage || state.shelter.garagePaid)) {
      return { ok: false, reason: 'Stay and bay already covered.' };
    }
    const cost = stop.hasGarage ? 20 : 12;
    const res = consumeOfferRefs(state, payload.offerRefs, cost, stop);
    if (!res.ok) return res;
    state.shelter.stayPaid = true;
    if (stop.hasGarage) state.shelter.garagePaid = true;
    addLog(state, 'trade', `Paid ${res.names.join(', ')} (${res.total} val) for bunk${stop.hasGarage ? ' & garage bay' : ''}.`);
    return { ok: true };
  }

  if (action === 'defend_night') {
    if (state.shelter.defendedTonight) {
      return { ok: false, reason: 'Already stood watch this cycle.' };
    }
    state.shelter.defendedTonight = true;
    state.shelter.stayPaid = true;
    if (stop.hasGarage) state.shelter.garagePaid = true;
    const defenseStub = {
      id: `${stop.id}_defense`,
      title: `${stop.title} Night Watch`,
      captureType: 'city_jail',
      defenders: [
        { name: 'Night Stalker', hp: 42, atk: 10 },
        { name: 'Fence Cutter', hp: 38, atk: 9 },
      ],
      lootPool: ['scrap_parts', 'fuel_can', 'ration_pack', 'field_bandage'],
      raided: false,
    };
    addLog(state, 'combat', `Joined ${stop.title} Nightly Raid Defense!`);
    startRaid(state, defenseStub, false);
    return { ok: true, raidStarted: true };
  }

  if (action === 'pass_cycle') {
    if (!state.shelter.stayPaid) {
      return { ok: false, reason: 'Pay 1 cargo item or join Nightly Raid Defense before staying the cycle.' };
    }
    const mins = 240;
    applyTimeTick(state, mins, { sheltered: true, warmed: true });
    state.channels.ch1.current = clamp(state.channels.ch1.current + 35, 0, state.channels.ch1.baseMax);
    state.channels.ch4 = clamp(state.channels.ch4 + 8, 0, 100);
    const surgeRes = advanceSurgeClock(state, mins);
    const clock = formatClock(state.clock.totalMinutes);
    const isNight = clock.hour >= 20 || clock.hour < 5;
    state.shelter.cyclePhase = isNight ? 'night' : 'day';
    state.shelter.stayPaid = false;
    state.shelter.garagePaid = false;
    state.shelter.defendedTonight = false;
    state.shelter.travellers = generateShelterTravellers(state);
    addLog(state, 'travel', `Passed ${isNight ? 'into night' : 'until dawn'} at ${stop.title}. Fresh travellers arrived.`);
    return { ok: true, surgeRes };
  }

  if (action === 'trade_traveller') {
    const trv = state.shelter.travellers.find((t) => t.id === payload.travellerId);
    const itemId = trv?.stock?.[payload.stockIndex];
    if (!trv || !itemId || !ITEMS[itemId]) return { ok: false, reason: 'Item no longer available.' };
    const price = getBarterValue(state, itemId, 'trader', stop);
    const res = consumeOfferRefs(state, payload.offerRefs, price, stop);
    if (!res.ok) return res;
    trv.stock.splice(payload.stockIndex, 1);
    const added = addItem(state, itemId, 'auto');
    if (!added.ok) openLootBox(state, `${trv.name}'s Trade`, [itemId]);
    addLog(state, 'trade', `Traded ${res.names.join(', ')} to ${trv.name} for ${ITEMS[itemId].name}.`);
    return { ok: true };
  }

  if (action === 'buy_traveller_rig') {
    const trv = state.shelter.travellers.find((t) => t.id === payload.travellerId);
    const veh = trv?.offerVehicleId ? VEHICLES[trv.offerVehicleId] : null;
    if (!trv || !veh) return { ok: false, reason: 'No rig offered.' };
    if (veh.id === state.vehicle.id) return { ok: false, reason: `You are already driving a ${veh.name}.` };
    const tradeIn = getRigTradeInValue(state);
    const netCost = Math.max(0, getRigBarterPrice(veh) - tradeIn);
    const res = consumeOfferRefs(state, payload.offerRefs, netCost, stop);
    if (!res.ok) return res;
    state.vehicle = { id: veh.id, fuel: Math.round(veh.maxFuel * 0.65), broken: false };
    const oldTrunk = [...state.cargo.trunk.items];
    state.cargo.trunk = { cols: veh.trunkCols, rows: veh.trunkRows, items: [] };
    const overflow = [];
    for (const entry of oldTrunk) {
      if (!addItem(state, entry.id, 'trunk').ok) overflow.push(entry.id);
    }
    if (overflow.length > 0) openLootBox(state, 'Trunk Overflow', overflow);
    trv.offerVehicleId = null;
    addLog(state, 'trade', `Traded in old rig (${tradeIn} val) + ${netCost > 0 ? res.names.join(', ') : '0 cargo'} for ${veh.name}!`);
    return { ok: true };
  }

  if (action === 'hire_mechanic') {
    const hindrances = state.vehicle?.hindrances || [];
    if (state.vehicle.id === 'on_foot' || hindrances.length === 0) {
      return { ok: false, reason: 'Rig has no hindrances to repair.' };
    }
    const cost = 15;
    const res = consumeOfferRefs(state, payload.offerRefs, cost, stop);
    if (!res.ok) return res;
    const fixed = repairHindrance(state, { free: true });
    if (fixed.ok) {
      addLog(state, 'trade', `Paid settlers ${res.names.join(', ')} (${res.total} val) to clear ${fixed.cleared}.`);
    }
    return fixed;
  }

  if (action === 'outpost_job') {
    return outpostJob(state);
  }

  if (action === 'strip_rig') {
    if (state.vehicle.id === 'on_foot') return { ok: false, reason: 'Already on foot.' };
    const curVeh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
    const salvaged = ['scrap_parts'];
    if ((curVeh.costCredits || 0) >= 300) salvaged.push('scrap_parts');
    if (state.vehicle.fuel >= 30) salvaged.push('fuel_can');
    const oldTrunk = state.cargo.trunk.items.map((i) => i.id);
    state.vehicle = { id: 'on_foot', fuel: 0, broken: false };
    state.cargo.trunk = { cols: 0, rows: 0, items: [] };
    openLootBox(state, `Stripped ${curVeh.name}`, [...salvaged, ...oldTrunk]);
    addLog(state, 'travel', `Stripped ${curVeh.name} for parts (${salvaged.map((id) => ITEMS[id]?.name).join(', ')}).`);
    return { ok: true };
  }

  return { ok: false, reason: 'Unknown shelter action.' };
}

export function outpostJob(state) {
  const stop = state.world.currentStop;
  if (state.mode !== 'stop' || !stop || stop.order !== 'militarized') {
    return { ok: false, reason: 'Not at a militarized outpost.' };
  }
  if (stop.hostile) {
    return { ok: false, reason: 'Faction is hostile on sight.' };
  }
  if (stop.jobCompleted) {
    return { ok: false, reason: 'Already completed this outpost job.' };
  }
  stop.jobCompleted = true;
  spendCh1(state, 16);
  applyTimeTick(state, 40, { exposed: true });
  const surgeRes = advanceSurgeClock(state, 40);
  if (surgeRes.permadeath) return { ok: true, permadeath: true };
  if (stop.factionId) {
    // Hostility comes down slowly (-5 per job) vs spiking fast on betrayal
    adjustHostility(state, stop.factionId, -5, 'outpost contract');
  }
  const reward = pick(state, ['fuel_can', 'scrap_parts', 'ration_pack', 'field_bandage']);
  const added = addItem(state, reward, 'auto');
  if (!added.ok) openLootBox(state, `${stop.title} Job Pay`, [reward]);
  addLog(state, 'trade', `Completed ${stop.title} job. Paid ${ITEMS[reward]?.name || reward}; hostility eased.`);
  return { ok: true, reward };
}

export function scavengeStop(state) {
  const stop = state.world.currentStop;
  if (state.mode !== 'stop' || !stop) return { ok: false, reason: 'Not at a stop.' };
  if (stop.leftoverLoot && stop.leftoverLoot.length > 0) {
    const items = [...stop.leftoverLoot];
    stop.leftoverLoot = [];
    openLootBox(state, `${stop.title} Cache`, items);
    return { ok: true, reopened: true };
  }
  if (stop.scavenged) return { ok: false, reason: 'Already picked clean.' };

  spendCh1(state, 10);
  applyTimeTick(state, CONFIG.MINS_PER_STOP_ACTION, { exposed: true });
  const surgeRes = advanceSurgeClock(state, CONFIG.MINS_PER_STOP_ACTION);
  if (surgeRes.permadeath) return { ok: true, permadeath: true };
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

export function scavengeArea(state) {
  if (state.mode !== 'cruise') return { ok: false, reason: 'Can only scavenge on the road.' };
  if (state.world.areaSalvageLoot && state.world.areaSalvageLoot.length > 0) {
    const items = [...state.world.areaSalvageLoot];
    state.world.areaSalvageLoot = [];
    openLootBox(state, 'Roadside Salvage Box', items);
    return { ok: true, reopened: true };
  }
  spendCh1(state, 12);
  applyTimeTick(state, 35, { exposed: true });
  const surgeRes = advanceSurgeClock(state, 35);
  if (surgeRes.permadeath) return { ok: true, permadeath: true };

  // Chance to find a Tuk-Tuk when stranded on foot
  if (state.vehicle.id === 'on_foot' && nextFloat(state) < 0.28) {
    const trike = VEHICLES.flatbed_tuktuk;
    state.vehicle = {
      id: trike.id,
      fuel: 0,
      broken: false,
    };
    addLog(state, 'travel', 'Scavenged a working Flatbed Tuk-Tuk off the shoulder!');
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
    if (state.vehicle.id === 'on_foot' || !state.vehicle.broken) return { ok: false, reason: 'Rig already operational.' };
    const bartered = state.cargo.goBag.items.shift()?.id || state.cargo.trunk.items.shift()?.id;
    if (!bartered) return { ok: false, reason: 'Need 1 cargo item to barter for rig repair.' };
    state.vehicle.broken = false;
    addLog(state, 'travel', `Garage restored rig to running order (bartered ${ITEMS[bartered]?.name || 'cargo'}).`);
    return { ok: true };
  }

  if (action === 'refuel') {
    const veh = VEHICLES[state.vehicle.id];
    if (veh.maxFuel <= 0) return { ok: false, reason: 'No fuel tank on this rig.' };
    const missing = veh.maxFuel - state.vehicle.fuel;
    if (missing <= 0) return { ok: false, reason: 'Tank full.' };
    const bartered = state.cargo.goBag.items.shift()?.id || state.cargo.trunk.items.shift()?.id;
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
      broken: false,
    };
    const oldItems = [...state.cargo.trunk.items];
    state.cargo.trunk = {
      cols: target.trunkCols,
      rows: target.trunkRows,
      items: [],
    };
    for (const entry of oldItems) {
      addItem(state, entry.id, 'trunk');
    }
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
    state.reputation.checkpoint_union = (state.reputation.checkpoint_union || 0) + 6;
    checkBackgroundEvolution(state);

    // Campaign Finale after clearing Zone 3 (Dustbowl) unless in Endless Mode
    if (!state.endlessMode && state.world.zoneIndex >= CONFIG.CAMPAIGN_ZONES - 1) {
      return resolveCampaignFinale(state);
    }

    state.world.zoneIndex = (state.world.zoneIndex + 1) % ZONE_ORDER.length;
    state.world.zoneId = ZONE_ORDER[state.world.zoneIndex];
    state.world.area = 1;
    state.world.currentStop = null;
    state.world.landmarkClue = null;
    state.world.checkpointCleared = false;
    state.mode = 'cruise';
    buildAreaPois(state);
    const nextZone = ZONES[state.world.zoneId];
    addLog(state, 'travel', `Cleared Ironwall Gate into ${nextZone.name}.`);
    return { ok: true };
  }

  return { ok: false, reason: 'Unknown checkpoint action.' };
}

export function resolveCampaignFinale(state) {
  const bg = BACKGROUNDS[state.backgroundId] || BACKGROUNDS.delivery_rider;
  const totalRep = Object.values(state.reputation || {}).reduce((s, v) => s + (v || 0), 0);
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;

  let title = 'Beyond the Dustline';
  let epilogue = `You roll past the final Ironwall barrier in your ${veh.name}, leaving Permafrost, the Spore Overgrowth, and the Dustbowl in the rearview mirror.`;

  if (bg.id === 'enforcer') {
    title = 'Line Held, Road Secured';
    epilogue = `Word of the ${bg.name} travels ahead of your headlights. Gate Union outposts open their barriers without a word as you escort a full convoy toward the coastal settlements.`;
  } else if (bg.id === 'operative') {
    title = 'Ghost of the Highway';
    epilogue = `With blackout precision and ${state.stats.raidsWon} cleared hostiles behind you, you deliver the encrypted relay logs to the coastal command post before dawn.`;
  } else if (bg.id === 'whiteout') {
    title = 'Master of the Three Biomes';
    epilogue = `Blizzard, spore-fog, and alkali storm alike failed to slow your stride. You chart a permanent safe corridor through all three zones for future runners.`;
  }

  const rank = totalRep >= 35 ? 'LEGENDARY RUNNER' : totalRep >= 15 ? 'SEASONED SURVIVOR' : 'LONE DRIFTER';
  state.campaignEnded = true;
  state.mode = 'ending';
  state.ending = {
    title,
    rank,
    backgroundName: bg.name,
    vehicleName: veh.name,
    miles: state.world.miles,
    encounters: state.encountersResolved || 0,
    raidsWon: state.stats.raidsWon || 0,
    epilogue,
  };
  addLog(state, 'travel', `Campaign Complete: ${title} (${rank}).`);
  return { ok: true, ended: true };
}

export function enableEndlessMode(state) {
  state.endlessMode = true;
  state.campaignEnded = false;
  state.ending = null;
  state.world.zoneIndex = 0;
  state.world.zoneId = ZONE_ORDER[0];
  state.world.area = 1;
  state.world.currentStop = null;
  state.world.landmarkClue = null;
  state.world.checkpointCleared = false;
  state.mode = 'cruise';
  buildAreaPois(state);
  addLog(state, 'travel', 'Entered Endless Road Mode — loop continues.');
  return { ok: true };
}
