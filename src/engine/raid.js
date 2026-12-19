/**
 * Ratio-Locked 1v1 Pool Raid Engine + Capture Resolution (City Jail / Raider Camp).
 * Zero DOM dependencies.
 */
import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { ZONES } from '../data/zones.js';
import { addItem, removeItem } from './cargo.js';
import {
  addCondition,
  applyTimeTick,
  getEffectiveCh1Max,
  getProtectionStats,
  recomputeCh2Total,
  spendCh1,
} from './channels.js';
import { nextFloat, nextInt, pick } from './rng.js';
import { FACTIONS, HOSTILITY_MAX, HOSTILITY_THRESHOLD } from '../data/factions.js';
import { addLog, clamp } from './state.js';

export function computeRaidRoundCount(enemyCount, allyCount) {
  return Math.max(1, Math.ceil(enemyCount / (1 + allyCount)));
}

export function startRaid(state, stop = null, isAmbush = false) {
  const targetStop = stop || state.world.currentStop;
  if (!targetStop || !targetStop.defenders || targetStop.defenders.length === 0) {
    return { ok: false, reason: 'No hostiles at this stop.' };
  }

  // Raiding a faction-owned stop spikes hostility fast (+15)
  if (!isAmbush && targetStop.factionId && FACTIONS[targetStop.factionId] && !String(targetStop.id || '').endsWith('_defense')) {
    if (!state.hostility || typeof state.hostility !== 'object') state.hostility = {};
    const prev = Number(state.hostility[targetStop.factionId] || 0);
    const next = clamp(prev + 15, 0, HOSTILITY_MAX);
    state.hostility[targetStop.factionId] = next;
    if (Object.isExtensible(targetStop)) {
      targetStop.hostile = next >= HOSTILITY_THRESHOLD;
    }
    addLog(state, 'trauma', `Betrayed ${FACTIONS[targetStop.factionId].name} (hostility ${next}/${HOSTILITY_THRESHOLD}+).`);
  }

  const enemies = targetStop.defenders.map((d, idx) => ({
    uid: state.nextUid++,
    index: idx,
    name: d.name,
    hp: d.hp,
    maxHp: d.hp,
    atk: d.atk,
    stunned: false,
  }));

  const allies = state.allies.map((a) => ({ ...a }));
  const totalRounds = computeRaidRoundCount(enemies.length, allies.length);

  state.mode = 'raid';
  state.raid = {
    stopId: targetStop.id,
    stopTitle: targetStop.title,
    captureType: targetStop.captureType || 'raider_camp',
    isAmbush,
    enemies,
    allies,
    round: 1,
    totalRounds,
    activeEnemyUid: null,
    bracing: false,
    autoPause: null,
    unmasked: false,
    lootPool: [...(targetStop.lootPool || [])],
    roundLog: [isAmbush ? 'Ambushed! Pick a defender to engage.' : 'Raid started. Pick 1 enemy to duel.'],
  };

  addLog(state, 'combat', isAmbush ? `Ambushed at ${targetStop.title}.` : `Engaged ${targetStop.title}.`);
  return { ok: true };
}

function getLivingEnemies(raid) {
  return raid.enemies.filter((e) => e.hp > 0);
}

/**
 * Player chooses 1 enemy from the remaining pool for locked 1v1.
 * Unchosen allies auto-resolve background 1v1 exchanges against remaining enemies.
 */
