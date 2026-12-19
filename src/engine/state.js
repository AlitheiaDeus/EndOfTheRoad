/**
 * Run state creation, validation, JSON import/export, clock formatting, and terse logging.
 */
import { CONFIG } from '../config.js';
import { BACKGROUNDS } from '../data/backgrounds.js';
import { FACTIONS, createInitialHostility, getFactionStanding } from '../data/factions.js';
import { RARE_ROUTE_POOL, ROUTE_POOL } from '../data/routes.js';
import { VEHICLES } from '../data/vehicles.js';
import { ZONES, ZONE_ORDER } from '../data/zones.js';
import { ARMORED_CONVOY_TEMPLATE, CITY_FACILITY_TEMPLATES, STOPS, TRAVELLER_CAMP_TEMPLATES } from '../data/stops.js';
import { ITEMS } from '../data/items.js';
import { nextFloat, pick, shuffle } from './rng.js';
import { addItem } from './cargo.js';

export function formatClock(totalMinutes) {
  const mins = Math.max(0, Math.floor(Number(totalMinutes) || 0));
  const day = Math.floor(mins / 1440) + 1;
  const dayMin = mins % 1440;
  const hour = Math.floor(dayMin / 60);
  const minute = dayMin % 60;
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return {
    day,
    hour,
    minute,
    hhmm: `${hh}:${mm}`,
    label: `Day ${day} · ${hh}:${mm}`,
  };
}

export function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/**
 * Adds a terse field log entry (<=12 words recommended) stamped with HH:MM.
 */
export function addLog(state, category, text) {
  const clock = formatClock(state.clock.totalMinutes);
  const clean = String(text || '').trim();
  if (!clean) return;
  state.log.unshift({
    id: state.nextUid++,
    hhmm: clock.hhmm,
    day: clock.day,
    category: category || 'travel',
    text: clean,
  });
  if (state.log.length > CONFIG.MAX_LOG_ENTRIES) {
    state.log.length = CONFIG.MAX_LOG_ENTRIES;
  }
}

export function rollAreaRoutes(state) {
  const pool = shuffle(state, ROUTE_POOL);
  const picked = [];
  if (state.world.landmarkClue && state.world.landmarkClue.zone === state.world.zoneId) {
    picked.push('landmark');
  }
  // Rare chance to roll a City Approach route
  if (!state.world.isCityArea && nextFloat(state) < 0.22 && RARE_ROUTE_POOL.length > 0) {
    picked.push(pick(state, RARE_ROUTE_POOL));
  }
  for (const r of pool) {
    if (picked.length >= 3) break;
    if (!picked.includes(r)) picked.push(r);
  }
  state.world.rolledRoutes = picked;
  return picked;
}

function hydrateStopInstance(state, template, overrides = {}) {
  const exposure = template.exposure || (template.isDedicatedShelter ? 'protected' : 'exposed');
  const factionId = overrides.factionId !== undefined ? overrides.factionId : (template.factionId || null);
  const standing = getFactionStanding(state, factionId);
  const visualKey = Array.isArray(template.visuals) && template.visuals.length > 0
    ? pick(state, template.visuals)
    : template.id;
  const isEphemeral = Boolean(overrides.ephemeral ?? template.ephemeral);
  const survivesSurge = Boolean(overrides.survivesSurge ?? template.survivesSurge ?? (exposure !== 'exposed'));
  const expiresAtMinutes = isEphemeral
    ? (overrides.expiresAtMinutes ?? (state.clock.totalMinutes + 150))
    : null;

  return {
    id: overrides.id || template.id,
    zone: overrides.zone || template.zone || state.world.zoneId,
    title: overrides.title || template.title,
    sceneType: template.sceneType,
    icon: template.icon,
    risk: template.risk,
    exposure,
    space: template.space || 'comfortable',
    hasGarage: Boolean(template.hasGarage),
    isDedicatedShelter: exposure !== 'exposed',
    order: template.order || (factionId ? 'civilized' : 'abandoned'),
    factionId,
    hostile: Boolean(factionId && standing.isHostile),
    ephemeral: isEphemeral,
    survivesSurge,
    expiresAtMinutes,
    visualKey,
    visuals: Array.isArray(template.visuals) ? [...template.visuals] : [visualKey],
    tell: overrides.tell || template.tell,
    actions: [...template.actions],
    traderBias: [...(template.traderBias || [])],
    traderStock: [...(template.traderStock || [])],
    lootPool: [...(template.lootPool || [])],
    defenders: (template.defenders || []).map((d) => ({ ...d })),
    captureType: template.captureType,
    clueChance: template.clueChance ?? 0.3,
    scavenged: false,
    raided: false,
    rested: false,
    jobCompleted: false,
    isLandmark: Boolean(overrides.isLandmark),
    isCityFacility: Boolean(overrides.isCityFacility),
  };
}

