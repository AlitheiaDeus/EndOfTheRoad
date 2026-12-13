import { CONFIG } from "../config.js";
import { VEHICLES } from "../data/vehicles.js";
import { ITEMS } from "../data/items.js";
import { FACTIONS, HOSTILITY_TIERS, ZONES } from "../data/zones.js";
import { STOP_ARCHETYPES, CHECKPOINT } from "../data/stops.js";
import { pushLog } from "./state.js";
import {
  addCh2Source,
  addCh3Condition,
  addCh4Delta,
  advanceMinutes,
  effectiveCh1Max,
  getTotalSkillPenalty,
  recomputeCh2,
  spendCh1
} from "./channels.js";
import { damageVehicle, getEffectiveGoBagSlots, getEquipmentBonuses, syncMaskFlag, useItem } from "./cargo_barter.js";

export function startRaid(state, opts = {}) {
  if (!state.active_stop) return { ok: false, msg: "Must be pulled up at a stop." };
  if (state.active_raid) return { ok: false, msg: "Raid already active." };
  if (state.active_stop.raided) return { ok: false, msg: "This stop has already been raided clean." };

  const stop = state.active_stop;
  const isCp = stop.kind === "checkpoint";
  const def = isCp ? CHECKPOINT : STOP_ARCHETYPES[stop.stop_id];
  const z = ZONES[state.world_state.current_zone];
  const hireConvoy = Boolean(opts.hireConvoy);
  // Outside civilization, convoy allies work strictly for a loot share (no coins!)

  const scale = (HOSTILITY_TIERS[state.world_state.hostility] || HOSTILITY_TIERS.calm).enemy_scale;
  const enemies = (def.defenders || []).map((d, idx) => ({
    id: `e_${idx}`,
    name: d.name,
    hp: Math.round(d.hp * scale),
    max_hp: Math.round(d.hp * scale),
    atk: Math.max(5, Math.round(d.atk * scale)),
    def: d.def,
    status: "active"
  }));

  if (z?.loud_raid_reinforcement && !isCp) {
    enemies.push({
      id: `e_${enemies.length}`,
      name: "Z-Virus Infected (Drawn by Noise)",
      hp: Math.round(36 * scale),
      max_hp: Math.round(36 * scale),
      atk: Math.round(10 * scale),
      def: 2,
      status: "active"
    });
  }

  const allies = hireConvoy
    ? [
        { id: "a_0", name: "Convoy Gunner", hp: 40, max_hp: 40, atk: 10, def: 3, status: "active" },
        { id: "a_1", name: "Convoy Breacher", hp: 44, max_hp: 44, atk: 11, def: 4, status: "active" }
      ]
    : [];

  const manualRoundsTotal = CONFIG.RAID_MANUAL_ROUNDS(enemies.length, allies.length);
  const ch3SkillPen = getTotalSkillPenalty(state);
  const maxPlayerHp = Math.max(40, 80 - ch3SkillPen * 2);

  advanceMinutes(state, CONFIG.MIN_RAID);

  state.active_raid = {
    stop_id: stop.stop_id,
    stop_name: stop.name,
    faction: stop.faction,
    is_offensive: true,
    convoy_hired: hireConvoy,
    convoy_initial_allies: allies.length,
    convoy_payout_marks: hireConvoy ? 15 : 0,
    betrayed: false,
    unmasked: false,
    manual_rounds_total: manualRoundsTotal,
    current_round: 1,
    player_hp: maxPlayerHp,
    player_max_hp: maxPlayerHp,
    player_guard: false,
    locked_enemy_id: null,
    enemies,
    allies,
    auto_pause_reason: null,
    outcome: "ongoing",
    combat_log: [
      `Raid started at ${stop.name}. Pool: ${enemies.length} defenders vs You + ${allies.length} allies -> ${manualRoundsTotal} manual 1v1 round(s).`
    ]
  };

  pushLog(
    state,
    `Initiated raid at ${stop.name} (${enemies.length} vs ${1 + allies.length}, ${CONFIG.MIN_RAID} min).`,
    "warn"
  );
  return { ok: true, raid: state.active_raid };
}

