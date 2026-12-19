/**
 * Rebuilt 2D Grid Inventory, Pockets, Openable/Foldable Containers, Equipment, Loot Boxes,
 * Item Usage, Vehicle Loss-Forward, and Weighted Barter.
 * Zero DOM dependencies.
 */
import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { VEHICLES } from '../data/vehicles.js';
import { FACTIONS } from '../data/factions.js';
import { ZONES } from '../data/zones.js';
import {
  applyTimeTick,
  getEffectiveCh1Max,
  relieveCh2,
  spendCh1,
  treatCondition,
} from './channels.js';
import { addLog, clamp } from './state.js';

export function getItemSize(itemId, folded = false) {
  const it = ITEMS[itemId];
  if (!it) return { w: 1, h: 1 };
  if (folded && it.foldable) {
    return { w: it.foldedW || 1, h: it.foldedH || 1 };
  }
  return { w: it.w || 1, h: it.h || 1 };
}

export function getPocketCols(state) {
  return state.equip?.tool ? 1 : 2;
}

export function resolveGrid(state, containerRef) {
  if (!state || !containerRef) return null;
  if (containerRef === 'pockets') {
    if (!state.cargo.pockets) state.cargo.pockets = { cols: getPocketCols(state), rows: 1, items: [] };
    state.cargo.pockets.cols = getPocketCols(state);
    state.cargo.pockets.rows = 1;
    return { grid: state.cargo.pockets, cols: state.cargo.pockets.cols, rows: 1, ref: 'pockets' };
  }
  if (containerRef === 'goBag') {
    const bp = state.equip?.backpack ? ITEMS[state.equip.backpack] : null;
    const cols = bp?.container?.cols ?? (state.equip?.backpack ? (CONFIG.GOBAG_COLS || 4) : 0);
    const rows = bp?.container?.rows ?? (state.equip?.backpack ? (CONFIG.GOBAG_ROWS || 2) : 0);
    state.cargo.goBag.cols = cols;
    state.cargo.goBag.rows = rows;
    return { grid: state.cargo.goBag, cols, rows, ref: 'goBag' };
  }
  if (containerRef === 'trunk') {
    const veh = VEHICLES[state.vehicle?.id] || VEHICLES.on_foot;
    const cols = veh.trunkCols ?? state.cargo.trunk?.cols ?? 0;
    const rows = veh.trunkRows ?? state.cargo.trunk?.rows ?? 0;
    state.cargo.trunk.cols = cols;
    state.cargo.trunk.rows = rows;
    return { grid: state.cargo.trunk, cols, rows, ref: 'trunk' };
  }
  if (containerRef === 'loot') {
    if (!state.lootBox) return null;
    return { grid: state.lootBox, cols: state.lootBox.cols || 4, rows: state.lootBox.rows || 3, ref: 'loot' };
  }
  if (typeof containerRef === 'string' && containerRef.startsWith('bag:')) {
    const parts = containerRef.split(':');
    const index = Number(parts.pop());
    const parentRef = parts.slice(1).join(':');
    const parent = resolveGrid(state, parentRef);
    const entry = parent?.grid?.items?.[index];
    const it = entry ? ITEMS[entry.id] : null;
    if (!entry || !it?.container || entry.folded) return null;
    if (!entry.contents) {
      entry.contents = { cols: it.container.cols, rows: it.container.rows, items: [] };
    }
    return {
      grid: entry.contents,
      cols: entry.contents.cols,
      rows: entry.contents.rows,
      ref: containerRef,
      ownerEntry: entry,
      parentRef,
    };
  }
  return null;
}

export function getGridDims(state, containerRef) {
  const res = resolveGrid(state, containerRef);
  return res ? { cols: res.cols, rows: res.rows } : { cols: 0, rows: 0 };
}

export function getGoBagCapacity(state) {
  const { cols, rows } = getGridDims(state, 'goBag');
  return cols * rows;
}

export function getTrunkCapacity(state) {
  const { cols, rows } = getGridDims(state, 'trunk');
  return cols * rows;
}

export function canPlaceInGrid(items, cols, rows, x, y, w, h, ignoreUid = null) {
  if (cols <= 0 || rows <= 0) return false;
  if (x < 0 || y < 0 || x + w > cols || y + h > rows) return false;
  for (const it of items) {
    if (ignoreUid != null && it.uid === ignoreUid) continue;
    if (x < it.x + it.w && x + w > it.x && y < it.y + it.h && y + h > it.y) {
      return false;
    }
  }
  return true;
}

