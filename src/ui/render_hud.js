import {
  TIER_COLORS,
  renderFactionIcon,
  renderItemIcon,
  renderStatusIcon,
  renderUnitIcon
} from "../../assets/icons.js";
import { renderPlayerSprite, renderVehicleThumbSvg } from "../../assets/sprites.js";
import { CONFIG } from "../config.js";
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

function fmtMinutes(m) {
  const mins = Math.max(0, Math.round(m));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const r = mins % 60;
    return r > 0 ? `${h}h ${r}m` : `${h}h`;
  }
  return `${mins}m`;
}

export function getStatusDescriptors(state) {
  const ch1 = state.player_state.channels.ch1_exertion;
  const effMax = ENGINE.effectiveCh1Max(state);
  const ch1Ratio = ch1.current / Math.max(1, effMax);
  const ch1Tier = ch1Ratio >= 0.65 ? "clear" : ch1Ratio >= 0.4 ? "strained" : ch1Ratio >= 0.2 ? "critical" : "breaking";
  const ch1Word = ch1Tier === "clear" ? "Fresh" : ch1Tier === "strained" ? "Winded" : ch1Tier === "critical" ? "Drained" : "Spent";

  const ch2 = state.player_state.channels.ch2_acute_stress;
  const ch2Tier = ch2.value < 25 ? "clear" : ch2.value < 50 ? "strained" : ch2.value < 75 ? "critical" : "breaking";
  const ch2Word = ch2Tier === "clear" ? "Calm" : ch2Tier === "strained" ? "Tense" : ch2Tier === "critical" ? "Strained" : "Overwhelmed";

  const ch3 = state.player_state.channels.ch3_bodily_toll;
  const untreated = ch3.filter((c) => !c.treated).length;
  const ch3Tier = ch3.length === 0 ? "clear" : untreated === 0 ? "strained" : untreated === 1 ? "critical" : "breaking";
  const ch3Word = ch3.length === 0 ? "Uninjured" : untreated === 0 ? "Bandaged" : "Wounded";

  const ch4 = state.player_state.channels.ch4_mental_fortitude;
  const ch4Tier = ch4.current >= 70 ? "clear" : ch4.current >= 45 ? "strained" : ch4.current >= 25 ? "critical" : "breaking";
  const ch4Word = ch4Tier === "clear" ? "Steady" : ch4Tier === "strained" ? "Worn" : ch4Tier === "critical" ? "Rattled" : "Breaking";

  const hyg = state.player_state.hygiene;
  const hygTier = hyg >= 65 ? "clear" : hyg >= 40 ? "strained" : hyg >= 22 ? "critical" : "breaking";
  const hygWord = hygTier === "clear" ? "Clean" : hygTier === "strained" ? "Dusty" : hygTier === "critical" ? "Grimy" : "Contaminated";

  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const intRatio = state.vehicle_state.integrity / Math.max(1, veh.max_integrity);
  const vehTier = intRatio >= 0.65 ? "clear" : intRatio >= 0.4 ? "strained" : intRatio >= 0.22 ? "critical" : "breaking";
  const vehWord = vehTier === "clear" ? "Solid" : vehTier === "strained" ? "Rattling" : vehTier === "critical" ? "Battered" : "Crippled";

  return [
    {
      id: "ch1",
      tier: ch1Tier,
      metrics: { ratio: ch1Ratio },
      title: `Stamina · ${ch1Word}`,
      lines: [
        `${renderUnitIcon("stamina")} ${ch1.current} / ${effMax} (Cap ${ch1.current_max}/${ch1.base_max})`,
        `Recovery: ${ch1.curve_mode === "spring" ? "Quick rebound" : "Sluggish"}`,
        (ch1.stim_buffer_minutes || 0) > 0
          ? `Stim active: ${renderUnitIcon("time")} ${fmtMinutes(ch1.stim_buffer_minutes)}`
          : "Sleep restores lost stamina ceiling."
      ]
    },
    {
      id: "ch2",
      tier: ch2Tier,
      metrics: { value: ch2.value },
      title: `Stress · ${ch2Word}`,
      lines: [
        `Pressure: ${ch2.value}%`,
        `Pain ${ch2.sources.pain} · Weather ${ch2.sources.temperature} · Bladder ${Math.round(ch2.sources.bladder)} · Shock ${ch2.sources.shock}`,
        (ch2.suppression_minutes || 0) > 0
          ? `Painkiller active (-${ch2.suppression} for ${fmtMinutes(ch2.suppression_minutes)})`
          : "Prolonged high stress causes lasting injuries."
      ]
    },
    {
      id: "ch3",
      tier: ch3Tier,
      metrics: { count: ch3.length },
      title: `Wounds & Illness · ${ch3Word}`,
      lines: ch3.length === 0
        ? ["No active injuries or illnesses."]
        : ch3.map((c) => `${c.name}: ${c.treated ? "Treated" : "Untreated"} (${renderUnitIcon("time")} ${fmtMinutes(c.minutes_remaining)})`)
    },
    {
      id: "ch4",
      tier: ch4Tier,
      metrics: { value: ch4.current },
      title: `Morale · ${ch4Word}`,
      lines: [
        `Composure: ${ch4.current} / ${ch4.max}`,
        ch4.current >= 70 ? "High morale cushions physical stress." : ch4.current < 25 ? "Low morale risks losing composure in combat." : "Holding steady."
      ]
    },
    {
      id: "hyg",
      tier: hygTier,
      metrics: { hygiene: hyg },
      title: `Hygiene · ${hygWord}`,
      lines: [
        `Cleanliness: ${Math.round(hyg)}%`,
        hyg < 30 ? "Filth and spores are eroding morale and barter leverage." : "Wash at stops or wipe down with cloth."
      ]
    },
    {
      id: "veh",
      tier: vehTier,
      metrics: { ratio: intRatio },
      title: `Rig (${veh.name}) · ${vehWord}`,
      lines: [
        `${renderUnitIcon("hull")} ${state.vehicle_state.integrity} / ${veh.max_integrity}`,
        veh.max_fuel > 0
          ? `${renderUnitIcon("fuel")} ${state.vehicle_state.fuel} / ${veh.max_fuel}`
          : "Pedal powered (zero fuel)."
      ]
    }
  ];
}

