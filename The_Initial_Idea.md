# Game Design Specification: Patchwork Apocalypse Road-Survival Sim

## 1. High-Level Concept & Premise
* **Genre:** Discrete-step road survival, barter, and vignette-stop simulation.
* **Perspective & Feel:** Flat horizontal side-view road animation during travel paired with zoomed-in static illustrated vignettes at stops. No continuous platforming, no tile-by-tile character walking, and no real-time twitch reflexes.
* **World Premise:** The world collapsed into overlapping, localized apocalypses rather than a single uniform disaster. Traveling forward across discrete areas moves the player through distinct thematic zones: frozen wastes, fungal overgrowth, zombie-infested ruins, cultist territories, neutral/hostile alien sectors, and lawless Wild West dustbowls, connected by fortified, gated **Checkpoints** (walled city-states).
* **Core Loop:**
  1. **Cruise Phase:** Watch the vehicle roll along the side-view road while an area detection panel reveals local points of interest, landmark clues, and ambient threats.
  2. **Decision Phase:** Drive past (advancing world time and consuming fuel/maintenance) or pull up to a location.
  3. **Stop Phase:** Interact with a zoomed-in static vignette via contextual actions (**Barter**, **Services**, **Loot**, **Raid**, **Rest**, **Manage Cargo**).
  4. **Recovery & Progression:** Maintain the vehicle-shelter, balance the four-channel physiological/mental state engine, follow *n*-area landmark clues, and upgrade from exposed starter rides to live-in mobile shelters.

---

## 2. World Structure, Themes & Zone Management

### 2.1 Zone Architecture
The endless procedural route is segmented into contiguous **Zones**, each spanning a randomized range of discrete **Areas** (e.g., 8 to 15 areas per zone) before transitioning into a new biome/crisis theme or hitting a **Checkpoint**.

| Zone Theme | Primary Environmental Pressure | Dominant Encounters & Stops | Barter Value Bias |
| :--- | :--- | :--- | :--- |
| **Permafrost / Frosted Over** | Extreme cold spikes **Channel 2** (hypothermia); icy terrain increases vehicle maintenance wear. | Geothermal outposts, stranded snow-convoys, abandoned ski lodges, ice-scavengers. | Fuel, insulation, high-calorie rations, hand warmers. |
| **Fungal / Botanical Overgrowth** | Spore exposure and dampness degrade hygiene, soak gear, and trigger **Channel 3** respiratory/skin tokens. | Canopy villages, overgrown greenhouses, herbalist camps, vine-choked wrecks. | Antiseptics, dry cloth, salt, fire-starters, cutting tools. |
| **Infested / Necrotic Ruins** | High ambient ambush risk when stopping or sleeping rough; loud raids draw extra defenders. | Fortified gas stations, quarantine barricades, survivor basements, scavenging parties. | Ammunition, medical supplies, distraction flares. |
| **Cultist Territories** | High social hostility; reputation swings sharply; masks prevent faction recognition. | Ritual compounds, roadside shrines, zealot patrols, tribute tollbooths. | Relics, rare fabrics, clean water, ritual offerings. |
| **Alien Frontier (Neutral / Strange)** | Anomalous weather/gravity shifts affect travel time ticks and trigger unusual "oopsie" events. | Crash craters, xenotech salvage yards, silent obelisks, enigmatic alien traders. | Scrap electronics, pure metals, biological samples. |
| **Hostile Alien Occupation** | High-lethality ranged defenders; armored patrols can torch vehicles if caught unprepared. | Suppression pylons, harvester drones, bunker resistance cells, scorched ruins. | Heavy ordnance, battery cells, shielding plates. |
| **Wild West / Dustbowl** | Heat spikes **Channel 2** (dehydration/heatstroke); dust clogs unmaintained engines. | Saloons, frontier towns, stagecoach convoys, ranchsteads, bounty boards. | Water, gun oil, tobacco/booze, mechanical parts. |

### 2.2 Zone Transitions, Checkpoints & Landmarks
* **Zone Borders:** Crossing from one zone into another shifts the rolling background art, ambient weather/hazard tables, NPC encounter pools, and local barter weights.
* **Checkpoints (Gated Civilizations):** Major fortified settlements (e.g., walled cities) separating macro-regions.
  * Crossing a Checkpoint requires passing entry conditions (tolls, barter tariffs, reputation checks, or permits).
  * Inside Checkpoints, the **Outside Barter Economy** gives way to **Local Currency** and **Shared Faction Credits**, unlocking vehicle purchases, major medical healing, and safe lodging.
