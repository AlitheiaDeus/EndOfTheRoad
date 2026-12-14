/**
 * Four-Channel Physiological Engine (CH1 Exertion, CH2 Acute Stress, CH3 Bodily Toll, CH4 Fortitude).
 * Zero DOM dependencies.
 */
import { CONFIG } from '../config.js';
import { CONDITIONS, EXPOSURE_TABLE } from '../data/conditions.js';
import { ITEMS } from '../data/items.js';
import { VEHICLES } from '../data/vehicles.js';
import { ZONES } from '../data/zones.js';
import { nextFloat } from './rng.js';
import { addLog, clamp } from './state.js';

export function getCh3CapPenalty(state) {
  return state.channels.ch3.reduce((sum, c) => sum + (c.ch1CapPenalty || 0), 0);
}

export function getEffectiveCh1Max(state) {
  return Math.max(20, state.channels.ch1.currentMax - getCh3CapPenalty(state));
}

export function getCh2Band(total) {
  const t = CONFIG.CH2_THRESHOLDS;
  if (total >= t.critical) return 'critical';
  if (total >= t.severe) return 'severe';
  if (total >= t.moderate) return 'moderate';
  if (total >= t.mild) return 'mild';
  return 'calm';
}

export function recomputeCh2Total(state) {
  const ch2 = state.channels.ch2;
  const painFromWounds = state.channels.ch3.reduce((sum, c) => {
    const mult = c.treated ? CONFIG.CH3_TREATED_PAIN_MULT : 1;
    return sum + (c.painLeak || 0) * mult;
  }, 0);
  ch2.pain = clamp(Math.max(ch2.pain, painFromWounds), 0, 100);
  ch2.temperature = clamp(ch2.temperature, 0, 100);
  ch2.shock = clamp(ch2.shock, 0, 100);
  ch2.total = clamp(Math.round(ch2.pain + ch2.temperature + ch2.shock), 0, 100);
  return ch2.total;
}

export function getProtectionStats(state) {
  const outfit = state.equip.outfit ? ITEMS[state.equip.outfit] : null;
  const mask = state.equip.mask ? ITEMS[state.equip.mask] : null;
  const equippedWeapons = [state.equip.weapon, state.equip.sidearm, state.equip.melee]
    .map((id) => (id ? ITEMS[id] : null))
    .filter(Boolean)
    .sort((a, b) => (b.damage || 0) - (a.damage || 0));
  const weapon = equippedWeapons[0] || null;
  const tool = state.equip.tool ? ITEMS[state.equip.tool] : null;
  const vehicle = VEHICLES[state.vehicle.id] || VEHICLES.rusty_trike;

  const coldProt = clamp((outfit?.coldProt || 0) + (vehicle.weatherMitigation || 0) * 0.45, 0, 0.92);
  const heatProt = clamp((outfit?.heatProt || 0) + (vehicle.weatherMitigation || 0) * 0.35, 0, 0.92);
  const sporeProt = clamp((outfit?.sporeProt || 0) + (mask?.sporeProt || 0), 0, 0.95);
  const armor = (outfit?.armor || 0);
  const concealment = Boolean(mask?.concealment);
  const hasTarp = state.equip.tool === 'canvas_tarp'
    || state.cargo.goBag.items.some((i) => i.id === 'canvas_tarp')
    || state.cargo.trunk.items.some((i) => i.id === 'canvas_tarp');

  return {
    coldProt,
    heatProt,
    sporeProt,
    armor,
    concealment,
    hasTarp,
    weaponDamage: weapon?.damage || 8,
    weaponCh1Cost: weapon?.ch1Cost || 7,
    toolId: tool?.id || null,
  };
}

/**
 * Spends CH1 exertion. Heavy efforts or deep-fatigue spending lower currentMax until sleep.
 */
export function spendCh1(state, amount) {
  const amt = Math.max(0, Number(amount) || 0);
  if (amt === 0) return;
  const ch1 = state.channels.ch1;
  const stimActive = ch1.stimMinutes > 0;
  const effectiveSpend = stimActive ? amt * 0.45 : amt;

  const wasDamped = ch1.current <= CONFIG.CH1_SPRING_THRESHOLD;
  ch1.current = clamp(ch1.current - effectiveSpend, 0, getEffectiveCh1Max(state));

  if (!stimActive && (amt >= CONFIG.CH1_HEAVY_THRESHOLD || wasDamped)) {
    const capLoss = Math.max(1, Math.round(amt * CONFIG.CH1_HEAVY_SPEND_CAP_RATIO));
    ch1.currentMax = clamp(ch1.currentMax - capLoss, 35, ch1.baseMax);
    ch1.current = Math.min(ch1.current, getEffectiveCh1Max(state));
  }
}

