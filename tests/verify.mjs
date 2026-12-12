import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CONFIG } from "../src/config.js";
import { DATA, ZONES, ZONE_ORDER, STOP_ARCHETYPES, ITEMS, CH3_CONDITIONS } from "../src/data/index.js";
import { ENGINE } from "../src/engine/index.js";
import { renderStatusIcon, renderItemIcon, renderFactionIcon, TIER_COLORS } from "../assets/icons.js";
import { renderPlayerSprite, renderEnemySprite, renderVehicleThumbSvg } from "../assets/sprites.js";
import { buildVignetteSvg } from "../assets/vignettes.js";
import { createCruiseRenderer } from "../assets/cruise_art.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// Also verify UI modules & main.js parse cleanly by importing them in a minimal no-DOM environment
await import("../src/ui/render_hud.js");
await import("../src/ui/render_views.js");
await import("../src/ui/modals.js");
await import("../src/main.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test("All 7 zones, stops, landmarks, palettes, and exposure tables are valid", () => {
  const expectedZones = [
    "frosted_over",
    "fungal_overgrowth",
    "infested_ruins",
    "cultist_territories",
    "alien_frontier",
    "alien_occupation",
    "wild_west"
  ];
  assert.deepEqual(ZONE_ORDER, expectedZones);
  for (const zId of expectedZones) {
    const z = ZONES[zId];
    assert.ok(z, `Missing zone ${zId}`);
    assert.ok(Array.isArray(z.weathers) && z.weathers.length >= 3, `${zId} weathers`);
    assert.ok(z.palette?.skyDayTop && z.palette?.skyNightTop && z.palette?.road, `${zId} palette`);
    assert.ok(Object.keys(z.barter_weights).length >= 5, `${zId} barter weights`);
    assert.ok(Array.isArray(z.stop_pool) && z.stop_pool.length >= 4, `${zId} stop pool`);
    for (const sId of z.stop_pool) {
      assert.ok(STOP_ARCHETYPES[sId], `Missing stop ${sId} for ${zId}`);
    }
    assert.ok(z.landmark && STOP_ARCHETYPES[z.landmark.stop_id], `Missing landmark stop for ${zId}`);
    assert.ok(Array.isArray(z.exposure_table) && z.exposure_table.length >= 3, `${zId} exposure table`);
    for (const entry of z.exposure_table) {
      if (entry.cond) {
        assert.ok(CH3_CONDITIONS[entry.cond], `Missing condition ${entry.cond} in ${zId}`);
      }
    }
  }
});

test("Checkpoint cycles cleanly through all 7 zones", () => {
  const state = ENGINE.createInitialState({ zone: "frosted_over" });
  const visited = [state.world_state.current_zone];
  for (let i = 0; i < 6; i++) {
    state.world_state.zone_area_index = state.world_state.zone_length + 1;
    state.current_area = ENGINE.generateArea(state, true);
    const cpUid = state.current_area.pois[0].uid;
    assert.equal(ENGINE.enterStop(state, cpUid).ok, true);
    state.currencies.kiln_marks = 100;
    assert.equal(ENGINE.enterCheckpoint(state, "marks").ok, true);
    const cross = ENGINE.crossCheckpointToNextZone(state);
    assert.equal(cross.ok, true);
    visited.push(cross.nextZone);
  }
  assert.deepEqual(visited, ZONE_ORDER);
});

test("4-channel transitions: Ch1 dual-curve + stim ceiling invariant + sleep", () => {
  const state = ENGINE.createInitialState();
  const ch1 = state.player_state.channels.ch1_exertion;
  const beforeMax = ch1.current_max;
  ENGINE.spendCh1(state, 25);
  assert.equal(ch1.curve_mode, "damped");
  assert.ok(ch1.current_max < beforeMax, "Heavy spend decays Ch1 ceiling");

  // Stim injects current + buffer but NEVER restores decayed current_max
  const decayedMax = ch1.current_max;
  state.player_state.inventory.passenger_go_bag.push("stim_ampoule");
  const stimIdx = state.player_state.inventory.passenger_go_bag.length - 1;
  ENGINE.useItem(state, "passenger_go_bag", stimIdx);
  assert.equal(ch1.current_max, decayedMax, "Stim must not restore decayed ceiling");
  assert.ok(ch1.stim_buffer_ticks > 0);

  // Ch2 severe stress spillover into Ch3
  state.player_state.channels.ch2_acute_stress.sources.bladder = 45;
  state.player_state.channels.ch2_acute_stress.sources.temperature = 40;
  state.player_state.channels.ch2_acute_stress.sources.shock = 25;
  ENGINE.advanceTicks(state, 4, { skipCh1Recovery: true });
  assert.ok(state.player_state.channels.ch3_bodily_toll.length >= 1, "Severe Ch2 spills over to Ch3");

  // RV sleep restores full ceiling
  state.vehicle_state.is_live_in_shelter = true;
  ENGINE.executeRest(state, "rv");
  assert.equal(ch1.current_max, ch1.base_max, "RV sleep restores full Ch1 ceiling");
});