* **Landmark Navigation (*n*-Area Clues):**
  * Exploring stops or inspecting background sights (statues, paintings, distant colosseums, monoliths) uncovers **Landmark Clues**.
  * When a discovered landmark is within *n* areas, the departure panel presents a dedicated route option (**"Head toward [Landmark] - *n* areas away"**) alongside standard forward travel, guiding the procedural generator toward that unique set-piece encounter.

---

## 3. UI & Visual Presentation Rules

* **Cruise View:**
  * Top/Center viewport: Looping side-scrolling parallax art showing the current vehicle moving through the active zone's terrain and weather.
  * Detection Panel: Clean list of points of interest spotted in the current area (e.g., *Roadside Barn*, *Merchant Convoy*, *Cultist Shrine*, *Hitchhikers*) with quick-stop or bypass controls.
* **Stop View:**
  * Zoomed-in static illustration of the selected location with contextual action buttons (**Barter**, **Use Services**, **Loot**, **Raid**, **Rest**) and available NPCs/facilities.
* **Phased Icon Status Trackers (No Plain Ledgers):**
  * Channels 1 to 4, Hygiene, and Vehicle Condition render as **compact phased icons** that shift silhouette, fill state, and color across severity tiers (e.g., clear -> strained -> critical -> breaking).
  * Hovering over any phased icon reveals a crisp tooltip with exact `n/f` numerical values, active modifiers, and decay/recovery rates.

---

## 4. The Four-Channel State Engine

All four channels interact dynamically and feed into action success rates, combat initiative, and failure states.

### Channel 1: Exertion (Depleting Dual-Curve Pool)
* **Mechanics:**
  * Governs physical effort for labor, scavenging, prying wrecks, and combat turns.
  * **Dual-Curve Recovery:** Light expenditure refills quickly like a **spring**; heavy expenditure triggers a **damped**, sluggish refill curve.
  * **Ceiling Decay:** Aggressive exertion throughout the waking cycle steadily lowers the current maximum ceiling (`current_max <= base_max`).
* **Reset & Buffering:**
  * Stimulants and substances can temporarily buffer drain or slow recovery penalties, but **do not restore the decayed ceiling**.
  * **Sleep** is the sole mechanic that restores `current_max` back toward `base_max` (full restoration in secure beds/RVs; partial restoration when sleeping rough).

### Channel 2: Acute Stress & Endurance (Rising Pressure Gauge)
* **Mechanics:**
  * Starts at `0` (calm/clear) and **climbs upward** as immediate physical stressors accumulate: acute pain spikes, extreme cold/heat, bladder/bowel urgency, breath-holding underwater, and shock.
  * **Escalating Debuff Nature:** Crossing severity thresholds transforms the symptom: for example, holding a full bladder shifts from minor focus friction to sharp abdominal pain, which then actively drains **Channel 1** (exertion) and **Channel 4** (mental fortitude) per time tick and can eventually spill over into a **Channel 3** debuff token.
* **Reset & Buffering:**
  * Relieved directly by addressing the trigger (bathroom stops, warming up, catching breath) or temporarily suppressed via painkillers/meds and combat adrenaline.

### Channel 3: Bodily Toll (Discrete Wound & Condition Layers)
* **Mechanics:**
  * Not a continuous HP bar, but an **accumulating list of discrete injury/condition tokens** (e.g., *Deep Laceration [4 days]*, *Sprained Ankle [2 days]*, *Scorpion Venom*, *Spore Cough*).
  * Each active token applies direct skill penalties, caps **Channel 1's** maximum ceiling, and leaks constant background pain into **Channel 2**.
* **Reset:**
  * Requires specific medical treatments (bandages, antibiotics, splints, clinic visits) plus elapsed time ticks to clear layer by layer.

### Channel 4: Mental Fortitude (Morale & Willpower Inertia)
* **Mechanics:**
  * Slow-moving resilience pool representing hope, focus, and grit.
  * Drained by cumulative misery: consecutive bad area rolls, starvation, dirty/itchy clothes, riding an exposed tricycle in freezing rain, and high Channel 2 stress.
  * High fortitude buffers performance under heavy Channel 2 pain; low fortitude triggers hesitation, worse barter leverage, missed auto-pause windows in combat, and breakdown events.
* **Reset:**
  * Restored by hot meals, dry clothes, tavern stops, safe shelter rest, and discovering major landmarks.

---

## 5. Vehicles, Shelter & The Cab-vs-Trunk Rule