export function startDefensiveRaid(state, opts = {}) {
  if (state.active_raid) return { ok: false, msg: "Raid already active." };

  const stop = state.active_stop;
  const z = ZONES[state.world_state.current_zone];
  const sourceName = opts.sourceName || (stop ? `Defense of ${stop.name}` : `${z.shortName} Night Ambush`);
  const faction = opts.faction || "iron_marauders";

  const attackers = opts.attackers || [
    { name: `${z.shortName} Raider`, hp: 36, atk: 10, def: 2 },
    { name: `${z.shortName} Stalker`, hp: 32, atk: 9, def: 2 }
  ];

  const enemies = attackers.map((d, idx) => ({
    id: `e_${idx}`,
    name: d.name,
    hp: d.hp,
    max_hp: d.hp,
    atk: d.atk,
    def: d.def,
    status: "active"
  }));

  const allies = [];
  if (stop && opts.withPatrons !== false) {
    const def = stop.kind === "checkpoint" ? CHECKPOINT : STOP_ARCHETYPES[stop.stop_id];
    const patronCount = Math.min(2, (def?.defenders || []).length);
    for (let i = 0; i < patronCount; i++) {
      const p = def.defenders[i];
      allies.push({
        id: `a_${i}`,
        name: `${p.name} (Patron)`,
        hp: p.hp,
        max_hp: p.hp,
        atk: p.atk,
        def: p.def,
        status: "active"
      });
    }
  }

  const manualRoundsTotal = CONFIG.RAID_MANUAL_ROUNDS(enemies.length, allies.length);
  const ch3SkillPen = getTotalSkillPenalty(state);
  const maxPlayerHp = Math.max(40, 80 - ch3SkillPen * 2);

  if (!opts.skipMinutes && !opts.skipTicks) {
    advanceMinutes(state, CONFIG.MIN_RAID);
  }

  state.active_raid = {
    stop_id: stop ? stop.stop_id : null,
    stop_name: sourceName,
    faction,
    is_offensive: false,
    convoy_hired: false,
    convoy_initial_allies: allies.length,
    convoy_payout_marks: 0,
    betrayed: false,
    unmasked: false,
    manual_rounds_total: manualRoundsTotal,
    current_round: 1,
    player_hp: maxPlayerHp,
    player_max_hp: maxPlayerHp,
    player_guard: false,
    locked_enemy_id: null,
    enemies,
    allies,
    auto_pause_reason: null,
    outcome: "ongoing",
    combat_log: [
      `Defensive encounter (${sourceName}): ${enemies.length} attackers vs You + ${allies.length} defensive allies -> ${manualRoundsTotal} manual 1v1 round(s).`
    ]
  };

  pushLog(
    state,
    `Ambush! ${sourceName} (${enemies.length} vs ${1 + allies.length} -> ${manualRoundsTotal} manual rounds).`,
    "danger"
  );
  return { ok: true, raid: state.active_raid };
}

export function selectRaidTarget(state, enemyId) {
  const raid = state.active_raid;
  if (!raid || raid.outcome !== "ongoing") return { ok: false };
  const target = raid.enemies.find((e) => e.id === enemyId && e.status === "active");
  if (!target) return { ok: false, msg: "Select an active enemy." };
  raid.locked_enemy_id = target.id;
  raid.combat_log.unshift(`Round ${raid.current_round}/${raid.manual_rounds_total}: Locked into 1v1 duel vs ${target.name}.`);
  return { ok: true };
}

export function betrayConvoy(state) {
  const raid = state.active_raid;
  if (!raid || !raid.convoy_hired || raid.betrayed || raid.outcome !== "ongoing") {
    return { ok: false, msg: "No active hired convoy to betray." };
  }
  const rep = state.player_state.reputation[raid.faction] || 0;
  if (rep < 5) {
    return { ok: false, msg: `Requires >=5 reputation with ${FACTIONS[raid.faction]?.name || raid.faction} to flip sides.` };
  }

  raid.betrayed = true;
  raid.is_offensive = false;
  const oldDefenders = raid.enemies.filter((e) => e.status === "active");
  const oldConvoy = raid.allies.filter((a) => a.status === "active");
  raid.enemies = oldConvoy.map((a) => ({ ...a }));
  raid.allies = oldDefenders.map((e) => ({ ...e }));
  raid.locked_enemy_id = raid.enemies[0]?.id || null;
  raid.manual_rounds_total = CONFIG.RAID_MANUAL_ROUNDS(raid.enemies.length, raid.allies.length);
  raid.current_round = 1;
  state.player_state.reputation.iron_marauders -= 20;
  raid.combat_log.unshift(`MID-RAID BETRAYAL! Turned on hired convoy to defend ${raid.stop_name}! (Ropek Crew Rep -20)`);
  pushLog(state, `Betrayed raiding convoy to defend ${raid.stop_name}!`, "atlas");
  return { ok: true };
}

