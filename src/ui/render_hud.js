import {
  TIER_COLORS,
  renderFactionIcon,
  renderItemIcon,
  renderStatusIcon
} from "../../assets/icons.js";
import { renderPlayerSprite, renderVehicleThumbSvg } from "../../assets/sprites.js";
import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

function showTooltip(event, title, lines) {
  const tip = document.getElementById("tooltip-portal");
  if (!tip) return;
  tip.innerHTML = `<h5>${title}</h5>${lines.map((l) => `<div>${l}</div>`).join("")}`;
  tip.classList.add("visible");
  const rect = tip.getBoundingClientRect();
  const pad = 12;
  let left = event.clientX + 14;
  let top = event.clientY - rect.height - 14;
  if (left + rect.width > window.innerWidth - pad) left = window.innerWidth - rect.width - pad;
  if (left < pad) left = pad;
  if (top < pad) top = event.clientY + 18;
  if (top + rect.height > window.innerHeight - pad) top = window.innerHeight - rect.height - pad;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

export function hideTooltip() {
  document.getElementById("tooltip-portal")?.classList.remove("visible");
}

export function getStatusDescriptors(state) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const effMax = ENGINE.effectiveCh1Max(state);
  const ch1Ratio = ch1.current / Math.max(1, effMax);
  const ch1Tier = ch1Ratio >= 0.65 ? "clear" : ch1Ratio >= 0.4 ? "strained" : ch1Ratio >= 0.2 ? "critical" : "breaking";

  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch2Tier = ch2.value < 25 ? "clear" : ch2.value < 50 ? "strained" : ch2.value < 75 ? "critical" : "breaking";

  const ch3 = state.player_state.channels.ch3_bodily_toll;
  const untreated = ch3.filter((c) => !c.treated).length;
  const ch3Tier = ch3.length === 0 ? "clear" : untreated === 0 ? "strained" : untreated === 1 ? "critical" : "breaking";

  const ch4 = state.player_state.channels.ch4_mental_fortitude;
  const ch4Tier = ch4.current >= 70 ? "clear" : ch4.current >= 45 ? "strained" : ch4.current >= 25 ? "critical" : "breaking";

  const hyg = state.player_state.hygiene;
  const hygTier = hyg >= 65 ? "clear" : hyg >= 40 ? "strained" : hyg >= 22 ? "critical" : "breaking";

  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const intRatio = state.vehicle_state.integrity / Math.max(1, veh.max_integrity);
  const vehTier = intRatio >= 0.65 ? "clear" : intRatio >= 0.4 ? "strained" : intRatio >= 0.22 ? "critical" : "breaking";

  return [
    {
      id: "ch1",
      label: "Exertion",
      tier: ch1Tier,
      readout: `${ch1.current}/${effMax}`,
      metrics: { ratio: ch1Ratio },
      title: "Ch1 · Exertion Pool",
      lines: [
        `Current: ${ch1.current} / ${effMax} (Ceiling: ${ch1.current_max}/${ch1.base_max})`,
        `Recovery Curve: ${ch1.curve_mode.toUpperCase()}`,
        ch1.stim_buffer_ticks > 0 ? `Stim Buffer active: ${ch1.stim_buffer_ticks}t` : "Only sleep restores decayed ceiling."
      ]
    },
    {
      id: "ch2",
      label: "Stress",
      tier: ch2Tier,
      readout: `${ch2.value}%`,
      metrics: { value: ch2.value },
      title: "Ch2 · Acute Stress",
      lines: [
        `Pain ${ch2.sources.pain} · Temp ${ch2.sources.temperature} · Bladder ${Math.round(ch2.sources.bladder)}`,
        `Breath ${ch2.sources.breath} · Shock ${ch2.sources.shock}`,
        ch2.suppression_ticks > 0 ? `Painkiller suppressing -${ch2.suppression} (${ch2.suppression_ticks}t)` : "Severe stress (>=75) spills into Ch3 after 3t."
      ]
    },
    {
      id: "ch3",
      label: "Toll",
      tier: ch3Tier,
      readout: `${ch3.length}`,
      metrics: { count: ch3.length },
      title: "Ch3 · Bodily Toll",
      lines: ch3.length === 0
        ? ["No active injury or illness tokens."]
        : ch3.map((c) => `${c.name}: ${c.treated ? "TREATED" : "UNTREATED"} (${Math.ceil(c.ticks_remaining)}t)`)
    },
    {
      id: "ch4",
      label: "Fortitude",
      tier: ch4Tier,
      readout: `${ch4.current}`,
      metrics: { value: ch4.current },
      title: "Ch4 · Mental Fortitude",
      lines: [
        `Resilience: ${ch4.current} / ${ch4.max}`,
        ch4.current >= 70 ? "Steady: buffers 35% of Ch2 penalties." : ch4.current < 25 ? "Shaken: may miss raid auto-pause!" : "Holding steady."
      ]
    },
    {
      id: "hyg",
      label: "Hygiene",
      tier: hygTier,
      readout: `${Math.round(hyg)}%`,
      metrics: { hygiene: hyg },
      title: "Hygiene & Contamination",
      lines: [
        `Cleanliness: ${Math.round(hyg)} / 100`,
        hyg < 30 ? "Grime/spores eroding Fortitude and barter leverage." : "Wash at stops or use Waxed Dry Cloth."
      ]
    },
    {
      id: "veh",
      label: "Rig",
      tier: vehTier,
      readout: `${state.vehicle_state.integrity}/${veh.max_integrity}`,
      metrics: { ratio: intRatio },
      title: `Rig · ${veh.name}`,
      lines: [
        `Integrity: ${state.vehicle_state.integrity}/${veh.max_integrity}`,
        veh.max_fuel > 0 ? `Fuel: ${state.vehicle_state.fuel}/${veh.max_fuel}` : "Pedal powered (zero fuel)."
      ]
    }
  ];
}

