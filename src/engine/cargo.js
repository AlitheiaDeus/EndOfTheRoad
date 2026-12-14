/**
 * Cargo management (Go-Bag vs. Trunk), Equipment, Item Usage, Vehicle Loss-Forward, and Weighted Barter.
 * Zero DOM dependencies.
 */
import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { VEHICLES } from '../data/vehicles.js';
import { ZONES } from '../data/zones.js';
import {
  applyTimeTick,
  getEffectiveCh1Max,
  relieveCh2,
  spendCh1,
  treatCondition,
} from './channels.js';
import { addLog, clamp } from './state.js';

export function getGoBagCapacity() {
  return CONFIG.GOBAG_SLOTS;
}

export function getTrunkCapacity(state) {
  return VEHICLES[state.vehicle.id]?.trunkSlots || 0;
}

export function addItem(state, itemId, target = 'auto') {
  if (!ITEMS[itemId]) return { ok: false, reason: 'Unknown item.' };
  const bag = state.cargo.goBag;
  const trunk = state.cargo.trunk;
  const trunkCap = getTrunkCapacity(state);

  if (target === 'goBag') {
    if (bag.length >= CONFIG.GOBAG_SLOTS) return { ok: false, reason: 'Go-Bag full.' };
    bag.push(itemId);
    return { ok: true, container: 'goBag' };
  }
  if (target === 'trunk') {
    if (trunk.length >= trunkCap) return { ok: false, reason: 'Trunk full.' };
    trunk.push(itemId);
    return { ok: true, container: 'trunk' };
  }
  if (bag.length < CONFIG.GOBAG_SLOTS) {
    bag.push(itemId);
    return { ok: true, container: 'goBag' };
  }
  if (trunk.length < trunkCap) {
    trunk.push(itemId);
    return { ok: true, container: 'trunk' };
  }
  return { ok: false, reason: 'Both Go-Bag and Trunk are full.' };
}

export function removeItem(state, container, index) {
  const list = container === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
  if (!Array.isArray(list) || index < 0 || index >= list.length) return null;
  const [removed] = list.splice(index, 1);
  return removed;
}

export function moveItem(state, fromContainer, index, toContainer) {
  if (fromContainer === toContainer) return { ok: false, reason: 'Same container.' };
  const fromList = fromContainer === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
  if (index < 0 || index >= fromList.length) return { ok: false, reason: 'Missing item.' };
  const toCap = toContainer === 'goBag' ? CONFIG.GOBAG_SLOTS : getTrunkCapacity(state);
  const toList = toContainer === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
  if (toList.length >= toCap) return { ok: false, reason: 'Destination full.' };
  const [itemId] = fromList.splice(index, 1);
  toList.push(itemId);
  return { ok: true };
}

export function equipItem(state, container, index) {
  const list = container === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
  const itemId = list[index];
  const item = ITEMS[itemId];
  if (!item || !item.slot) return { ok: false, reason: 'Item cannot be equipped.' };

  const prev = state.equip[item.slot];
  list.splice(index, 1);
  if (prev) {
    list.splice(index, 0, prev);
  }
  state.equip[item.slot] = itemId;
  addLog(state, 'travel', `Equipped ${item.name}.`);
  return { ok: true };
}

export function unequipSlot(state, slot) {
  const itemId = state.equip[slot];
  if (!itemId) return { ok: false, reason: 'Slot empty.' };
  const added = addItem(state, itemId, 'auto');
  if (!added.ok) return added;
  state.equip[slot] = null;
  return { ok: true };
}

