import { CONFIG } from "../config.js";
import { VEHICLES } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { CH3_CONDITIONS, OOPSIE_TABLE } from "../data/conditions.js";
import { HOSTILITY_TIERS, ZONES } from "../data/zones.js";
import { clamp, pushLog } from "./state.js";
import { damageVehicle, getEquipmentBonuses, hasItemAnywhere } from "./cargo_barter.js";
import { startDefensiveRaid } from "./raid.js";

export function effectiveCh1Max(state) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const capPenalty = state.player_state.channels.ch3_bodily_toll.reduce(
    (sum, tok) => sum + (tok.treated ? Math.ceil(tok.ch1_cap_penalty / 2) : tok.ch1_cap_penalty),
    0
  );
  return Math.max(15, Math.round(ch1.current_max - capPenalty));
}

export function getTotalSkillPenalty(state) {
  return state.player_state.channels.ch3_bodily_toll.reduce(
    (sum, tok) => sum + (tok.treated ? Math.ceil(tok.skill_penalty / 2) : tok.skill_penalty),
    0
  );
}

export function recomputeCh2(state) {
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch3Pain = state.player_state.channels.ch3_bodily_toll.reduce(
    (sum, tok) => sum + (tok.treated ? Math.ceil(tok.pain_leak / 2) : tok.pain_leak),
    0
  );
  ch2.sources.pain = Math.round(ch3Pain + ch2.acute_pain);
  const raw =
    ch2.sources.pain +
    ch2.sources.temperature +
    ch2.sources.bladder +
    ch2.sources.breath +
    ch2.sources.shock;
  const supp = (ch2.suppression_minutes || 0) > 0 ? ch2.suppression : 0;
  ch2.value = clamp(Math.round(raw - supp), 0, 100);
  return ch2.value;
}

export function addCh2Source(state, key, delta) {
  const ch2 = state.player_state.channels.ch2_acute_stress;
  ch2.sources[key] = clamp(Math.round((ch2.sources[key] || 0) + delta), 0, 60);
  return recomputeCh2(state);
}

export function addCh4Delta(state, delta) {
  const ch4 = state.player_state.channels.ch4_mental_fortitude;
  ch4.current = clamp(Math.round(ch4.current + delta), 0, ch4.max);
  return ch4.current;
}

export function addCh3Condition(state, condId) {
  const def = CH3_CONDITIONS[condId];
  if (!def) return null;
  const existing = state.player_state.channels.ch3_bodily_toll.find((c) => c.id === condId);
  if (existing) {
    existing.minutes_remaining = Math.min(
      def.base_minutes * 2,
      existing.minutes_remaining + Math.floor(def.base_minutes / 2)
    );
    existing.treated = false;
    recomputeCh2(state);
    return existing;
  }
  const token = {
    id: def.id,
    name: def.name,
    category: def.category,
    severity: def.severity,
    minutes_remaining: def.base_minutes,
    max_minutes: def.base_minutes,
    treated: false,
    required_treatment: def.required_treatment,
    ch1_cap_penalty: def.ch1_cap_penalty,
    pain_leak: def.pain_leak,
    skill_penalty: def.skill_penalty
  };
  state.player_state.channels.ch3_bodily_toll.push(token);
  recomputeCh2(state);
  return token;
}

export function spendCh1(state, cost) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const effMax = effectiveCh1Max(state);
  const actualCost = (ch1.stim_buffer_minutes || 0) > 0 ? Math.ceil(cost * 0.7) : cost;
  const isHeavy = actualCost > 12 || ch1.current <= Math.floor(effMax * 0.45);

  ch1.current = clamp(ch1.current - actualCost, 0, effMax);

  if (isHeavy) {
    ch1.curve_mode = "damped";
    ch1.recent_heavy_spend += actualCost;
    ch1.decay_accum += Math.max(1, Math.round(actualCost * 0.14));
  } else {
    ch1.decay_accum += Math.floor(actualCost * 0.05);
  }

  if (ch1.decay_accum >= 1) {
    ch1.current_max = Math.max(30, ch1.current_max - ch1.decay_accum);
    ch1.decay_accum = 0;
  }
  ch1.current = Math.min(ch1.current, effectiveCh1Max(state));
  return actualCost;
}

