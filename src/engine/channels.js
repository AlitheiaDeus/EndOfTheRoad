import { CONFIG } from "../config.js";
import { VEHICLES } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { CH3_CONDITIONS, OOPSIE_TABLE } from "../data/conditions.js";
import { ZONES } from "../data/zones.js";
import { clamp, pushLog } from "./state.js";
import { damageVehicle, hasItemAnywhere } from "./cargo_barter.js";
import { startDefensiveRaid } from "./raid.js";

export function effectiveCh1Max(state) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const capPenalty = state.player_state.channels.ch3_bodily_toll.reduce(
    (sum, tok) => sum + (tok.treated ? Math.ceil(tok.ch1_cap_penalty * 0.5) : tok.ch1_cap_penalty),
    0
  );
  return Math.max(15, Math.round(ch1.current_max - capPenalty));
}

export function getTotalSkillPenalty(state) {
  return state.player_state.channels.ch3_bodily_toll.reduce(
    (sum, tok) => sum + (tok.treated ? Math.ceil(tok.skill_penalty * 0.5) : tok.skill_penalty),
    0
  );
}

export function recomputeCh2(state) {
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch3Pain = state.player_state.channels.ch3_bodily_toll.reduce(
    (sum, tok) => sum + (tok.treated ? Math.ceil(tok.pain_leak * 0.5) : tok.pain_leak),
    0
  );
  ch2.sources.pain = Math.round(ch3Pain + ch2.acute_pain);
  const raw =
    ch2.sources.pain +
    ch2.sources.temperature +
    ch2.sources.bladder +
    ch2.sources.breath +
    ch2.sources.shock;
  const supp = ch2.suppression_ticks > 0 ? ch2.suppression : 0;
  ch2.value = clamp(Math.round(raw - supp), 0, 100);
  return ch2.value;
}

export function getCh2Severity(val) {
  const t = CONFIG.CH2_THRESHOLDS;
  if (val >= t.critical) return "critical";
  if (val >= t.severe) return "severe";
  if (val >= t.moderate) return "moderate";
  if (val >= t.mild) return "mild";
  return "clear";
}