export function applyZoneTheme(state) {
  if (typeof document === "undefined") return;
  const mode = state.theme_mode === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = mode;
  const z = DATA.ZONES[state.world_state.current_zone];
  const palette = mode === "light" ? z?.uiLight : z?.uiDark;
  if (!palette) return;
  const root = document.documentElement;
  root.style.setProperty("--z-bg", palette.bg);
  root.style.setProperty("--z-surface", palette.surface);
  root.style.setProperty("--z-elevated", palette.elevated);
  root.style.setProperty("--z-inset", palette.inset);
  root.style.setProperty("--z-border", palette.border);
  root.style.setProperty("--z-border-strong", palette.borderStrong);
  root.style.setProperty("--z-ink", palette.ink);
  root.style.setProperty("--z-ink-dim", palette.inkDim);
  root.style.setProperty("--z-accent", palette.accent);
  root.style.setProperty("--z-accent-ink", palette.accentInk);
}

export function renderTopHud(state) {
  applyZoneTheme(state);
  const ws = state.world_state;
  const z = DATA.ZONES[ws.current_zone];
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const host = DATA.HOSTILITY_TIERS[ws.hostility] || DATA.HOSTILITY_TIERS.calm;

  const clockEl = document.getElementById("hud-clock");
  if (clockEl) clockEl.innerHTML = `${renderUnitIcon("time")} ${ENGINE.formatClock(ws.time_minutes)}`;

  const zoneEl = document.getElementById("hud-zone");
  if (zoneEl) {
    zoneEl.textContent = ws.settlement
      ? `${ws.settlement.name} · ${ws.settlement.tier_label}`
      : `${z.name} · ${host.label}`;
  }

  const ptsEl = document.getElementById("hud-settlement-pts");
  if (ptsEl) {
    const set = ws.settlement;
    if (set?.uses_faction_points && DATA.FACTIONS[set.faction]?.major) {
      ptsEl.style.display = "";
      ptsEl.innerHTML = `${renderUnitIcon("points")} ${DATA.FACTIONS[set.faction].name}: ${state.faction_points[set.faction] || 0}`;
    } else {
      ptsEl.style.display = "none";
    }
  }

  const badgeEl = document.getElementById("viewport-badge");
  if (badgeEl) {
    if (state.active_raid) badgeEl.textContent = `ENCOUNTER · ${state.active_raid.stop_name}`;
    else if (state.active_stop) badgeEl.textContent = `STOP · ${state.active_stop.name}`;
    else if (ws.travel_state === "camped") badgeEl.textContent = `CAMPED · ${veh.name}`;
    else if (ws.travel_state === "pulled_over") badgeEl.textContent = `PULLED OVER · ${veh.name}`;
    else if (ws.settlement) badgeEl.textContent = `${ws.settlement.tier_label.toUpperCase()} · ${veh.name}`;
    else badgeEl.textContent = `CRUISING · ${veh.name}`;
  }

  const weatherEl = document.getElementById("viewport-weather");
  if (weatherEl) weatherEl.textContent = ws.weather;

  const themeBtn = document.getElementById("btn-toggle-theme");
  if (themeBtn) themeBtn.textContent = state.theme_mode === "light" ? "Light" : "Dark";
}