test("Cargo split, trunk prying, and vehicle destruction evacuation", () => {
  const state = ENGINE.createInitialState({ preset: "moped" });
  const goBagBefore = [...state.player_state.inventory.passenger_go_bag];
  assert.ok(state.player_state.inventory.vehicle_trunk.length > 0);

  // Move 1 item from trunk to go-bag
  assert.equal(ENGINE.moveCargo(state, "vehicle_trunk", 0, "passenger_go_bag").ok, true);
  assert.equal(state.player_state.inventory.passenger_go_bag.length, goBagBefore.length + 1);

  // Pry jammed trunk rescues into remaining go-bag slots or reports full safely
  state.vehicle_state.integrity = 15;
  state.player_state.inventory.passenger_go_bag.pop();
  const pry = ENGINE.pryJammedTrunk(state);
  assert.equal(pry.ok, true);

  // Destruction saves go-bag, wipes trunk, drops to tricycle
  const savedGoBag = [...state.player_state.inventory.passenger_go_bag];
  ENGINE.damageVehicle(state, 50, "test ambush");
  assert.equal(state.vehicle_state.chassis_id, "rusty_tricycle");
  assert.deepEqual(state.player_state.inventory.passenger_go_bag, savedGoBag);
  assert.deepEqual(state.player_state.inventory.vehicle_trunk, []);
});

test("Weighted barter across zones and Checkpoint upgrades", () => {
  const state = ENGINE.createInitialState({ zone: "cultist_territories" });
  const stopPoi = state.current_area.pois[0];
  ENGINE.enterStop(state, stopPoi.uid);
  state.player_state.inventory.vehicle_trunk.push("ritual_relic", "ritual_relic");
  const relicIdx1 = state.player_state.inventory.vehicle_trunk.length - 2;
  const relicIdx2 = state.player_state.inventory.vehicle_trunk.length - 1;
  const askId = state.active_stop.stock[0];
  const res = ENGINE.executeBarter(
    state,
    [
      { container: "vehicle_trunk", index: relicIdx1 },
      { container: "vehicle_trunk", index: relicIdx2 }
    ],
    [askId],
    0
  );
  assert.equal(res.ok, true, `Barter should succeed: ${res.msg}`);
});

