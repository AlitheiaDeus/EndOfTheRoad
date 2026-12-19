#!/usr/bin/env node
/**
 * Headless, zero-DOM CLI & NDJSON stdio API for automated/LLM playtesting.
 * Never touches `.save/autosave.json` (uses `.save/playtest.json` by default).
 *
 * Usage:
 *   node tools/playtest.mjs new [--seed 1337] [--bg delivery_rider] [--endless] [--state .save/playtest.json]
 *   node tools/playtest.mjs state [--state .save/playtest.json]
 *   node tools/playtest.mjs act <action> ['{"routeId":"main_highway"}'] [--state .save/playtest.json]
 *   node tools/playtest.mjs --stdio [--seed 1337] [--bg delivery_rider]
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { ENGINE } from '../src/engine/index.js';
import { ITEMS } from '../src/data/items.js';
import { ROUTES } from '../src/data/routes.js';
import { VEHICLES } from '../src/data/vehicles.js';
import { ZONES } from '../src/data/zones.js';

const DEFAULT_STATE_PATH = path.resolve('.save/playtest.json');

function parseArgs(argv) {
  const pos = [];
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
    } else {
      pos.push(tok);
    }
  }
  return { pos, flags };
}

function summarizeCargo(state) {
  const summarize = (container) => (state.cargo[container]?.items || []).map((entry, index) => ({
    container,
    index,
    id: entry.id,
    name: ITEMS[entry.id]?.name || entry.id,
  }));
  return {
    pockets: summarize('pockets'),
    goBag: summarize('goBag'),
    trunk: summarize('trunk'),
  };
}

function getValidActions(state) {
  if (state.gameOver) return [{ action: 'new', desc: 'Start a new run' }];
  const actions = [];

  if (state.mode === 'cruise') {
    for (const rid of state.world.rolledRoutes || []) {
      const r = ROUTES[rid];
      const check = ENGINE.canDriveForward(state, rid);
      actions.push({
        action: 'drive',
        args: { routeId: rid },
        ok: check.ok,
        desc: `${r?.name || rid}${check.ok ? '' : ` (${check.reason})`}`,
      });
    }
    (state.world.pois || []).forEach((p, index) => {
      actions.push({
        action: 'pullOver',
        args: { index },
        ok: true,
        desc: `${p.title} [${p.exposure}/${p.space}${p.hasGarage ? '+garage' : ''}${p.hostile ? ' HOSTILE' : ''}]`,
      });
    });
    actions.push({ action: 'scavengeRoad', args: {}, ok: true, desc: 'Scavenge shoulder (35m)' });
  } else if (state.mode === 'stop') {
    const s = state.world.currentStop;
    if (s?.actions?.includes('scavenge')) {
      actions.push({ action: 'scavenge', args: {}, ok: !s.scavenged || (s.leftoverLoot?.length > 0), desc: 'Scavenge stop' });
    }
    if (s?.order === 'militarized' && !s.hostile && !s.jobCompleted) {
      actions.push({ action: 'outpostJob', args: {}, ok: true, desc: 'Take outpost job (-5 hostility)' });
    }
    if (s?.actions?.includes('raid') && s.defenders?.length && !s.raided) {
      actions.push({ action: 'startRaid', args: {}, ok: true, desc: 'Raid stop' });
    }
    if (state.shelter) {
      actions.push({ action: 'shelter', args: { action: 'pay_stay', offerRefs: [] }, ok: !state.shelter.stayPaid, desc: 'Pay bunk/garage (supply offerRefs)' });
      actions.push({ action: 'shelter', args: { action: 'defend_night' }, ok: !state.shelter.defendedTonight, desc: 'Join nightly raid defense' });
      actions.push({ action: 'shelter', args: { action: 'pass_cycle' }, ok: state.shelter.stayPaid, desc: 'Pass 240m cycle' });
      if (state.vehicle.id !== 'on_foot') {
        actions.push({ action: 'shelter', args: { action: 'strip_rig' }, ok: true, desc: 'Strip rig for parts' });
      }
    }
    actions.push({ action: 'leaveStop', args: {}, ok: true, desc: 'Return to road' });
  } else if (state.mode === 'encounter') {
    const enc = state.world.activeEncounter;
    if (enc?.resolution) {
      actions.push({ action: 'closeEncounter', args: {}, ok: true, desc: 'Close resolved encounter' });
    } else {
      for (const c of enc?.choices || []) {
        const hasReq = !c.requireItem || ENGINE.hasItemInCargo(state, c.requireItem);
        actions.push({ action: 'resolveEncounter', args: { choiceId: c.id }, ok: hasReq, desc: c.label });
      }
    }
  } else if (state.mode === 'raid' && state.raid) {
    const active = state.raid.enemies.find((e) => e.uid === state.raid.activeEnemyUid && e.hp > 0);
    if (!active) {
      for (const e of state.raid.enemies.filter((x) => x.hp > 0)) {
        actions.push({ action: 'selectTarget', args: { uid: e.uid }, ok: true, desc: `Duel ${e.name} (${e.hp}/${e.maxHp})` });
      }
    } else {
      for (const move of ['strike', 'heavy', 'brace', 'flee', 'surrender']) {
        actions.push({ action: 'raidTurn', args: { action: move }, ok: true, desc: move.toUpperCase() });
      }
    }
  } else if (state.mode === 'capture') {
    const isJail = state.capture?.type === 'city_jail';
    for (const choice of (isJail ? ['work', 'pay'] : ['escape', 'ransom'])) {
      actions.push({ action: 'resolveCapture', args: { choice }, ok: true, desc: choice.toUpperCase() });
    }
  } else if (state.mode === 'checkpoint') {
    if (!state.world.checkpointCleared) {
      actions.push({ action: 'enterCheckpoint', args: { method: 'permit' }, ok: true, desc: 'Use transit permit' });
      actions.push({ action: 'enterCheckpoint', args: { method: 'rep' }, ok: true, desc: 'Use union rep' });
    } else {
      actions.push({ action: 'checkpointAction', args: { action: 'depart_gate' }, ok: true, desc: 'Depart gate' });
    }
  }

  if (state.vehicle.id !== 'on_foot' && (state.vehicle.hindrances?.length || 0) > 0) {
    actions.push({ action: 'repairHindrance', args: {}, ok: true, desc: 'Clear 1 hindrance (1 scrap_parts)' });
  }
  return actions;
}

function buildSnapshot(state) {
  const clock = ENGINE.formatClock(state.clock.totalMinutes);
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.on_foot;
  return {
    mode: state.mode,
    gameOver: state.gameOver,
    gameOverReason: state.gameOverReason || '',
    campaignEnded: state.campaignEnded,
    clock: clock.label,
    totalMinutes: state.clock.totalMinutes,
    zone: { id: zone.id, name: zone.name },
    area: `${state.world.area}/${state.world.areasPerZone}`,
    isCityArea: Boolean(state.world.isCityArea),
    surge: state.surge,
    vehicle: {
      id: veh.id,
      name: veh.name,
      sizeTier: veh.sizeTier,
      fuel: state.vehicle.fuel,
      maxFuel: veh.maxFuel,
      broken: state.vehicle.broken,
      hindrances: state.vehicle.hindrances || [],
    },
    channels: {
      ch1: `${Math.round(state.channels.ch1.current)}/${Math.round(state.channels.ch1.currentMax)}`,
      ch2: Math.round(state.channels.ch2.total),
      ch3: state.channels.ch3.map((w) => ({ uid: w.uid, name: w.name, treated: w.treated, needs: w.requiredTreatment })),
      ch4: Math.round(state.channels.ch4),
      hygiene: Math.round(state.channels.hygiene),
    },
    hostility: state.hostility,
    pois: (state.world.pois || []).map((p, index) => ({
      index,
      id: p.id,
      title: p.title,
      exposure: p.exposure,
      space: p.space,
      hasGarage: p.hasGarage,
      order: p.order,
      factionId: p.factionId,
      hostile: p.hostile,
      ephemeral: p.ephemeral,
      survivesSurge: p.survivesSurge,
    })),
    currentStop: state.world.currentStop ? {
      id: state.world.currentStop.id,
      title: state.world.currentStop.title,
      exposure: state.world.currentStop.exposure,
      space: state.world.currentStop.space,
      hasGarage: state.world.currentStop.hasGarage,
      order: state.world.currentStop.order,
      factionId: state.world.currentStop.factionId,
      hostile: state.world.currentStop.hostile,
    } : null,
    activeEncounter: state.world.activeEncounter ? {
      id: state.world.activeEncounter.id,
      title: state.world.activeEncounter.title,
      lead: state.world.activeEncounter.lead,
      resolution: state.world.activeEncounter.resolution,
      choices: (state.world.activeEncounter.choices || []).map((c) => ({ id: c.id, label: c.label, hint: c.hint })),
    } : null,
    raid: state.raid ? {
      round: state.raid.round,
      totalRounds: state.raid.totalRounds,
      activeEnemyUid: state.raid.activeEnemyUid,
      enemies: state.raid.enemies.map((e) => ({ uid: e.uid, name: e.name, hp: e.hp, maxHp: e.maxHp })),
      roundLog: state.raid.roundLog.slice(0, 4),
    } : null,
    cargo: summarizeCargo(state),
    recentLog: (state.log || []).slice(0, 5).map((l) => `${l.hhmm} [${l.category}] ${l.text}`),
    validActions: getValidActions(state),
  };
}

function executeAction(state, action, args = {}) {
  switch (action) {
    case 'drive': return ENGINE.driveForward(state, args.routeId || 'main_highway');
    case 'pullOver': return ENGINE.pullOver(state, Number(args.index ?? 0));
    case 'leaveStop': return ENGINE.leaveStop(state);
    case 'scavenge': return ENGINE.scavengeStop(state);
    case 'scavengeRoad': return ENGINE.scavengeArea(state);
    case 'shelter': return ENGINE.shelterAction(state, args.action, args);
    case 'outpostJob': return ENGINE.outpostJob(state);
    case 'startRaid': return ENGINE.startRaid(state);
    case 'selectTarget': return ENGINE.selectDuelTarget(state, Number(args.uid));
    case 'raidTurn': return ENGINE.raidTurn(state, args.action, args);
    case 'resolveEncounter': return ENGINE.resolveEncounterChoice(state, args.choiceId);
    case 'closeEncounter': return ENGINE.closeEncounter(state);
    case 'resolveCapture': return ENGINE.resolveCapture(state, args.choice);
    case 'useItem': return ENGINE.useItem(state, args.container || 'goBag', Number(args.index ?? 0));
    case 'repairHindrance': return ENGINE.repairHindrance(state);
    case 'enterCheckpoint': return ENGINE.enterCheckpoint(state, args.method, args.barterRefs || []);
    case 'checkpointAction': return ENGINE.checkpointAction(state, args.action, args);
    case 'devScene': {
      const built = ENGINE.buildDevScene(args);
      Object.assign(state, built.state);
      return { ok: true };
    }
    default:
      return { ok: false, reason: `Unknown action: ${action}` };
  }
}

function loadStateFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = ENGINE.importSaveString(raw);
  if (!parsed) throw new Error(`Invalid playtest state file: ${filePath}`);
  return parsed;
}

function saveStateFile(filePath, state) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, ENGINE.exportSaveString(state));
}

function runStdio(flags) {
  let state = ENGINE.createInitialState(
    Number(flags.seed ?? Date.now() & 0xffffff),
    flags.bg || 'delivery_rider',
    Boolean(flags.endless)
  );
  process.stdout.write(JSON.stringify({ ok: true, event: 'ready', state: buildSnapshot(state) }) + '\n');

  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      if (msg.cmd === 'quit') {
        process.stdout.write(JSON.stringify({ ok: true, event: 'bye' }) + '\n');
        rl.close();
        return;
      }
      if (msg.cmd === 'new') {
        state = ENGINE.createInitialState(
          Number(msg.seed ?? Date.now() & 0xffffff),
          msg.bg || 'delivery_rider',
          Boolean(msg.endless)
        );
        process.stdout.write(JSON.stringify({ ok: true, state: buildSnapshot(state) }) + '\n');
        return;
      }
      if (msg.cmd === 'state') {
        process.stdout.write(JSON.stringify({ ok: true, state: buildSnapshot(state) }) + '\n');
        return;
      }
      if (msg.cmd === 'act') {
        const result = executeAction(state, msg.action, msg.args || {});
        process.stdout.write(JSON.stringify({ ok: Boolean(result?.ok), result, state: buildSnapshot(state) }) + '\n');
        return;
      }
      process.stdout.write(JSON.stringify({ ok: false, reason: `Unknown cmd: ${msg.cmd}` }) + '\n');
    } catch (err) {
      process.stdout.write(JSON.stringify({ ok: false, reason: String(err.message || err) }) + '\n');
    }
  });
}

function main() {
  const { pos, flags } = parseArgs(process.argv.slice(2));
  if (flags.stdio) {
    runStdio(flags);
    return;
  }

  const statePath = path.resolve(flags.state || DEFAULT_STATE_PATH);
  const cmd = pos[0] || 'state';

  if (cmd === 'new') {
    const state = ENGINE.createInitialState(
      Number(flags.seed ?? Date.now() & 0xffffff),
      flags.bg || 'delivery_rider',
      Boolean(flags.endless)
    );
    saveStateFile(statePath, state);
    console.log(JSON.stringify({ ok: true, stateFile: statePath, state: buildSnapshot(state) }, null, 2));
    return;
  }

  if (cmd === 'state') {
    const state = fs.existsSync(statePath)
      ? loadStateFile(statePath)
      : ENGINE.createInitialState(1337, 'delivery_rider', false);
    console.log(JSON.stringify({ ok: true, stateFile: statePath, state: buildSnapshot(state) }, null, 2));
    return;
  }

  if (cmd === 'act') {
    const action = pos[1];
    let args = {};
    if (pos[2]) {
      args = JSON.parse(pos[2]);
    } else {
      for (const [k, v] of Object.entries(flags)) {
        if (k === 'state') continue;
        args[k] = typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
      }
    }
    const state = loadStateFile(statePath);
    const result = executeAction(state, action, args);
    saveStateFile(statePath, state);
    console.log(JSON.stringify({ ok: Boolean(result?.ok), result, state: buildSnapshot(state) }, null, 2));
    return;
  }

  console.error('Usage: node tools/playtest.mjs <new|state|act|--stdio> [options]');
  process.exit(1);
}

main();