export function buildAreaPois(state, options = {}) {
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const allTemplates = zone.stops.map((id) => STOPS[id]).filter(Boolean);
  let pool = shuffle(state, allTemplates);
  const pois = [];

  if (options.isCityArea || state.world.isCityArea) {
    state.world.isCityArea = true;
    const cityFactionId = zone.cityProfile?.factionId || 'checkpoint_union';
    for (const fac of CITY_FACILITY_TEMPLATES) {
      pois.push(hydrateStopInstance(state, fac, {
        zone: zone.id,
        factionId: cityFactionId,
        isCityFacility: true,
        title: `${zone.cityProfile?.name || 'City'} · ${fac.title}`,
      }));
    }
    const extras = pool.slice(0, 2).map((t) => hydrateStopInstance(state, t));
    pois.push(...extras);
    state.world.pois = pois;
    rollAreaRoutes(state);
    return;
  }

  // Guarantee at least one shelterable (covered/protected) stop on surge warning
  if (state.surge?.phase === 'warning' || options.ensureShelter) {
    const shelter = pool.find((t) => (t.exposure || (t.isDedicatedShelter ? 'protected' : 'exposed')) !== 'exposed');
    if (shelter) {
      pool = [shelter, ...pool.filter((t) => t.id !== shelter.id)];
    }
  } else if (options.scavengeBias) {
    const scav = pool.filter((t) => (t.exposure || 'exposed') === 'exposed');
    const rest = pool.filter((t) => (t.exposure || 'exposed') !== 'exposed');
    pool = [...scav, ...rest];
  }

  const count = pool.length >= 3 ? 3 : pool.length;
  for (let i = 0; i < count; i++) {
    const template = pool[i];
    if (!template) continue;
    pois.push(hydrateStopInstance(state, template));
  }

  // Occasionally roll an ephemeral Traveller's Camp (or rare Armored Convoy) in calm weather
  if (state.surge?.phase !== 'warning' && nextFloat(state) < 0.4) {
    const useArmored = nextFloat(state) < 0.2;
    const campTemplate = useArmored
      ? ARMORED_CONVOY_TEMPLATE
      : (TRAVELLER_CAMP_TEMPLATES[zone.id] || TRAVELLER_CAMP_TEMPLATES.permafrost);
    if (campTemplate) {
      pois.push(hydrateStopInstance(state, campTemplate, { zone: zone.id }));
    }
  }

  state.world.pois = pois;
  rollAreaRoutes(state);
}

