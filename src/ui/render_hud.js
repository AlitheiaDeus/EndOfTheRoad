import { TIER_COLORS, renderStatusIcon } from "../../assets/icons.js";
import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

export function getStatusDescriptors(state) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const effMax = ENGINE.effectiveCh1Max(state);
  const ch1Pct = ch1.current / Math.max(1, ch1.base_max);
  const ch1Tier =
    ch1Pct > 0.6 ? "clear" : ch1Pct > 0.35 ? "strained" : ch1Pct > 0.15 ? "critical" : "breaking";

  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch2Tier =
    ch2.value < 25 ? "clear" : ch2.value < 50 ? "strained" : ch2.value < 75 ? "critical" : "breaking";

  const ch3 = state.player_state.channels.ch3_bodily_toll;
  const untreated = ch3.filter((t) => !t.treated).length;
  const ch3Tier =
    ch3.length === 0 ? "clear" : untreated === 0 ? "strained" : ch3.length <= 2 ? "critical" : "breaking";

  const ch4 = state.player_state.channels.ch4_mental_fortitude;
  const ch4Tier =
    ch4.current >= 65 ? "clear" : ch4.current >= 40 ? "strained" : ch4.current >= 25 ? "critical" : "breaking";

  const hyg = state.player_state.hygiene;
  const hygTier = hyg >= 65 ? "clear" : hyg >= 40 ? "strained" : hyg >= 20 ? "critical" : "breaking";

  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const intPct = state.vehicle_state.integrity / Math.max(1, veh.max_integrity);
  const vehTier =
    intPct > 0.65 ? "clear" : intPct > 0.35 ? "strained" : intPct > 0.15 ? "critical" : "breaking";

  return [
    {
      id: "ch1",
      label: "Ch1 Exertion",
      tier: ch1Tier,
      short: ch1.curve_mode === "damped" ? "DAMPED" : ch1Tier.toUpperCase(),
      num: `${Math.round(ch1.current)}/${effMax} (ceil ${ch1.current_max}/${ch1.base_max})`,
      metrics: { ratio: ch1.current / Math.max(1, effMax) },
      lines: [
        `Curve: ${ch1.curve_mode === "spring" ? "Spring (+10/tick)" : "Damped (+3/tick)"}`,
        `Stim buffer: ${ch1.stim_buffer_ticks} ticks`,
        `Ch3 ceiling penalty: -${ch1.current_max - effMax}`
      ]
    },
    {
      id: "ch2",
      label: "Ch2 Stress",
      tier: ch2Tier,
      short: ch2Tier.toUpperCase(),
      num: `${ch2.value}/100`,
      metrics: { value: ch2.value },
      lines: [
        `Pain: ${ch2.sources.pain} · Temp: ${Math.round(ch2.sources.temperature)}`,
        `Bladder: ${Math.round(ch2.sources.bladder)} · Shock: ${Math.round(ch2.sources.shock)}`,
        `Suppression: -${ch2.suppression_ticks > 0 ? ch2.suppression : 0} (${ch2.suppression_ticks}t)`
      ]
    },
    {
      id: "ch3",
      label: "Ch3 Toll",
      tier: ch3Tier,
      short: ch3.length === 0 ? "CLEAN" : `${ch3.length} TOKEN${ch3.length > 1 ? "S" : ""}`,
      num: `${ch3.length} active (${untreated} untreated)`,
      metrics: { count: ch3.length },
      lines: ch3.length
        ? ch3.map((c) => `${c.name}: ${Math.ceil(c.ticks_remaining)}t (${c.treated ? "treated" : "UNTREATED"})`)
        : ["No active injuries or infections."]
    },
    {
      id: "ch4",
      label: "Ch4 Morale",
      tier: ch4Tier,
      short: ch4Tier.toUpperCase(),
      num: `${ch4.current}/${ch4.max}`,
      metrics: { current: ch4.current },
      lines: [
        ch4.current >= 70 ? "High Grit: buffers 35% of Ch2 pain penalties" :
        ch4.current < 25 ? "FRAYED: auto-pause may fail in combat!" :
        ch4.current < 35 ? "Low Morale: -15% barter leverage" : "Steady trail resolve"
      ]
    },
    {
      id: "hyg",
      label: "Hygiene",
      tier: hygTier,
      short: hygTier.toUpperCase(),
      num: `${Math.round(hyg)}/100`,
      metrics: { hygiene: hyg },
      lines: [
        "Ambient grime drain active on road",
        hyg < 30 ? "Filthy: draining -2 Ch4/tick & -10% barter" : "Acceptable skin & garment state"
      ]
    },
    {
      id: "veh",
      label: "Rig Hull",
      tier: vehTier,
      short: veh.max_fuel > 0 ? `${state.vehicle_state.fuel}F` : "PEDAL",
      num: `${state.vehicle_state.integrity}/${veh.max_integrity} Int · ${state.vehicle_state.fuel}/${veh.max_fuel} Fuel`,
      metrics: { integrity: state.vehicle_state.integrity },
      lines: [
        `Chassis: ${veh.name}`,
        `Weather shield: ${Math.round(veh.weather_protection * 100)}%`,
        state.vehicle_state.integrity <= 20 && veh.id !== "rusty_tricycle"
          ? "CRIPPLED: repair or pry trunk before moving!"
          : "Roadworthy"
      ]
    }
  ];
}