export function applyZoneTheme(state) {
  if (typeof document === "undefined") return;
  const z = DATA.ZONES[state.world_state.current_zone];
  if (!z?.ui) return;
  const root = document.documentElement;
  root.style.setProperty("--z-bg", z.ui.bg);
  root.style.setProperty("--z-surface", z.ui.surface);
  root.style.setProperty("--z-elevated", z.ui.elevated);
  root.style.setProperty("--z-inset", z.ui.inset);
  root.style.setProperty("--z-border", z.ui.border);
  root.style.setProperty("--z-border-strong", z.ui.borderStrong);
  root.style.setProperty("--z-ink", z.ui.ink);
  root.style.setProperty("--z-ink-dim", z.ui.inkDim);
  root.style.setProperty("--z-accent", z.ui.accent);
  root.style.setProperty("--z-accent-ink", z.ui.accentInk);
}

export function renderTopHud(state) {
  applyZoneTheme(state);
  const ws = state.world_state;
  const z = DATA.ZONES[ws.current_zone];
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const day = Math.floor(ws.time_ticks / 24) + 1;
  const hour = String(ws.time_ticks % 24).padStart(2, "0");

  const clockEl = document.getElementById("hud-clock");
  if (clockEl) clockEl.textContent = `Day ${day} · ${hour}:00`;

  const zoneEl = document.getElementById("hud-zone");
  if (zoneEl) zoneEl.textContent = `${z.shortName} · Area ${ws.zone_area_index}/${ws.zone_length}`;

  const curEl = document.getElementById("hud-currencies");
  if (curEl) curEl.textContent = `Chits: ${state.currencies.kiln_marks} · Tags: ${state.currencies.union_scrip}`;

  const badgeEl = document.getElementById("viewport-badge");
  if (badgeEl) {
    badgeEl.textContent = state.active_stop
      ? `STOP · ${state.active_stop.name}`
      : `CRUISE · ${veh.name}`;
  }

  const weatherEl = document.getElementById("viewport-weather");
  if (weatherEl) weatherEl.textContent = ws.weather;

  const maskBtn = document.getElementById("btn-toggle-mask");
  if (maskBtn) {
    maskBtn.textContent = state.player_state.equipped_mask ? "Mask: ON" : "Mask: OFF";
    maskBtn.classList.toggle("active", Boolean(state.player_state.equipped_mask));
  }
}

