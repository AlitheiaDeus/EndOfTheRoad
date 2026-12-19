#!/usr/bin/env node
/**
 * Heuristic headless playtest bot that plays End of the Road until death, victory, or step cap.
 * Zero-DOM, zero dependencies. Never touches `.save/autosave.json`.
 *
 * Usage:
 *   node tools/bot_playtest.mjs [--runs 1] [--seed 1337] [--bg delivery_rider] [--max-steps 400] [--endless] [--quiet]
 */
import { ENGINE } from '../src/engine/index.js';
import { getBarterValue } from '../src/engine/cargo.js';
import { ITEMS } from '../src/data/items.js';
import { ZONES } from '../src/data/zones.js';

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok.startsWith('--')) {
      const key = tok.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return flags;
}

function findItemRef(state, predicate) {
  for (const container of ['pockets', 'goBag', 'trunk']) {
    const items = state.cargo[container]?.items || [];
    const idx = items.findIndex((entry) => predicate(entry.id, ITEMS[entry.id]));
    if (idx >= 0) return { container, index: idx, id: items[idx].id };
  }
  return null;
}

function pickCargoOffer(state, stop, targetValue) {
  const all = [];
  for (const container of ['goBag', 'trunk', 'pockets']) {
    const items = state.cargo[container]?.items || [];
    items.forEach((entry, index) => {
      if (entry.id === 'fuel_can' && state.vehicle.fuel < 35) return;
      if (entry.id === 'scrap_parts' && (state.vehicle.broken || (state.vehicle.hindrances?.length || 0) > 0)) return;
      all.push({
        container,
        index,
        id: entry.id,
        val: getBarterValue(state, entry.id, 'player', stop),
      });
    });
  }
  all.sort((a, b) => a.val - b.val);
  const refs = [];
  let sum = 0;
  for (const item of all) {
    if (sum >= targetValue) break;
    refs.push({ container: item.container, index: item.index });
    sum += item.val;
  }
  return sum >= targetValue ? refs : null;
}

function handleMaintenance(state, log) {
  // Refuel if low
  if (state.vehicle.id !== 'on_foot' && state.vehicle.fuel <= 25) {
    const fuelRef = findItemRef(state, (id) => id === 'fuel_can');
    if (fuelRef) {
      const res = ENGINE.useItem(state, fuelRef.container, fuelRef.index);
      if (res.ok) log(`Refueled using Jerrycan (${state.vehicle.fuel} fuel)`);
    }
  }
  // Repair broken rig or clear hindrance
  if (state.vehicle.id !== 'on_foot' && (state.vehicle.hindrances?.length || 0) > 0) {
    const scrapRef = findItemRef(state, (id) => id === 'scrap_parts');
    if (scrapRef && ENGINE.repairHindrance(state).ok) {
      log(`Cleared hindrance with Scrap Parts`);
    }
  }
  // Treat untreated wounds
  const untreated = state.channels.ch3.find((w) => !w.treated);
  if (untreated) {
    const medRef = findItemRef(state, (_, item) => item?.treats === untreated.requiredTreatment);
    if (medRef) {
      const res = ENGINE.useItem(state, medRef.container, medRef.index);
      if (res.ok) log(`Treated ${untreated.name} with ${ITEMS[medRef.id]?.name || medRef.id}`);
    }
  }
  // Ease high stress
  if (state.channels.ch2.total >= 55) {
    const aidRef = findItemRef(state, (id) => id === 'hand_warmer' || id === 'painkillers' || id === 'ration_pack' || id === 'clean_water');
    if (aidRef) {
      const res = ENGINE.useItem(state, aidRef.container, aidRef.index);
      if (res.ok) log(`Used ${ITEMS[aidRef.id]?.name || aidRef.id} for stress relief`);
    }
  }
}

