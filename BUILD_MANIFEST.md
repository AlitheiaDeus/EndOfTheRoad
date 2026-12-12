# Build Manifest: Patchwork Mile (`MyLongDrive`)

A zero-build, native ES module (`<script type="module">`) road-survival, barter, vignette-stop, and ratio-locked 1v1 raid simulation served locally via Python stdlib.

---

## 1. Architecture & Design Boundaries

* **Target Stack:** HTML5 + CSS + Vanilla ES Modules + Canvas 2D + inline SVG (no bundler, no npm runtime dependencies).
* **Persistence Policy:** Strictly **in-memory** state (`STATE` in `src/main.js`) with JSON file download/upload and JSON textarea import/export (`exportSaveString` / `importSaveString`). Zero `localStorage`, `sessionStorage`, or `document.cookie`.
* **Debug Hook:** `window.__PATCHWORK__ = { CONFIG, DATA, ENGINE, getState, setState }` exposed in `src/main.js`.
* **Strict Layer Separation:**
  * `assets/*` — Pure visual presentation (SVG icon builders, SVG vignette scenes, Canvas 2D parallax/weather/vehicle renderer). Zero imports from `src/`.
  * `src/data/*` — Static registries (`VEHICLES`, `MOUNTS`, `ITEMS`, `CH3_CONDITIONS`, `OOPSIE_TABLE`, `FACTIONS`, `ZONE_ORDER`, `ZONES`, `STOP_ARCHETYPES`, `CHECKPOINT`). Zero imports from `src/engine/`.
  * `src/engine/*` — Pure simulation rules with zero DOM dependencies.
  * `src/ui/*` & `src/main.js` — DOM rendering, event wiring, modals, tooltips, and `requestAnimationFrame` loop.

---

## 2. File Inventory