export function pickCh2SpilloverCondition(state) {
  const s = state.player_state.channels.ch2_acute_stress.sources;
  const z = state.world_state.current_zone;
  if (s.bladder >= s.temperature && s.bladder >= s.pain) return "renal_spasm";
  if (s.temperature >= s.pain) {
    if (z === "permafrost") return "frostnip";
    if (z === "drought") return "heat_exhaustion";
    if (z === "storm") return "soaked_chill_rash";
    if (z === "frontier") return "anomalous_vertigo";
    if (z === "urban_ruins") return "necrotic_bite";
    return "spore_cough";
  }
  return "cracked_rib";
}

// Strict integer-minute progression (zero fractional half-units!)
export function advanceMinutes(state, rawMinutes = 5, opts = {}) {
  const minutes = Math.max(0, Math.round(rawMinutes));
  if (minutes === 0) return;

  const {
    sheltered = false,
    skipCh1Recovery = false,
    ambientTempFactor = 1.0
  } = opts;

  const ws = state.world_state;
  const z = ZONES[ws.current_zone];
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch4 = state.player_state.channels.ch4_mental_fortitude;
  const ch3List = state.player_state.channels.ch3_bodily_toll;
  const eq = getEquipmentBonuses(state);

  ws.time_minutes += minutes;
  if (ch1.stim_buffer_minutes > 0) ch1.stim_buffer_minutes = Math.max(0, ch1.stim_buffer_minutes - minutes);
  if (ch2.suppression_minutes > 0) {
    ch2.suppression_minutes = Math.max(0, ch2.suppression_minutes - minutes);
    if (ch2.suppression_minutes === 0) ch2.suppression = 0;
  }

  // Integer wound healing: treated heals 2x minutes, untreated heals 1x minutes
  for (let i = ch3List.length - 1; i >= 0; i--) {
    const tok = ch3List[i];
    const heal = tok.treated ? minutes * 2 : minutes;
    tok.minutes_remaining = Math.max(0, tok.minutes_remaining - heal);
    if (tok.minutes_remaining === 0) {
      pushLog(state, `Recovered from ${tok.name}.`, "good");
      ch3List.splice(i, 1);
    }
  }

  // Accumulate whole 30-minute physiological blocks cleanly
  ws.minute_accum = (ws.minute_accum || 0) + minutes;
  const blocks = Math.floor(ws.minute_accum / 30);
  ws.minute_accum = ws.minute_accum % 30;

  for (let b = 0; b < blocks; b++) {
    ch2.acute_pain = Math.max(0, ch2.acute_pain - 3);
    ch2.sources.shock = Math.max(0, ch2.sources.shock - 3);
    ch2.sources.breath = Math.max(0, ch2.sources.breath - 5);
    ch2.sources.bladder = clamp(ch2.sources.bladder + 2, 0, 45);

    let prot = Math.min(1.0, veh.weather_protection + eq.temp_retention);
    if (sheltered) prot = 1.0;
    if (state.vehicle_state.mounts.includes("roof_solar")) prot = Math.min(1.0, prot + 0.05);
    const civMitigation = ws.settlement ? 0.65 : 1.0;
    const targetTemp = Math.round(z.ambient_temp_target * (1 - prot) * ambientTempFactor * civMitigation);
    if (ch2.sources.temperature < targetTemp) {
      ch2.sources.temperature = Math.min(targetTemp, ch2.sources.temperature + 3);
    } else if (ch2.sources.temperature > targetTemp) {
      ch2.sources.temperature = Math.max(targetTemp, ch2.sources.temperature - 4);
    }

    const sporeFilter = 1 - (eq.spore_filter || 0);
    const hygDrop = sheltered ? 0 : Math.max(1, Math.round(z.ambient_hygiene_drain * (1 - prot * 0.5) * sporeFilter * civMitigation));
    state.player_state.hygiene = clamp(state.player_state.hygiene - hygDrop, 0, 100);

    // Mycelium Forest hallucinogenic spore drift when unfiltered
    if (z.hallucinogenic_spores && !sheltered && (eq.spore_filter || 0) < 0.25) {
      addCh4Delta(state, -2);
    }

    const ch2Val = recomputeCh2(state);
    const ch4Buffer = ch4.current >= 70 ? 0.65 : 1.0;

    if (ch2Val >= CONFIG.CH2_THRESHOLDS.severe) {
      ch1.current = Math.max(0, ch1.current - Math.round(5 * ch4Buffer));
      ch1.current_max = Math.max(30, ch1.current_max - 1);
      addCh4Delta(state, -Math.round(3 * ch4Buffer));
      ch2.overflow_blocks = (ch2.overflow_blocks || 0) + 1;
      if (ch2.overflow_blocks >= 3) {
        ch2.overflow_blocks = 0;
        const spillCond = pickCh2SpilloverCondition(state);
        addCh3Condition(state, spillCond);
        pushLog(state, `Prolonged severe stress caused ${CH3_CONDITIONS[spillCond].name}!`, "danger");
      }
    } else if (ch2Val >= CONFIG.CH2_THRESHOLDS.moderate) {
      ch1.current = Math.max(0, ch1.current - Math.round(2 * ch4Buffer));
      addCh4Delta(state, -Math.round(2 * ch4Buffer));
      ch2.overflow_blocks = Math.max(0, (ch2.overflow_blocks || 0) - 1);
    } else {
      ch2.overflow_blocks = 0;
    }

    if (state.player_state.hygiene < 30) addCh4Delta(state, -2);
    if (!sheltered && prot < 0.2 && z.ambient_temp_target >= 20) addCh4Delta(state, -2);

    if (!skipCh1Recovery && ch2Val < CONFIG.CH2_THRESHOLDS.severe) {
      const effMax = effectiveCh1Max(state);
      if (ch1.curve_mode === "spring") {
        ch1.current = Math.min(effMax, ch1.current + 8);
      } else {
        const regen = (ch1.stim_buffer_minutes || 0) > 0 ? 5 : 3;
        ch1.current = Math.min(effMax, ch1.current + regen);
        ch1.recent_heavy_spend = Math.max(0, ch1.recent_heavy_spend - 8);
        if (ch1.recent_heavy_spend === 0 && ch1.current >= Math.floor(effMax * 0.65)) {
          ch1.curve_mode = "spring";
        }
      }
    }

    ch1.current = clamp(Math.round(ch1.current), 0, effectiveCh1Max(state));
  }
  recomputeCh2(state);
}