export function selectDuelTarget(state, enemyUid) {
  const raid = state.raid;
  if (state.mode !== 'raid' || !raid) return { ok: false, reason: 'No active raid.' };

  const target = raid.enemies.find((e) => e.uid === enemyUid && e.hp > 0);
  if (!target) return { ok: false, reason: 'Target unavailable.' };

  raid.activeEnemyUid = target.uid;
  raid.roundLog.unshift(`Locked 1v1 with ${target.name} (${target.hp}/${target.maxHp} HP).`);

  // Background ally 1v1s against remaining living enemies
  const others = raid.enemies.filter((e) => e.hp > 0 && e.uid !== target.uid);
  for (let i = 0; i < raid.allies.length; i++) {
    const ally = raid.allies[i];
    if (ally.hp <= 0) continue;
    const foe = others[i % Math.max(1, others.length)];
    if (!foe || foe.hp <= 0) continue;

    const allyDmg = ally.atk + nextInt(state, 0, 4);
    foe.hp = Math.max(0, foe.hp - allyDmg);
    if (foe.hp > 0) {
      const foeDmg = Math.max(2, foe.atk - 2);
      ally.hp = Math.max(0, ally.hp - foeDmg);
      raid.roundLog.unshift(`${ally.name} traded blows with ${foe.name}.`);
    } else {
      raid.roundLog.unshift(`${ally.name} dropped ${foe.name}.`);
    }
  }

  // Persist surviving allies
  state.allies = raid.allies.filter((a) => a.hp > 0);
  return { ok: true };
}

function finishRaidVictory(state) {
  const raid = state.raid;
  const stop = state.world.currentStop;
  const prot = getProtectionStats(state);
  const zone = ZONES[state.world.zoneId];

  applyTimeTick(state, CONFIG.MINS_PER_RAID, { exposed: true });
  state.stats.raidsWon += 1;

  if (stop) stop.raided = true;

  // Mask concealment protects faction reputation during offensive raids
  if (!raid.isAmbush && zone) {
    if (prot.concealment && !raid.unmasked) {
      addLog(state, 'combat', 'Mask hid your identity from faction witnesses.');
    } else {
      state.reputation[zone.faction] = (state.reputation[zone.faction] || 0) - 10;
      addLog(state, 'combat', `${zone.factionName} reputation dropped.`);
    }
  }

  // Award raid loot
  const looted = [];
  for (let i = 0; i < 2; i++) {
    const itemId = pick(state, raid.lootPool);
    if (itemId && addItem(state, itemId, 'auto').ok) {
      looted.push(ITEMS[itemId]?.name || itemId);
    }
  }

  addLog(state, 'combat', `Raid won${looted.length ? `: ${looted.join(', ')}` : '.'}`);
  state.raid = null;
  state.mode = stop ? 'stop' : 'cruise';
  return { ok: true, outcome: 'victory', looted };
}

function routeToCapture(state, reason) {
  const raid = state.raid;
  const prot = getProtectionStats(state);
  const zone = ZONES[state.world.zoneId];
  const captureType = raid?.captureType || 'raider_camp';

  if (prot.concealment && zone) {
    state.reputation[zone.faction] = (state.reputation[zone.faction] || 0) - 8;
  }

  state.raid = null;
  state.mode = 'capture';
  state.capture = {
    type: captureType,
    reason,
    workMinutes: 180,
  };
  addLog(
    state,
    'combat',
    captureType === 'city_jail'
      ? 'Captured by marshals. Hauled to City Jail.'
      : 'Overpowered and dragged to Raider Camp.'
  );
  return { ok: true, outcome: 'capture', captureType };
}