export function showTooltip(anchorEl, item, color) {
  const portal = document.getElementById("tooltip-portal");
  if (!portal) return;
  portal.innerHTML = `
    <div class="tt-head">
      <span style="color:${color}">${item.label}</span>
      <span class="tt-num">${item.num}</span>
    </div>
    ${item.lines.map((l) => `<div class="tt-line">${l}</div>`).join("")}
  `;
  portal.style.display = "block";
  const rect = anchorEl.getBoundingClientRect();
  const pw = portal.offsetWidth || 280;
  const ph = portal.offsetHeight || 110;
  const left = ENGINE.clamp(rect.left, 8, window.innerWidth - pw - 8);
  const top = rect.bottom + 8 + ph > window.innerHeight
    ? Math.max(8, rect.top - ph - 8)
    : rect.bottom + 8;
  portal.style.left = `${left}px`;
  portal.style.top = `${top}px`;
}

export function hideTooltip() {
  const portal = document.getElementById("tooltip-portal");
  if (portal) portal.style.display = "none";
}

export function renderStatusStrip(state) {
  const strip = document.getElementById("status-strip");
  if (!strip) return;
  const items = getStatusDescriptors(state);
  strip.innerHTML = "";
  for (const item of items) {
    const color = TIER_COLORS[item.tier];
    const card = document.createElement("div");
    card.className = "phased-icon-card";
    card.innerHTML = `
      ${renderStatusIcon(item.id, color, item.tier, item.metrics)}
      <div class="phased-meta">
        <span class="phased-label">${item.label}</span>
        <span class="phased-tier" style="color:${color}">${item.short}</span>
      </div>
    `;
    card.addEventListener("mouseenter", (ev) => showTooltip(ev.currentTarget, item, color));
    card.addEventListener("mouseleave", () => hideTooltip());
    strip.appendChild(card);
  }
}

export function renderTopHud(state) {
  const ws = state.world_state;
  const z = DATA.ZONES[ws.current_zone];
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const day = Math.floor(ws.time_ticks / 24) + 1;
  const hour = String(ws.time_ticks % 24).padStart(2, "0");

  document.getElementById("hud-clock").textContent = `Tick ${ws.time_ticks} · Day ${day} · ${hour}:00`;
  document.getElementById("hud-zone").textContent = `${z.shortName} · Area ${ws.zone_area_index}/${ws.zone_length}`;
  document.getElementById("hud-currencies").textContent =
    `Marks: ${state.currencies.kiln_marks} · Scrip: ${state.currencies.union_scrip}`;

  const maskBtn = document.getElementById("btn-toggle-mask");
  maskBtn.textContent = `Mask: ${state.player_state.equipped_mask ? "ON" : "OFF"}`;
  maskBtn.className = `btn-sm ${state.player_state.equipped_mask ? "btn-mask" : ""}`;

  document.getElementById("viewport-badge").textContent = state.active_stop
    ? `STOP · ${state.active_stop.name}`
    : `CRUISE · ${veh.name}`;
  document.getElementById("viewport-weather").textContent = `Weather: ${ws.weather}`;
  document.getElementById("rig-tier-badge").textContent = veh.name;
}

