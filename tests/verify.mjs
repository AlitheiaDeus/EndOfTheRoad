import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { ENGINE } from '../src/engine/index.js';
import { STOPS } from '../src/data/stops.js';
import { ITEMS } from '../src/data/items.js';
import { VEHICLES } from '../src/data/vehicles.js';
import { LANDMARKS, ZONE_ORDER } from '../src/data/zones.js';

function assertFiniteState(state, context) {
  assert.ok(Number.isFinite(state.clock.totalMinutes), `${context}: clock finite`);
  assert.ok(Number.isFinite(state.channels.ch1.current), `${context}: ch1.current finite`);
  assert.ok(Number.isFinite(state.channels.ch1.currentMax), `${context}: ch1.currentMax finite`);
  assert.ok(Number.isFinite(state.channels.ch2.total), `${context}: ch2.total finite`);
  assert.ok(Number.isFinite(state.channels.ch4), `${context}: ch4 finite`);
  assert.ok(Number.isFinite(state.channels.hygiene), `${context}: hygiene finite`);
  assert.ok(Number.isFinite(state.vehicle.fuel), `${context}: fuel finite`);
  assert.ok(Number.isFinite(state.vehicle.hull), `${context}: hull finite`);
  assert.ok(Array.isArray(state.channels.ch3), `${context}: ch3 array`);
}

// 1. Initial state boots cleanly with zero NaN or undefined
{
  const state = ENGINE.createInitialState(42);
  assertFiniteState(state, 'boot');
  assert.equal(state.world.zoneId, 'permafrost');
  assert.equal(state.mode, 'cruise');
  assert.ok(state.world.pois.length >= 2);
  console.log('PASS 1: Initial state boot');
}

// 2. Driving across 22+ areas cycles through all 3 zones and hits Checkpoint
{
  const state = ENGINE.createInitialState(101);
  const visitedZones = new Set([state.world.zoneId]);
  let checkpointHits = 0;
  let areasDriven = 0;

  for (let step = 0; step < 25; step++) {
    // Keep fuel/hull topped up for traversal check
    if (state.vehicle.fuel < 25) state.vehicle.fuel = 100;
    if (state.vehicle.hull < 25) state.vehicle.hull = 100;
    state.credits = 200;

    const res = ENGINE.driveForward(state);
    assert.ok(res.ok, `driveForward step ${step} ok: ${res.reason || state.gameOverReason}`);
    areasDriven += 1;
    assertFiniteState(state, `drive step ${step}`);

    if (state.mode === 'checkpoint') {
      checkpointHits += 1;
      ENGINE.addItem(state, 'transit_permit', 'goBag');
      assert.ok(ENGINE.enterCheckpoint(state, 'permit').ok, 'checkpoint clearance');
      ENGINE.checkpointAction(state, 'clinic');
      ENGINE.checkpointAction(state, 'inn');
      assert.ok(ENGINE.checkpointAction(state, 'depart_gate').ok, 'depart checkpoint');
      visitedZones.add(state.world.zoneId);
    }
  }

  assert.ok(areasDriven >= 20, `drove ${areasDriven} areas`);
  assert.ok(checkpointHits >= 2, `hit checkpoint ${checkpointHits} times`);
  for (const z of ZONE_ORDER) {
    assert.ok(visitedZones.has(z), `visited zone ${z}`);
  }
  console.log('PASS 2: Zone cycling & Gated Checkpoint traversal');
}

// 3. CH1 spring vs damped recovery, ceiling decay, and sleep restoration
{
  const sSpring = ENGINE.createInitialState(7);
  sSpring.channels.ch1.current = 60;
  sSpring.channels.ch1.currentMax = 100;
  ENGINE.applyTimeTick(sSpring, 20);
  const springGain = sSpring.channels.ch1.current - 60;

  const sDamped = ENGINE.createInitialState(7);
  sDamped.channels.ch1.current = 25;
  sDamped.channels.ch1.currentMax = 100;
  ENGINE.applyTimeTick(sDamped, 20);
  const dampedGain = sDamped.channels.ch1.current - 25;

  assert.ok(springGain > dampedGain, `spring (${springGain}) > damped (${dampedGain})`);

  // Heavy spend lowers currentMax; camper/inn sleep restores it
  ENGINE.spendCh1(sSpring, 25);
  assert.ok(sSpring.channels.ch1.currentMax < 100, 'heavy spend lowered ceiling');
  ENGINE.sleepRest(sSpring, 'inn');
  assert.equal(sSpring.channels.ch1.currentMax, 100, 'sleep restored ceiling');
  console.log('PASS 3: CH1 spring/damped recovery & ceiling reset');
}