function runOne(seed, bgId, maxSteps, endless, quiet) {
  const state = ENGINE.createInitialState(seed, bgId, endless);
  const events = [];
  const log = (msg) => {
    if (!quiet) {
      const c = ENGINE.formatClock(state.clock.totalMinutes);
      console.log(`  [${c.label} | ${state.world.zoneId} A${state.world.area}] ${msg}`);
    }
    events.push(msg);
  };

  let steps = 0;
  let lastStopId = null;

  while (steps < maxSteps && !state.gameOver && !state.campaignEnded) {
    steps++;
    handleMaintenance(state, log);

    if (state.mode === 'encounter') {
      const enc = state.world.activeEncounter;
      if (!enc) { state.mode = 'cruise'; continue; }
      if (enc.resolution) {
        ENGINE.closeEncounter(state);
        continue;
      }
      const choices = enc.choices || [];
      const doable = choices.filter((c) => !c.requireItem || ENGINE.hasItemInCargo(state, c.requireItem));
      const pick = doable.find((c) => c.requireItem) || doable[0] || choices[0];
      if (!pick) { ENGINE.closeEncounter(state); continue; }
      const res = ENGINE.resolveEncounterChoice(state, pick.id);
      log(`Encounter "${enc.title}" -> ${pick.id} (${res.passed ? 'pass' : 'fail'})`);
      continue;
    }

    if (state.mode === 'raid' && state.raid) {
      const active = state.raid.enemies.find((e) => e.uid === state.raid.activeEnemyUid && e.hp > 0);
      if (!active) {
        const nextFoe = state.raid.enemies.find((e) => e.hp > 0);
        if (nextFoe) ENGINE.selectDuelTarget(state, nextFoe.uid);
        continue;
      }
      const lowStam = state.channels.ch1.current < 22;
      const move = state.channels.ch2.total >= 80 ? 'flee' : lowStam ? 'brace' : 'strike';
      ENGINE.raidTurn(state, move);
      continue;
    }

    if (state.mode === 'capture') {
      const choice = state.capture?.type === 'city_jail' ? 'work' : 'escape';
      ENGINE.resolveCapture(state, choice);
      log(`Resolved capture via ${choice}`);
      continue;
    }

    if (state.mode === 'checkpoint') {
      if (!state.world.checkpointCleared) {
        if (!ENGINE.enterCheckpoint(state, 'permit').ok) {
          ENGINE.enterCheckpoint(state, 'rep');
        }
      } else {
        ENGINE.checkpointAction(state, 'depart_gate');
      }
      continue;
    }

    if (state.mode === 'stop') {
      const stop = state.world.currentStop;
      if (!stop) { ENGINE.leaveStop(state); continue; }

      // Outpost job if available and healthy
      if (stop.order === 'militarized' && !stop.hostile && !stop.jobCompleted && state.surge.phase !== 'warning') {
        const res = ENGINE.outpostJob(state);
        if (res.ok) log(`Completed outpost job at ${stop.title}`);
        continue;
      }

      // Scavenge unlooted stops if calm
      if (stop.actions?.includes('scavenge') && !stop.scavenged && state.surge.phase !== 'warning') {
        ENGINE.scavengeStop(state);
        if (state.lootBox) ENGINE.closeLootBox(state);
        log(`Scavenged ${stop.title}`);
        continue;
      }

      // Wait out surge warning inside a sheltered stop
      if (state.surge.phase === 'warning' && stop.exposure !== 'exposed') {
        if (state.shelter && !state.shelter.stayPaid) {
          const cost = stop.hasGarage ? 20 : 12;
          const refs = pickCargoOffer(state, stop, cost);
          if (refs) {
            ENGINE.shelterAction(state, 'pay_stay', { offerRefs: refs });
            log(`Paid shelter stay at ${stop.title}`);
          } else if (!state.shelter.defendedTonight) {
            ENGINE.shelterAction(state, 'defend_night');
            log(`Defended ${stop.title} for bunk`);
            continue;
          }
        }
        if (state.shelter?.stayPaid) {
          ENGINE.shelterAction(state, 'pass_cycle');
          log(`Passed cycle inside ${stop.title} (surge=${state.surge.phase}, ${state.surge.minutesLeft}m)`);
          continue;
        }
        // Wild shelter or couldn't pay: wait in place until the surge hits and clears
        if (!state.shelter || !state.shelter.stayPaid) {
          const waitMins = Math.min(40, Math.max(15, state.surge.minutesLeft));
          ENGINE.applyTimeTick(state, waitMins, { sheltered: stop.exposure === 'protected', exposed: stop.exposure === 'covered' });
          ENGINE.advanceSurgeClock(state, waitMins);
          log(`Waited ${waitMins}m inside ${stop.title} (${stop.exposure}, surge=${state.surge.minutesLeft}m)`);
          continue;
        }
      }

      lastStopId = stop.id;
      ENGINE.leaveStop(state);
      continue;
    }

    // Cruise mode
    if (state.surge.phase === 'warning') {
      const safeIdx = (state.world.pois || []).findIndex((p) => p.exposure !== 'exposed' && !p.hostile);
      if (safeIdx >= 0) {
        const title = state.world.pois[safeIdx].title;
        ENGINE.pullOver(state, safeIdx);
        log(`Pulled into ${title} for surge warning (${state.surge.minutesLeft}m left)`);
        continue;
      }
    }

    // Opportunistic scavenge at a fresh non-hostile stop
    const scavIdx = (state.world.pois || []).findIndex(
      (p) => p.id !== lastStopId && !p.hostile && !p.scavenged && p.actions?.includes('scavenge') && p.risk !== 'high'
    );
    if (scavIdx >= 0 && state.surge.minutesLeft > 120) {
      const title = state.world.pois[scavIdx].title;
      ENGINE.pullOver(state, scavIdx);
      log(`Pulled into ${title} to scavenge`);
      continue;
    }

    // Drive forward on best available route
    const candidates = (state.world.rolledRoutes || []).filter((rid) => ENGINE.canDriveForward(state, rid).ok);
    const chosenRoute = candidates.includes('main_highway')
      ? 'main_highway'
      : candidates.includes('city_ward')
        ? 'city_ward'
        : candidates[0];

    if (chosenRoute) {
      const res = ENGINE.driveForward(state, chosenRoute);
      if (!res.ok) {
        ENGINE.scavengeArea(state);
        if (state.lootBox) ENGINE.closeLootBox(state);
      } else {
        log(`Drove ${chosenRoute} -> Area ${state.world.area} (${state.vehicle.fuel} fuel, surge ${state.surge.minutesLeft}m)`);
      }
    } else {
      ENGINE.scavengeArea(state);
      if (state.lootBox) ENGINE.closeLootBox(state);
      log(`Stranded; scavenged shoulder`);
    }
  }

  const clock = ENGINE.formatClock(state.clock.totalMinutes);
  return {
    seed,
    outcome: state.gameOver ? 'DEAD' : state.campaignEnded ? 'VICTORY' : 'MAX_STEPS',
    reason: state.gameOverReason || (state.campaignEnded ? state.ending?.title || 'Campaign cleared' : `Hit ${maxSteps} steps`),
    steps,
    days: clock.day,
    zone: ZONES[state.world.zoneId]?.name || state.world.zoneId,
    area: `${state.world.area}/${state.world.areasPerZone}`,
    vehicle: state.vehicle.id,
    hindrances: state.vehicle.hindrances?.length || 0,
    surgesSurvived: state.surge?.count || 0,
    stats: state.stats,
  };
}