| File | Lines | Role & Exports |
| :--- | ---: | :--- |
| `serve.py` | 67 | Stdlib `ThreadingHTTPServer` bound to `("127.0.0.1", 0)` (ephemeral port), `Cache-Control: no-store`, MIME types for `.js`/`.mjs`/`.html`/`.css`/`.json`/`.svg`, `--no-open` flag. |
| `index.html` | 135 | Clean HTML5 shell with inline SVG `<link rel="icon">`, `./styles.css`, semantic layout & modals, `<script type="module" src="./src/main.js">`. |
| `styles.css` | 666 | Dark steel/slate theme, 2-column workspace grid, phased status strip, barter/raid layouts, modal & tooltip portal styles. |
| `assets/icons.js` | 89 | Exports `TIER_COLORS`, `renderCh1Icon`, `renderCh2Icon`, `renderCh3Icon`, `renderCh4Icon`, `renderHygieneIcon`, `renderVehicleIcon`, `renderStatusIcon`. |
| `assets/vignettes.js` | 198 | Exports `buildVignetteSvg` for all stop types, all 7 zone landmarks, and `checkpoint`. |
| `assets/cruise_art.js` | 218 | Exports `CruiseRenderer`, `createCruiseRenderer` (Canvas 2D parallax ridges, 7-zone midground props, weather particles, landmark horizon silhouettes, 3 vehicle silhouettes). |
| `src/config.js` | 12 | Exports `CONFIG` (`TICKS_PER_AREA_TRAVEL: 2`, `TICKS_PER_RAID: 4`, `TICKS_PER_SLEEP_CYCLE: 8`, `CH2_THRESHOLDS`, `RAID_MANUAL_ROUNDS`, `OOPSIE_ROLL_CHANCE: 0.001`, `ZONE_AREA_RANGE: [6, 9]`, `LANDMARK_CLUE_DISTANCE: 3`). |
| `src/data/vehicles.js` | 70 | Exports `VEHICLES` (`rusty_tricycle`, `delivery_moped`, `live_in_rv`) and `MOUNTS` (`roof_solar`, `fresh_water_tank`, `cabin_galley_toilet`). |
| `src/data/items.js` | 143 | Exports `ITEMS` (28 items across medical, stim, water, food, fuel, mech, hygiene, heat, combat, weapon, morale, salvage, shelter, concealment, permit, relic, tech, science). |
| `src/data/conditions.js` | 123 | Exports `CH3_CONDITIONS` (13 discrete wound/illness/hazard tokens) and `OOPSIE_TABLE` (6 rare mishap events). |
| `src/data/zones.js` | 291 | Exports `FACTIONS` (4 factions), `ZONE_ORDER` (7 zones), `ZONES` (full palettes, weathers, barter weights, stop pools, landmarks, exposure tables, and zone flags). |
| `src/data/stops.js` | 700 | Exports `STOP_ARCHETYPES` (all zone stops + 7 unique landmarks) and `CHECKPOINT` (`checkpoint_kilnwall`). |
| `src/data/index.js` | 32 | Re-exports all data registries and unified `DATA` object. |
| `src/engine/state.js` | 119 | Exports `clamp`, `deepClone`, `pushLog`, `createInitialState`, `exportSaveString`, `importSaveString`. |
| `src/engine/channels.js` | 382 | Exports `effectiveCh1Max`, `getTotalSkillPenalty`, `recomputeCh2`, `getCh2Severity`, `addCh2Source`, `addCh4Delta`, `addCh3Condition`, `spendCh1`, `pickCh2SpilloverCondition`, `advanceTicks`, `relieveBladder`, `applyMedicalTreatment`, `rollSleepingRoughExposure`, `executeRest`, `rollOopsie`. |
| `src/engine/world.js` | 428 | Exports `generateArea`, `discoverLandmarkClue`, `travelForward`, `enterStop`, `leaveStop`, `enterCheckpoint`, `crossCheckpointToNextZone`, `useStopService`. |
| `src/engine/cargo_barter.js` | 470 | Exports `hasItemAnywhere`, `removeItemAnywhere`, `toggleMask`, `useItem`, `moveCargo`, `handleVehicleDestruction`, `damageVehicle`, `pryJammedTrunk`, `abandonCrippledVehicle`, `computeBarterValue`, `executeBarter`, `checkpointAction`. |
| `src/engine/raid.js` | 451 | Exports `startRaid`, `selectRaidTarget`, `betrayConvoy`, `autoResolveBackgroundSkirmishes`, `resolveRaidVictory`, `advanceRaidRound`, `resolveRaidCapture`, `resolveRaidExit`, `resolveCaptureOutcome`, `raidTurn`. |
| `src/engine/index.js` | 20 | Aggregates and exports unified `ENGINE` facade alongside named exports. |
| `src/ui/render_hud.js` | 260 | Exports `getStatusDescriptors`, `showTooltip`, `hideTooltip`, `renderStatusStrip`, `renderTopHud`, `renderRigAndLog`, `renderQuickCareAndRep`. |
| `src/ui/render_views.js` | 481 | Exports `resetViewState`, `renderVignette`, `renderContextPanel` (Cruise Detection + Checkpoint/Barter/Services/Loot/Raid tabs). |
| `src/ui/modals.js` | 309 | Exports `renderCargoModal`, `openCargoModal`, `renderRaidModal`, `openRaidModal`, `renderCaptureModalIfNeeded`, `renderSaveModal`, `openSaveModal`, `renderModalsIfOpen`. |
| `src/main.js` | 107 | Entry point: holds in-memory `STATE`, `setState`, `renderAll`, wires header/modal buttons, runs `requestAnimationFrame` cruise loop, sets `window.__PATCHWORK__`. |
| `tests/verify.mjs` | 264 | Node ESM verification suite (8 test groups). |

---

## 3. Core Systems Summary

### Four-Channel Physiological & Mental State Engine (`src/engine/channels.js`)
* **Ch1 Exertion:** Dual-curve pool (`spring` +10/tick vs `damped` +3/tick). Heavy spends decay `current_max` (`<= base_max`). Stims (`stim_ampoule`) inject current exertion and a 6-tick drain buffer without restoring decayed `current_max`. Only sleep restores `current_max` (full in `live_in_rv` / Walled Inn; partial in rented bunks / `tarp_tent`; minimal when sleeping rough).
* **Ch2 Acute Stress:** Rises from `0..100` across `pain`, `temperature`, `bladder`, `breath`, and `shock` (with temporary `painkiller` suppression). Crosses thresholds at `25 / 50 / 75 / 90`; `severe` (`>= 75`) drains Ch1 & Ch4 and spills over after 3 consecutive ticks into a zone-appropriate Ch3 token.
* **Ch3 Bodily Toll:** Stack of 13 discrete condition tokens (`deep_laceration`, `sprained_ankle`, `spore_cough`, `frostnip`, `heat_exhaustion`, `scorpion_venom`, `soaked_chill_rash`, `renal_spasm`, `cracked_rib`, `necrotic_bite`, `smoke_inhalation`, `anomalous_vertigo`, `plasma_burn`). Each imposes `ch1_cap_penalty`, `pain_leak`, and `skill_penalty`; medical treatment halves penalties and accelerates recovery (`2` ticks/tick vs `0.5`).
* **Ch4 Mental Fortitude:** Slow-moving grit/morale pool (`0..100`). `>= 70` buffers 35% of Ch2 stress drain and combat penalties; `< 35` hurts barter leverage; `< 25` can cause missed auto-pause windows in offensive raids.