export function useItem(state, container, index, targetUid = null) {
  const list = container === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
  const itemId = list[index];
  const item = ITEMS[itemId];
  if (!item) return { ok: false, reason: 'Item not found.' };

  // Equipable items route to equipItem
  if (item.slot) return equipItem(state, container, index);

  const ch1 = state.channels.ch1;
  const effMax = getEffectiveCh1Max(state);
  const vehDef = VEHICLES[state.vehicle.id];

  // Medical treatment matching
  if (item.treats) {
    let target = targetUid
      ? state.channels.ch3.find((c) => c.uid === targetUid && !c.treated)
      : state.channels.ch3.find((c) => !c.treated && c.requiredTreatment === item.treats);
    if (!target) {
      return { ok: false, reason: `No untreated wound needing ${item.treats}.` };
    }
    const res = treatCondition(state, target.uid, itemId);
    if (!res.ok) return res;
    list.splice(index, 1);
    return { ok: true, used: item.name };
  }

  switch (itemId) {
    case 'ration_pack':
      ch1.current = clamp(ch1.current + 16, 0, effMax);
      state.channels.ch4 = clamp(state.channels.ch4 + 5, 0, 100);
      list.splice(index, 1);
      addLog(state, 'travel', 'Ate ration pack. Exertion steadied.');
      return { ok: true };

    case 'hot_stew':
      ch1.current = clamp(ch1.current + 20, 0, effMax);
      state.channels.ch4 = clamp(state.channels.ch4 + 10, 0, 100);
      relieveCh2(state, 'temperature', 22);
      list.splice(index, 1);
      addLog(state, 'travel', 'Ate hot stew. Core warmed up.');
      return { ok: true };

    case 'clean_water':
      ch1.current = clamp(ch1.current + 10, 0, effMax);
      relieveCh2(state, 'temperature', 18);
      list.splice(index, 1);
      addLog(state, 'travel', 'Drank clean water.');
      return { ok: true };

    case 'cheap_booze':
      spendCh1(state, 6);
      state.channels.ch4 = clamp(state.channels.ch4 + 12, 0, 100);
      relieveCh2(state, 'pain', 15);
      relieveCh2(state, 'shock', 18);
      list.splice(index, 1);
      addLog(state, 'travel', 'Downed grain spirit. Nerves steadied.');
      return { ok: true };

    case 'hand_warmer':
    case 'fire_starter':
      relieveCh2(state, 'temperature', itemId === 'hand_warmer' ? 28 : 20);
      list.splice(index, 1);
      addLog(state, 'travel', `Used ${item.name}. Warmth restored.`);
      return { ok: true };

    case 'soap_bar':
      state.channels.hygiene = clamp(state.channels.hygiene + 35, 0, 100);
      state.channels.ch4 = clamp(state.channels.ch4 + 4, 0, 100);
      list.splice(index, 1);
      addLog(state, 'travel', 'Scrubbed road grime off with soap.');
      return { ok: true };

    case 'painkillers':
      relieveCh2(state, 'pain', 30);
      relieveCh2(state, 'shock', 25);
      list.splice(index, 1);
      addLog(state, 'trauma', 'Swallowed painkillers. Acute stress eased.');
      return { ok: true };

    case 'stim_ampoule':
      ch1.stimMinutes += 90;
      ch1.current = clamp(ch1.current + 12, 0, effMax);
      list.splice(index, 1);
      addLog(state, 'trauma', 'Snapped stim ampoule. Drain buffered 90m.');
      return { ok: true };

    case 'fuel_can':
      if (vehDef.maxFuel <= 0) {
        return { ok: false, reason: 'Rusty Trike has no fuel tank.' };
      }
      if (state.vehicle.fuel >= vehDef.maxFuel) {
        return { ok: false, reason: 'Tank is already full.' };
      }
      state.vehicle.fuel = clamp(state.vehicle.fuel + 45, 0, vehDef.maxFuel);
      list.splice(index, 1);
      addLog(state, 'travel', 'Poured 45 fuel into tank.');
      return { ok: true };

    case 'scrap_parts':
      if (state.vehicle.hull >= vehDef.maxHull) {
        return { ok: false, reason: 'Hull is already intact.' };
      }
      state.vehicle.hull = clamp(state.vehicle.hull + 28, 0, vehDef.maxHull);
      list.splice(index, 1);
      addLog(state, 'travel', 'Patched chassis with scrap parts.');
      return { ok: true };

    default:
      return { ok: false, reason: 'Trade or keep this item.' };
  }
}

/**
 * Loss-Forward setback: losing the vehicle wipes Trunk, keeps Go-Bag intact, drops to Rusty Trike.
 */
export function destroyVehicle(state, reason = 'Vehicle wrecked beyond repair.') {
  const prevName = VEHICLES[state.vehicle.id]?.name || 'Vehicle';
  const lostCount = state.cargo.trunk.length;
  state.cargo.trunk = [];
  state.vehicle = {
    id: 'rusty_trike',
    fuel: 0,
    hull: VEHICLES.rusty_trike.maxHull,
  };
  addLog(state, 'oopsie', `${prevName} lost (${lostCount} trunk items). Dropped to Rusty Trike.`);
  return { prevName, lostCount, reason };
}

/**
 * Crippled rig salvage: spend time + CH1 to pry open a jammed trunk and rescue items into Go-Bag.
 */