### 5.1 Non-Modular Purchasable Chassis Tiers
Vehicles are purchased or traded as complete chassis classes rather than infinitely modular frames:
1. **Fallback / Stripped State (On Foot / Rusty Tricycle):** Default state if the player's vehicle is destroyed (e.g., torched by Molotovs). Minimal weather protection and carry capacity, with severe **Channel 2** exposure and **Channel 4** morale drain in bad weather.
2. **Early-Game Builds (Delivery Moped / Covered Rickshaw):** Nimble travel speed, light cargo racks, basic overhead rain cover, low fuel/part upkeep. Cannot be lived in; forces reliance on barns, taverns, or rough camping to sleep.
3. **Mid-to-Late Builds (Camper Van / Live-In RV):** Enclosed mobile **Shelter** with dedicated mount slots (roof solar panels, fresh water tanks, indoor toilet/kitchen). Enables safe road sleep, resolves Channel 2 bathroom/temperature needs internally, and restores full Channel 1 ceilings, at the cost of higher fuel and spare-part maintenance.

### 5.2 Inventory Split: Go-Bag (Passenger Seat) vs. Trunk
* **On-Person / Passenger Seat:** Items stored here are immediately retained if the player evacuates a burning or ambushed vehicle. Forces a tactical packing choice between keeping emergency meds/water/valuables within arm's reach versus bulk storage.
* **Trunk / Cargo Hold:** High-capacity storage. If the vehicle is destroyed in an ambush or raid, trunk contents are lost to fire/looting; if the hull is merely crippled, the player can spend **Channel 1** exertion and time ticks prying open the jammed trunk to salvage surviving items before abandoning the frame.

---

## 6. Economy, Reputation & Mask Concealment

* **Outsides Barter System:** No universal currency exists outside Checkpoints. Every NPC archetype has distinct **value weights** (e.g., scavengers prize canned food, farmers value physical pest-clearing labor, rich convoys pay for mechanical repairs or escort services).
* **Civilization Currency:** Inside gated Checkpoints, local currencies and cross-settlement **Faction Credits** govern shops, clinics, garages, and lodging.
* **Reputation, Betrayal & Masks:**
  * Assisting or raiding alongside major marauder crews builds standing with their regional outposts.
  * Raiding an establishment where the player holds positive reputation either tanks that standing on failure or opens a **Mid-Raid Betrayal** option (turning on the attacking convoy to defend the establishment for a small reputation gain).
  * Equipping a **Mask** hides the player's identity during raids, preventing reputation loss with the targeted faction unless unmasked or captured.

---

## 7. Combat, Raids & Hidden Rolls

### 7.1 Ratio-Locked 1v1 Pool Combat
* **Encounter Pool:** When a raid or defense begins, all participating fighters form a **non-refreshed encounter pool**.
* **Round Count from Headcount Ratio:** The number of manual **1v1 Rounds** the player must personally fight scales from the initial headcount ratio (`Defenders : Player + Allies`).
  * Outnumbering the enemy (e.g., attacking with a convoy or defending a well-staffed tavern) typically yields **1 manual round**.
  * Solo-raiding a heavily guarded outpost forces a multi-round gauntlet.
* **Turn Resolution & Target Locking:**
  * At the start of each round, the player selects one opponent from the remaining pool to duel.
  * Each round plays out across multiple **turns** (driven by skills, initiative, gear, and Channel 1 to 4 states) and stays locked until one fighter drops, flees, or surrenders.
  * Unchosen fighters auto-resolve 1v1 duels in the background; survivors and injuries carry over into subsequent rounds without refreshing the pool.
* **Fixed Time Cost:** Every raid consumes a fixed block of world **Time ticks** regardless of turn count.
* **Auto-Pause & Capture States:**
  * During offensive raids, the simulation auto-pauses when danger thresholds trip (critical Channel 2 spike, new Channel 3 wound, or failing odds) so the player can attempt to **Flee** or **Surrender**, unless Channel 4 Mental Fortitude or Channel 2 shock is already too severe, causing the player to crumple.
  * Capture outcomes depend on location: city guards throw the player into **city jail** to work off damages; hostile raiders haul unconscious players to a **raider nest**.

### 7.2 Ephemeral Allies & Loot Distribution
* **No Permanent Companions:**
  * *Defensive Allies:* Generated dynamically from local NPCs/patrons at the stop who choose to stand and fight rather than flee.
  * *Offensive Allies:* Only available when recruited into a temporary **raiding convoy**; the group disbands immediately after the raid concludes.
* **Loot Tables:**
  * Victory rolls against the location's loot table.
  * Solo raids keep the full roll; convoy raids award a pre-negotiated hiring payout plus a loot share that scales upward if temporary allies were depleted during the fight.