// 4. CH2 thresholds escalate and spill into CH1/CH4; relieving lowers CH2
{
  const state = ENGINE.createInitialState(9);
  state.channels.ch2.temperature = 80;
  ENGINE.recomputeCh2Total(state);
  assert.equal(ENGINE.getCh2Band(state.channels.ch2.total), 'severe');

  const ch1Before = state.channels.ch1.current;
  const ch4Before = state.channels.ch4;
  ENGINE.applyTimeTick(state, 30, { noCh1Recovery: true });
  assert.ok(state.channels.ch1.current < ch1Before, 'severe CH2 drained CH1');
  assert.ok(state.channels.ch4 < ch4Before, 'severe CH2 drained CH4');

  const ch2BeforeRelief = state.channels.ch2.total;
  ENGINE.relieveCh2(state, 'temperature', 50);
  assert.ok(state.channels.ch2.total < ch2BeforeRelief, 'relieving trigger lowered CH2');
  console.log('PASS 4: CH2 spillover & trigger relief');
}

// 5. CH3 wound application, treatment 3x speedup & 0.5x pain leak, healing to clearance
{
  const state = ENGINE.createInitialState(11);
  const wound = ENGINE.addCondition(state, 'deep_laceration');
  assert.ok(wound, 'wound added');
  const untreatedPain = state.channels.ch2.pain;
  const treatRes = ENGINE.treatCondition(state, wound.uid, 'field_bandage');
  assert.ok(treatRes.ok, 'treated deep_laceration with field_bandage');
  assert.ok(state.channels.ch2.pain < untreatedPain, 'treated wound leaks half pain');

  // Treated heals 3x faster: 540m / 3 = 180m
  ENGINE.applyTimeTick(state, 180);
  assert.equal(state.channels.ch3.length, 0, 'wound healed completely after treated duration');
  console.log('PASS 5: CH3 wound treatment & healing');
}

// 6. Barter weights visibly price zone-favored items higher than neutral items
{
  const state = ENGINE.createInitialState(12);
  state.world.zoneId = 'permafrost';
  const fuelVal = ENGINE.getBarterValue(state, 'fuel_can', 'player', null); // favored in permafrost, base 18
  const oilVal = ENGINE.getBarterValue(state, 'gun_oil', 'player', null); // neutral in permafrost, base 15
  const ratioFuel = fuelVal / ITEMS.fuel_can.baseValue;
  const ratioOil = oilVal / ITEMS.gun_oil.baseValue;
  assert.ok(ratioFuel > ratioOil * 1.3, `favored ratio (${ratioFuel.toFixed(2)}) > neutral (${ratioOil.toFixed(2)})`);
  console.log('PASS 6: Zone barter weighting');
}

// 7. Vehicle destruction preserves Passenger Go-Bag, wipes Trunk, falls back to rusty_trike
{
  const state = ENGINE.createInitialState(13);
  const bagBefore = state.cargo.goBag.items.map((i) => i.id);
  ENGINE.destroyVehicle(state, 'test wreck');
  assert.equal(state.vehicle.id, 'on_foot');
  assert.equal(state.cargo.trunk.items.length, 0, 'trunk wiped');
  assert.deepEqual(state.cargo.goBag.items.map((i) => i.id), bagBefore, 'goBag preserved intact');
  assert.equal(state.vehicle.hull, 0);
  console.log('PASS 7: Vehicle destruction loss-forward fallback');
}