export function renderStatusStrip(state) {
  const strip = document.getElementById("status-strip");
  if (!strip) return;
  const items = getStatusDescriptors(state);
  strip.innerHTML = items.map((d) => {
    const color = TIER_COLORS[d.tier];
    return `
      <div class="phased-icon-card" data-status-id="${d.id}">
        ${renderStatusIcon(d.id, color, d.tier, d.metrics)}
        <div class="phased-meta">
          <span class="phased-label">${d.label}</span>
          <span class="phased-tier" style="color:${color}">${d.readout}</span>
        </div>
      </div>
    `;
  }).join("");

  items.forEach((d) => {
    const el = strip.querySelector(`[data-status-id="${d.id}"]`);
    if (!el) return;
    el.addEventListener("mouseenter", (ev) => showTooltip(ev, d.title, d.lines));
    el.addEventListener("mousemove", (ev) => showTooltip(ev, d.title, d.lines));
    el.addEventListener("mouseleave", hideTooltip);
  });
}

export function renderCargoTab(state, onRenderAll) {
  const body = document.getElementById("cargo-tab-body");
  if (!body) return;

  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const inv = state.player_state.inventory;
  const gear = state.player_state.equipped_gear || {
    mask: Boolean(state.player_state.equipped_mask),
    weapon: null,
    armor: null,
    shelter: null
  };
  const injured = state.player_state.channels.ch3_bodily_toll.length > 0;
  const fatigued = state.player_state.channels.ch1_exertion.current < 30;
  const crippled = state.vehicle_state.integrity <= 20 && state.vehicle_state.chassis_id !== "rusty_tricycle";

  const renderSlot = (slotKey, label, itemId) => {
    const active = slotKey === "mask" ? Boolean(gear.mask) : Boolean(itemId);
    const name = slotKey === "mask" ? (active ? "Stitched Road Mask" : "None") : (itemId ? DATA.ITEMS[itemId].name : "Empty");
    return `
      <div class="gear-slot-row">
        <div class="item-cell">
          <span class="item-icon">${active ? renderItemIcon(slotKey === "mask" ? "cloth_mask" : itemId, 20) : "—"}</span>
          <span><strong>${label}:</strong> ${name}</span>
        </div>
        ${active ? `<button class="btn-sm" data-unequip-slot="${slotKey}">Unequip</button>` : ""}
      </div>
    `;
  };

  const renderContainer = (cKey, title, maxSlots) => `
    <div class="barter-col">
      <h4>${title} <span>${inv[cKey].length} / ${maxSlots}</span></h4>
      ${inv[cKey].length === 0 ? `<div class="poi-desc">Empty.</div>` : inv[cKey].map((id, idx) => {
        const item = DATA.ITEMS[id];
        const other = cKey === "passenger_go_bag" ? "vehicle_trunk" : "passenger_go_bag";
        return `
          <div class="item-row" title="${item.desc}">
            <div class="item-cell">
              <span class="item-icon">${renderItemIcon(id, 22)}</span>
              <div>
                <div><strong>${item.name}</strong></div>
                <div class="poi-desc" style="font-size:11px;">${item.desc}</div>
              </div>
            </div>
            <div style="display:flex; gap:4px; flex-shrink:0;">
              ${item.equip_slot ? `<button class="btn-sm btn-primary" data-equip-item="${cKey}:${idx}">Equip</button>` : ""}
              <button class="btn-sm" data-use-item="${cKey}:${idx}">Use</button>
              <button class="btn-sm" data-move-item="${cKey}:${idx}:${other}">&rarr; ${other === "passenger_go_bag" ? "Bag" : "Trunk"}</button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;

  body.innerHTML = `
    <div class="cargo-gear-layout">
      <div class="paperdoll-card">
        <div class="section-head" style="width:100%;">
          <span>Traveler Gear</span>
          <span>${injured ? "INJURED" : fatigued ? "WINDED" : "STEADY"}</span>
        </div>
        <div class="paperdoll-stage">
          ${renderPlayerSprite({
            pose: "standing",
            mask: Boolean(gear.mask),
            weapon: gear.weapon,
            armor: gear.armor,
            shelter: gear.shelter,
            injured,
            fatigued,
            size: 118
          })}
        </div>
        <div class="gear-slot-list">
          ${renderSlot("mask", "Face", gear.mask ? "cloth_mask" : null)}
          ${renderSlot("weapon", "Weapon", gear.weapon)}
          ${renderSlot("armor", "Armor", gear.armor)}
          ${renderSlot("shelter", "Pack", gear.shelter)}
        </div>
        ${crippled ? `
          <div style="display:flex; gap:6px; flex-wrap:wrap; width:100%;">
            <button class="btn-sm btn-brass" id="btn-cargo-pry">Pry Jammed Trunk</button>
            <button class="btn-sm btn-danger" id="btn-cargo-abandon">Abandon to Tricycle</button>
          </div>
        ` : ""}
      </div>
      <div class="barter-grid">
        ${renderContainer("passenger_go_bag", "Passenger Go-Bag (Safe on Evac)", veh.passenger_slots)}
        ${renderContainer("vehicle_trunk", "Vehicle Trunk (Lost if Wrecked)", veh.trunk_slots)}
      </div>
    </div>
  `;

  body.querySelectorAll("[data-equip-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [cKey, idxStr] = btn.dataset.equipItem.split(":");
      const res = ENGINE.equipGear(state, cKey, Number(idxStr));
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });

  body.querySelectorAll("[data-unequip-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.unequipGear(state, btn.dataset.unequipSlot);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });

  body.querySelectorAll("[data-use-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [cKey, idxStr] = btn.dataset.useItem.split(":");
      ENGINE.useItem(state, cKey, Number(idxStr));
      onRenderAll();
    });
  });

  body.querySelectorAll("[data-move-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [fromKey, idxStr, toKey] = btn.dataset.moveItem.split(":");
      const res = ENGINE.moveCargo(state, fromKey, Number(idxStr), toKey);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });

  body.querySelector("#btn-cargo-pry")?.addEventListener("click", () => {
    ENGINE.pryJammedTrunk(state);
    onRenderAll();
  });

  body.querySelector("#btn-cargo-abandon")?.addEventListener("click", () => {
    ENGINE.abandonCrippledVehicle(state);
    onRenderAll();
  });
}