### All 7 Zone Themes (`src/data/zones.js`, `src/data/stops.js`)
Crossing `checkpoint_kilnwall` cycles `ZONE_ORDER` through all 7 themes:
1. `frosted_over` (**Permafrost / Frosted Over**) — High cold stress, 1.35x integrity wear, Landmark: *Salt-Dredge Ostrov*.
2. `fungal_overgrowth` (**Fungal / Botanical Overgrowth**) — High hygiene drain (2.2/tick), spore exposure, Landmark: *Bramwell Conservatory*.
3. `infested_ruins` (**Infested / Necrotic Ruins**) — `loud_raid_reinforcement: true` (adds a noise-drawn *Ruin Shambler* to offensive raids), Landmark: *Mercy Quarantine Ward*.
4. `cultist_territories` (**Cultist Territories**) — `rep_swing_mult: 1.5` (amplifies unmasked/betrayal reputation swings with `ash_cult`), Landmark: *Ashen Bell Cathedral*.
5. `alien_frontier` (**Alien Frontier (Neutral / Strange)**) — `anomalous_travel: true` (travel tick variance +/-1), `oopsie_mult: 3.0`, upward particle drift, Landmark: *Harmonic Glass Monolith*.
6. `alien_occupation` (**Hostile Alien Occupation**) — `patrol_torch_damage: 24` on rough-sleep ambush, combat hull scorch on heavy enemy hits (halved by `shield_plate` in Go-Bag), Landmark: *Orbital Relay Spire*.
7. `wild_west` (**Wild West / Dustbowl**) — Heat stress, dusty wear (1.25x), Landmark: *Sunken Colosseum*.

### Vehicles, Cargo Split & Economy (`src/engine/cargo_barter.js`)
* **Chassis Tiers:** `rusty_tricycle` (4 Go-Bag / 3 Trunk, exposed), `delivery_moped` (5 / 8, 45% weather shield), `live_in_rv` (6 / 18, 95% shield, live-in shelter supporting `roof_solar`, `fresh_water_tank`, `cabin_galley_toilet`).
* **Cab-vs-Trunk Rule:** Destruction drops the player to `rusty_tricycle`, preserves `passenger_go_bag`, and loses `vehicle_trunk`. Crippled hulls (`<= 20` integrity) require repair or `pryJammedTrunk` (22 Ch1, +1 tick) to salvage trunk items before abandoning.
* **Economy:** Outside checkpoints use weighted barter (`zone_weight * npc_bias * leverage` + optional Ch1 labor credit). Inside `checkpoint_kilnwall`, `kiln_marks` and `union_scrip` govern chassis/mount upgrades, clinic healing, and inn lodging.

### Ratio-Locked 1v1 Raids (`src/engine/raid.js`)
* Non-refreshed enemy and ephemeral ally pools; manual duel rounds = `Math.max(1, Math.ceil(enemies / (1 + allies)))`.
* Locked 1v1 duels with `strike`, `heavy`, `guard`, Go-Bag combat items (`flare`, `ammo_box`, `battery_cell`, meds/stims), `flee`, `surrender`, and mid-raid `betrayConvoy`.
* Background 1v1s auto-resolve with persistent HP. `cloth_mask` shields faction reputation unless torn loose or captured (`city_jail` / `raider_nest`).

---

## 4. Verification Snapshot

* **`node tests/verify.mjs`:** `8/8` test groups passing:
  1. All 7 zones, stops, landmarks, palettes, and exposure tables valid.
  2. Checkpoint cycles cleanly through all 7 zones.
  3. 4-channel transitions (Ch1 dual-curve + stim ceiling invariant + Ch2 severe spillover + RV sleep).
  4. Cargo split, trunk prying, and vehicle destruction evacuation.
  5. Weighted barter across zones.
  6. Ratio-locked 1v1 raids, mask concealment, betrayal, and zone-specific mechanics.
  7. Visual asset SVG/Canvas builders without `src/` imports.
  8. Zero browser persistence (`localStorage`, `sessionStorage`, `document.cookie`) and inline SVG favicon present.
* **`uv run --offline --no-project serve.py --no-open`:** Verified ephemeral port binding, HTTP `200`, `Cache-Control: no-store, no-cache, must-revalidate`, and expected MIME types for `/`, `/styles.css`, `/src/main.js`, `/src/data/zones.js`, and `/assets/icons.js`.