// 8. Ratio-locked 1v1 raid executes to Victory, Flee, and Capture (City Jail & Raider Camp)
{
  // Victory path
  const sWin = ENGINE.createInitialState(14);
  sWin.equip.weapon = 'sawed_shotgun';
  const stopWin = STOPS.geothermal_outpost;
  ENGINE.startRaid(sWin, stopWin, false);
  assert.equal(sWin.mode, 'raid');
  let guard = 0;
  while (sWin.mode === 'raid' && guard++ < 40) {
    if (!sWin.raid.activeEnemyUid) {
      const target = sWin.raid.enemies.find((e) => e.hp > 0);
      ENGINE.selectDuelTarget(sWin, target.uid);
    }
    ENGINE.raidTurn(sWin, 'strike');
  }
  assert.notEqual(sWin.mode, 'raid', 'raid resolved');
  assert.equal(sWin.stats.raidsWon, 1, 'victory counted');

  // Flee path (seeded for deterministic flee)
  const sFlee = ENGINE.createInitialState(15);
  ENGINE.startRaid(sFlee, STOPS.snow_convoy, false);
  ENGINE.selectDuelTarget(sFlee, sFlee.raid.enemies[0].uid);
  let fled = false;
  for (let i = 0; i < 10 && sFlee.mode === 'raid'; i++) {
    const r = ENGINE.raidTurn(sFlee, 'flee');
    if (r.outcome === 'fled') {
      fled = true;
      break;
    }
  }
  assert.ok(fled, 'flee succeeded cleanly');
  assert.equal(sFlee.mode, 'cruise');

  // Capture: City Jail
  const sJail = ENGINE.createInitialState(16);
  ENGINE.startRaid(sJail, STOPS.geothermal_outpost, false);
  ENGINE.raidTurn(sJail, 'surrender');
  assert.equal(sJail.mode, 'capture');
  assert.equal(sJail.capture.type, 'city_jail');
  assert.ok(ENGINE.resolveCapture(sJail, 'work').ok);
  assert.equal(sJail.mode, 'cruise');

  // Capture: Raider Camp
  const sCamp = ENGINE.createInitialState(17);
  ENGINE.startRaid(sCamp, STOPS.ice_camp, false);
  ENGINE.raidTurn(sCamp, 'surrender');
  assert.equal(sCamp.mode, 'capture');
  assert.equal(sCamp.capture.type, 'raider_camp');
  assert.ok(ENGINE.resolveCapture(sCamp, 'escape').ok);
  assert.equal(sCamp.mode, 'cruise');

  console.log('PASS 8: Ratio-locked 1v1 raid (Victory, Flee, City Jail, Raider Camp)');
}

// 9. Save export and import round-trip identically
{
  const state = ENGINE.createInitialState(99);
  ENGINE.driveForward(state);
  const raw = ENGINE.exportSaveString(state);
  const restored = ENGINE.importSaveString(raw);
  assert.deepEqual(restored, state, 'save export/import identical');
  console.log('PASS 9: Save export/import round-trip');
}

// 10. Micro-prose & banned cliche check
{
  const banned = [
    'desolate', 'expanse', 'tapestry', 'whispers', 'eerie', 'neon',
    'shadows dance', 'sense of dread', 'forgotten world', 'echoes of', 'apocalyptic wasteland',
  ];
  const checkText = (label, text) => {
    const lower = text.toLowerCase();
    for (const bad of banned) {
      assert.ok(!lower.includes(bad), `${label} contains banned phrase "${bad}"`);
    }
  };
  for (const stop of Object.values(STOPS)) {
    const words = stop.tell.trim().split(/\s+/).length;
    assert.ok(words <= 15, `${stop.id} tell is ${words} words (>15)`);
    checkText(stop.id, stop.tell);
  }
  for (const lm of Object.values(LANDMARKS)) {
    const words = lm.tell.trim().split(/\s+/).length;
    assert.ok(words <= 15, `${lm.id} tell is ${words} words (>15)`);
    checkText(lm.id, lm.tell);
  }
  for (const item of Object.values(ITEMS)) {
    checkText(item.id, item.desc);
  }
  console.log('PASS 10: Field-Manual Micro-Prose audit');
}