export function raidTurn(state, action, payload = {}) {
  const raid = state.raid;
  if (state.mode !== 'raid' || !raid) return { ok: false, reason: 'Not in raid.' };

  if (action === 'surrender') {
    return routeToCapture(state, 'Surrendered during combat.');
  }

  if (action === 'flee') {
    const fleeRoll = nextFloat(state);
    const ch1Bonus = state.channels.ch1.current > 35 ? 0.15 : -0.1;
    if (fleeRoll < 0.62 + ch1Bonus) {
      spendCh1(state, 12);
      applyTimeTick(state, 20, { noCh1Recovery: true });
      state.raid = null;
      state.mode = 'cruise';
      state.world.currentStop = null;
      addLog(state, 'combat', 'Broke contact and fled back to the road.');
      return { ok: true, outcome: 'fled' };
    }
    raid.roundLog.unshift('Failed to break away! Enemy gets a free strike.');
    raid.autoPause = null;
  }

  // Clear previous auto-pause flag on deliberate player action
  raid.autoPause = null;

  const prot = getProtectionStats(state);
  let target = raid.enemies.find((e) => e.uid === raid.activeEnemyUid && e.hp > 0);
  if (!target && action !== 'flee') {
    return { ok: false, reason: 'Pick an enemy from the pool first.' };
  }

  raid.bracing = false;

  if (action === 'strike' && target) {
    spendCh1(state, prot.weaponCh1Cost);
    const dmg = prot.weaponDamage + nextInt(state, 0, 4);
    target.hp = Math.max(0, target.hp - dmg);
    raid.roundLog.unshift(`Struck ${target.name} for ${dmg} dmg.`);
  } else if (action === 'heavy' && target) {
    spendCh1(state, prot.weaponCh1Cost * 2);
    const dmg = Math.round(prot.weaponDamage * 1.65) + nextInt(state, 1, 5);
    target.hp = Math.max(0, target.hp - dmg);
    raid.roundLog.unshift(`Heavy swing hit ${target.name} for ${dmg} dmg.`);
  } else if (action === 'brace') {
    raid.bracing = true;
    const effMax = getEffectiveCh1Max(state);
    state.channels.ch1.current = clamp(state.channels.ch1.current + 8, 0, effMax);
    raid.roundLog.unshift('Braced stance. Recovered 8 Stamina.');
  } else if (action === 'item') {
    const idx = Number(payload.goBagIndex);
    const itemId = state.cargo.goBag[idx];
    const item = ITEMS[itemId];
    if (!item) return { ok: false, reason: 'Select a valid Go-Bag item.' };

    if (itemId === 'flare_stick' && target) {
      target.hp = Math.max(0, target.hp - 18);
      target.stunned = true;
      state.cargo.goBag.splice(idx, 1);
      raid.roundLog.unshift(`Road Flare burned ${target.name} (18 dmg, stunned).`);
    } else if (itemId === 'stim_ampoule') {
      state.channels.ch1.stimMinutes += 90;
      state.channels.ch1.current = clamp(state.channels.ch1.current + 14, 0, getEffectiveCh1Max(state));
      state.cargo.goBag.splice(idx, 1);
      raid.roundLog.unshift('Used Stim Ampoule. Stamina buffered.');
    } else if (itemId === 'painkillers') {
      state.channels.ch2.pain = Math.max(0, state.channels.ch2.pain - 30);
      state.channels.ch2.shock = Math.max(0, state.channels.ch2.shock - 25);
      recomputeCh2Total(state);
      state.cargo.goBag.splice(idx, 1);
      raid.roundLog.unshift('Took Painkillers. Acute stress dropped.');
    } else if (item.treats) {
      const wound = state.channels.ch3.find((c) => !c.treated && c.requiredTreatment === item.treats);
      if (!wound) return { ok: false, reason: 'No matching untreated wound.' };
      wound.treated = true;
      recomputeCh2Total(state);
      state.cargo.goBag.splice(idx, 1);
      raid.roundLog.unshift(`Dressed ${wound.name} mid-fight.`);
    } else {
      return { ok: false, reason: 'Cannot use that item in combat.' };
    }
  }

  // Check if active duel target fell
  if (target && target.hp <= 0) {
    raid.roundLog.unshift(`${target.name} dropped!`);
    raid.activeEnemyUid = null;
    const living = getLivingEnemies(raid);
    if (living.length === 0) {
      return finishRaidVictory(state);
    }
    raid.round += 1;
    return { ok: true, outcome: 'next_duel' };
  }

  // Enemy counterattack
  const attacker = target || getLivingEnemies(raid)[0];
  if (attacker) {
    if (attacker.stunned) {
      attacker.stunned = false;
      raid.roundLog.unshift(`${attacker.name} staggered from flare glare.`);
    } else {
      const rawHit = Math.max(3, attacker.atk - prot.armor + nextInt(state, -1, 2));
      const dmg = raid.bracing ? Math.max(2, Math.floor(rawHit * 0.45)) : rawHit;
      state.channels.ch2.shock = clamp(state.channels.ch2.shock + dmg * 1.4, 0, 100);
      state.channels.ch2.pain = clamp(state.channels.ch2.pain + dmg * 0.7, 0, 100);
      spendCh1(state, Math.round(dmg * 0.7));
      const ch2Total = recomputeCh2Total(state);
      raid.roundLog.unshift(`${attacker.name} landed ${dmg} impact (Stress ${ch2Total}).`);

      // Chance of CH3 laceration on unbraced heavy hit
      let newWound = null;
      if (!raid.bracing && nextFloat(state) < 0.22) {
        newWound = addCondition(state, 'deep_laceration', `${attacker.name} opened a deep cut.`);
      }

      if (state.gameOver) {
        state.raid = null;
        return { ok: true, outcome: 'game_over' };
      }

      // Check defeat threshold (CH1 exhausted and critical CH2)
      if (state.channels.ch1.current <= 0 && ch2Total >= 85) {
        return routeToCapture(state, 'Collapsed under assault.');
      }

      // Auto-Pause when critical CH2 or new CH3 wound hits
      if (ch2Total >= CONFIG.CH2_THRESHOLDS.critical || newWound) {
        raid.autoPause = {
          reason: newWound ? `New wound: ${newWound.name}` : `Critical Stress (${ch2Total})`,
          composed: state.channels.ch4 >= CONFIG.CH4_COMPOSURE_MIN,
        };
      }
    }
  }

  return { ok: true, outcome: 'continue' };
}