export function findFirstFit(items, cols, rows, w, h, allowRotate = true, ignoreUid = null) {
  for (let y = 0; y <= rows - h; y++) {
    for (let x = 0; x <= cols - w; x++) {
      if (canPlaceInGrid(items, cols, rows, x, y, w, h, ignoreUid)) {
        return { x, y, w, h, rotated: false };
      }
    }
  }
  if (allowRotate && w !== h) {
    for (let y = 0; y <= rows - w; y++) {
      for (let x = 0; x <= cols - h; x++) {
        if (canPlaceInGrid(items, cols, rows, x, y, h, w, ignoreUid)) {
          return { x, y, w: h, h: w, rotated: true };
        }
      }
    }
  }
  return null;
}

function makeEntry(state, itemId, fit, extra = null) {
  const it = ITEMS[itemId];
  const folded = Boolean(extra?.folded);
  const entry = {
    uid: state.nextUid++,
    id: itemId,
    x: fit.x,
    y: fit.y,
    w: fit.w,
    h: fit.h,
    rotated: Boolean(fit.rotated),
    folded,
  };
  if (it?.container) {
    entry.contents = extra?.contents
      ? { cols: it.container.cols, rows: it.container.rows, items: extra.contents.items || [] }
      : { cols: it.container.cols, rows: it.container.rows, items: [] };
  }
  return entry;
}

export function tryAddToContainer(state, containerRef, itemId, extra = null) {
  const it = ITEMS[itemId];
  if (!it) return false;
  const resolved = resolveGrid(state, containerRef);
  if (!resolved || resolved.cols <= 0 || resolved.rows <= 0) return false;

  const folded = Boolean(extra?.folded && it.foldable && !(extra?.contents?.items?.length > 0));
  const size = getItemSize(itemId, folded);
  let fit = findFirstFit(resolved.grid.items, resolved.cols, resolved.rows, size.w, size.h);
  let finalFolded = folded;

  if (!fit && it.foldable && !folded && !(extra?.contents?.items?.length > 0)) {
    const fSize = getItemSize(itemId, true);
    fit = findFirstFit(resolved.grid.items, resolved.cols, resolved.rows, fSize.w, fSize.h);
    if (fit) finalFolded = true;
  }
  if (!fit) return false;

  resolved.grid.items.push(makeEntry(state, itemId, fit, { ...extra, folded: finalFolded }));
  return true;
}

export function addItem(state, itemId, target = 'auto', extra = null) {
  if (!ITEMS[itemId]) return { ok: false, reason: 'Unknown item.' };
  if (target !== 'auto') {
    if (tryAddToContainer(state, target, itemId, extra)) return { ok: true, container: target };
    return { ok: false, reason: `No space in ${target}.` };
  }
  if (tryAddToContainer(state, 'pockets', itemId, extra)) return { ok: true, container: 'pockets' };
  if (tryAddToContainer(state, 'goBag', itemId, extra)) return { ok: true, container: 'goBag' };
  if (tryAddToContainer(state, 'trunk', itemId, extra)) return { ok: true, container: 'trunk' };
  return { ok: false, reason: 'No grid space in Pockets, Go-Bag, or Trunk.' };
}

export function removeItem(state, containerRef, index) {
  const resolved = resolveGrid(state, containerRef);
  if (!resolved || index < 0 || index >= resolved.grid.items.length) return null;
  const [removed] = resolved.grid.items.splice(index, 1);
  return removed.id;
}

export function dropItem(state, containerRef, index) {
  const id = removeItem(state, containerRef, index);
  if (!id) return { ok: false, reason: 'Missing item.' };
  addLog(state, 'travel', `Dropped ${ITEMS[id]?.name || id}.`);
  return { ok: true, id };
}

export function rotateItem(state, containerRef, index) {
  const resolved = resolveGrid(state, containerRef);
  const item = resolved?.grid?.items?.[index];
  if (!item) return { ok: false, reason: 'Missing item.' };
  if (item.w === item.h) return { ok: true };
  if (!canPlaceInGrid(resolved.grid.items, resolved.cols, resolved.rows, item.x, item.y, item.h, item.w, item.uid)) {
    return { ok: false, reason: 'Not enough room to rotate here.' };
  }
  const tmp = item.w;
  item.w = item.h;
  item.h = tmp;
  item.rotated = !item.rotated;
  return { ok: true };
}