export function autoResolveBackgroundSkirmishes(state) {
  const raid = state.active_raid;
  if (!raid) return;
  const aliveAllies = raid.allies.filter((a) => a.status === "active");
  const aliveEnemies = raid.enemies.filter((e) => e.status === "active");
  const pairs = Math.min(aliveAllies.length, aliveEnemies.length);
  for (let i = 0; i < pairs; i++) {
    const ally = aliveAllies[i];
    const enemy = aliveEnemies[i];
    for (let step = 0; step < 3 && ally.hp > 0 && enemy.hp > 0; step++) {
      const aDmg = Math.max(4, ally.atk - enemy.def + Math.floor(Math.random() * 4));
      enemy.hp = Math.max(0, enemy.hp - aDmg);
      if (enemy.hp <= 0) {
        enemy.status = "downed";
        break;
      }
      const eDmg = Math.max(3, enemy.atk - ally.def + Math.floor(Math.random() * 4));
      ally.hp = Math.max(0, ally.hp - eDmg);
      if (ally.hp <= 0) {
        ally.status = "downed";
        break;
      }
    }
    raid.combat_log.unshift(
      `[Background 1v1] ${ally.name} (${ally.hp} HP) vs ${enemy.name} (${enemy.hp} HP) -> ${
        enemy.status === "downed" ? "Enemy downed" : ally.status === "downed" ? "Ally down" : "Both carry wounds"
      }.`
    );
  }
}

export function resolveRaidVictory(state) {
  const raid = state.active_raid;
  raid.outcome = "victory";
  raid.locked_enemy_id = null;

  const z = ZONES[state.world_state.current_zone];
  const repMult = z?.rep_swing_mult || 1;

  if (raid.betrayed) {
    state.player_state.reputation[raid.faction] =
      (state.player_state.reputation[raid.faction] || 0) + Math.round(10 * repMult);
  } else if (!raid.is_offensive) {
    raid.combat_log.unshift("Defensive victory: no faction reputation penalty.");
  } else if (!state.player_state.equipped_mask || raid.unmasked) {
    state.player_state.reputation[raid.faction] =
      (state.player_state.reputation[raid.faction] || 0) - Math.round(12 * repMult);
  } else {
    raid.combat_log.unshift("Road Mask concealed your face: zero faction reputation loss.");
  }

  const def = raid.stop_id === CHECKPOINT.id ? CHECKPOINT : STOP_ARCHETYPES[raid.stop_id];
  const basePool = [...(def?.loot || ["scrap_metal", "ration_pack", "ammo_box"])];
  const survivingAllies = raid.allies.filter((a) => a.status === "active").length;
  const veh = VEHICLES[state.vehicle_state.chassis_id];
  const maxBag = getEffectiveGoBagSlots(state);
  const awarded = [];

  if (!raid.convoy_hired || raid.betrayed) {
    for (let i = 0; i < 3 && basePool.length > 0; i++) {
      awarded.push(basePool[i % basePool.length]);
    }
  } else {
    const shareRatio = 1 / (1 + survivingAllies);
    const itemCount = Math.max(1, Math.round(3 * shareRatio));
    for (let i = 0; i < itemCount; i++) {
      awarded.push(basePool[i % basePool.length]);
    }
    raid.combat_log.unshift(
      `Convoy loot split: ${survivingAllies}/${raid.convoy_initial_allies} allies survived -> your share: ${Math.round(shareRatio * 100)}% (${itemCount} item${itemCount > 1 ? "s" : ""}).`
    );
  }

  if (raid.is_offensive && state.active_stop && state.active_stop.stop_id === raid.stop_id) {
    state.active_stop.raided = true;
    const poi = state.current_area?.pois?.find((p) => p.uid === state.active_stop.uid);
    if (poi && poi.kind !== "border_checkpoint") {
      poi.visited_state = { ...state.active_stop, stock: [...(state.active_stop.stock || [])] };
    }
  }

  for (const id of awarded) {
    if (state.player_state.inventory.passenger_go_bag.length < maxBag) {
      state.player_state.inventory.passenger_go_bag.push(id);
    } else if (state.player_state.inventory.vehicle_trunk.length < veh.trunk_slots) {
      state.player_state.inventory.vehicle_trunk.push(id);
    }
  }

  raid.allies = [];
  raid.convoy_hired = false;
  addCh4Delta(state, 8);
  pushLog(
    state,
    `Raid victory at ${raid.stop_name}! Claimed: ${awarded.map((id) => ITEMS[id].name).join(", ")}. Ephemeral allies disbanded.`,
    "good"
  );
  return { ok: true, awarded };
}

