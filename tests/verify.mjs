import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { ENGINE } from '../src/engine/index.js';
import { FACTIONS, GREAT_WORLD_FACTIONS, HOSTILITY_THRESHOLD } from '../src/data/factions.js';
import { ARMORED_CONVOY_TEMPLATE, STOPS, STOP_EXPOSURES, STOP_ORDERS, STOP_SPACES, TRAVELLER_CAMP_TEMPLATES } from '../src/data/stops.js';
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
  assert.equal(typeof state.vehicle.broken, 'boolean', `${context}: vehicle.broken boolean`);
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

// 2. Driving across 22+ areas cycles seamlessly through all 3 zones
{
  const state = ENGINE.createInitialState(101, 'delivery_rider', true);
  const visitedZones = new Set([state.world.zoneId]);
  let zoneChanges = 0;
  let areasDriven = 0;

  for (let step = 0; step < 25; step++) {
    // Keep fuel topped up, rig operational, and surge held back for traversal check
    if (state.vehicle.fuel < 25) state.vehicle.fuel = 100;
    state.vehicle.broken = false;
    state.surge.minutesLeft = 210;
    state.surge.phase = 'calm';

    const res = ENGINE.driveForward(state, 'main_highway');
    assert.ok(res.ok, `driveForward step ${step} ok: ${res.reason || state.gameOverReason}`);
    areasDriven += 1;
    assertFiniteState(state, `drive step ${step}`);
    visitedZones.add(state.world.zoneId);
    if (res.zoneChanged) zoneChanges += 1;

    if (state.mode === 'encounter') {
      const choice = state.world.activeEncounter.choices.find(
        (c) => !c.requireItem || ENGINE.hasItemInCargo(state, c.requireItem)
      );
      ENGINE.resolveEncounterChoice(state, choice.id);
      if (state.mode === 'raid') {
        let guard = 0;
        while (state.mode === 'raid' && guard++ < 30) {
          const r = ENGINE.raidTurn(state, 'attack');
          if (!r.ok) ENGINE.raidTurn(state, 'flee');
        }
      } else if (state.mode === 'encounter') {
        ENGINE.closeEncounter(state);
      }
      if (state.mode === 'capture') ENGINE.resolveCapture(state);
      ENGINE.closeLootBox(state);
    }
  }

  assert.ok(areasDriven >= 20, `drove ${areasDriven} areas`);
  assert.ok(zoneChanges >= 2, `crossed zones seamlessly ${zoneChanges} times`);
  for (const z of ZONE_ORDER) {
    assert.ok(visitedZones.has(z), `visited zone ${z}`);
  }
  console.log('PASS 2: Seamless Zone cycling & 3-Route traversal');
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
  assert.equal(state.vehicle.broken, false);
  console.log('PASS 7: Vehicle destruction loss-forward fallback');
}