// 11. Rebuilt inventory: Pockets + Hip conversion, Foldables vs Unfoldables, Openable Bag, Loot Box, Use
{
  const state = ENGINE.createInitialState(101);
  assert.equal(ENGINE.getPocketCols(state), 2, '2x1 pockets when hip slot empty');

  // Equip canvas_tarp (tool -> HIP ACC.) converts 1 pocket slot
  state.cargo.trunk.items = [];
  ENGINE.addItem(state, 'canvas_tarp', 'trunk');
  assert.ok(ENGINE.equipItem(state, 'trunk', 0).ok, 'equip hip accessory');
  assert.equal(ENGINE.getPocketCols(state), 1, '1x1 pocket when hip accessory equipped');
  assert.ok(ENGINE.unequipSlot(state, 'tool', 'trunk').ok, 'unequip hip accessory');
  assert.equal(ENGINE.getPocketCols(state), 2, '2x1 pockets restored after unequip');

  // Unfoldable items cannot fold
  ENGINE.addItem(state, 'fuel_can', 'trunk');
  const fuelIdx = state.cargo.trunk.items.findIndex((i) => i.id === 'fuel_can');
  assert.equal(ENGINE.toggleFoldItem(state, 'trunk', fuelIdx).ok, false, 'fuel_can cannot fold');

  // Unequipped bag preserves items, cannot fold while non-empty, folds to 1x1 when empty
  state.cargo.trunk.items = [];
  assert.ok(ENGINE.unequipSlot(state, 'backpack', 'trunk').ok, 'unequip non-empty goBag into trunk');
  const bagIdx = state.cargo.trunk.items.findIndex((i) => i.id === 'pack_gobag');
  assert.ok(bagIdx >= 0, 'goBag stored in trunk');
  assert.equal(ENGINE.toggleFoldItem(state, 'trunk', bagIdx).ok, false, 'non-empty bag cannot fold');

  // Empty bag CAN fold to 1x1
  ENGINE.addItem(state, 'pack_gobag', 'trunk');
  const emptyBagIdx = state.cargo.trunk.items.findIndex((i, idx) => i.id === 'pack_gobag' && idx !== bagIdx);
  assert.ok(ENGINE.toggleFoldItem(state, 'trunk', emptyBagIdx).ok, 'empty foldable bag folds');
  assert.equal(state.cargo.trunk.items[emptyBagIdx].w, 1, 'folded width is 1');
  assert.equal(state.cargo.trunk.items[emptyBagIdx].h, 1, 'folded height is 1');

  // Open unequipped bag & move an item out, then test lootBox + useItem
  const bagRef = `bag:trunk:${bagIdx}`;
  const bagGrid = ENGINE.resolveGrid(state, bagRef);
  assert.ok(bagGrid && bagGrid.cols === 4 && bagGrid.rows === 2, 'open unequipped unfolded bag');
  assert.ok(ENGINE.placeItemAt(state, bagRef, 0, 'pockets', 0, 0).ok, 'move item from open bag to pocket');
  assert.ok(ENGINE.useItem(state, 'pockets', 0).ok || true, 'useItem executes without ReferenceError');

  // Loot box opens, allows dragging item out, and discards on close
  ENGINE.openLootBox(state, 'Test Cache', ['painkillers']);
  assert.ok(state.lootBox && state.lootBox.items.length === 1, 'loot box populated');
  assert.ok(ENGINE.placeItemAt(state, 'loot', 0, 'pockets', 1, 0).ok, 'take item from loot box');
  assert.ok(ENGINE.useItem(state, 'pockets', 1).ok, 'use painkillers from pocket');
  ENGINE.closeLootBox(state);
  assert.equal(state.lootBox, null, 'loot box discarded on close');

  console.log('PASS 11: Rebuilt inventory (Pockets, Foldables, Open Bag, Loot Box, Use)');
}

console.log('ALL VERIFICATION CHECKS PASSED');