### 7.3 Hidden "Oopsie" Table & Sleeping Rough Exposure
* **1-in-1000 Oopsie Table:** Every travel and stop action runs a silent background roll against a rare mishap table (e.g., twisting an ankle on a pebble into Channel 3, snapping a tool, spilling fuel) to create unexpected survival emergencies.
* **Sleeping Rough & Exposure Table:**
  * Sleeping outdoors without a live-in vehicle or rented room yields poor **Channel 1** ceiling recovery, spikes **Channel 2** during cold/rainy nights (interrupting sleep), and drains **Channel 4** morale.
  * Without a temporary shelter (tarp/tent), sleeping rough rolls on an **Exposure Table** that can inflict direct **Channel 3** hazards (venomous bites, frostbite, soaked gear infections) alongside ambush checks.

---

## 8. Suggested Data Schemas for Implementation

```json
{
  "player_state": {
    "channels": {
      "ch1_exertion": { "current": 80, "current_max": 90, "base_max": 100, "curve_mode": "spring" },
      "ch2_acute_stress": {
        "value": 25,
        "sources": { "pain": 10, "temperature": 5, "bladder": 10, "breath": 0 }
      },
      "ch3_bodily_toll": [
        { "id": "sprained_ankle", "severity": 1, "ticks_remaining": 48, "ch1_cap_penalty": 15, "pain_leak": 10 }
      ],
      "ch4_mental_fortitude": { "current": 70, "max": 100 }
    },
    "hygiene": 65,
    "equipped_mask": false,
    "reputation": { "checkpoint_union": 10, "iron_marauders": -5, "ash_cult": 0 },
    "inventory": {
      "passenger_go_bag": ["bandage", "canteen_full", "flare"],
      "vehicle_trunk": ["jerrycan", "scrap_metal", "ration_pack"]
    }
  },
  "vehicle_state": {
    "chassis_id": "delivery_moped",
    "integrity": 85,
    "fuel": 60,
    "is_live_in_shelter": false,
    "mounts": []
  },
  "world_state": {
    "time_ticks": 142,
    "current_zone": "frosted_over",
    "zone_area_index": 4,
    "active_landmark_target": { "id": "sunken_colosseum", "areas_remaining": 3 }
  }
}
```

---

## 9. Recommended Build Order for Your Agent
1. **Core State & Tick Engine:** Implement the 4-channel math (spring/damped Ch. 1 recovery + ceiling decay, rising Ch. 2 escalation thresholds, Ch. 3 token stack, Ch. 4 inertia) and world time progression.
2. **Zone & Area Generator:** Build the procedural zone deck (7 themes), area detection panel generator, *n*-area landmark clue tracker, and Checkpoint boundary rules.
3. **Cruise-to-Stop UI Shell:** Wire the side-scrolling road animation, detection panel, static zoomed-in stop vignettes, and phased-icon status bar with hover `n/f` tooltips.
4. **Cargo, Shelter & Barter Loop:** Implement passenger-seat vs. trunk evacuation logic, NPC weighted barter resolution, and the Sleeping Rough Exposure Table.
5. **Ratio-Locked 1v1 Raid Resolver:** Build the non-refreshed combat pool, headcount-ratio round calculator, multi-turn locked 1v1 duel engine, background ally auto-resolver, mask reputation checks, and loot table rolls.

---

## 10. Agent Execution Constraints
* **Target Stack:** Single-file HTML5 + Vanilla JS + Canvas 2D (no external build step required; state export/import via JSON string/file).
* **Visual Rendering:** Procedural Canvas 2D parallax layers for the Cruise View, stylized SVG/Canvas illustrated cards for Stop Vignettes, and crisp SVG phased status icons with hover tooltips (`n/f` values).
* **Default Tuning Constants (Adjust via `CONFIG` object at top of file):**
  * `TICKS_PER_AREA_TRAVEL = 2`, `TICKS_PER_RAID = 4`, `TICKS_PER_SLEEP_CYCLE = 8`.
  * `CH2_THRESHOLDS = { mild: 25, moderate: 50, severe: 75, critical: 90 }`.
  * `RAID_MANUAL_ROUNDS = Math.max(1, Math.ceil(enemies.length / (1 + allies.length)))`.
  * `OOPSIE_ROLL_CHANCE = 0.001` (1 in 1000 per action).
* **Scope for v0.1 Vertical Slice:** Implement all 4 status channels, 3 starter/mid vehicle tiers (Tricycle, Delivery Moped, Live-In RV), 3 playable zones (Frosted Over, Fungal Overgrowth, Wild West), 1 Gated Checkpoint, passenger-seat vs. trunk cargo split, weighted barter, and the ratio-locked 1v1 raid resolver.