export function addCondition(state, conditionId, sourceText = null) {
  const tpl = CONDITIONS[conditionId];
  if (!tpl) return null;

  const existing = state.channels.ch3.find((c) => c.id === conditionId);
  if (existing) {
    existing.severity = Math.min(5, existing.severity + 1);
    existing.minutesRemaining = Math.max(existing.minutesRemaining, tpl.durationMinutes);
    existing.treated = false;
    recomputeCh2Total(state);
    addLog(state, 'trauma', `${tpl.name} worsened.`);
    checkLethalTrauma(state);
    return existing;
  }

  const token = {
    uid: state.nextUid++,
    id: tpl.id,
    name: tpl.name,
    severity: tpl.severity,
    minutesRemaining: tpl.durationMinutes,
    treated: false,
    ch1CapPenalty: tpl.ch1CapPenalty,
    painLeak: tpl.painLeak,
    requiredTreatment: tpl.requiredTreatment,
  };
  state.channels.ch3.push(token);
  state.channels.ch1.current = Math.min(state.channels.ch1.current, getEffectiveCh1Max(state));
  recomputeCh2Total(state);
  addLog(state, 'trauma', sourceText || `Inflicted: ${tpl.name}.`);
  checkLethalTrauma(state);
  return token;
}

export function treatCondition(state, uid, medItemId) {
  const cond = state.channels.ch3.find((c) => c.uid === uid);
  const item = ITEMS[medItemId];
  if (!cond || !item) return { ok: false, reason: 'Invalid target or item.' };
  if (cond.treated) return { ok: false, reason: 'Already dressed.' };
  if (cond.requiredTreatment === 'clinic') {
    return { ok: false, reason: 'Requires Checkpoint Clinic care.' };
  }
  if (item.treats !== cond.requiredTreatment) {
    return { ok: false, reason: `Needs ${cond.requiredTreatment}.` };
  }
  cond.treated = true;
  ch2DropPainForTreat(state, cond);
  recomputeCh2Total(state);
  addLog(state, 'trauma', `Treated ${cond.name} with ${item.name}.`);
  return { ok: true };
}

function ch2DropPainForTreat(state, cond) {
  const drop = (cond.painLeak || 0) * (1 - CONFIG.CH3_TREATED_PAIN_MULT);
  state.channels.ch2.pain = Math.max(0, state.channels.ch2.pain - drop);
}

export function relieveCh2(state, source, amount) {
  const ch2 = state.channels.ch2;
  if (source === 'all') {
    ch2.pain = Math.max(0, ch2.pain - amount);
    ch2.temperature = Math.max(0, ch2.temperature - amount);
    ch2.bladder = Math.max(0, ch2.bladder - amount);
    ch2.shock = Math.max(0, ch2.shock - amount);
  } else if (source in ch2 && source !== 'total' && source !== 'criticalMinutes') {
    ch2[source] = Math.max(0, ch2[source] - amount);
  }
  recomputeCh2Total(state);
}

export function checkLethalTrauma(state) {
  const untreatedSeverity = state.channels.ch3
    .filter((c) => !c.treated)
    .reduce((sum, c) => sum + c.severity, 0);
  if (untreatedSeverity >= CONFIG.CH3_LETHAL_UNTREATED_SEVERITY) {
    state.gameOver = true;
    state.gameOverReason = 'Catastrophic untreated trauma overwhelmed your body.';
    addLog(state, 'trauma', 'Collapsed from untreated injuries.');
  }
}

/**
 * Advances simulation clock by whole integer minutes and updates all 4 channels.
 */