function isInvalidNesting(entry, toResolved) {
  if (!entry || !toResolved) return false;
  if (toResolved.ownerEntry && toResolved.ownerEntry.uid === entry.uid) return true;
  if (toResolved.ref === 'goBag' && ITEMS[entry.id]?.slot === 'backpack') {
    // Prevent stuffing a backpack inside an active backpack only if it's the same item;
    // unequipping already blocks goBag, and putting a spare folded bag in goBag is allowed if different.
    return false;
  }
  return false;
}

export function moveItem(state, fromRef, index, toRef) {
  if (fromRef === toRef) return { ok: false, reason: 'Same container.' };
  const fromRes = resolveGrid(state, fromRef);
  const toRes = resolveGrid(state, toRef);
  const entry = fromRes?.grid?.items?.[index];
  if (!entry || !toRes) return { ok: false, reason: 'Missing container or item.' };
  if (isInvalidNesting(entry, toRes)) return { ok: false, reason: 'Cannot store a container inside itself.' };

  if (!tryAddToContainer(state, toRef, entry.id, { folded: entry.folded, contents: entry.contents })) {
    return { ok: false, reason: 'Destination grid has no space.' };
  }
  fromRes.grid.items.splice(index, 1);
  return { ok: true };
}

export function placeItemAt(state, fromRef, index, toRef, x, y, w = null, h = null) {
  const fromRes = resolveGrid(state, fromRef);
  const toRes = resolveGrid(state, toRef);
  const entry = fromRes?.grid?.items?.[index];
  if (!entry || !toRes) return { ok: false, reason: 'Invalid container or item.' };
  if (isInvalidNesting(entry, toRes)) return { ok: false, reason: 'Cannot store a container inside itself.' };

  const targetW = w ?? entry.w;
  const targetH = h ?? entry.h;
  const ignoreUid = fromRef === toRef ? entry.uid : null;

  if (!canPlaceInGrid(toRes.grid.items, toRes.cols, toRes.rows, x, y, targetW, targetH, ignoreUid)) {
    return { ok: false, reason: 'Does not fit there.' };
  }

  const baseSize = getItemSize(entry.id, entry.folded);
  const rotated = targetW !== baseSize.w || targetH !== baseSize.h;

  if (fromRef === toRef) {
    entry.x = x;
    entry.y = y;
    entry.w = targetW;
    entry.h = targetH;
    entry.rotated = rotated;
    return { ok: true };
  }

  fromRes.grid.items.splice(index, 1);
  const moved = {
    ...entry,
    x,
    y,
    w: targetW,
    h: targetH,
    rotated,
  };
  toRes.grid.items.push(moved);
  return { ok: true };
}

export function toggleFoldItem(state, containerRef, index) {
  const resolved = resolveGrid(state, containerRef);
  const entry = resolved?.grid?.items?.[index];
  const it = entry ? ITEMS[entry.id] : null;
  if (!entry || !it) return { ok: false, reason: 'Missing item.' };
  if (!it.foldable) return { ok: false, reason: 'This item cannot be folded.' };

  if (!entry.folded) {
    if (entry.contents?.items?.length > 0) {
      return { ok: false, reason: 'Empty the container before folding it.' };
    }
    const fSize = getItemSize(entry.id, true);
    entry.w = fSize.w;
    entry.h = fSize.h;
    entry.rotated = false;
    entry.folded = true;
    return { ok: true, folded: true };
  }

  const uSize = getItemSize(entry.id, false);
  let fit = null;
  if (canPlaceInGrid(resolved.grid.items, resolved.cols, resolved.rows, entry.x, entry.y, uSize.w, uSize.h, entry.uid)) {
    fit = { x: entry.x, y: entry.y, w: uSize.w, h: uSize.h, rotated: false };
  } else {
    fit = findFirstFit(resolved.grid.items, resolved.cols, resolved.rows, uSize.w, uSize.h, true, entry.uid);
  }
  if (!fit) return { ok: false, reason: 'Not enough room to unfold here.' };

  entry.x = fit.x;
  entry.y = fit.y;
  entry.w = fit.w;
  entry.h = fit.h;
  entry.rotated = fit.rotated;
  entry.folded = false;
  if (it.container && !entry.contents) {
    entry.contents = { cols: it.container.cols, rows: it.container.rows, items: [] };
  }
  return { ok: true, folded: false };
}