export function renderStatusStrip(state) {
  const strip = document.getElementById("status-strip");
  if (!strip) return;
  const items = getStatusDescriptors(state);
  strip.innerHTML = items.map((d) => {
    const color = TIER_COLORS[d.tier];
    return `
      <div class="phased-icon-card" data-status-id="${d.id}" aria-label="${d.title}">
        ${renderStatusIcon(d.id, color, d.tier, d.metrics)}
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
  const eq = state.player_state.equipment || { slots: {}, accessories: [] };
  const bonuses = ENGINE.getEquipmentBonuses(state);
  const maxBag = ENGINE.getEffectiveGoBagSlots(state);
  const trunkUnlocked = ENGINE.canAccessTrunk(state);
  const trunkLabel = state.vehicle_state.chassis_id === "delivery_moped" ? "Moped Courier Box" : "Vehicle Trunk";
  const injured = state.player_state.channels.ch3_bodily_toll.length > 0;
  const fatigued = state.player_state.channels.ch1_exertion.current < 30;
  const crippled = state.vehicle_state.integrity <= 20 && state.vehicle_state.chassis_id !== "rusty_tricycle";

  const renderSlotRow = (slotDef) => {
    const itemId = eq.slots?.[slotDef.id] || null;
    const item = itemId ? DATA.ITEMS[itemId] : null;
    const isMulti = item?.equip_slots?.length > 1;
    return `
      <div class="gear-slot-row" title="${item ? item.desc : "Empty slot"}">
        <div class="item-cell">
          <span class="item-icon">${item ? renderItemIcon(itemId, 18) : "·"}</span>
          <span><strong>${slotDef.label}:</strong> ${item ? item.name : "Empty"}${isMulti ? " <small class='poi-desc'>(multi)</small>" : ""}</span>
        </div>
        ${item ? `<button class="btn-sm" data-unequip-slot="${slotDef.id}">Remove</button>` : ""}
      </div>
    `;
  };

  const renderContainer = (cKey, title, maxSlots, locked = false) => `
    <div class="barter-col">
      <h4>
        <span>${title}</span>
        <span>${inv[cKey].length} / ${maxSlots}</span>
      </h4>
      ${locked ? `
        <div class="log-entry warn" style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <span>Pull over before opening your ${trunkLabel.toLowerCase()}.</span>
          <button class="btn-sm btn-primary" id="btn-cargo-pull-over">Pull Over (${renderUnitIcon("time")} ${CONFIG.MIN_PULL_OVER})</button>
        </div>
      ` : ""}
      ${inv[cKey].length === 0 ? `<div class="poi-desc">Empty.</div>` : inv[cKey].map((id, idx) => {
        const item = DATA.ITEMS[id];
        const other = cKey === "passenger_go_bag" ? "vehicle_trunk" : "passenger_go_bag";
        const isEquippable = Boolean(item.equip_slots || item.accessory_slot);
        const disableTrunk = locked || (other === "vehicle_trunk" && !trunkUnlocked);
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
              ${isEquippable
                ? `<button class="btn-sm btn-primary" data-equip-item="${cKey}:${idx}" ${locked ? "disabled" : ""}>Equip</button>`
                : `<button class="btn-sm" data-use-item="${cKey}:${idx}" ${locked ? "disabled" : ""}>${id === "undelivered_parcel" ? "Open" : "Use"}</button>`}
              <button class="btn-sm" data-move-item="${cKey}:${idx}:${other}" ${disableTrunk ? "disabled" : ""}>&rarr; ${other === "passenger_go_bag" ? "Bag" : "Box"}</button>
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
          <span>Worn Equipment</span>
          <span>${bonuses.concealment ? "CONCEALED" : "VISIBLE"}</span>
        </div>
        <div class="paperdoll-stage">
          ${renderPlayerSprite({ pose: "standing", equipment: eq, injured, fatigued, size: 112 })}
        </div>
        <div class="gear-bonuses">
          <span class="poi-tag">${renderUnitIcon("armor")} +${bonuses.armor}</span>
          <span class="poi-tag">Insul ${Math.round(bonuses.temp_retention * 100)}%</span>
          ${bonuses.waterproof ? `<span class="poi-tag">Waterproof</span>` : ""}
          ${bonuses.inventory_bonus > 0 ? `<span class="poi-tag">Bag +${bonuses.inventory_bonus}</span>` : ""}
          ${bonuses.quick_draw_slots > 0 ? `<span class="poi-tag">Quick-Draw ${bonuses.quick_draw_slots}</span>` : ""}
        </div>
        <div class="gear-slot-list">
          ${DATA.EQUIPMENT_SLOTS.map(renderSlotRow).join("")}
        </div>
        <div class="section-head" style="width:100%; margin-top:4px;">
          <span>Auxiliary Accessories</span>
          <span>${(eq.accessories || []).length}/4</span>
        </div>
        <div class="gear-slot-list">
          ${(eq.accessories || []).length === 0
            ? `<div class="poi-desc">No sheaths, holsters, or pouches equipped.</div>`
            : eq.accessories.map((id, idx) => `
              <div class="gear-slot-row">
                <div class="item-cell">
                  <span class="item-icon">${renderItemIcon(id, 18)}</span>
                  <span>${DATA.ITEMS[id].name}</span>
                </div>
                <button class="btn-sm" data-unequip-acc="${idx}">Remove</button>
              </div>
            `).join("")}
        </div>
        ${crippled && trunkUnlocked ? `
          <div style="display:flex; gap:6px; flex-wrap:wrap; width:100%;">
            <button class="btn-sm btn-brass" id="btn-cargo-pry">Pry Jammed Trunk</button>
            <button class="btn-sm btn-danger" id="btn-cargo-abandon">Abandon to Tricycle</button>
          </div>
        ` : ""}
      </div>
      <div class="barter-grid">
        ${renderContainer("passenger_go_bag", "Carried Go-Bag (Always Accessible)", maxBag, false)}
        ${renderContainer("vehicle_trunk", `${trunkLabel} (${trunkUnlocked ? "Open" : "Locked while Cruising"})`, veh.trunk_slots, !trunkUnlocked)}
      </div>
    </div>
  `;

  body.querySelector("#btn-cargo-pull-over")?.addEventListener("click", () => {
    ENGINE.pullOver(state);
    onRenderAll();
  });
  body.querySelectorAll("[data-equip-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [cKey, idxStr] = btn.dataset.equipItem.split(":");
      const res = ENGINE.equipItem(state, cKey, Number(idxStr));
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-unequip-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.unequipSlot(state, btn.dataset.unequipSlot);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-unequip-acc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.unequipAccessory(state, Number(btn.dataset.unequipAcc));
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-use-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [cKey, idxStr] = btn.dataset.useItem.split(":");
      const res = ENGINE.useItem(state, cKey, Number(idxStr));
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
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
  body.querySelector("#btn-cargo-pry")?.addEventListener("click", () => { ENGINE.pryJammedTrunk(state); onRenderAll(); });
  body.querySelector("#btn-cargo-abandon")?.addEventListener("click", () => { ENGINE.abandonCrippledVehicle(state); onRenderAll(); });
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
          <div class="rig-thumb-box">
            ${renderVehicleThumbSvg(state.vehicle_state.chassis_id, state.vehicle_state.mounts, intPct / 100)}
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>${renderUnitIcon("hull")} Hull Integrity</span><span>${state.vehicle_state.integrity}/${veh.max_integrity}</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${intPct}%; background:${intPct < 35 ? TIER_COLORS.breaking : TIER_COLORS.clear};"></div></div>
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>${renderUnitIcon("fuel")} Fuel Tank</span><span>${veh.max_fuel > 0 ? `${state.vehicle_state.fuel}/${veh.max_fuel}` : "Pedal Drive"}</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${fuelPct}%; background:${fuelPct < 25 ? TIER_COLORS.critical : "var(--z-accent)"};"></div></div>
          </div>
          <div class="poi-desc">${veh.desc}</div>
          ${state.vehicle_state.mounts.length ? `<div class="poi-desc"><strong>Mounts:</strong> ${state.vehicle_state.mounts.map((m) => DATA.MOUNTS[m]?.name || m).join(", ")}</div>` : ""}
        </div>

        <div class="stat-card">
          <div class="section-head"><span>Condition &amp; Vitals</span><span>Hygiene ${Math.round(state.player_state.hygiene)}%</span></div>
          <div class="meter-row">
            <div class="meter-label"><span>${renderUnitIcon("stamina")} Stamina (${ch1.curve_mode === "spring" ? "Rebounding" : "Fatigued"})</span><span>${ch1.current}/${effMax}</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${Math.round((ch1.current / Math.max(1, effMax)) * 100)}%; background:${TIER_COLORS.clear};"></div></div>
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>Acute Stress</span><span>${ch2.value}%</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${ch2.value}%; background:${ch2.value >= 50 ? TIER_COLORS.breaking : TIER_COLORS.strained};"></div></div>
          </div>
          <div class="meter-row">
            <div class="meter-label"><span>Morale &amp; Composure</span><span>${ch4.current}%</span></div>
            <div class="meter-track"><div class="meter-fill" style="width:${ch4.current}%; background:var(--z-accent);"></div></div>
          </div>
          <div class="section-head" style="margin-top:4px;"><span>Active Wounds &amp; Illnesses</span><span>${ch3.length}</span></div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${ch3.length === 0
              ? `<span class="poi-desc">No active injuries or illnesses.</span>`
              : ch3.map((c) => `<span class="wound-chip ${c.treated ? "treated" : ""}">${c.name} · ${c.treated ? "Treated" : "Needs " + (DATA.ITEMS[c.required_treatment]?.name || c.required_treatment)} (${renderUnitIcon("time")} ${fmtMinutes(c.minutes_remaining)})</span>`).join("")}
          </div>
        </div>
      </div>
    `;
  }

  const logList = document.getElementById("log-list");
  const logCount = document.getElementById("log-count-badge");
  if (logCount) logCount.textContent = `${state.log.length}`;
  if (logList) {
    logList.innerHTML = state.log.map((entry) => `
      <div class="log-entry ${entry.tone || "normal"}">
        <span class="log-tick">${ENGINE.formatClock(entry.minutes || 480)}</span>${entry.text}
      </div>
    `).join("");
  }
}

export function renderQuickCareAndRep(state, onRenderAll) {
  const quickBar = document.getElementById("quick-care-bar");
  if (quickBar) {
    const bladder = Math.round(state.player_state.channels.ch2_acute_stress.sources.bladder);
    const rvToilet = state.vehicle_state.is_live_in_shelter && state.vehicle_state.mounts.includes("cabin_galley_toilet");
    const quickItems = ["water_bottle", "canteen_full", "snack_bar", "hand_warmer", "adhesive_bandages", "bandage", "painkiller"];
    const foundBtns = [];
    for (const qId of quickItems) {
      const idx = state.player_state.inventory.passenger_go_bag.indexOf(qId);
      if (idx !== -1) {
        foundBtns.push(`<button class="btn-sm chrome-btn" data-quick-use="passenger_go_bag:${idx}" title="${DATA.ITEMS[qId].desc}">${renderItemIcon(qId, 16)}<span>${DATA.ITEMS[qId].name.split(" ").slice(-1)[0]}</span></button>`);
      }
    }
    quickBar.innerHTML = `
      <button class="btn-sm chrome-btn" id="btn-quick-bladder" ${bladder < 5 ? "disabled" : ""}>
        ${rvToilet ? "RV Toilet" : "Restroom"} (${bladder}%)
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
    const locked = state.player_state.locked_hostile_factions || [];
    repStrip.innerHTML = `
      <div class="section-head"><span>Factions</span><span>Standing · Credit</span></div>
      ${Object.values(DATA.FACTIONS).map((f) => {
        const val = state.player_state.reputation[f.id] || 0;
        const isLocked = locked.includes(f.id);
        const pts = f.major ? `${renderUnitIcon("points")} ${state.faction_points[f.id] || 0}` : "Barter only";
        const tone = isLocked || val <= -10 ? TIER_COLORS.breaking : val >= 10 ? TIER_COLORS.clear : "var(--z-ink)";
        return `
          <div class="faction-card">
            <div class="item-cell">
              ${renderFactionIcon(f.id, 20)}
              <div>
                <strong>${f.name}</strong>${isLocked ? ` <span class="poi-tag" style="color:${TIER_COLORS.breaking}">HOSTILE LOCK</span>` : ""}
                <div class="poi-desc" style="font-size:11px;">${pts}</div>
              </div>
            </div>
            <span class="item-val" style="color:${tone}; font-size:13px;">${val >= 0 ? "+" : ""}${val}</span>
          </div>
        `;
      }).join("")}
    `;
  }
}