export function renderRigAndLog(state) {
  const rigBody = document.getElementById("rig-summary-body");
  if (rigBody) {
    const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
    const ch1 = state.player_state.channels.ch1_exertion;
    const effMax = ENGINE.effectiveCh1Max(state);
    const ch2 = state.player_state.channels.ch2_acute_stress;
    const ch3 = state.player_state.channels.ch3_bodily_toll;
    const ch4 = state.player_state.channels.ch4_mental_fortitude;
    const intPct = Math.round((state.vehicle_state.integrity / Math.max(1, veh.max_integrity)) * 100);
    const fuelPct = veh.max_fuel > 0 ? Math.round((state.vehicle_state.fuel / veh.max_fuel) * 100) : 100;

    rigBody.innerHTML = `
      <div class="rig-grid">
        <div class="stat-card">
          <div class="section-head"><span>${veh.name}</span><span>${veh.is_live_in_shelter ? "LIVE-IN SHELTER" : "OPEN CHASSIS"}</span></div>
          <div style="height:68px; display:flex; align-items:center; justify-content:center; background:var(--z-inset); border-radius:4px; border:1px solid var(--z-border);">
            ${renderVehicleThumbSvg(state.vehicle_state.chassis_id, state.vehicle_state.mounts, intPct / 100)}
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>Hull Integrity</span><span>${state.vehicle_state.integrity}/${veh.max_integrity}</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${intPct}%; background:${intPct < 35 ? TIER_COLORS.breaking : TIER_COLORS.clear};"></div></div>
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>Fuel Tank</span><span>${veh.max_fuel > 0 ? `${state.vehicle_state.fuel}/${veh.max_fuel}` : "Pedal Drive"}</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${fuelPct}%; background:${fuelPct < 25 ? TIER_COLORS.critical : "var(--z-accent)"};"></div></div>
          </div>
          <div class="poi-desc">${veh.desc}</div>
          ${state.vehicle_state.mounts.length ? `<div class="poi-desc"><strong>Mounts:</strong> ${state.vehicle_state.mounts.map((m) => DATA.MOUNTS[m]?.name || m).join(", ")}</div>` : ""}
        </div>

        <div class="stat-card">
          <div class="section-head"><span>4-Channel Telemetry</span><span>Hygiene ${Math.round(state.player_state.hygiene)}%</span></div>
          <div class="meter-row">
            <div class="meter-label"><span>Ch1 Exertion (${ch1.curve_mode})</span><span>${ch1.current}/${effMax} (Cap ${ch1.current_max})</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${Math.round((ch1.current / Math.max(1, effMax)) * 100)}%; background:${TIER_COLORS.clear};"></div></div>
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>Ch2 Acute Stress</span><span>${ch2.value}/100</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${ch2.value}%; background:${ch2.value >= 50 ? TIER_COLORS.breaking : TIER_COLORS.strained};"></div></div>
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>Ch4 Mental Fortitude</span><span>${ch4.current}/${ch4.max}</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${ch4.current}%; background:var(--z-accent);"></div></div>
          </div>
          <div class="section-head" style="margin-top:4px;"><span>Active Ch3 Conditions</span><span>${ch3.length}</span></div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${ch3.length === 0
              ? `<span class="poi-desc">No active injuries or illnesses.</span>`
              : ch3.map((c) => `<span class="ch3-chip ${c.treated ? "treated" : ""}">${c.name} · ${c.treated ? "Treated" : "Needs " + (DATA.ITEMS[c.required_treatment]?.name || c.required_treatment)} (${Math.ceil(c.ticks_remaining)}t)</span>`).join("")}
          </div>
        </div>
      </div>
    `;
  }

  const logList = document.getElementById("log-list");
  const logCount = document.getElementById("log-count-badge");
  if (logCount) logCount.textContent = `${state.log.length} entries`;
  if (logList) {
    logList.innerHTML = state.log.map((entry) => `
      <div class="log-entry ${entry.tone || "normal"}">
        <span class="log-tick">T${entry.tick}</span>${entry.text}
      </div>
    `).join("");
  }
}