export function addCh2Source(state, key, delta) {
  const ch2 = state.player_state.channels.ch2_acute_stress;
  ch2.sources[key] = clamp((ch2.sources[key] || 0) + delta, 0, 60);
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
    existing.ticks_remaining = Math.min(
      def.base_ticks * 2,
      existing.ticks_remaining + Math.round(def.base_ticks * 0.5)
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
    ticks_remaining: def.base_ticks,
    max_ticks: def.base_ticks,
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
  const actualCost = ch1.stim_buffer_ticks > 0 ? Math.ceil(cost * 0.7) : cost;
  const isHeavy = actualCost > 12 || ch1.current <= effMax * 0.45;

  ch1.current = clamp(ch1.current - actualCost, 0, effMax);

  if (isHeavy) {
    ch1.curve_mode = "damped";
    ch1.recent_heavy_spend += actualCost;
    ch1.decay_accum += Math.max(1.2, actualCost * 0.14);
  } else {
    ch1.decay_accum += actualCost * 0.04;
  }

  const wholeDecay = Math.floor(ch1.decay_accum);
  if (wholeDecay >= 1) {
    ch1.current_max = Math.max(30, ch1.current_max - wholeDecay);
    ch1.decay_accum -= wholeDecay;
  }
  ch1.current = Math.min(ch1.current, effectiveCh1Max(state));
  return actualCost;
}

export function pickCh2SpilloverCondition(state) {
  const s = state.player_state.channels.ch2_acute_stress.sources;
  const z = state.world_state.current_zone;
  if (s.bladder >= s.temperature && s.bladder >= s.pain) return "renal_spasm";
  if (s.temperature >= s.pain) {
    if (z === "frosted_over") return "frostnip";
    if (z === "wild_west") return "heat_exhaustion";
    if (z === "alien_occupation") return "plasma_burn";
    if (z === "cultist_territories") return "smoke_inhalation";
    if (z === "alien_frontier") return "anomalous_vertigo";
    if (z === "infested_ruins") return "necrotic_bite";
    return "spore_cough";
  }
  return "cracked_rib";
}

export function advanceTicks(state, ticks = 1, opts = {}) {
  const {
    sheltered = false,
    skipCh1Recovery = false,
    ambientTempFactor = 1.0
  } = opts;
  const z = ZONES[state.world_state.current_zone];
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch4 = state.player_state.channels.ch4_mental_fortitude;
  const ch3List = state.player_state.channels.ch3_bodily_toll;

  for (let t = 0; t < ticks; t++) {
    state.world_state.time_ticks += 1;

    if (ch1.stim_buffer_ticks > 0) ch1.stim_buffer_ticks -= 1;
    if (ch2.suppression_ticks > 0) {
      ch2.suppression_ticks -= 1;
      if (ch2.suppression_ticks === 0) ch2.suppression = 0;
    }
    ch2.acute_pain = Math.max(0, ch2.acute_pain - 4);
    ch2.sources.shock = Math.max(0, ch2.sources.shock - 3);
    ch2.sources.breath = Math.max(0, ch2.sources.breath - 5);

    ch2.sources.bladder = clamp(ch2.sources.bladder + 2.5, 0, 45);

    let prot = veh.weather_protection;
    if (sheltered) prot = 1.0;
    if (state.vehicle_state.mounts.includes("roof_solar")) prot = Math.min(1.0, prot + 0.05);
    const targetTemp = Math.round(z.ambient_temp_target * (1 - prot) * ambientTempFactor);
    if (ch2.sources.temperature < targetTemp) {
      ch2.sources.temperature = Math.min(targetTemp, ch2.sources.temperature + 4);
    } else if (ch2.sources.temperature > targetTemp) {
      ch2.sources.temperature = Math.max(targetTemp, ch2.sources.temperature - 5);
    }

    const maskFilter = state.player_state.equipped_mask ? 0.7 : 1.0;
    const hygDrain = sheltered ? 0.2 : z.ambient_hygiene_drain * (1 - prot * 0.5) * maskFilter;
    state.player_state.hygiene = clamp(Math.round((state.player_state.hygiene - hygDrain) * 10) / 10, 0, 100);

    for (let i = ch3List.length - 1; i >= 0; i--) {
      const tok = ch3List[i];
      const step = tok.treated ? 2 : 0.5;
      tok.ticks_remaining -= step;
      if (tok.ticks_remaining <= 0) {
        pushLog(state, `Recovered from ${tok.name}.`, "good");
        ch3List.splice(i, 1);
      }
    }

    const ch2Val = recomputeCh2(state);
    const ch4Buffer = ch4.current >= 70 ? 0.65 : 1.0;

    if (ch2Val >= CONFIG.CH2_THRESHOLDS.severe) {
      ch1.current = Math.max(0, ch1.current - Math.round(6 * ch4Buffer));
      ch1.current_max = Math.max(30, ch1.current_max - 1);
      addCh4Delta(state, -4 * ch4Buffer);
      ch2.overflow_ticks += 1;
      if (ch2.overflow_ticks >= 3) {
        ch2.overflow_ticks = 0;
        const spillCond = pickCh2SpilloverCondition(state);
        addCh3Condition(state, spillCond);
        pushLog(
          state,
          `Severe Channel 2 stress spilled over into ${CH3_CONDITIONS[spillCond].name}!`,
          "danger"
        );
      }
    } else if (ch2Val >= CONFIG.CH2_THRESHOLDS.moderate) {
      ch1.current = Math.max(0, ch1.current - Math.round(3 * ch4Buffer));
      addCh4Delta(state, -2 * ch4Buffer);
      ch2.overflow_ticks = Math.max(0, ch2.overflow_ticks - 1);
    } else {
      ch2.overflow_ticks = 0;
    }

    if (state.player_state.hygiene < 30) {
      addCh4Delta(state, -2);
    }
    if (!sheltered && prot < 0.2 && z.ambient_temp_target >= 20) {
      addCh4Delta(state, -2);
    }

    if (!skipCh1Recovery && ch2Val < CONFIG.CH2_THRESHOLDS.severe) {
      const effMax = effectiveCh1Max(state);
      if (ch1.curve_mode === "spring") {
        ch1.current = Math.min(effMax, ch1.current + 10);
      } else {
        const regen = ch1.stim_buffer_ticks > 0 ? 5 : 3;
        ch1.current = Math.min(effMax, ch1.current + regen);
        ch1.recent_heavy_spend = Math.max(0, ch1.recent_heavy_spend - 10);
        if (ch1.recent_heavy_spend === 0 && ch1.current >= effMax * 0.65) {
          ch1.curve_mode = "spring";
        }
      }
    }

    ch1.current = clamp(Math.round(ch1.current), 0, effectiveCh1Max(state));
  }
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
  if (hasRvToilet || mode === "stop") {
    pushLog(state, "Relieved bladder cleanly; acute pressure dropped.", "good");
  } else {
    state.player_state.hygiene = Math.max(0, state.player_state.hygiene - 3);
    pushLog(state, "Pulled over at a roadside ditch to relieve bladder (-3 Hygiene).", "normal");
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
  const r = forcedRoll !== null ? forcedRoll : Math.random();
  const entry = z.exposure_table.find((e) => r <= e.prob) || z.exposure_table[z.exposure_table.length - 1];
  let interrupted = false;
  if (entry.cond) {
    addCh3Condition(state, entry.cond);
    interrupted = true;
  }
  if (entry.ambush) {
    interrupted = true;
    addCh2Source(state, "shock", 18);
    const dmg = z.patrol_torch_damage || 10;
    damageVehicle(state, dmg, z.patrol_torch_damage ? "orbital patrol torching" : "night scavengers");
    if (!state.active_raid) {
      startDefensiveRaid(state, {
        sourceName: `${z.shortName} Night Ambush`,
        faction: "iron_marauders",
        skipTicks: true,
        withPatrons: false
      });
    }
  }
  pushLog(state, `Rough Sleep Exposure: ${entry.msg}`, interrupted ? "danger" : "warn");
  return { ...entry, interrupted };
}

export function executeRest(state, mode = "auto", forcedExposureRoll = null) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2 = state.player_state.channels.ch2_acute_stress;
  const isRV = state.vehicle_state.is_live_in_shelter;
  const hasTent =
    hasItemAnywhere(state, "tarp_tent") ||
    state.player_state.equipped_gear?.shelter === "tarp_tent";

  let resolvedMode = mode;
  if (resolvedMode === "auto") {
    if (isRV) resolvedMode = "rv";
    else if (hasTent) resolvedMode = "tent";
    else resolvedMode = "rough";
  }

  const sheltered = resolvedMode === "rv" || resolvedMode === "inn" || resolvedMode === "rented";
  advanceTicks(state, CONFIG.TICKS_PER_SLEEP_CYCLE, {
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
    if (
      resolvedMode === "inn" ||
      state.vehicle_state.mounts.includes("cabin_galley_toilet") ||
      isRV
    ) {
      ch2.sources.bladder = 0;
    }
    if (resolvedMode === "rv" && state.vehicle_state.mounts.includes("fresh_water_tank")) {
      state.player_state.hygiene = Math.min(100, state.player_state.hygiene + 12);
    }
    const bonus = resolvedMode === "rv" && state.vehicle_state.mounts.includes("cabin_galley_toilet") ? 17 : 12;
    addCh4Delta(state, resolvedMode === "inn" ? 15 : bonus);
    recomputeCh2(state);
    const label = resolvedMode === "inn" ? "Walled Inn bed" : "Live-In RV cabin";
    pushLog(state, `Slept deeply in ${label}: full Ch1 ceiling restored (${ch1.current_max}/${ch1.base_max}).`, "good");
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
      `Rested in ${resolvedMode === "rented" ? "rented shelter" : "oiled tarp-tent"}: partial ceiling recovery (${ch1.current_max}/${ch1.base_max}).`,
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