export function applyTimeTick(state, minutes, context = {}) {
  const mins = Math.max(1, Math.round(Number(minutes) || 0));
  state.clock.totalMinutes += mins;
  const ticks10 = mins / 10;

  const ch1 = state.channels.ch1;
  const ch2 = state.channels.ch2;
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const prot = getProtectionStats(state);
  const vehicle = VEHICLES[state.vehicle.id] || VEHICLES.rusty_trike;

  // Stimulant timer decay
  if (ch1.stimMinutes > 0) {
    ch1.stimMinutes = Math.max(0, ch1.stimMinutes - mins);
  }

  // CH3 wound healing progression
  const healedNames = [];
  for (let i = state.channels.ch3.length - 1; i >= 0; i--) {
    const cond = state.channels.ch3[i];
    const speed = cond.treated ? CONFIG.CH3_TREATED_HEAL_MULT : 1;
    cond.minutesRemaining -= mins * speed;
    if (cond.minutesRemaining <= 0) {
      healedNames.push(cond.name);
      state.channels.ch3.splice(i, 1);
    }
  }
  for (const name of healedNames) {
    addLog(state, 'trauma', `${name} healed completely.`);
  }

  // CH2 source updates
  if (!context.resting && !context.sheltered) {
    const envMult = zone.id === 'permafrost'
      ? (1 - prot.coldProt)
      : zone.id === 'dustbowl'
        ? (1 - prot.heatProt)
        : 0.5;
    ch2.temperature += zone.tempStressPer10M * ticks10 * Math.max(0.08, envMult);
  } else if (vehicle.shelter || context.warmed) {
    ch2.temperature = Math.max(0, ch2.temperature - 3.5 * ticks10);
  }

  ch2.shock = Math.max(0, ch2.shock - CONFIG.CH2_SHOCK_DECAY_PER_10M * ticks10);
  // Pain decays slightly above wound baseline
  const woundPainBase = state.channels.ch3.reduce(
    (s, c) => s + c.painLeak * (c.treated ? CONFIG.CH3_TREATED_PAIN_MULT : 1),
    0
  );
  if (ch2.pain > woundPainBase) {
    ch2.pain = Math.max(woundPainBase, ch2.pain - 1.5 * ticks10);
  }

  const ch2Total = recomputeCh2Total(state);

  // CH1 recovery: spring (>40) vs damped (<=40) unless explicitly suppressed (e.g. heavy combat/pedaling)
  const effMax = getEffectiveCh1Max(state);
  if (!context.noCh1Recovery) {
    const rate = ch1.current > CONFIG.CH1_SPRING_THRESHOLD
      ? CONFIG.CH1_SPRING_RECOVERY_PER_10M
      : CONFIG.CH1_DAMPED_RECOVERY_PER_10M;
    ch1.current = clamp(ch1.current + rate * ticks10, 0, effMax);
  }

  // CH2 spillover into CH1 & CH4
  const band = getCh2Band(ch2Total);
  if (band === 'moderate') {
    ch1.current = clamp(ch1.current - CONFIG.CH2_MODERATE_CH1_DRAIN_PER_10M * ticks10, 0, effMax);
    state.channels.ch4 = clamp(state.channels.ch4 - CONFIG.CH2_MODERATE_CH4_DRAIN_PER_10M * ticks10, 0, 100);
  } else if (band === 'severe' || band === 'critical') {
    ch1.current = clamp(ch1.current - CONFIG.CH2_SEVERE_CH1_DRAIN_PER_10M * ticks10, 0, effMax);
    state.channels.ch4 = clamp(state.channels.ch4 - CONFIG.CH2_SEVERE_CH4_DRAIN_PER_10M * ticks10, 0, 100);
  }

  // Sustained critical CH2 spawns a zone-appropriate CH3 condition
  if (band === 'critical') {
    ch2.criticalMinutes += mins;
    if (ch2.criticalMinutes >= CONFIG.CH2_CRITICAL_WOUND_MINUTES) {
      ch2.criticalMinutes = 0;
      const condId = zone.id === 'permafrost'
        ? 'frostbite_nip'
        : zone.id === 'fungal'
          ? 'spore_cough'
          : 'heat_exhaustion';
      addCondition(state, condId, `Critical stress caused ${CONDITIONS[condId].name}.`);
    }
  } else {
    ch2.criticalMinutes = Math.max(0, ch2.criticalMinutes - Math.round(mins * 0.5));
  }

  // Hygiene decay & fungal spore risk (relaxed)
  if (!context.resting) {
    const hygMult = zone.id === 'fungal' ? (1 - prot.sporeProt * 0.65) : 1;
    state.channels.hygiene = clamp(
      state.channels.hygiene - zone.hygieneDrainPer10M * 0.5 * ticks10 * hygMult,
      0,
      100
    );
    if (zone.sporeRisk > 0 && context.exposed) {
      const chance = zone.sporeRisk * (1 - prot.sporeProt);
      if (nextFloat(state) < chance) {
        addCondition(state, 'spore_cough', 'Inhaled thick fungal spores.');
      }
    }
  }

  // Misery morale drift (only severe filth < 15)
  if (state.channels.hygiene < 15) {
    state.channels.ch4 = clamp(state.channels.ch4 - 0.5 * ticks10, 0, 100);
  }

  // Round cleanly for display stability while preventing NaN
  ch1.current = Math.round(clamp(ch1.current, 0, effMax) * 10) / 10;
  state.channels.ch4 = Math.round(clamp(state.channels.ch4, 0, 100) * 10) / 10;
  state.channels.hygiene = Math.round(clamp(state.channels.hygiene, 0, 100) * 10) / 10;

  checkLethalTrauma(state);
}