export function renderQuickCareAndRep(state, onRenderAll) {
  const quickBar = document.getElementById("quick-care-bar");
  if (quickBar) {
    const bladder = Math.round(state.player_state.channels.ch2_acute_stress.sources.bladder);
    const rvToilet = state.vehicle_state.is_live_in_shelter && state.vehicle_state.mounts.includes("cabin_galley_toilet");
    const quickItems = ["canteen_full", "hand_warmer", "ration_pack", "bandage", "painkiller", "jerrycan"];
    const foundBtns = [];
    for (const qId of quickItems) {
      let cKey = null;
      let idx = state.player_state.inventory.passenger_go_bag.indexOf(qId);
      if (idx !== -1) cKey = "passenger_go_bag";
      else {
        idx = state.player_state.inventory.vehicle_trunk.indexOf(qId);
        if (idx !== -1) cKey = "vehicle_trunk";
      }
      if (cKey !== null) {
        foundBtns.push(`<button class="btn-sm wada-btn" data-quick-use="${cKey}:${idx}" title="${DATA.ITEMS[qId].desc}">${renderItemIcon(qId, 16)}<span>${DATA.ITEMS[qId].name.split(" ").slice(-1)[0]}</span></button>`);
      }
    }
    quickBar.innerHTML = `
      <button class="btn-sm wada-btn" id="btn-quick-bladder" ${bladder < 5 ? "disabled" : ""}>
        ${rvToilet ? "RV Toilet" : "Roadside Stop"} (${bladder})
      </button>
      ${foundBtns.slice(0, 4).join("")}
    `;

    quickBar.querySelector("#btn-quick-bladder")?.addEventListener("click", () => {
      ENGINE.relieveBladder(state, rvToilet ? "rv" : "bush");
      onRenderAll();
    });
    quickBar.querySelectorAll("[data-quick-use]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [cKey, idxStr] = btn.dataset.quickUse.split(":");
        ENGINE.useItem(state, cKey, Number(idxStr));
        onRenderAll();
      });
    });
  }

  const repStrip = document.getElementById("rep-strip");
  if (repStrip) {
    repStrip.innerHTML = `
      <div class="section-head"><span>Regional Factions</span><span>Standing</span></div>
      ${Object.values(DATA.FACTIONS).map((f) => {
        const val = state.player_state.reputation[f.id] || 0;
        const tone = val >= 10 ? TIER_COLORS.clear : val <= -10 ? TIER_COLORS.breaking : "var(--z-ink)";
        return `
          <div class="faction-card">
            <div class="item-cell">
              ${renderFactionIcon(f.id, 20)}
              <strong>${f.name}</strong>
            </div>
            <span class="item-val" style="color:${tone}; font-size:13px;">${val >= 0 ? "+" : ""}${val}</span>
          </div>
        `;
      }).join("")}
    `;
  }
}