export function equipItem(state, containerRef, index) {
  const resolved = resolveGrid(state, containerRef);
  const entry = resolved?.grid?.items?.[index];
  const item = entry ? ITEMS[entry.id] : null;
  if (!item || !item.slot) return { ok: false, reason: 'Item cannot be equipped.' };

  // Hip accessory converts 1 pocket slot (2x1 -> 1x1)
  if (item.slot === 'tool' && !state.equip.tool) {
    const pockets = resolveGrid(state, 'pockets').grid;
    const displaced = pockets.items.filter((p) => p.x >= 1 && p.uid !== entry.uid);
    for (const d of displaced) {
      const idx = pockets.items.indexOf(d);
      pockets.items.splice(idx, 1);
      if (canPlaceInGrid(pockets.items, 1, 1, 0, 0, d.w, d.h)) {
        d.x = 0;
        d.y = 0;
        pockets.items.push(d);
      } else if (!tryAddToContainer(state, 'goBag', d.id, { folded: d.folded, contents: d.contents })
        && !tryAddToContainer(state, 'trunk', d.id, { folded: d.folded, contents: d.contents })) {
        pockets.items.push(d);
        return { ok: false, reason: 'Clear the 2nd pocket slot before equipping a hip accessory.' };
      }
    }
  }

  const prevId = state.equip[item.slot];
  if (item.slot === 'backpack') {
    if (prevId && state.cargo.goBag.items.length > 0 && getTrunkCapacity(state) <= 0) {
      return { ok: false, reason: 'No trunk room to swap a non-empty backpack.' };
    }
    const newItems = entry.contents?.items ? [...entry.contents.items] : [];
    const prevItems = [...state.cargo.goBag.items];
    resolved.grid.items.splice(index, 1);

    if (prevId) {
      const prevExtra = prevItems.length > 0
        ? { folded: false, contents: { cols: state.cargo.goBag.cols, rows: state.cargo.goBag.rows, items: prevItems } }
        : { folded: false };
      const added = addItem(state, prevId, containerRef === 'goBag' ? 'trunk' : containerRef, prevExtra);
      if (!added.ok && !tryAddToContainer(state, 'trunk', prevId, prevExtra)) {
        // Rollback
        resolved.grid.items.splice(index, 0, entry);
        return { ok: false, reason: 'No room to store previous backpack.' };
      }
    }

    state.equip.backpack = entry.id;
    state.cargo.goBag.cols = item.container?.cols || CONFIG.GOBAG_COLS || 4;
    state.cargo.goBag.rows = item.container?.rows || CONFIG.GOBAG_ROWS || 2;
    state.cargo.goBag.items = newItems;
    addLog(state, 'travel', `Equipped ${item.name}.`);
    return { ok: true };
  }

  resolved.grid.items.splice(index, 1);
  if (prevId) {
    const added = addItem(state, prevId, containerRef);
    if (!added.ok) addItem(state, prevId, 'auto');
  }
  state.equip[item.slot] = entry.id;
  if (item.slot === 'tool') {
    state.cargo.pockets.cols = getPocketCols(state);
  }
  addLog(state, 'travel', `Equipped ${item.name}.`);
  return { ok: true };
}