export function advanceRaidRound(state) {
  const raid = state.active_raid;
  if (!raid) return;

  autoResolveBackgroundSkirmishes(state);

  const remainingEnemies = raid.enemies.filter((e) => e.status === "active");
  if (remainingEnemies.length === 0) {
    resolveRaidVictory(state);
    return;
  }

  if (raid.current_round >= raid.manual_rounds_total) {
    for (const rem of remainingEnemies) rem.status = "fled";
    raid.combat_log.unshift("Remaining defenders broke ranks after the manual round limit!");
    resolveRaidVictory(state);
    return;
  }

  raid.current_round += 1;
  raid.locked_enemy_id = null;
  raid.combat_log.unshift(`Entering Round ${raid.current_round}/${raid.manual_rounds_total}. Pick next duel opponent.`);
}

export function resolveRaidCapture(state, reason) {
  const raid = state.active_raid;
  raid.outcome = "captured";
  raid.allies = [];
  state.player_state.equipped_mask = false;
  state.player_state.reputation[raid.faction] =
    (state.player_state.reputation[raid.faction] || 0) - 10;

  const isCity =
    Boolean(state.world_state.settlement?.has_cops_and_jail) ||
    raid.faction === "checkpoint_union";
  const fId = raid.faction;
  state.pending_capture = {
    type: isCity ? "city_jail" : "raider_nest",
    location: raid.stop_name,
    faction: fId,
    reason,
    fine_points: Math.min(state.faction_points?.[fId] || 0, 18)
  };
  addCh4Delta(state, -12);
  pushLog(
    state,
    `CAPTURED (${reason})! Hauled to ${isCity ? "City Jail" : "Raider Nest"}.`,
    "danger"
  );
  return { ok: true, captured: state.pending_capture };
}

export function resolveRaidExit(state, exitType) {
  const raid = state.active_raid;
  if (!raid) return { ok: false };
  if (exitType === "fled") {
    const ch1 = state.player_state.channels.ch1_exertion;
    if (ch1.current < 8) {
      return resolveRaidCapture(state, "too exhausted to outrun pursuit");
    }
    spendCh1(state, 10);
    raid.outcome = "fled";
    raid.allies = [];
    state.active_stop = null;
    pushLog(state, `Fled from ${raid.stop_name} back onto the road.`, "warn");
    return { ok: true };
  }

  return resolveRaidCapture(state, "surrendered during raid");
}

export function resolveCaptureOutcome(state, choice = "work_off") {
  const cap = state.pending_capture;
  if (!cap) return { ok: false };
  if (cap.type === "city_jail") {
    const fId = cap.faction || "checkpoint_union";
    const pts = state.faction_points?.[fId] || 0;
    if (choice === "pay_fine" && pts >= 18) {
      state.faction_points[fId] = pts - 18;
      advanceMinutes(state, 180, { sheltered: true });
      pushLog(state, "Posted 18 Faction credit bail and walked out of City Jail (3h).", "warn");
    } else {
      spendCh1(state, 24);
      advanceMinutes(state, 360, { sheltered: true });
      if (state.faction_points && state.faction_points[fId] !== undefined) {
        state.faction_points[fId] = Math.max(0, state.faction_points[fId] - (cap.fine_points || 0));
      }
      pushLog(state, "Worked off damages in City Jail labor gang (6h).", "warn");
    }
  } else {
    const lost = state.player_state.inventory.vehicle_trunk.splice(0, 2);
    spendCh1(state, 18);
    advanceMinutes(state, 240);
    pushLog(
      state,
      `Escaped the Raider Camp battered (lost ${lost.length} trunk items, 4h).`,
      "danger"
    );
  }
  state.pending_capture = null;
  state.active_raid = null;
  state.active_stop = null;
  return { ok: true };
}

