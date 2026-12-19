/**
 * Zero-DOM dev scene injector for previewing any view, stop, rig, background,
 * surge phase, hostility state, or hindrance count directly inside the game.
 */
import { BACKGROUNDS } from '../data/backgrounds.js';
import { ENCOUNTERS } from '../data/encounters.js';
import { HOSTILITY_THRESHOLD } from '../data/factions.js';
import {
  ARMORED_CONVOY_TEMPLATE,
  CITY_FACILITY_TEMPLATES,
  STOPS,
  TRAVELLER_CAMP_TEMPLATES,
} from '../data/stops.js';
import { MAX_VEHICLE_HINDRANCES, VEHICLE_HINDRANCES, VEHICLES } from '../data/vehicles.js';
import { CHECKPOINT, ZONES, ZONE_ORDER } from '../data/zones.js';
import { startRaid } from './raid.js';
import { buildAreaPois, clamp, createInitialState } from './state.js';
import { adjustHostility, pullOver } from './world.js';

function parseTimeMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!m) return null;
  const hour = clamp(Number(m[1]), 0, 23);
  const minute = clamp(Number(m[2]), 0, 59);
  return hour * 60 + minute;
}

function buildStopObject(spec, zoneId, nowMinutes) {
  const raw = String(spec.stop || '').trim();
  if (!raw) return null;
  if (raw === 'traveller_camp') {
    const t = TRAVELLER_CAMP_TEMPLATES[zoneId] || TRAVELLER_CAMP_TEMPLATES.permafrost;
    return {
      ...t,
      zone: zoneId,
      actions: [...t.actions],
      traderBias: [...t.traderBias],
      traderStock: [...t.traderStock],
      lootPool: [...t.lootPool],
      defenders: t.defenders.map((d) => ({ ...d })),
      expiresAtMinutes: nowMinutes + 150,
    };
  }
  if (raw === 'armored_convoy') {
    return {
      ...ARMORED_CONVOY_TEMPLATE,
      zone: zoneId,
      actions: [...ARMORED_CONVOY_TEMPLATE.actions],
      traderBias: [...ARMORED_CONVOY_TEMPLATE.traderBias],
      traderStock: [...ARMORED_CONVOY_TEMPLATE.traderStock],
      lootPool: [...ARMORED_CONVOY_TEMPLATE.lootPool],
      defenders: ARMORED_CONVOY_TEMPLATE.defenders.map((d) => ({ ...d })),
      expiresAtMinutes: nowMinutes + 150,
    };
  }
  const tpl = STOPS[raw] || CITY_FACILITY_TEMPLATES.find((f) => f.id === raw);
  if (!tpl) return null;
  return {
    ...tpl,
    zone: tpl.zone || zoneId,
    actions: [...(tpl.actions || [])],
    traderBias: [...(tpl.traderBias || [])],
    traderStock: [...(tpl.traderStock || [])],
    lootPool: [...(tpl.lootPool || [])],
    defenders: (tpl.defenders || []).map((d) => ({ ...d })),
    visualKey: tpl.visuals?.[0] || tpl.id,
  };
}