export function createInitialState(seed = 1337, backgroundId = 'delivery_rider', endlessMode = false) {
  const bg = BACKGROUNDS[backgroundId] || BACKGROUNDS.delivery_rider;
  const veh = VEHICLES[bg.startingVehicle] || VEHICLES.sunburst_moped;
  const state = {
    version: CONFIG.SAVE_VERSION,
    rngState: (Number(seed) || 1337) >>> 0,
    nextUid: 10,
    backgroundId: bg.id,
    evolved: bg.tier === 'evolved',
    encountersResolved: 0,
    endlessMode: Boolean(endlessMode),
    campaignEnded: false,
    ending: null,
    gameOver: false,
    gameOverReason: '',
    mode: 'cruise', // 'cruise' | 'encounter' | 'stop' | 'checkpoint' | 'raid' | 'capture' | 'ending'
    clock: {
      totalMinutes: CONFIG.START_MINUTES,
    },
    world: {
      zoneIndex: 0,
      zoneId: ZONE_ORDER[0],
      area: 1,
      areasPerZone: CONFIG.AREAS_PER_ZONE,
      miles: 0,
      pois: [],
      rolledRoutes: [],
      currentStop: null,
      activeEncounter: null,
      seenEncounters: [],
      landmarkClue: null, // { id, name, zone, areasRemaining }
      isCityArea: false,
      travellerDay: 1,
    },
    surge: {
      phase: 'calm', // 'calm' | 'warning'
      minutesLeft: 210,
      count: 0,
      lastResult: null,
    },
    shelter: null,
    channels: {
      ch1: {
        current: 96,
        currentMax: 100,
        baseMax: CONFIG.CH1_BASE_MAX,
        stimMinutes: 0,
      },
      ch2: {
        pain: 0,
        temperature: 0,
        shock: 0,
        total: 0,
        criticalMinutes: 0,
      },
      ch3: [], // [{ uid, id, name, severity, minutesRemaining, treated, ch1CapPenalty, painLeak, requiredTreatment }]
      ch4: CONFIG.CH4_START,
      hygiene: CONFIG.HYGIENE_START,
    },
    vehicle: {
      id: veh.id,
      fuel: veh.maxFuel,
      broken: false,
      hindrances: [],
    },
    cargo: {
      pockets: {
        cols: 2,
        rows: 1,
        items: [],
      },
      goBag: {
        cols: CONFIG.GOBAG_COLS,
        rows: CONFIG.GOBAG_ROWS,
        items: [
          { uid: 1, id: 'field_bandage', x: 0, y: 0, w: 1, h: 1, rotated: false },
          { uid: 2, id: 'ration_pack', x: 1, y: 0, w: 2, h: 1, rotated: false },
          { uid: 3, id: 'hand_warmer', x: 3, y: 0, w: 1, h: 1, rotated: false },
          { uid: 4, id: 'clean_water', x: 0, y: 1, w: 2, h: 1, rotated: false },
          { uid: 5, id: 'antiseptic_vial', x: 2, y: 1, w: 1, h: 1, rotated: false },
        ],
      },
      trunk: {
        cols: veh.trunkCols || 5,
        rows: veh.trunkRows || 2,
        items: [
          { uid: 6, id: 'fuel_can', x: 0, y: 0, w: 2, h: 2, rotated: false },
          { uid: 7, id: 'scrap_parts', x: 2, y: 0, w: 2, h: 2, rotated: false },
          { uid: 8, id: 'pry_bar', x: 4, y: 0, w: 1, h: 2, rotated: false },
        ],
      },
    },
    equip: {
      backpack: 'pack_gobag',
    },
    reputation: {
      ice_runners: 0,
      canopy_folk: 0,
      frontier_folk: 0,
      checkpoint_union: 0,
    },
    hostility: createInitialHostility(),
    allies: [], // [{ name, hp, maxHp, atk }]
    raid: null,
    capture: null,
    lootBox: null,
    stats: {
      stopsVisited: 0,
      raidsWon: 0,
      landmarksFound: 0,
      oopsies: 0,
    },
    log: [],
  };

  buildAreaPois(state);
  addLog(state, 'travel', `${bg.name} hits the road in a ${veh.name}.`);
  return state;
}

function isValidItemList(grid) {
  return Boolean(grid && Array.isArray(grid.items) && grid.items.every((entry) => entry && typeof entry.id === 'string' && Boolean(ITEMS[entry.id])));
}