export function raidTurn(state, action, arg = null) {
  const raid = state.active_raid;
  if (!raid || raid.outcome !== "ongoing") return { ok: false };

  if (action === "dismiss_pause") {
    raid.auto_pause_reason = null;
    return { ok: true };
  }

  if (action === "flee") return resolveRaidExit(state, "fled");
  if (action === "surrender") return resolveRaidExit(state, "surrendered");

  const target = raid.enemies.find((e) => e.id === raid.locked_enemy_id && e.status === "active");
  if (!target) return { ok: false, msg: "Choose a duel opponent first." };

  raid.auto_pause_reason = null;
  const ch1 = state.player_state.channels.ch1_exertion;
  const ch2Val = recomputeCh2(state);
  const ch4Val = state.player_state.channels.ch4_mental_fortitude.current;
  const eq = getEquipmentBonuses(state);
  const meleeBonus = eq.melee_bonus || (state.player_state.inventory.passenger_go_bag.includes("machete") ? 6 : 0);
  const armorBonus = eq.armor || 0;
  const hasPlasmaShield = eq.plasma_shield || state.player_state.inventory.passenger_go_bag.includes("shield_plate");
  const skillPen = getTotalSkillPenalty(state);
  const ch2Penalty = Math.max(0, Math.floor((ch2Val - 35) / 15)) * (ch4Val >= 70 ? 0.65 : 1.0);
  const atkBase = 13 + meleeBonus - Math.round(skillPen * 0.5 + ch2Penalty);

  if (action === "strike") {
    const exhausted = ch1.current < 5;
    spendCh1(state, 7);
    if (exhausted) addCh2Source(state, "breath", 8);
    const mult = exhausted ? 0.65 : 1.0;
    const dmg = Math.max(4, Math.round(atkBase * mult) - target.def + Math.floor(Math.random() * 5));
    target.hp = Math.max(0, target.hp - dmg);
    raid.combat_log.unshift(`You strike ${target.name} for ${dmg} dmg${exhausted ? " (exhausted)" : ""} (${target.hp}/${target.max_hp} HP).`);
  } else if (action === "heavy") {
    if (ch1.current < 10) {
      return { ok: false, msg: "Too winded for Heavy Blow (need >=10 Exertion; use Guard to catch breath)." };
    }
    spendCh1(state, 16);
    const dmg = Math.max(8, Math.round(atkBase * 1.55) - target.def + Math.floor(Math.random() * 6));
    target.hp = Math.max(0, target.hp - dmg);
    raid.combat_log.unshift(`Heavy blow hits ${target.name} for ${dmg} dmg (${target.hp}/${target.max_hp} HP).`);
  } else if (action === "guard") {
    raid.player_guard = true;
    ch1.current = Math.min(effectiveCh1Max(state), ch1.current + 12);
    raid.combat_log.unshift("Raised guard and caught breath (+12 Exertion, halved incoming dmg).");
  } else if (action === "item") {
    const idx = typeof arg === "number" ? arg : state.player_state.inventory.passenger_go_bag.indexOf(arg);
    const itemId = state.player_state.inventory.passenger_go_bag[idx];
    if (!itemId || !ITEMS[itemId]?.usable_in_combat) {
      return { ok: false, msg: "Item must be in Passenger Go-Bag and usable in combat." };
    }
    if (itemId === "flare") {
      state.player_state.inventory.passenger_go_bag.splice(idx, 1);
      target.hp = Math.max(0, target.hp - 18);
      raid.player_guard = true;
      raid.combat_log.unshift(`Fired Magnesium Flare at ${target.name} (-18 HP & stunned)!`);
    } else if (itemId === "ammo_box") {
      state.player_state.inventory.passenger_go_bag.splice(idx, 1);
      target.hp = Math.max(0, target.hp - 24);
      raid.combat_log.unshift(`Fired tight burst with Ammo Box (-24 HP to ${target.name})!`);
    } else if (itemId === "battery_cell") {
      state.player_state.inventory.passenger_go_bag.splice(idx, 1);
      target.hp = Math.max(0, target.hp - 20);
      raid.combat_log.unshift(`Discharged High-Draw Battery Cell at ${target.name} (-20 EMP dmg)!`);
    } else if (itemId === "bandage") {
      const res = useItem(state, "passenger_go_bag", idx);
      if (!res.ok) state.player_state.inventory.passenger_go_bag.splice(idx, 1);
      raid.player_hp = Math.min(raid.player_max_hp, raid.player_hp + 12);
      raid.combat_log.unshift(`Wrapped Field Bandage mid-duel (+12 HP -> ${raid.player_hp}/${raid.player_max_hp}).`);
    } else {
      useItem(state, "passenger_go_bag", idx);
      raid.combat_log.unshift(`Used Go-Bag ${ITEMS[itemId].name} mid-duel.`);
    }
  } else {
    return { ok: false };
  }

  if (target.hp <= 0) {
    target.status = "downed";
    raid.combat_log.unshift(`${target.name} dropped out of the pool!`);
    advanceRaidRound(state);
    return { ok: true };
  }

  const rawEnemyDmg = Math.max(2, target.atk + Math.floor(Math.random() * 4) - (raid.player_guard ? 6 : 1) - armorBonus);
  const enemyDmg = raid.player_guard ? Math.max(1, Math.floor(rawEnemyDmg * 0.45)) : rawEnemyDmg;
  raid.player_guard = false;
  raid.player_hp = Math.max(0, raid.player_hp - enemyDmg);
  addCh2Source(state, "shock", Math.round(enemyDmg * 0.7));

  const z = ZONES[state.world_state.current_zone];
  if (z?.patrol_torch_damage && enemyDmg >= 12) {
    const hullScorch = hasPlasmaShield ? 4 : 8;
    damageVehicle(state, hullScorch, "hostile plasma crossfire");
    raid.combat_log.unshift(`Enemy plasma fire scorched your parked rig (-${hullScorch} Integrity).`);
  }

  let newWound = null;
  if (enemyDmg >= 11 && Math.random() < 0.35) {
    newWound = addCh3Condition(state, "deep_laceration");
  }
  if (state.player_state.equipped_mask && enemyDmg >= 13 && Math.random() < 0.2) {
    if (state.player_state.equipment?.slots?.lower_face === "cloth_mask") {
      state.player_state.equipment.slots.lower_face = null;
      state.player_state.inventory.passenger_go_bag.push("cloth_mask");
    }
    syncMaskFlag(state);
    raid.unmasked = true;
    raid.combat_log.unshift("Grapple tore your bandana loose! Identity exposed!");
  }

  raid.combat_log.unshift(
    `${target.name} hits you for ${enemyDmg} dmg (Your HP: ${raid.player_hp}/${raid.player_max_hp})${newWound ? " + Deep Laceration!" : ""}.`
  );

  if (raid.player_hp <= 0) {
    return resolveRaidCapture(state, "knocked unconscious during duel");
  }

  if (raid.is_offensive) {
    const ch2Now = recomputeCh2(state);
    const danger =
      newWound ||
      ch2Now >= CONFIG.CH2_THRESHOLDS.severe ||
      ch1.current <= 15 ||
      raid.player_hp <= raid.player_max_hp * 0.28;
    if (danger) {
      if (ch4Val >= 25 && ch2Now < CONFIG.CH2_THRESHOLDS.critical) {
        raid.auto_pause_reason = newWound
          ? `New injury (${newWound.name}) — Flee or Surrender now?`
          : `Critical fatigue/stress (Ch2 ${ch2Now}, HP ${raid.player_hp}) — Flee or Surrender?`;
      } else {
        raid.combat_log.unshift("Low Fortitude / Extreme Shock caused you to miss the Auto-Pause window!");
      }
    }
  }

  return { ok: true };
}