export function unequipSlot(state, slot, targetRef = 'auto', x = null, y = null) {
  const itemId = state.equip[slot];
  if (!itemId) return { ok: false, reason: 'Slot empty.' };

  if (slot === 'backpack') {
    if (targetRef === 'goBag') {
      return { ok: false, reason: 'Cannot store your backpack inside itself.' };
    }
    const bpItems = [...state.cargo.goBag.items];
    const extra = bpItems.length > 0
      ? { folded: false, contents: { cols: state.cargo.goBag.cols, rows: state.cargo.goBag.rows, items: bpItems } }
      : { folded: false };

    let placed = false;
    if (targetRef !== 'auto' && x != null && y != null) {
      const toRes = resolveGrid(state, targetRef);
      const size = getItemSize(itemId, false);
      if (toRes && canPlaceInGrid(toRes.grid.items, toRes.cols, toRes.rows, x, y, size.w, size.h)) {
        toRes.grid.items.push(makeEntry(state, itemId, { x, y, w: size.w, h: size.h, rotated: false }, extra));
        placed = true;
      }
    }
    if (!placed) {
      const dest = targetRef !== 'auto' ? targetRef : 'trunk';
      const added = addItem(state, itemId, dest, extra);
      if (!added.ok) return { ok: false, reason: 'No room in Trunk to store backpack.' };
    }

    state.equip.backpack = null;
    state.cargo.goBag.cols = 0;
    state.cargo.goBag.rows = 0;
    state.cargo.goBag.items = [];
    return { ok: true };
  }

  if (targetRef !== 'auto' && x != null && y != null) {
    const toRes = resolveGrid(state, targetRef);
    const size = getItemSize(itemId, false);
    if (toRes && canPlaceInGrid(toRes.grid.items, toRes.cols, toRes.rows, x, y, size.w, size.h)) {
      toRes.grid.items.push(makeEntry(state, itemId, { x, y, w: size.w, h: size.h, rotated: false }));
      state.equip[slot] = null;
      if (slot === 'tool') state.cargo.pockets.cols = getPocketCols(state);
      return { ok: true };
    }
  }

  const added = addItem(state, itemId, targetRef);
  if (!added.ok) return added;
  state.equip[slot] = null;
  if (slot === 'tool') state.cargo.pockets.cols = getPocketCols(state);
  return { ok: true };
}

export function openLootBox(state, title, itemIds) {
  const box = { title: title || 'Storage Box', cols: 4, rows: 3, items: [] };
  for (const id of itemIds) {
    if (!ITEMS[id]) continue;
    const size = getItemSize(id, false);
    const fit = findFirstFit(box.items, box.cols, box.rows, size.w, size.h);
    if (fit) box.items.push(makeEntry(state, id, fit));
  }
  state.lootBox = box;
  return box;
}

export function closeLootBox(state) {
  if (state.lootBox && Array.isArray(state.lootBox.items) && state.lootBox.items.length > 0) {
    const remainingIds = state.lootBox.items.map((i) => i.id);
    if (state.mode === 'stop' && state.world?.currentStop) {
      state.world.currentStop.leftoverLoot = remainingIds;
    } else if (state.mode === 'cruise' && state.world) {
      state.world.areaSalvageLoot = remainingIds;
    }
  }
  state.lootBox = null;
  return { ok: true };
}

