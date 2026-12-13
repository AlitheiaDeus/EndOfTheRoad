import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CONFIG } from "../src/config.js";
import { DATA, ZONES, ZONE_ORDER, HOSTILITY_TIERS, SETTLEMENT_TIERS, STOP_ARCHETYPES, ITEMS, CH3_CONDITIONS } from "../src/data/index.js";
import { ENGINE } from "../src/engine/index.js";
import { renderStatusIcon, renderItemIcon, renderUnitIcon, TIER_COLORS } from "../assets/icons.js";
import { renderPlayerSprite, renderEnemySprite, renderVehicleThumbSvg } from "../assets/sprites.js";
import { buildVignetteSvg } from "../assets/vignettes.js";
import { createCruiseRenderer } from "../assets/cruise_art.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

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

test("All 6 base environment zones, hostility tiers, settlement tiers, and stops are valid", () => {
  const expectedZones = ["permafrost", "drought", "storm", "mycelium_forest", "urban_ruins", "frontier"];
  assert.deepEqual(ZONE_ORDER, expectedZones);
  assert.ok(HOSTILITY_TIERS.calm && HOSTILITY_TIERS.tense && HOSTILITY_TIERS.dangerous && HOSTILITY_TIERS.lethal);
  assert.ok(SETTLEMENT_TIERS.large_city && SETTLEMENT_TIERS.open_camp);
  for (const zId of expectedZones) {
    const z = ZONES[zId];
    assert.ok(z && z.uiDark?.bg && z.uiLight?.bg, `Zone ${zId} palettes`);
    assert.ok(Array.isArray(z.stop_pool) && z.stop_pool.length >= 4, `${zId} stop pool`);
    for (const sId of z.stop_pool) assert.ok(STOP_ARCHETYPES[sId], `Missing stop ${sId}`);
    assert.ok(z.landmark && STOP_ARCHETYPES[z.landmark.stop_id], `Missing landmark for ${zId}`);
    for (const entry of z.exposure_table) {
      if (entry.cond) assert.ok(CH3_CONDITIONS[entry.cond], `Missing condition ${entry.cond}`);
    }
  }
});

test("Random starting zone, grounded courier starter loadout, and realistic medical tiers", () => {
  const seenZones = new Set();
  for (let i = 0; i < 40; i++) {
    const s = ENGINE.createInitialState();
    assert.equal(s.vehicle_state.chassis_id, "delivery_moped");
    assert.equal(s.world_state.hostility, "calm");
    assert.equal(s.world_state.travel_state, "cruising");
    assert.equal(Number.isInteger(s.world_state.time_minutes), true);
    seenZones.add(s.world_state.current_zone);
  }
  assert.ok(seenZones.size >= 3, "New runs should randomize starting base environment");

  // Starter courier should NOT have jerrycan or spare parts, and adhesive strips cannot cure Plasma Burn
  const s = ENGINE.createInitialState({ zone: "frontier" });
  assert.equal(ENGINE.hasItemAnywhere(s, "jerrycan"), false);
  assert.equal(ENGINE.hasItemAnywhere(s, "spare_parts"), false);
  assert.equal(ENGINE.hasItemAnywhere(s, "adhesive_bandages"), true);

  ENGINE.addCh3Condition(s, "plasma_burn");
  const stripIdx = s.player_state.inventory.passenger_go_bag.indexOf("adhesive_bandages");
  const badTreat = ENGINE.useItem(s, "passenger_go_bag", stripIdx);
  assert.equal(badTreat.ok, false, "Adhesive strips must not cure Plasma Burn");

  s.player_state.inventory.passenger_go_bag.push("bandage");
  const bandRes = ENGINE.useItem(s, "passenger_go_bag", s.player_state.inventory.passenger_go_bag.length - 1);
  assert.equal(bandRes.ok, false, "Regular Field Bandage must not cure Plasma Burn");

  s.player_state.inventory.passenger_go_bag.push("burn_gel");
  const gelRes = ENGINE.useItem(s, "passenger_go_bag", s.player_state.inventory.passenger_go_bag.length - 1);
  assert.equal(gelRes.ok, true, "Cryo Burn Gel cures Plasma Burn");
});