export function resolveCapture(state, choice) {
  const cap = state.capture;
  if (state.mode !== 'capture' || !cap) return { ok: false, reason: 'Not captured.' };

  if (cap.type === 'city_jail') {
    if (choice === 'pay') {
      const removed = state.cargo.goBag.items.shift()?.id || state.cargo.trunk.items.shift()?.id;
      if (!removed) {
        return { ok: false, reason: 'No cargo to barter for bail.' };
      }
      addLog(state, 'combat', `Bartered ${ITEMS[removed]?.name || 'cargo'} for bail and walked out.`);
    } else if (choice === 'work') {
      applyTimeTick(state, cap.workMinutes, { sheltered: true });
      spendCh1(state, 20);
      state.channels.ch4 = clamp(state.channels.ch4 - 6, 0, 100);
      addLog(state, 'combat', 'Worked off jail sentence on road gang.');
    } else {
      return { ok: false, reason: 'Invalid jail option.' };
    }
  } else {
    // Raider camp
    if (choice === 'ransom') {
      const lostTrunk = state.cargo.trunk.length;
      state.cargo.trunk = [];
      if (lostTrunk === 0 && state.cargo.goBag.length > 0) {
        removeItem(state, 'goBag', state.cargo.goBag.length - 1);
      }
      addLog(state, 'combat', 'Raiders stripped cargo as ransom.');
    } else if (choice === 'escape') {
      const success = state.channels.ch1.current >= 20 || nextFloat(state) < 0.65;
      spendCh1(state, 16);
      applyTimeTick(state, 60, { exposed: true });
      if (!success) {
        addCondition(state, 'sprained_ankle', 'Twisted ankle vaulting the camp fence.');
      }
      addLog(state, 'combat', success ? 'Slipped the camp perimeter at dusk.' : 'Escaped camp fence with a bruised ankle.');
    } else {
      return { ok: false, reason: 'Invalid camp option.' };
    }
  }

  state.capture = null;
  state.world.currentStop = null;
  state.mode = 'cruise';
  return { ok: true };
}