/**
 * Sleeps for CONFIG.MINS_PER_SLEEP (420m).
 * 'inn' or 'camper' cleanly restores CH1 ceiling and morale.
 * 'rough' gives partial ceiling recovery, drains morale, spikes temp stress, and rolls Exposure Table.
 */
export function sleepRest(state, mode = 'rough', hours = 7) {
  const vehicle = VEHICLES[state.vehicle.id] || VEHICLES.rusty_trike;
  const effectiveMode = mode === 'camper' && !vehicle.shelter ? 'rough' : mode;
  const ch1 = state.channels.ch1;
  const safeHours = clamp(Number(hours) || 7, 1, 12);
  const mins = Math.round(safeHours * 60);
  const factor = Math.min(1, safeHours / 7);

  if (effectiveMode === 'inn' || effectiveMode === 'camper') {
    applyTimeTick(state, mins, { resting: true, sheltered: true, warmed: true });
    ch1.currentMax = clamp(ch1.currentMax + Math.round((ch1.baseMax - ch1.currentMax) * factor), 0, ch1.baseMax);
    const effMax = getEffectiveCh1Max(state);
    ch1.current = clamp(ch1.current + Math.round((effMax - ch1.current) * factor), 0, effMax);
    relieveCh2(state, 'temperature', Math.round(60 * factor));
    relieveCh2(state, 'shock', Math.round(40 * factor));
    state.channels.ch4 = clamp(state.channels.ch4 + Math.round((effectiveMode === 'inn' ? 14 : 10) * factor), 0, 100);
    addLog(
      state,
      'travel',
      effectiveMode === 'inn'
        ? `Slept ${safeHours}h dry in a locked bunk.`
        : `Slept ${safeHours}h inside Camper Van bunk.`
    );
    return { mode: effectiveMode, ambush: false };
  }

  // Sleeping rough
  const prot = getProtectionStats(state);
  applyTimeTick(state, mins, { resting: true, sheltered: false });
  ch1.currentMax = clamp(ch1.currentMax + Math.round(18 * factor), 50, ch1.baseMax);
  const effMax = getEffectiveCh1Max(state);
  ch1.current = clamp(ch1.current + Math.round(Math.max(0, effMax * 0.72 - ch1.current) * factor), 0, effMax);

  // Weighted roll on EXPOSURE_TABLE
  const totalW = EXPOSURE_TABLE.reduce((s, e) => s + e.weight, 0);
  let roll = nextFloat(state) * totalW;
  let picked = EXPOSURE_TABLE[0];
  for (const row of EXPOSURE_TABLE) {
    roll -= row.weight;
    if (roll <= 0) {
      picked = row;
      break;
    }
  }

  const tarpFactor = prot.hasTarp ? 0.5 : 1.0;
  state.channels.ch4 = clamp(state.channels.ch4 + Math.round(picked.ch4Delta * tarpFactor), 0, 100);
  state.channels.ch2.temperature = clamp(
    state.channels.ch2.temperature + Math.round(picked.tempSpike * tarpFactor),
    0,
    100
  );
  recomputeCh2Total(state);

  if (picked.condition && (!prot.hasTarp || nextFloat(state) < 0.5)) {
    addCondition(state, picked.condition);
  }
  addLog(state, picked.condition ? 'trauma' : 'travel', picked.log);

  const ambush = Boolean(picked.ambush && (!prot.hasTarp || nextFloat(state) < 0.6));
  return { mode: 'rough', outcome: picked.id, ambush };
}