test("Integer-minute clock, Pull Over trunk lock, Camp setup, cooking/crafting, and Mycelium foraging", () => {
  const s = ENGINE.createInitialState({ zone: "mycelium_forest" });
  const t0 = s.world_state.time_minutes;

  // Trunk locked while cruising
  assert.equal(ENGINE.moveCargo(s, "vehicle_trunk", 0, "passenger_go_bag").ok, false);
  assert.equal(ENGINE.useItem(s, "vehicle_trunk", 0).ok, false);
  assert.equal(ENGINE.setupCamp(s).ok, false, "Cannot pitch camp while cruising");

  // Pull over spends integer minutes and unlocks trunk & camp
  assert.equal(ENGINE.pullOver(s).ok, true);
  assert.equal(s.world_state.time_minutes, t0 + CONFIG.MIN_PULL_OVER);
  assert.equal(ENGINE.moveCargo(s, "vehicle_trunk", 0, "passenger_go_bag").ok, true);

  // Forage mushrooms in Mycelium Forest
  assert.equal(ENGINE.forageMycelium(s).ok, true);
  assert.equal(ENGINE.hasItemAnywhere(s, "wild_mushroom"), true);

  // Set up camp -> cook warm meal -> break camp -> roll out
  assert.equal(ENGINE.setupCamp(s).ok, true);
  assert.equal(s.world_state.travel_state, "camped");
  assert.equal(ENGINE.campAction(s, "cook_meal").ok, true);
  assert.equal(ENGINE.hasItemAnywhere(s, "hot_ration"), true);
  assert.equal(ENGINE.breakCamp(s).ok, true);
  assert.equal(ENGINE.rollOut(s).ok, true);
  assert.equal(s.world_state.travel_state, "cruising");
  assert.equal(Number.isInteger(s.world_state.time_minutes), true);
});

test("Frontier warring alien factions: permanent enemy lock & language barrier", () => {
  const s = ENGINE.createInitialState({ zone: "frontier" });
  assert.equal(ENGINE.alignWithAlienFaction(s, "alien_enclave").ok, true);
  assert.ok(s.player_state.locked_hostile_factions.includes("alien_directorate"));
  assert.equal(ENGINE.alignWithAlienFaction(s, "alien_directorate").ok, false, "Rival alien faction stays permanently locked hostile");
});

test("Visual assets: unit micro-icons, all item icons, sized vehicle SVG, zero src imports", () => {
  for (const u of ["time", "fuel", "hull", "stamina", "poise", "attack", "armor", "barter", "points"]) {
    assert.ok(renderUnitIcon(u).includes("<svg"), `Invalid unit icon ${u}`);
  }
  for (const id of ["ch1", "ch2", "ch3", "ch4", "hyg", "veh"]) {
    assert.ok(renderStatusIcon(id, TIER_COLORS.clear, "clear", { ratio: 0.8, value: 12, count: 0, hygiene: 90 }).includes("<svg"));
  }
  for (const itemId of Object.keys(ITEMS)) {
    assert.ok(renderItemIcon(itemId).includes("<svg"), `Invalid icon for ${itemId}`);
  }
  const s = ENGINE.createInitialState({ zone: "storm" });
  assert.ok(renderPlayerSprite({ equipment: s.player_state.equipment }).includes("layer-helmet"));
  assert.ok(renderVehicleThumbSvg("delivery_moped").includes('width="120"'));
  assert.ok(renderEnemySprite({ name: "Directorate Sentinel" }).includes("<svg"));
  assert.ok(buildVignetteSvg({ vignetteType: "checkpoint", skyTop: "#111", skyBot: "#222", roadColor: "#333" }).includes("SKARDGRIND GATE"));
  const renderer = createCruiseRenderer();
  renderer.initParticles();
  assert.equal(renderer.particles.length, 42);
});

test("Zero browser persistence, no floating Mask button, no Tricycle starter, strict asset isolation", () => {
  const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  assert.ok(html.includes('rel="icon" type="image/svg+xml"'));
  assert.ok(html.includes("<title>MyLongDrive</title>"));
  assert.ok(!html.includes("btn-toggle-mask"));
  const modalsJs = fs.readFileSync(path.join(rootDir, "src/ui/modals.js"), "utf8");
  assert.ok(!modalsJs.includes("New Run (Tricycle)"), "Tricycle starter option must be removed");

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
  for (const f of fs.readdirSync(path.join(rootDir, "assets"))) {
    const text = fs.readFileSync(path.join(rootDir, "assets", f), "utf8");
    assert.ok(!/\.\.\/src\//.test(text), `Asset ${f} must not import from src/`);
  }
});

console.log(`\nALL ${passed} VERIFICATION TESTS PASSED.`);