export function useItem(state, containerRef, index, targetUid = null) {
  const resolved = resolveGrid(state, containerRef);
  const grid = resolved?.grid;
  const itemId = grid?.items?.[index]?.id;
  const item = ITEMS[itemId];
  if (!item) return { ok: false, reason: 'Item not found.' };

  if (item.slot) return equipItem(state, containerRef, index);

  const ch1 = state.channels.ch1;
  const effMax = getEffectiveCh1Max(state);
  const vehDef = VEHICLES[state.vehicle.id];

  if (item.treats) {
    const target = targetUid
      ? state.channels.ch3.find((c) => c.uid === targetUid && !c.treated)
      : state.channels.ch3.find((c) => !c.treated && c.requiredTreatment === item.treats);
    if (!target) {
      return { ok: false, reason: `No untreated wound needing ${item.treats}.` };
    }
    const res = treatCondition(state, target.uid, itemId);
    if (!res.ok) return res;
    grid.items.splice(index, 1);
    return { ok: true, used: item.name };
  }

  switch (itemId) {
    case 'ration_pack':
    case 'jerky_pack':
    case 'canned_beans':
      ch1.current = clamp(ch1.current + 16, 0, effMax);
      state.channels.ch4 = clamp(state.channels.ch4 + 5, 0, 100);
      grid.items.splice(index, 1);
      addLog(state, 'travel', `Ate ${item.name}. Exertion steadied.`);
      return { ok: true };

    case 'hot_stew':
    case 'canned_soup':
      ch1.current = clamp(ch1.current + 20, 0, effMax);
      state.channels.ch4 = clamp(state.channels.ch4 + 10, 0, 100);
      relieveCh2(state, 'temperature', 22);
      grid.items.splice(index, 1);
      addLog(state, 'travel', `Ate ${item.name}. Core warmed up.`);
      return { ok: true };

    case 'thermos_flask':
      ch1.current = clamp(ch1.current + 18, 0, effMax);
      state.channels.ch4 = clamp(state.channels.ch4 + 12, 0, 100);
      relieveCh2(state, 'temperature', 25);
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Drank hot broth from steel thermos.');
      return { ok: true };

    case 'clean_water':
      ch1.current = clamp(ch1.current + 10, 0, effMax);
      relieveCh2(state, 'temperature', 18);
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Drank clean water.');
      return { ok: true };

    case 'cheap_booze':
      spendCh1(state, 6);
      state.channels.ch4 = clamp(state.channels.ch4 + 12, 0, 100);
      relieveCh2(state, 'pain', 15);
      relieveCh2(state, 'shock', 18);
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Downed grain spirit. Nerves steadied.');
      return { ok: true };

    case 'hand_warmer':
    case 'fire_starter':
    case 'pocket_lighter':
      relieveCh2(state, 'temperature', itemId === 'hand_warmer' ? 28 : 20);
      grid.items.splice(index, 1);
      addLog(state, 'travel', `Used ${item.name}. Warmth restored.`);
      return { ok: true };

    case 'steel_plate':
      if (state.vehicle.id === 'on_foot' || !state.vehicle.broken) {
        return { ok: false, reason: 'Rig is already operational.' };
      }
      state.vehicle.broken = false;
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Bolted steel plate onto rig — operational.');
      return { ok: true };

    case 'soap_bar':
      state.channels.hygiene = clamp(state.channels.hygiene + 35, 0, 100);
      state.channels.ch4 = clamp(state.channels.ch4 + 4, 0, 100);
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Scrubbed road grime off with soap.');
      return { ok: true };

    case 'painkillers':
      relieveCh2(state, 'pain', 30);
      relieveCh2(state, 'shock', 25);
      grid.items.splice(index, 1);
      addLog(state, 'trauma', 'Swallowed painkillers. Acute stress eased.');
      return { ok: true };

    case 'stim_ampoule':
      ch1.stimMinutes += 90;
      ch1.current = clamp(ch1.current + 12, 0, effMax);
      grid.items.splice(index, 1);
      addLog(state, 'trauma', 'Snapped stim ampoule. Drain buffered 90m.');
      return { ok: true };

    case 'fuel_can':
      if (vehDef.maxFuel <= 0) {
        return { ok: false, reason: 'Current rig has no fuel tank.' };
      }
      if (state.vehicle.fuel >= vehDef.maxFuel) {
        return { ok: false, reason: 'Tank is already full.' };
      }
      state.vehicle.fuel = clamp(state.vehicle.fuel + 45, 0, vehDef.maxFuel);
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Poured 45 fuel into tank.');
      return { ok: true };

    case 'scrap_parts':
      if (state.vehicle.id === 'on_foot' || !state.vehicle.broken) {
        return { ok: false, reason: 'Rig is already operational.' };
      }
      state.vehicle.broken = false;
      grid.items.splice(index, 1);
      addLog(state, 'travel', 'Patched rig back to running order.');
      return { ok: true };

    default:
      return { ok: false, reason: `${item.name} cannot be used directly here.` };
  }
}

export function destroyVehicle(state, reason = 'Vehicle wrecked beyond repair.') {
  const prevVeh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
  if (prevVeh.id === 'on_foot') return;

  const fallback = VEHICLES.on_foot;
  state.vehicle = {
    id: fallback.id,
    fuel: 0,
    broken: false,
    hindrances: [],
  };
  state.cargo.trunk = { cols: 0, rows: 0, items: [] };
  addLog(state, 'trauma', `${reason} Abandoned ${prevVeh.name}; continuing on foot.`);
}

export function pryJammedTrunk(state) {
  if (state.vehicle.id === 'on_foot') {
    return { ok: false, reason: 'No jammed trunk to pry.' };
  }
  spendCh1(state, 18);
  applyTimeTick(state, CONFIG.MINS_PER_PRY, { noCh1Recovery: true });
  let moved = 0;
  while (state.cargo.trunk.items.length > 0 && moved < 3) {
    const next = state.cargo.trunk.items[0];
    if (!tryAddToContainer(state, 'goBag', next.id, { folded: next.folded, contents: next.contents })) break;
    state.cargo.trunk.items.shift();
    moved++;
  }
  const msg = `Pried trunk open, salvaged ${moved} items before abandoning rig.`;
  addLog(state, 'travel', msg);
  destroyVehicle(state, msg);
  return { ok: true, moved };
}