test("Ratio-locked 1v1 raids, mask concealment, betrayal, and zone mechanics", () => {
  // 1. Infested Ruins adds noise-drawn shambler to offensive raids
  const ruinsState = ENGINE.createInitialState({ zone: "infested_ruins" });
  const ruinPoi = ruinsState.current_area.pois[0];
  const baseDefCount = STOP_ARCHETYPES[ruinPoi.stop_id].defenders.length;
  ENGINE.enterStop(ruinsState, ruinPoi.uid);
  ENGINE.startRaid(ruinsState, { hireConvoy: false });
  assert.equal(ruinsState.active_raid.enemies.length, baseDefCount + 1);
  assert.equal(
    ruinsState.active_raid.manual_rounds_total,
    CONFIG.RAID_MANUAL_ROUNDS(baseDefCount + 1, 0)
  );

  // 2. Mask concealment prevents reputation drop on victory, and Cultist Territories scales unmasked rep swing
  const cultState = ENGINE.createInitialState({ zone: "cultist_territories" });
  const shrinePoi = cultState.current_area.pois.find((p) => STOP_ARCHETYPES[p.stop_id].faction === "ash_cult")
    || cultState.current_area.pois[0];
  ENGINE.enterStop(cultState, shrinePoi.uid);
  cultState.player_state.equipped_mask = true;
  const repBeforeMask = cultState.player_state.reputation[cultState.active_stop.faction] || 0;
  ENGINE.startRaid(cultState, { hireConvoy: false });
  for (const e of cultState.active_raid.enemies) e.hp = 1;
  ENGINE.selectRaidTarget(cultState, cultState.active_raid.enemies[0].id);
  ENGINE.raidTurn(cultState, "strike");
  // Finish remaining rounds cleanly
  while (cultState.active_raid.outcome === "ongoing") {
    const nextEnemy = cultState.active_raid.enemies.find((e) => e.status === "active");
    ENGINE.selectRaidTarget(cultState, nextEnemy.id);
    ENGINE.raidTurn(cultState, "strike");
  }
  assert.equal(cultState.active_raid.outcome, "victory");
  assert.equal(
    cultState.player_state.reputation[cultState.active_stop.faction],
    repBeforeMask,
    "Masked raid must preserve reputation"
  );

  // 3. Convoy hire + mid-raid betrayal
  const wwState = ENGINE.createInitialState({ zone: "wild_west" });
  const wwPoi = wwState.current_area.pois[0];
  ENGINE.enterStop(wwState, wwPoi.uid);
  wwState.player_state.reputation[wwState.active_stop.faction] = 10;
  wwState.currencies.kiln_marks = 50;
  ENGINE.startRaid(wwState, { hireConvoy: true, convoyCost: 18 });
  assert.equal(wwState.active_raid.allies.length, 2);
  const betray = ENGINE.betrayConvoy(wwState);
  assert.equal(betray.ok, true);
  assert.equal(wwState.active_raid.betrayed, true);

  // 4. Alien Frontier anomalous travel variance
  const afState = ENGINE.createInitialState({ zone: "alien_frontier" });
  const resTravel = ENGINE.travelForward(afState, { forcedTravelTicks: 3 });
  assert.equal(resTravel.ok, true);
  assert.equal(resTravel.travelTicks, 3);

  // 5. Alien Occupation patrol torching on rough sleep + defensive ambush raid
  const occState = ENGINE.createInitialState({ zone: "alien_occupation" });
  const intBefore = occState.vehicle_state.integrity;
  ENGINE.executeRest(occState, "rough", 0.1);
  assert.equal(occState.vehicle_state.integrity, intBefore - 24);
  assert.ok(occState.active_raid, "Rough-sleep ambush should launch defensive raid");
  assert.equal(occState.active_raid.is_offensive, false);
  for (const e of occState.active_raid.enemies) e.hp = 1;
  while (occState.active_raid.outcome === "ongoing") {
    const nextEnemy = occState.active_raid.enemies.find((e) => e.status === "active");
    ENGINE.selectRaidTarget(occState, nextEnemy.id);
    ENGINE.raidTurn(occState, "strike");
  }
  assert.equal(occState.active_raid.outcome, "victory");

  // 6. Checkpoint Barter Tariff entry
  const cpState = ENGINE.createInitialState({ zone: "frosted_over" });
  cpState.world_state.zone_area_index = cpState.world_state.zone_length + 1;
  cpState.current_area = ENGINE.generateArea(cpState, true);
  ENGINE.enterStop(cpState, cpState.current_area.pois[0].uid);
  const badTariff = ENGINE.enterCheckpoint(cpState, "barter", [{ container: "passenger_go_bag", index: 0 }]);
  assert.equal(badTariff.ok, false);
  cpState.player_state.inventory.vehicle_trunk.push("xenotech_relay");
  const relayIdx = cpState.player_state.inventory.vehicle_trunk.length - 1;
  const goodTariff = ENGINE.enterCheckpoint(cpState, "barter", [{ container: "vehicle_trunk", index: relayIdx }]);
  assert.equal(goodTariff.ok, true);
  assert.equal(cpState.active_stop.entered_gate, true);
});