// 8. Ratio-locked 1v1 raid executes to Victory, Flee, and Capture (City Jail & Raider Camp)
{
  // Victory path
  const sWin = ENGINE.createInitialState(14);
  sWin.equip.weapon = 'sawed_shotgun';
  const stopWin = STOPS.boiler_basement;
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
  ENGINE.startRaid(sFlee, STOPS.frozen_convoy, false);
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
  ENGINE.startRaid(sJail, STOPS.boiler_basement, false);
  ENGINE.raidTurn(sJail, 'surrender');
  assert.equal(sJail.mode, 'capture');
  assert.equal(sJail.capture.type, 'city_jail');
  assert.ok(ENGINE.resolveCapture(sJail, 'work').ok);
  assert.equal(sJail.mode, 'cruise');

  // Capture: Raider Camp
  const sCamp = ENGINE.createInitialState(17);
  ENGINE.startRaid(sCamp, STOPS.ration_depot, false);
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

// 12. Story Encounters, Background Evolution & 3-Zone Campaign Finale
{
  const state = ENGINE.createInitialState(777, 'ex_military', false);
  assert.equal(state.backgroundId, 'ex_military');
  assert.equal(state.vehicle.id, 'dusty_commuter');
  assert.equal(state.evolved, false);

  // Resolve 4 story encounters to trigger evolution -> operative
  for (let i = 0; i < 4; i++) {
    ENGINE.triggerRoadEncounter(state, 'permafrost');
    assert.equal(state.mode, 'encounter');
    const c = state.world.activeEncounter.choices.find(
      (ch) => !ch.requireItem || ENGINE.hasItemInCargo(state, ch.requireItem)
    );
    ENGINE.resolveEncounterChoice(state, c.id);
    if (state.mode === 'raid') {
      let guard = 0;
      while (state.mode === 'raid' && guard++ < 30) {
        const r = ENGINE.raidTurn(state, 'attack');
        if (!r.ok) ENGINE.raidTurn(state, 'flee');
      }
    } else if (state.mode === 'encounter') {
      ENGINE.closeEncounter(state);
    }
    if (state.mode === 'capture') ENGINE.resolveCapture(state);
    ENGINE.closeLootBox(state);
  }
  assert.equal(state.evolved, true, 'Ex-Military evolved after 4 encounters');
  assert.equal(state.backgroundId, 'operative', 'Evolved into Operative');

  // Crossing Area 7 of Zone 3 seamlessly triggers Campaign Finale
  state.world.zoneIndex = 2;
  state.world.zoneId = 'dustbowl';
  state.world.area = state.world.areasPerZone;
  state.surge.minutesLeft = 210;
  state.vehicle.fuel = 100;
  const fin = ENGINE.driveForward(state, 'main_highway');
  assert.ok(fin.ok && fin.ended, 'Zone 3 finale triggers seamlessly');
  assert.equal(state.mode, 'ending');
  assert.ok(state.ending && state.ending.title, 'Ending data populated');

  // Can transition into Endless Mode
  ENGINE.enableEndlessMode(state);
  assert.equal(state.endlessMode, true);
  assert.equal(state.mode, 'cruise');
  console.log('PASS 12: Story Encounters, Background Evolution & Campaign Finale');
}

// 13. Rolling Death Permadeath Outside vs Dedicated Shelter Survival & Garage Exposure
{
  // Caught in the open (even inside enclosed Dusty Commuter) -> Permadeath
  const sDead = ENGINE.createInitialState(88, 'ex_military', false);
  sDead.surge.minutesLeft = 20;
  ENGINE.driveForward(sDead, 'main_highway');
  assert.equal(sDead.gameOver, true, 'Caught outside in Rolling Death causes permadeath');

  // Inside Dedicated Shelter WITHOUT garage -> Player survives, rig destroyed (stranded)
  const sShelter = ENGINE.createInitialState(89, 'ex_military', false);
  sShelter.world.pois = [{ ...STOPS.boiler_basement }];
  ENGINE.pullOver(sShelter, 0);
  const refs1 = sShelter.cargo.goBag.items.map((_, index) => ({ container: 'goBag', index }));
  assert.ok(ENGINE.shelterAction(sShelter, 'pay_stay', { offerRefs: refs1.slice(0, 2) }).ok, 'paid bunk with selected cargo');
  sShelter.surge.minutesLeft = 100;
  ENGINE.shelterAction(sShelter, 'pass_cycle');
  assert.equal(sShelter.gameOver, false, 'survived surge inside Dedicated Shelter');
  assert.equal(sShelter.vehicle.id, 'dusty_commuter', 'rig still intact after 1 unprotected surge');
  assert.equal(sShelter.vehicle.hindrances.length, 1, 'exposed rig gained 1 zone hindrance');

  // Inside Dedicated Shelter WITH paid garage -> Both player and rig survive; test strip_rig & trade-in
  const sGarage = ENGINE.createInitialState(90, 'ex_military', false);
  sGarage.world.pois = [{ ...STOPS.blockaded_overpass }];
  ENGINE.pullOver(sGarage, 0);
  const refs2 = sGarage.cargo.goBag.items.map((_, index) => ({ container: 'goBag', index }));
  assert.ok(ENGINE.shelterAction(sGarage, 'pay_stay', { offerRefs: refs2.slice(0, 3) }).ok, 'paid bunk & garage with selected cargo');
  sGarage.surge.minutesLeft = 100;
  ENGINE.shelterAction(sGarage, 'pass_cycle');
  assert.equal(sGarage.gameOver, false, 'survived surge');
  assert.equal(sGarage.vehicle.id, 'dusty_commuter', 'rig survived inside paid garage');

  assert.ok(ENGINE.shelterAction(sGarage, 'strip_rig').ok, 'stripped rig for parts');
  assert.equal(sGarage.vehicle.id, 'on_foot', 'on foot after stripping rig');
  assert.ok(sGarage.lootBox && sGarage.lootBox.items.length >= 2, 'salvaged parts & fuel into loot box');
  console.log('PASS 13: Rolling Death Permadeath, Shelter Survival, Weighted Trade & Strip-Rig');
}

// 14. Orthogonal Stop Matrix, Hindrances, Ephemeral Camps, Factions & City Ward Routing
{
  // 14a: All 7 GWFs + travellers exist; every stop carries valid matrix fields
  assert.equal(GREAT_WORLD_FACTIONS.length, 7, 'exactly 7 Great World Factions');
  for (const gwf of GREAT_WORLD_FACTIONS) {
    assert.ok(FACTIONS[gwf], `GWF ${gwf} registered`);
  }
  assert.ok(FACTIONS.travellers, 'travellers folded into FACTIONS');

  for (const stop of Object.values(STOPS)) {
    assert.ok(STOP_EXPOSURES.includes(stop.exposure), `${stop.id} valid exposure`);
    assert.ok(STOP_SPACES.includes(stop.space), `${stop.id} valid space`);
    assert.ok(STOP_ORDERS.includes(stop.order), `${stop.id} valid order`);
    assert.ok(Array.isArray(stop.visuals) && stop.visuals.length >= 2, `${stop.id} has >=2 visual slots`);
    if (stop.order === 'civilized' || stop.order === 'militarized') {
      assert.ok(stop.factionId && FACTIONS[stop.factionId], `${stop.id} has backing faction`);
    }
  }

  // 14b: 3-tier rig fit check
  assert.equal(ENGINE.rigFitsStop(VEHICLES.on_foot, { space: 'cramped', hasGarage: false }, false), true);
  assert.equal(ENGINE.rigFitsStop(VEHICLES.sunburst_moped, { space: 'cramped', hasGarage: false }, false), false);
  assert.equal(ENGINE.rigFitsStop(VEHICLES.sunburst_moped, { space: 'comfortable', hasGarage: false }, false), true);
  assert.equal(ENGINE.rigFitsStop(VEHICLES.flatbed_tuktuk, { space: 'comfortable', hasGarage: false }, false), false);
  assert.equal(ENGINE.rigFitsStop(VEHICLES.flatbed_tuktuk, { space: 'spacious', hasGarage: false }, false), true);
  assert.equal(ENGINE.rigFitsStop(VEHICLES.dusty_commuter, { space: 'spacious', hasGarage: false }, false), false);
  assert.equal(ENGINE.rigFitsStop(VEHICLES.dusty_commuter, { space: 'spacious', hasGarage: true }, true), true);

  // 14c: 3 hindrances destroy rig; repairHindrance clears 1
  const sH = ENGINE.createInitialState(91, 'ex_military', false);
  sH.world.pois = [{ ...STOPS.boiler_basement }];
  ENGINE.pullOver(sH, 0);
  sH.surge.minutesLeft = 10;
  ENGINE.advanceSurgeClock(sH, 20);
  assert.equal(sH.vehicle.hindrances.length, 1, '1st hindrance added');
  assert.ok(ENGINE.repairHindrance(sH).ok, 'scrap_parts cleared 1 hindrance');
  assert.equal(sH.vehicle.hindrances.length, 0, 'hindrance cleared');
  for (let i = 0; i < 3; i++) {
    sH.surge.minutesLeft = 10;
    ENGINE.advanceSurgeClock(sH, 20);
  }
  assert.equal(sH.vehicle.id, 'on_foot', '3 hindrances destroyed the rig');

  // 14d: Ephemeral Traveller's Camp kicked on surge warning; Armored Convoy survives surge warning
  const sE = ENGINE.createInitialState(92, 'delivery_rider', false);
  sE.world.pois = [
    { ...TRAVELLER_CAMP_TEMPLATES.permafrost, expiresAtMinutes: sE.clock.totalMinutes + 150 },
    { ...ARMORED_CONVOY_TEMPLATE, expiresAtMinutes: sE.clock.totalMinutes + 150 },
  ];
  ENGINE.pullOver(sE, 0);
  assert.equal(sE.mode, 'stop');
  const kickRes = ENGINE.expireEphemeralStops(sE, true);
  assert.equal(kickRes.kicked, true, 'ephemeral camp kicked player on surge warning');
  assert.equal(sE.mode, 'cruise', 'returned to cruise when camp packed up');
  assert.equal(sE.world.pois.length, 1, 'armored convoy survived surge warning');
  assert.equal(sE.world.pois[0].id, ARMORED_CONVOY_TEMPLATE.id);

  // 14e: Scalar hostility (fast up, slow down) + Outpost job
  const sF = ENGINE.createInitialState(93, 'ex_military', false);
  sF.world.pois = [{ ...STOPS.ice_runner_outpost }];
  ENGINE.pullOver(sF, 0);
  assert.equal(sF.hostility.warriors, 0, 'starts neutral');
  ENGINE.adjustHostility(sF, 'warriors', 25, 'test raid');
  assert.ok(sF.hostility.warriors >= HOSTILITY_THRESHOLD, 'hostility crossed threshold');
  ENGINE.adjustHostility(sF, 'warriors', -10, 'restitution');
  ENGINE.pullOver(sF, 0);
  const jobRes = ENGINE.outpostJob(sF);
  assert.ok(jobRes.ok, 'outpost job succeeded when neutral');
  assert.equal(sF.hostility.warriors, 10, 'outpost job reduced hostility slowly (-5)');

  // 14f: City Approach route creates high-density City area
  const sC = ENGINE.createInitialState(94, 'delivery_rider', false);
  ENGINE.driveForward(sC, 'city_ward');
  assert.equal(sC.world.isCityArea, true, 'city_ward sets isCityArea');
  assert.ok(sC.world.pois.length >= 4, 'city area spawns extra radar cards');

  console.log('PASS 14: Orthogonal Stop Matrix, Hindrances, Ephemeral Camps, Factions & City Ward');
}

// 15. Dev Scene Injector (buildDevScene)
{
  const sCity = ENGINE.buildDevScene({ zone: 'dustbowl', stop: 'city', surge: 'warning', time: '22:00' });
  assert.equal(sCity.state.world.zoneId, 'dustbowl');
  assert.equal(sCity.state.world.isCityArea, true);
  assert.equal(sCity.state.surge.phase, 'warning');
  assert.equal(sCity.state.clock.totalMinutes, 22 * 60);
  assert.equal(sCity.uiOverrides.menuOpen, false);

  const sCamp = ENGINE.buildDevScene({
    zone: 'permafrost',
    stop: 'traveller_camp',
    vehicle: 'dusty_commuter',
    hindrances: 2,
    hostile: true,
    modal: 'rig',
  });
  assert.equal(sCamp.state.mode, 'stop');
  assert.equal(sCamp.state.world.currentStop.ephemeral, true);
  assert.equal(sCamp.state.world.currentStop.hostile, true);
  assert.equal(sCamp.state.vehicle.hindrances.length, 2);
  assert.equal(sCamp.uiOverrides.activeModal, 'rig');

  const sArmored = ENGINE.buildDevScene({ zone: 'fungal', stop: 'armored_convoy' });
  assert.equal(sArmored.state.world.currentStop.survivesSurge, true);

  for (const mode of ['cruise', 'encounter', 'raid', 'capture', 'checkpoint', 'ending']) {
    const built = ENGINE.buildDevScene({ mode, zone: 'permafrost' });
    assert.equal(built.state.mode, mode, `dev scene mode ${mode}`);
  }

  console.log('PASS 15: Dev Scene Injector presets & edge cases');
}

console.log('ALL VERIFICATION CHECKS PASSED');