export function repairHindrance(state, options = {}) {
  const hindrances = Array.isArray(state.vehicle?.hindrances) ? state.vehicle.hindrances : [];
  if (state.vehicle?.id === 'on_foot' || hindrances.length === 0) {
    return { ok: false, reason: 'No vehicle hindrances to clear.' };
  }
  if (!options.free) {
    // Consume 1 scrap_parts from pockets, goBag, or trunk
    let removed = false;
    for (const container of ['pockets', 'goBag', 'trunk']) {
      const grid = resolveGrid(state, container)?.grid;
      if (!grid?.items) continue;
      const idx = grid.items.findIndex((entry) => entry.id === 'scrap_parts');
      if (idx >= 0) {
        grid.items.splice(idx, 1);
        removed = true;
        break;
      }
    }
    if (!removed) {
      return { ok: false, reason: 'Need Scrap Parts to clear a hindrance.' };
    }
  }
  const cleared = hindrances.shift();
  state.vehicle.hindrances = hindrances;
  if (state.vehicle.broken && hindrances.length === 0) {
    state.vehicle.broken = false;
  }
  addLog(state, 'travel', `Cleared rig hindrance: ${cleared}.`);
  return { ok: true, cleared, remaining: hindrances.length };
}

function getFavoredTagSet(state, stop) {
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const factionFavored = stop?.factionId ? (FACTIONS[stop.factionId]?.barterFavored || []) : [];
  if (stop?.factionId === 'travellers') {
    // Travellers value different goods than settled communities
    return new Set([...factionFavored, ...(stop?.traderBias || [])]);
  }
  return new Set([...(zone.barterFavored || []), ...factionFavored, ...(stop?.traderBias || [])]);
}

export function getBarterValue(state, itemId, side = 'player', stop = null) {
  const item = ITEMS[itemId];
  if (!item) return 0;
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const favoredSet = getFavoredTagSet(state, stop);
  const hasFavoredTag = item.tags?.some((t) => favoredSet.has(t));
  const zoneMult = hasFavoredTag ? zone.barterMult : 1.0;

  const moraleFactor = clamp(0.88 + (state.channels.ch4 / 100) * 0.24, 0.85, 1.15);

  if (side === 'player') {
    return Math.max(1, Math.round(item.baseValue * zoneMult * moraleFactor));
  }
  const askMult = hasFavoredTag ? 1.25 : 1.1;
  return Math.max(2, Math.round((item.baseValue * askMult) / moraleFactor));
}

export function isItemFavored(state, itemId, stop = null) {
  const item = ITEMS[itemId];
  if (!item) return false;
  const favoredSet = getFavoredTagSet(state, stop);
  return Boolean(item.tags?.some((t) => favoredSet.has(t)));
}

export function executeBarter(state, stop, playerOffers, traderOfferIndices) {
  if (!stop || !Array.isArray(stop.stock)) return { ok: false, reason: 'No active trader.' };

  let offerValue = 0;
  for (const off of playerOffers) {
    const entry = resolveGrid(state, off.container)?.grid?.items?.[off.index];
    if (!entry) return { ok: false, reason: 'Invalid offered item.' };
    offerValue += getBarterValue(state, entry.id, 'player', stop);
  }

  let askValue = 0;
  const wantedIds = [];
  for (const idx of traderOfferIndices) {
    const itemId = stop.stock[idx];
    if (!itemId) return { ok: false, reason: 'Invalid trader stock item.' };
    askValue += getBarterValue(state, itemId, 'trader', stop);
    wantedIds.push(itemId);
  }

  if (offerValue < askValue) {
    return { ok: false, reason: `Offer (${offerValue}) is below ask (${askValue}).` };
  }

  const byContainer = { pockets: [], goBag: [], trunk: [] };
  for (const off of playerOffers) {
    if (byContainer[off.container]) byContainer[off.container].push(off.index);
  }
  for (const c of ['pockets', 'goBag', 'trunk']) {
    byContainer[c].sort((a, b) => b - a);
    for (const idx of byContainer[c]) state.cargo[c].items.splice(idx, 1);
  }

  const sortedTraderIdx = [...traderOfferIndices].sort((a, b) => b - a);
  for (const idx of sortedTraderIdx) stop.stock.splice(idx, 1);

  for (const itemId of wantedIds) {
    addItem(state, itemId, 'auto');
  }

  addLog(state, 'travel', `Bartered ${playerOffers.length} item(s) for ${wantedIds.length} item(s).`);
  return { ok: true, offerValue, askValue };
}
