/**
 * Run state creation, validation, JSON import/export, clock formatting, and terse logging.
 */
import { CONFIG } from '../config.js';
import { VEHICLES } from '../data/vehicles.js';
import { ZONES, ZONE_ORDER } from '../data/zones.js';
import { STOPS } from '../data/stops.js';
import { ITEMS } from '../data/items.js';
import { pick, shuffle } from './rng.js';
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

export function buildAreaPois(state) {
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const pool = shuffle(state, zone.stops);
  const count = pool.length >= 3 ? 3 : pool.length;
  const pois = [];
  for (let i = 0; i < count; i++) {
    const template = STOPS[pool[i]];
    if (!template) continue;
    pois.push({
      id: template.id,
      zone: template.zone,
      title: template.title,
      sceneType: template.sceneType,
      icon: template.icon,
      risk: template.risk,
      tell: template.tell,
      actions: [...template.actions],
      traderBias: [...template.traderBias],
      traderStock: [...template.traderStock],
      lootPool: [...template.lootPool],
      defenders: template.defenders.map((d) => ({ ...d })),
      captureType: template.captureType,
      clueChance: template.clueChance,
      hasAllyHire: template.hasAllyHire,
      scavenged: false,
      raided: false,
      rested: false,
      allyHired: false,
      isLandmark: false,
    });
  }
  state.world.pois = pois;
}

export function createInitialState(seed = 1337) {
  const moped = VEHICLES.delivery_moped;
  const state = {
    version: CONFIG.SAVE_VERSION,
    rngState: (Number(seed) || 1337) >>> 0,
    nextUid: 1,
    gameOver: false,
    gameOverReason: '',
    mode: 'cruise', // 'cruise' | 'stop' | 'checkpoint' | 'raid' | 'capture'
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
      currentStop: null,
      landmarkClue: null, // { id, name, zone, areasRemaining }
      checkpointCleared: false,
      checkpointTab: 'market',
    },
    channels: {
      ch1: {
        current: 92,
        currentMax: 100,
        baseMax: CONFIG.CH1_BASE_MAX,
        stimMinutes: 0,
      },
      ch2: {
        pain: 0,
        temperature: 4,
        shock: 0,
        total: 4,
        criticalMinutes: 0,
      },
      ch3: [], // [{ uid, id, name, severity, minutesRemaining, treated, ch1CapPenalty, painLeak, requiredTreatment }]
      ch4: CONFIG.CH4_START,
      hygiene: CONFIG.HYGIENE_START,
    },
    vehicle: {
      id: moped.id,
      fuel: 85,
      hull: 95,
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
        cols: moped.trunkCols || 5,
        rows: moped.trunkRows || 2,
        items: [
          { uid: 6, id: 'fuel_can', x: 0, y: 0, w: 2, h: 2, rotated: false },
          { uid: 7, id: 'scrap_parts', x: 2, y: 0, w: 2, h: 2, rotated: false },
          { uid: 8, id: 'soap_bar', x: 4, y: 0, w: 1, h: 1, rotated: false },
        ],
      },
    },
    equip: {
      outfit: 'outfit_scavenger',
      weapon: null,
      melee: 'fire_axe',
      backpack: 'pack_gobag',
      mask: null,
      tool: null,
    },
    reputation: {
      ice_runners: 0,
      canopy_folk: 0,
      frontier_folk: 0,
      checkpoint_union: 0,
    },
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
  addLog(state, 'travel', 'Engines warm. Permafrost road stretches north.');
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
  if (!Array.isArray(clone.world.pois) || clone.world.pois.length === 0) {
    buildAreaPois(clone);
  }
  if (!clone.cargo.pockets || !Array.isArray(clone.cargo.pockets.items)) {
    clone.cargo.pockets = { cols: clone.equip?.tool ? 1 : 2, rows: 1, items: [] };
  } else {
    clone.cargo.pockets.cols = clone.equip?.tool ? 1 : 2;
    clone.cargo.pockets.rows = 1;
  }
  if (clone.lootBox === undefined) clone.lootBox = null;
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