export function pryJammedTrunk(state) {
  if (state.vehicle.id === 'rusty_trike') {
    return { ok: false, reason: 'Trike has no jammed trunk.' };
  }
  spendCh1(state, 18);
  applyTimeTick(state, CONFIG.MINS_PER_PRY, { noCh1Recovery: true });
  let moved = 0;
  while (state.cargo.trunk.length > 0 && state.cargo.goBag.length < CONFIG.GOBAG_SLOTS && moved < 3) {
    state.cargo.goBag.push(state.cargo.trunk.shift());
    moved++;
  }
  const msg = `Pried trunk open, salvaged ${moved} items before abandoning rig.`;
  addLog(state, 'travel', msg);
  destroyVehicle(state, msg);
  return { ok: true, moved };
}

/**
 * Weighted barter price calculator.
 * Zone-favored and stop-biased items sell noticeably higher from the player and cost more from traders.
 */
export function getBarterValue(state, itemId, side = 'player', stop = null) {
  const item = ITEMS[itemId];
  if (!item) return 0;
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const favoredSet = new Set([...(zone.barterFavored || []), ...(stop?.traderBias || [])]);
  const hasFavoredTag = item.tags.some((t) => favoredSet.has(t));
  const zoneMult = hasFavoredTag ? zone.barterMult : 1.0;

  // CH4 morale leverage: high morale improves trade margin modestly
  const moraleFactor = clamp(0.88 + (state.channels.ch4 / 100) * 0.24, 0.85, 1.15);

  if (side === 'player') {
    return Math.max(1, Math.round(item.baseValue * zoneMult * moraleFactor));
  }
  const askMult = hasFavoredTag ? 1.25 : 1.1;
  return Math.max(2, Math.round(item.baseValue * askMult / moraleFactor));
}

export function isItemFavored(state, itemId, stop = null) {
  const item = ITEMS[itemId];
  if (!item) return false;
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const favoredSet = new Set([...(zone.barterFavored || []), ...(stop?.traderBias || [])]);
  return item.tags.some((t) => favoredSet.has(t));
}

/**
 * Executes a two-sided barter trade between Player offers ({ container, index }) and Trader stock indices.
 */
export function executeBarter(state, stop, playerOffers, traderOfferIndices) {
  if (!stop || (!playerOffers.length && !traderOfferIndices.length)) {
    return { ok: false, reason: 'Select items on both sides.' };
  }

  let offerTotal = 0;
  for (const ref of playerOffers) {
    const list = ref.container === 'goBag' ? state.cargo.goBag : state.cargo.trunk;
    const itemId = list[ref.index];
    if (!itemId) return { ok: false, reason: 'Invalid player item.' };
    offerTotal += getBarterValue(state, itemId, 'player', stop);
  }

  let askTotal = 0;
  for (const tIdx of traderOfferIndices) {
    const itemId = stop.traderStock[tIdx];
    if (!itemId) return { ok: false, reason: 'Invalid trader stock.' };
    askTotal += getBarterValue(state, itemId, 'trader', stop);
  }

  if (askTotal === 0 || offerTotal < askTotal) {
    return { ok: false, reason: `Offer (${offerTotal}) below trader ask (${askTotal}).` };
  }

  // Check post-removal capacity before mutating
  const goRem = playerOffers.filter((r) => r.container === 'goBag').length;
  const trRem = playerOffers.filter((r) => r.container === 'trunk').length;
  const freeSlots = (CONFIG.GOBAG_SLOTS - (state.cargo.goBag.length - goRem))
    + (getTrunkCapacity(state) - (state.cargo.trunk.length - trRem));
  if (traderOfferIndices.length > freeSlots) {
    return { ok: false, reason: 'Not enough pack or trunk space.' };
  }

  // Remove player items in descending index order per container
  const goBagIndices = playerOffers.filter((r) => r.container === 'goBag').map((r) => r.index).sort((a, b) => b - a);
  const trunkIndices = playerOffers.filter((r) => r.container === 'trunk').map((r) => r.index).sort((a, b) => b - a);
  for (const idx of goBagIndices) state.cargo.goBag.splice(idx, 1);
  for (const idx of trunkIndices) state.cargo.trunk.splice(idx, 1);

  // Move trader items in descending order
  const boughtNames = [];
  const sortedTrader = [...traderOfferIndices].sort((a, b) => b - a);
  for (const idx of sortedTrader) {
    const [itemId] = stop.traderStock.splice(idx, 1);
    addItem(state, itemId, 'auto');
    boughtNames.push(ITEMS[itemId]?.name || itemId);
  }

  applyTimeTick(state, CONFIG.MINS_PER_STOP_ACTION, { sheltered: true });
  addLog(state, 'trade', `Traded for ${boughtNames.join(', ')}.`);
  return { ok: true, bought: boughtNames };
}