// Compatibility shim
export function advanceTicks(state, ticks = 1, opts = {}) {
  advanceMinutes(state, Math.round(ticks * 30), opts);
}

export function relieveBladder(state, mode = "bush") {
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const hasRvToilet =
    state.vehicle_state.is_live_in_shelter &&
    (state.vehicle_state.mounts.includes("cabin_galley_toilet") || mode === "rv");

  if (mode === "rv" && !state.vehicle_state.is_live_in_shelter) {
    return { ok: false, msg: "Requires Live-In RV cabin." };
  }

  ch2.sources.bladder = 0;
  recomputeCh2(state);
  advanceMinutes(state, 5, { sheltered: hasRvToilet || mode === "stop" });
  if (hasRvToilet || mode === "stop") {
    pushLog(state, "Used restroom cleanly.", "good");
  } else {
    state.player_state.hygiene = Math.max(0, state.player_state.hygiene - 3);
    pushLog(state, "Stepped off the shoulder for a roadside stop (-3 Hygiene).", "normal");
  }
  return { ok: true };
}

export function applyMedicalTreatment(state, itemId) {
  const list = state.player_state.channels.ch3_bodily_toll;
  const target = list.find(
    (c) =>
      !c.treated &&
      (c.required_treatment === itemId ||
        (ITEMS[itemId]?.treatment_for && ITEMS[itemId].treatment_for.includes(c.category)))
  );
  if (!target) return null;
  target.treated = true;
  recomputeCh2(state);
  return target;
}

export function rollSleepingRoughExposure(state, forcedRoll = null) {
  const z = ZONES[state.world_state.current_zone];
  const eq = getEquipmentBonuses(state);
  const host = HOSTILITY_TIERS[state.world_state.hostility] || HOSTILITY_TIERS.calm;
  const r = forcedRoll !== null ? forcedRoll : Math.random();
  const entry = z.exposure_table.find((e) => r <= e.prob) || z.exposure_table[z.exposure_table.length - 1];
  let interrupted = false;
  if (entry.cond === "soaked_chill_rash" && eq.waterproof) {
    pushLog(state, "Waterproof outerwear shed the damp overnight (no chill rash).", "good");
    return { ...entry, cond: null, interrupted: false };
  }
  if (entry.cond) {
    addCh3Condition(state, entry.cond);
    interrupted = true;
  }
  if (entry.ambush && (forcedRoll !== null || Math.random() < host.ambush_mult)) {
    interrupted = true;
    addCh2Source(state, "shock", 18);
    const dmg = z.patrol_torch_damage || 10;
    damageVehicle(state, dmg, z.patrol_torch_damage ? "frontier patrol" : "night scavengers");
    if (!state.active_raid) {
      startDefensiveRaid(state, {
        sourceName: `${z.shortName} Night Ambush`,
        faction: "iron_marauders",
        skipMinutes: true,
        withPatrons: false
      });
    }
  }
  pushLog(state, `Exposure: ${entry.msg}`, interrupted ? "danger" : "warn");
  return { ...entry, interrupted };
}