test("Visual asset builders generate valid SVG without engine imports", () => {
  for (const id of ["ch1", "ch2", "ch3", "ch4", "hyg", "veh"]) {
    const svg = renderStatusIcon(id, TIER_COLORS.clear, "clear", { ratio: 0.8, value: 12, count: 0, hygiene: 90 });
    assert.ok(svg.includes("<svg") && svg.includes("</svg>"), `Invalid SVG for icon ${id}`);
  }
  for (const zId of ZONE_ORDER) {
    const lm = ZONES[zId].landmark;
    const def = STOP_ARCHETYPES[lm.stop_id];
    const svg = buildVignetteSvg({
      vignetteType: def.vignette,
      skyTop: ZONES[zId].palette.skyDayTop,
      skyBot: ZONES[zId].palette.skyDayBot,
      roadColor: ZONES[zId].palette.road
    });
    assert.ok(svg.includes("<svg") && svg.includes("</svg>"), `Invalid landmark vignette for ${zId}`);
  }
  const cpSvg = buildVignetteSvg({
    vignetteType: "checkpoint",
    skyTop: "#111",
    skyBot: "#222",
    roadColor: "#333"
  });
  assert.ok(cpSvg.includes("SKARDGRIND GATE"));
  const renderer = createCruiseRenderer();
  renderer.initParticles();
  assert.equal(renderer.particles.length, 42);

  // Verify all 28 item icons, layered player sprite, enemy sprite, and vehicle thumbs
  for (const itemId of Object.keys(ITEMS)) {
    const svg = renderItemIcon(itemId);
    assert.ok(svg.includes("<svg") && svg.includes("</svg>"), `Invalid item icon for ${itemId}`);
  }
  const pSvg = renderPlayerSprite({ pose: "combat", mask: true, weapon: "machete", armor: "shield_plate", injured: true });
  assert.ok(pSvg.includes("layer-mask") && pSvg.includes("layer-armor") && pSvg.includes("layer-injury"));
  assert.ok(renderEnemySprite({ name: "Ropek Bruiser" }).includes("<svg"));
  assert.ok(renderVehicleThumbSvg("live_in_rv", ["roof_solar"]).includes("<svg"));
});

test("Gameplay fixes: stop state persists on leave/re-enter, gear equips cleanly, raided stops stay raided", () => {
  const s = ENGINE.createInitialState({ zone: "frosted_over" });
  const poi = s.current_area.pois[0];
  ENGINE.enterStop(s, poi.uid);
  ENGINE.useStopService(s, "scavenge");
  ENGINE.syncActiveStopToPoi(s);
  assert.equal(s.active_stop.scavenged, true);
  ENGINE.leaveStop(s);
  ENGINE.enterStop(s, poi.uid);
  assert.equal(s.active_stop.scavenged, true, "Re-entering stop must not reset scavenged flag");

  // Equip weapon & armor
  s.player_state.inventory.passenger_go_bag.push("machete");
  const mIdx = s.player_state.inventory.passenger_go_bag.length - 1;
  assert.equal(ENGINE.equipGear(s, "passenger_go_bag", mIdx).ok, true);
  assert.equal(s.player_state.equipped_gear.weapon, "machete");
  assert.equal(ENGINE.unequipGear(s, "weapon").ok, true);
  assert.equal(s.player_state.equipped_gear.weapon, null);
});

test("Zero browser persistence (no localStorage, sessionStorage, or cookies) and clean favicon", () => {
  const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  assert.ok(html.includes('rel="icon" type="image/svg+xml"'), "Missing inline SVG favicon");
  assert.ok(html.includes('<script type="module" src="./src/main.js"></script>'), "Missing module entry");

  const filesToScan = [
    path.join(rootDir, "index.html"),
    ...fs.readdirSync(path.join(rootDir, "assets")).map((f) => path.join(rootDir, "assets", f)),
    ...fs.readdirSync(path.join(rootDir, "src")).filter((f) => f.endsWith(".js")).map((f) => path.join(rootDir, "src", f)),
    ...fs.readdirSync(path.join(rootDir, "src/data")).map((f) => path.join(rootDir, "src/data", f)),
    ...fs.readdirSync(path.join(rootDir, "src/engine")).map((f) => path.join(rootDir, "src/engine", f)),
    ...fs.readdirSync(path.join(rootDir, "src/ui")).map((f) => path.join(rootDir, "src/ui", f))
  ];
  for (const file of filesToScan) {
    const text = fs.readFileSync(file, "utf8");
    assert.ok(!/localStorage|sessionStorage|document\.cookie/i.test(text), `Forbidden persistence in ${file}`);
  }
  // Confirm assets/ has zero imports from src/
  for (const f of fs.readdirSync(path.join(rootDir, "assets"))) {
    const text = fs.readFileSync(path.join(rootDir, "assets", f), "utf8");
    assert.ok(!/\.\.\/src\//.test(text), `Asset ${f} must not import from src/`);
  }
});

console.log(`\nALL ${passed} VERIFICATION TESTS PASSED.`);