export function validateAndMigrateState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.version !== CONFIG.SAVE_VERSION) return null;
  if (!raw.clock || !Number.isFinite(raw.clock.totalMinutes)) return null;
  if (!raw.world || !ZONES[raw.world.zoneId]) return null;
  if (!raw.vehicle || !VEHICLES[raw.vehicle.id]) return null;
  if (!raw.channels || !raw.channels.ch1 || !raw.channels.ch2 || !Array.isArray(raw.channels.ch3)) {
    return null;
  }
  if (!raw.cargo || !isValidItemList(raw.cargo.goBag) || !isValidItemList(raw.cargo.trunk)) {
    return null;
  }
  if (!raw.equip || typeof raw.equip !== 'object') return null;

  const clone = JSON.parse(JSON.stringify(raw));
  clone.channels.ch1.current = clamp(clone.channels.ch1.current, 0, CONFIG.CH1_BASE_MAX);
  clone.channels.ch1.currentMax = clamp(clone.channels.ch1.currentMax, 20, CONFIG.CH1_BASE_MAX);
  clone.channels.ch2.total = clamp(clone.channels.ch2.total, 0, 100);
  clone.channels.ch4 = clamp(clone.channels.ch4, 0, 100);
  clone.channels.hygiene = clamp(clone.channels.hygiene, 0, 100);
  if (!Array.isArray(clone.log)) clone.log = [];
  if (!Array.isArray(clone.allies)) clone.allies = [];
  if (!clone.reputation) {
    clone.reputation = { ice_runners: 0, canopy_folk: 0, frontier_folk: 0, checkpoint_union: 0 };
  }
  if (!clone.hostility || typeof clone.hostility !== 'object') {
    clone.hostility = createInitialHostility();
  } else {
    for (const fid of Object.keys(FACTIONS)) {
      if (!Number.isFinite(clone.hostility[fid])) clone.hostility[fid] = 0;
    }
  }
  if (!Array.isArray(clone.vehicle.hindrances)) clone.vehicle.hindrances = [];
  if (clone.world.isCityArea === undefined) clone.world.isCityArea = false;
  if (!Number.isFinite(clone.world.travellerDay)) clone.world.travellerDay = 1;
  if (!Array.isArray(clone.world.pois) || clone.world.pois.length === 0) {
    buildAreaPois(clone);
  }
  if (!Array.isArray(clone.world.rolledRoutes) || clone.world.rolledRoutes.length === 0) {
    rollAreaRoutes(clone);
  }
  if (!clone.surge || typeof clone.surge !== 'object') {
    clone.surge = { phase: 'calm', minutesLeft: 210, count: 0, lastResult: null };
  }
  if (clone.shelter === undefined) clone.shelter = null;
  if (!clone.cargo.pockets || !Array.isArray(clone.cargo.pockets.items)) {
    clone.cargo.pockets = { cols: clone.equip?.tool ? 1 : 2, rows: 1, items: [] };
  } else {
    clone.cargo.pockets.cols = clone.equip?.tool ? 1 : 2;
    clone.cargo.pockets.rows = 1;
  }
  if (!clone.backgroundId || !BACKGROUNDS[clone.backgroundId]) clone.backgroundId = 'delivery_rider';
  if (clone.evolved === undefined) clone.evolved = BACKGROUNDS[clone.backgroundId]?.tier === 'evolved';
  if (!Number.isFinite(clone.encountersResolved)) clone.encountersResolved = 0;
  if (clone.endlessMode === undefined) clone.endlessMode = false;
  if (clone.campaignEnded === undefined) clone.campaignEnded = false;
  if (clone.ending === undefined) clone.ending = null;
  if (!Array.isArray(clone.world.seenEncounters)) clone.world.seenEncounters = [];
  if (clone.world.activeEncounter === undefined) clone.world.activeEncounter = null;
  if (clone.lootBox === undefined) clone.lootBox = null;
  if (clone.vehicle.broken === undefined) clone.vehicle.broken = Boolean(clone.vehicle.hull !== undefined && clone.vehicle.hull <= 0);
  delete clone.vehicle.hull;
  if (clone.equip.weapon && ITEMS[clone.equip.weapon]?.slot === 'melee' && !clone.equip.melee) {
    clone.equip.melee = clone.equip.weapon;
    clone.equip.weapon = null;
  }
  if (!clone.equip.backpack) {
    clone.cargo.goBag.cols = 0;
    clone.cargo.goBag.rows = 0;
  } else if (clone.equip.backpack === 'pack_gobag' && clone.cargo.goBag.rows > CONFIG.GOBAG_ROWS) {
    clone.cargo.goBag.rows = CONFIG.GOBAG_ROWS;
    const kept = [];
    for (const entry of clone.cargo.goBag.items) {
      if (entry.y + entry.h <= clone.cargo.goBag.rows && entry.x + entry.w <= clone.cargo.goBag.cols) {
        kept.push(entry);
      } else {
        addItem(clone, entry.id, 'trunk');
      }
    }
    clone.cargo.goBag.items = kept;
  }
  return clone;
}

export function exportSaveString(state) {
  return JSON.stringify(state);
}

export function importSaveString(str) {
  try {
    const parsed = JSON.parse(String(str || ''));
    return validateAndMigrateState(parsed);
  } catch {
    return null;
  }
}