export function executeRest(state, mode = "auto", forcedExposureRoll = null) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const isRV = state.vehicle_state.is_live_in_shelter;
  const hasTent = hasItemAnywhere(state, "tarp_tent") || state.world_state.camp_sheltered;

  let resolvedMode = mode;
  if (resolvedMode === "auto") {
    if (isRV) resolvedMode = "rv";
    else if (hasTent) resolvedMode = "tent";
    else resolvedMode = "rough";
  }

  const sheltered = resolvedMode === "rv" || resolvedMode === "inn" || resolvedMode === "rented";
  advanceMinutes(state, CONFIG.MIN_SLEEP_CYCLE, {
    sheltered,
    skipCh1Recovery: true,
    ambientTempFactor: resolvedMode === "tent" ? 0.45 : 1.0
  });

  if (resolvedMode === "rv" || resolvedMode === "inn") {
    ch1.current_max = ch1.base_max;
    ch1.curve_mode = "spring";
    ch1.recent_heavy_spend = 0;
    ch1.current = effectiveCh1Max(state);
    ch2.sources.temperature = 0;
    if (resolvedMode === "inn" || state.vehicle_state.mounts.includes("cabin_galley_toilet") || isRV) {
      ch2.sources.bladder = 0;
    }
    if (resolvedMode === "rv" && state.vehicle_state.mounts.includes("fresh_water_tank")) {
      state.player_state.hygiene = Math.min(100, state.player_state.hygiene + 12);
    }
    const bonus = resolvedMode === "rv" && state.vehicle_state.mounts.includes("cabin_galley_toilet") ? 17 : 12;
    addCh4Delta(state, resolvedMode === "inn" ? 15 : bonus);
    recomputeCh2(state);
    const label = resolvedMode === "inn" ? "Secure Inn bed" : "Live-In RV cabin";
    pushLog(state, `Slept 8 hours in ${label}: full Stamina ceiling restored.`, "good");
    return { ok: true, mode: resolvedMode, interrupted: false, exposure: null };
  }

  if (resolvedMode === "rented" || resolvedMode === "tent") {
    const gain = Math.max(15, Math.round((ch1.base_max - ch1.current_max) * 0.65));
    ch1.current_max = Math.min(ch1.base_max, ch1.current_max + gain);
    ch1.curve_mode = "spring";
    ch1.recent_heavy_spend = 0;
    ch1.current = effectiveCh1Max(state);
    if (resolvedMode === "rented") ch2.sources.temperature = 0;
    addCh4Delta(state, resolvedMode === "rented" ? 8 : 3);
    recomputeCh2(state);
    pushLog(
      state,
      `Rested 8 hours in ${resolvedMode === "rented" ? "rented bunk" : "pitched tarp-tent"}: partial Stamina recovery.`,
      "good"
    );
    return { ok: true, mode: resolvedMode, interrupted: false, exposure: null };
  }

  const exposure = rollSleepingRoughExposure(state, forcedExposureRoll);
  const interrupted = exposure.interrupted;
  const ceilingGain = interrupted ? 3 : 8;
  ch1.current_max = Math.min(ch1.base_max, ch1.current_max + ceilingGain);
  ch1.current = Math.min(effectiveCh1Max(state), ch1.current + (interrupted ? 22 : 42));
  addCh4Delta(state, interrupted ? -11 : -6);
  recomputeCh2(state);
  return { ok: true, mode: "rough", interrupted, exposure };
}

export function rollOopsie(state, forcedRoll = null, forcedIndex = null) {
  const z = ZONES[state.world_state.current_zone];
  const chance = CONFIG.OOPSIE_ROLL_CHANCE * (z?.oopsie_mult || 1);
  const r = forcedRoll !== null ? forcedRoll : Math.random();
  if (r >= chance) return null;
  const idx =
    forcedIndex !== null
      ? clamp(forcedIndex, 0, OOPSIE_TABLE.length - 1)
      : Math.floor(Math.random() * OOPSIE_TABLE.length);
  const oops = OOPSIE_TABLE[idx];
  oops.apply(state, {
    addCh3Condition,
    addCh2Source,
    damageVehicle,
    addCh4Delta,
    recomputeCh2
  });
  pushLog(state, oops.text, "danger");
  return oops;
}