function main() {
  const flags = parseArgs(process.argv.slice(2));
  const runs = Math.max(1, Number(flags.runs || 1));
  const baseSeed = Number(flags.seed ?? 1337);
  const bgId = flags.bg || 'delivery_rider';
  const maxSteps = Math.max(20, Number(flags['max-steps'] || 400));
  const endless = Boolean(flags.endless);
  const quiet = Boolean(flags.quiet) || runs > 1;

  const results = [];
  for (let i = 0; i < runs; i++) {
    const seed = baseSeed + i;
    if (!quiet) console.log(`=== Run ${i + 1}/${runs} (seed=${seed}, bg=${bgId}) ===`);
    const r = runOne(seed, bgId, maxSteps, endless, quiet);
    results.push(r);
    if (quiet) {
      console.log(`seed=${r.seed}  ${r.outcome.padEnd(9)}  Day ${r.days}  ${r.zone} ${r.area}  steps=${r.steps}  surges=${r.surgesSurvived}  veh=${r.vehicle}  ${r.reason}`);
    } else {
      console.log(`--- Result: ${r.outcome} on Day ${r.days} (${r.zone} ${r.area}) · ${r.reason}`);
    }
  }

  if (runs > 1) {
    const dead = results.filter((r) => r.outcome === 'DEAD').length;
    const wins = results.filter((r) => r.outcome === 'VICTORY').length;
    const capped = results.filter((r) => r.outcome === 'MAX_STEPS').length;
    const avgDays = (results.reduce((s, r) => s + r.days, 0) / runs).toFixed(2);
    const avgSteps = (results.reduce((s, r) => s + r.steps, 0) / runs).toFixed(1);
    const avgSurges = (results.reduce((s, r) => s + r.surgesSurvived, 0) / runs).toFixed(2);
    console.log(`\nSummary (${runs} runs, bg=${bgId}): DEAD=${dead} VICTORY=${wins} MAX_STEPS=${capped} | avgDays=${avgDays} avgSteps=${avgSteps} avgSurges=${avgSurges}`);
  }
}

main();