export function renderRigAndLog(state) {
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const lm = state.world_state.active_landmark_target;
  const inv = state.player_state.inventory;
  const ch3 = state.player_state.channels.ch3_bodily_toll;

  document.getElementById("rig-summary-body").innerHTML = `
    <div class="summary-grid">
      <div class="kv-box">
        <div class="kv-label">Integrity &amp; Fuel</div>
        <div class="kv-val">${state.vehicle_state.integrity}/${veh.max_integrity} Int · ${state.vehicle_state.fuel}/${veh.max_fuel} F</div>
      </div>
      <div class="kv-box">
        <div class="kv-label">Go-Bag / Trunk</div>
        <div class="kv-val">Bag ${inv.passenger_go_bag.length}/${veh.passenger_slots} · Trunk ${inv.vehicle_trunk.length}/${veh.trunk_slots}</div>
      </div>
      <div class="kv-box">
        <div class="kv-label">Shelter Class</div>
        <div class="kv-val">${state.vehicle_state.is_live_in_shelter ? "Live-In RV" : ENGINE.hasItemAnywhere(state, "tarp_tent") ? "Tarp-Tent" : "Exposed / Rough"}</div>
      </div>
      <div class="kv-box">
        <div class="kv-label">Landmark Clue</div>
        <div class="kv-val">${lm ? `${lm.name} (${lm.areas_remaining})` : "None tracked"}</div>
      </div>
    </div>
    <div class="ch3-pill-list">
      ${ch3.length === 0
        ? `<span class="brand-sub">Ch3 Bodily Toll: Clear</span>`
        : ch3.map((c) => `<span class="ch3-pill ${c.treated ? "treated" : ""}">${c.name} [${Math.ceil(c.ticks_remaining)}t · ${c.treated ? "treated" : c.required_treatment}]</span>`).join("")}
    </div>
  `;

  document.getElementById("log-count-badge").textContent = `${state.log.length} entries`;
  document.getElementById("log-list").innerHTML = state.log
    .map((l) => `<div class="log-entry ${l.tone}"><span class="log-tick">T${l.tick}</span>${l.text}</div>`)
    .join("");
}

export function renderQuickCareAndRep(state, onRenderAll) {
  const bar = document.getElementById("quick-care-bar");
  const bag = state.player_state.inventory.passenger_go_bag;
  const isRV = state.vehicle_state.is_live_in_shelter;
  const nonQuick = new Set(["machete", "tarp_tent", "transit_permit", "xenotech_relay", "ritual_relic", "bio_sample"]);

  let html = `<button class="btn-sm" id="btn-quick-bladder">${isRV ? "RV Toilet (Bladder)" : "Roadside Stop (Bladder)"}</button>`;
  if (!state.active_stop) {
    html += `<button class="btn-sm" id="btn-quick-sleep">${isRV ? "Sleep in RV Cabin" : ENGINE.hasItemAnywhere(state, "tarp_tent") ? "Pitch Tent & Sleep" : "Sleep Rough (Exposure Risk)"}</button>`;
  }
  bag.forEach((id, idx) => {
    const item = DATA.ITEMS[id];
    if (!item || nonQuick.has(item.id)) return;
    html += `<button class="btn-sm" data-use-bag="${idx}" title="${item.desc}">Use ${item.name}</button>`;
  });
  bar.innerHTML = html;

  document.getElementById("btn-quick-bladder")?.addEventListener("click", () => {
    ENGINE.relieveBladder(state, isRV ? "rv" : "bush");
    onRenderAll();
  });
  document.getElementById("btn-quick-sleep")?.addEventListener("click", () => {
    ENGINE.executeRest(state, "auto");
    onRenderAll();
  });
  bar.querySelectorAll("[data-use-bag]").forEach((b) =>
    b.addEventListener("click", () => {
      ENGINE.useItem(state, "passenger_go_bag", Number(b.dataset.useBag));
      onRenderAll();
    })
  );

  const rep = state.player_state.reputation;
  document.getElementById("rep-strip").textContent =
    `Union ${rep.checkpoint_union ?? 0} · Freeholders ${rep.frontier_folk ?? 0} · Red-Axle ${rep.iron_marauders ?? 0} · Ash Cult ${rep.ash_cult ?? 0}`;
}