export function buildDevScene(spec = {}) {
  const zoneId = ZONES[spec.zone] ? spec.zone : ZONE_ORDER[0];
  const bgId = BACKGROUNDS[spec.bg] ? spec.bg : 'delivery_rider';
  const state = createInitialState(1337, bgId, Boolean(spec.endless));

  // Set zone
  state.world.zoneId = zoneId;
  state.world.zoneIndex = Math.max(0, ZONE_ORDER.indexOf(zoneId));

  // Set vehicle
  const vehId = spec.vehicle && VEHICLES[spec.vehicle] ? spec.vehicle : state.vehicle.id;
  const veh = VEHICLES[vehId] || VEHICLES.sunburst_moped;
  state.vehicle = {
    id: veh.id,
    fuel: veh.maxFuel,
    broken: false,
    hindrances: [],
  };
  state.cargo.trunk = { cols: veh.trunkCols || 0, rows: veh.trunkRows || 0, items: state.cargo.trunk.items.slice(0, 3) };

  // Pre-populate hindrances (0..3)
  const hindCount = clamp(Number(spec.hindrances) || 0, 0, MAX_VEHICLE_HINDRANCES);
  if (hindCount > 0 && veh.id !== 'on_foot') {
    const zPool = VEHICLE_HINDRANCES[zoneId] || VEHICLE_HINDRANCES.permafrost;
    const list = zPool[veh.sizeTier] || zPool.two_wheel || ['frozen_ignition'];
    for (let i = 0; i < hindCount; i++) {
      state.vehicle.hindrances.push(list[i % list.length]);
    }
  }

  // Time of day
  const parsedMin = parseTimeMinutes(spec.time);
  if (parsedMin !== null) {
    state.clock.totalMinutes = parsedMin;
  }

  // Surge state
  if (spec.surge === 'warning') {
    state.surge.phase = 'warning';
    state.surge.minutesLeft = 45;
  } else {
    state.surge.phase = 'calm';
    state.surge.minutesLeft = 210;
  }

  // City area flag
  const isCity = spec.stop === 'city' || Boolean(spec.city);
  state.world.isCityArea = isCity;
  buildAreaPois(state, { isCityArea: isCity });

  // Inject specific stop at slot 0 if requested
  const targetStop = spec.stop && spec.stop !== 'city'
    ? buildStopObject(spec, zoneId, state.clock.totalMinutes)
    : null;
  if (targetStop) {
    if (spec.hostile && targetStop.factionId) {
      adjustHostility(state, targetStop.factionId, HOSTILITY_THRESHOLD + 5, 'dev preview');
      targetStop.hostile = true;
    }
    state.world.pois = [targetStop, ...state.world.pois.filter((p) => p.id !== targetStop.id)].slice(0, isCity ? 5 : 4);
  }

  // Mode injection
  const mode = spec.mode || (targetStop ? 'stop' : 'cruise');
  if (mode === 'stop') {
    if (!state.world.pois.length) buildAreaPois(state);
    pullOver(state, 0);
  } else if (mode === 'raid') {
    const raidStop = targetStop || state.world.pois.find((p) => p.defenders?.length) || {
      ...STOPS.ice_runner_outpost,
      defenders: STOPS.ice_runner_outpost.defenders.map((d) => ({ ...d })),
    };
    startRaid(state, raidStop, true);
  } else if (mode === 'encounter') {
    const enc = ENCOUNTERS.find((e) => e.id === spec.encounter)
      || ENCOUNTERS.find((e) => e.zone === zoneId)
      || ENCOUNTERS[0];
    if (enc) {
      state.world.activeEncounter = { ...enc, resolution: null };
      state.mode = 'encounter';
    }
  } else if (mode === 'capture') {
    state.mode = 'capture';
    state.capture = {
      type: 'raider_camp',
      reason: 'Preview capture modal.',
      workMinutes: 90,
    };
  } else if (mode === 'checkpoint') {
    state.mode = 'checkpoint';
    state.world.checkpointCleared = false;
    state.world.checkpointTab = 'market';
    state.reputation.checkpoint_union = CHECKPOINT.repPassThreshold;
  } else if (mode === 'ending') {
    const bg = BACKGROUNDS[state.backgroundId] || BACKGROUNDS.delivery_rider;
    state.mode = 'ending';
    state.campaignEnded = true;
    state.ending = {
      title: 'The Last Mile Cleared',
      epilogue: 'Preview campaign finale epilogue.',
      rank: 'ROAD VETERAN',
      backgroundName: bg.name,
      vehicleName: veh.name,
      encounters: 4,
      raidsWon: 2,
    };
  } else {
    state.mode = 'cruise';
  }

  return {
    state,
    uiOverrides: {
      menuOpen: false,
      activeModal: ['gear', 'rig', 'save'].includes(spec.modal) ? spec.modal : null,
      devTab: spec.assetSheet ? 'assets' : 'scene',
      devOpen: Boolean(spec.assetSheet || spec.openDrawer),
    },
  };
}
