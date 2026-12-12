import { buildVignetteSvg } from "../../assets/vignettes.js";
import { renderItemIcon } from "../../assets/icons.js";
import { CONFIG } from "../config.js";
import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

let ACTIVE_TAB = "barter";
let BARTER_OFFER = [];
let BARTER_ASK_INDICES = []; // Track by stock index to fix duplicate-item barter bug
let BARTER_LABOR = 0;
let CP_BARTER_OFFER = [];

export function resetViewState(tab = "barter") {
  ACTIVE_TAB = tab;
  BARTER_OFFER = [];
  BARTER_ASK_INDICES = [];
  BARTER_LABOR = 0;
  CP_BARTER_OFFER = [];
}

export function renderVignette(state) {
  const stage = document.getElementById("vignette-stage");
  if (!stage) return;
  if (!state.active_stop) {
    stage.classList.remove("active");
    stage.innerHTML = "";
    return;
  }

  stage.classList.add("active");
  const stop = state.active_stop;
  const def = stop.kind === "checkpoint" ? DATA.CHECKPOINT : DATA.STOP_ARCHETYPES[stop.stop_id];
  const z = DATA.ZONES[state.world_state.current_zone];
  const hour = state.world_state.time_ticks % 24;
  const isNight = hour < 6 || hour >= 19;
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];

  stage.innerHTML = buildVignetteSvg({
    vignetteType: def?.vignette || "default_camp",
    skyTop: isNight ? z.palette.skyNightTop : z.palette.skyDayTop,
    skyBot: isNight ? z.palette.skyNightBot : z.palette.skyDayBot,
    roadColor: z.palette.road,
    accentColor: z.ui?.accent || z.palette.stripe,
    chassisId: state.vehicle_state.chassis_id,
    integrityRatio: state.vehicle_state.integrity / Math.max(1, veh.max_integrity),
    mounts: state.vehicle_state.mounts || [],
    gear: state.player_state.equipped_gear || { mask: state.player_state.equipped_mask },
    injured: state.player_state.channels.ch3_bodily_toll.length > 0,
    fatigued: state.player_state.channels.ch1_exertion.current < 30
  });
}

function renderCheckpointTab(state, stop) {
  if (!stop.entered_gate) {
    const rep = state.player_state.reputation.checkpoint_union || 0;
    const hasPermit = ENGINE.hasItemAnywhere(state, "transit_permit");
    let cpOfferSum = 0;
    for (const e of CP_BARTER_OFFER) {
      const id = state.player_state.inventory[e.container]?.[e.index];
      if (id) cpOfferSum += ENGINE.computeBarterValue(state, id, null, true);
    }
    return `
      <p class="poi-desc" style="margin-bottom:10px;">
        Skardgrind Gate seals the border between macro-zones. Clear entry control to reach the inner city-state:
      </p>
      <div class="action-bar">
        <button class="btn-brass" data-cp-enter="marks" ${state.currencies.kiln_marks < DATA.CHECKPOINT.toll_marks ? "disabled" : ""}>
          Pay Tariff (${DATA.CHECKPOINT.toll_marks} Chits)
        </button>
        <button class="btn-primary" data-cp-enter="reputation" ${rep < DATA.CHECKPOINT.rep_threshold ? "disabled" : ""}>
          Authority Reputation (${rep}/${DATA.CHECKPOINT.rep_threshold})
        </button>
        <button class="btn-primary" data-cp-enter="permit" ${!hasPermit ? "disabled" : ""}>
          Present Transit Permit
        </button>
        <button data-cp-enter="labor">
          Gate Labor Shift (-28 Ch1, +2 Ticks)
        </button>
      </div>
      <div class="barter-col">
        <h4>Barter Tariff Alternative <span>${cpOfferSum} / ${DATA.CHECKPOINT.toll_barter_value} Trade Value</span></h4>
        <div>
          <button class="btn-brass btn-sm" id="btn-cp-barter-enter" ${cpOfferSum < DATA.CHECKPOINT.toll_barter_value ? "disabled" : ""}>
            Clear Gate via Barter Tariff (${cpOfferSum}/${DATA.CHECKPOINT.toll_barter_value})
          </button>
        </div>
        ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
          state.player_state.inventory[cKey].map((id, idx) => {
            const sel = CP_BARTER_OFFER.some((o) => o.container === cKey && o.index === idx);
            const val = ENGINE.computeBarterValue(state, id, null, true);
            return `<div class="item-row ${sel ? "selected" : ""}">
              <div class="item-cell">
                <span class="item-icon">${renderItemIcon(id, 20)}</span>
                <span>${DATA.ITEMS[id].name} <small class="poi-desc">(${cKey === "passenger_go_bag" ? "Bag" : "Trunk"})</small></span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <span class="item-val">${val}</span>
                <button class="btn-sm" data-cp-offer="${cKey}:${idx}">${sel ? "Remove" : "Offer"}</button>
              </div>
            </div>`;
          })
        ).join("")}
      </div>
    `;
  }

  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const tradeIn = Math.round(veh.price * 0.5);
  return `
    <div class="action-bar">
      <button class="btn-primary" data-cp-cross="1">Cross Gate into Next Zone &rarr;</button>
      <button class="btn-brass" data-cp-act="exchange_scrip">Mint 12 Tags (10 Chits)</button>
      <button data-cp-act="clinic_heal">Civic Clinic: Clear All Ch3 (22 Chits)</button>
      <button data-cp-act="inn_sleep">Walled Inn Rest: Full Ceiling (14 Chits)</button>
    </div>
    <div class="barter-grid">
      <div class="barter-col">
        <h4>Chassis Dealership &amp; RV Mounts</h4>
        ${Object.values(DATA.VEHICLES)
          .filter((v) => v.id !== veh.id && v.price > 0)
          .map((v) => {
            const net = Math.max(0, v.price - tradeIn);
            return `<div class="item-row">
              <span><strong>${v.name}</strong> (${v.is_live_in_shelter ? "Live-In Shelter" : "Open"})</span>
              <button class="btn-sm btn-brass" data-cp-buy-veh="${v.id}">${net} Chits</button>
            </div>`;
          }).join("")}
        ${state.vehicle_state.is_live_in_shelter
          ? Object.values(DATA.MOUNTS).map((m) => {
              const owned = state.vehicle_state.mounts.includes(m.id);
              return `<div class="item-row">
                <span>${m.name}</span>
                <button class="btn-sm" data-cp-buy-mount="${m.id}" ${owned ? "disabled" : ""}>${owned ? "Installed" : `${m.price}C`}</button>
              </div>`;
            }).join("")
          : `<div class="poi-desc">Purchase the Live-In RV to unlock Solar, Water Tank &amp; Toilet mounts.</div>`}
      </div>
      <div class="barter-col">
        <h4>Authority Supply &amp; Cargo Sale</h4>
        ${["jerrycan", "spare_parts", "antiseptic", "stim_ampoule", "tarp_tent", "cloth_mask", "shield_plate"]
          .map((id) => `<div class="item-row">
            <div class="item-cell">
              <span class="item-icon">${renderItemIcon(id, 20)}</span>
              <span>${DATA.ITEMS[id].name}</span>
            </div>
            <button class="btn-sm" data-cp-buy-item="${id}">${Math.round(DATA.ITEMS[id].base_value * 1.15)}C</button>
          </div>`).join("")}
        <h4 style="margin-top:8px;">Sell Your Cargo</h4>
        ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
          state.player_state.inventory[cKey].map((id, idx) => `<div class="item-row">
            <div class="item-cell">
              <span class="item-icon">${renderItemIcon(id, 20)}</span>
              <span>${DATA.ITEMS[id].name} <small class="poi-desc">(${cKey === "passenger_go_bag" ? "Bag" : "Trunk"})</small></span>
            </div>
            <button class="btn-sm btn-brass" data-cp-sell="${cKey}:${idx}">+${Math.max(4, Math.round(DATA.ITEMS[id].base_value * 0.9))}C</button>
          </div>`)
        ).join("")}
      </div>
    </div>
  `;
}

function renderBarterTab(state, stop) {
  const z = DATA.ZONES[state.world_state.current_zone];
  let offerSum = BARTER_LABOR > 0 ? Math.round(BARTER_LABOR * 0.75) : 0;
  for (const e of BARTER_OFFER) {
    const id = state.player_state.inventory[e.container]?.[e.index];
    if (id) offerSum += ENGINE.computeBarterValue(state, id, stop, true);
  }
  let askSum = 0;
  for (const idx of BARTER_ASK_INDICES) {
    const id = stop.stock[idx];
    if (id) askSum += ENGINE.computeBarterValue(state, id, stop, false);
  }

  return `
    <div class="stop-header-row">
      <span class="poi-desc">Roadside Barter · Local demand bias: <strong>${z.name}</strong></span>
      <div style="display:flex; gap:6px; align-items:center;">
        <button class="btn-sm ${BARTER_LABOR > 0 ? "btn-primary" : ""}" id="btn-toggle-labor">
          ${BARTER_LABOR > 0 ? "Labor Credit: +15 val (-20 Ch1)" : "+ Add Labor Credit (-20 Ch1)"}
        </button>
        <button class="btn-primary btn-sm" id="btn-exec-barter" ${offerSum < askSum || (BARTER_ASK_INDICES.length === 0 && BARTER_OFFER.length === 0) ? "disabled" : ""}>
          Trade (${offerSum} vs ${askSum})
        </button>
      </div>
    </div>
    <div class="barter-grid">
      <div class="barter-col">
        <h4>Your Cargo <span>Offer: ${offerSum}</span></h4>
        ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
          state.player_state.inventory[cKey].map((id, idx) => {
            const sel = BARTER_OFFER.some((o) => o.container === cKey && o.index === idx);
            const val = ENGINE.computeBarterValue(state, id, stop, true);
            return `<div class="item-row ${sel ? "selected" : ""}">
              <div class="item-cell">
                <span class="item-icon">${renderItemIcon(id, 20)}</span>
                <span>${DATA.ITEMS[id].name} <small class="poi-desc">(${cKey === "passenger_go_bag" ? "Bag" : "Trunk"})</small></span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <span class="item-val">${val}</span>
                <button class="btn-sm" data-offer="${cKey}:${idx}">${sel ? "Remove" : "Offer"}</button>
              </div>
            </div>`;
          })
        ).join("")}
      </div>
      <div class="barter-col">
        <h4>${stop.name} Stock <span>Ask: ${askSum}</span></h4>
        ${stop.stock.length === 0
          ? `<div class="poi-desc">Stock traded out.</div>`
          : stop.stock.map((id, idx) => {
              const sel = BARTER_ASK_INDICES.includes(idx);
              const val = ENGINE.computeBarterValue(state, id, stop, false);
              return `<div class="item-row ${sel ? "selected" : ""}">
                <div class="item-cell">
                  <span class="item-icon">${renderItemIcon(id, 20)}</span>
                  <span>${DATA.ITEMS[id].name}</span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="item-val">${val}</span>
                  <button class="btn-sm" data-ask-idx="${idx}">${sel ? "Drop" : "Request"}</button>
                </div>
              </div>`;
            }).join("")}
      </div>
    </div>
  `;
}

function renderServicesTab(state, _stop, def, isCp) {
  const services = isCp ? ["bathroom", "bath"] : (def?.services || []);
  const labelMap = {
    warm_up: "Warm Up (+1t, clears Temp)",
    bath: "Wash Up (+35 Hygiene, +6 Fortitude, +1t)",
    bathroom: "Use Clean Restroom (Clears Bladder)",
    repair: "Shop Weld (+35 Integrity · 1 Scrap/Parts or 12 Chits)",
    rest_rented: "Sleep in Rented Bunk (+8t, partial ceiling)",
    rest_rough_safe: "Camp by Perimeter (Auto-Shelter/Exposure)",
    labor_trade: "Work Haul/Pest Shift (-20 Ch1, +14 Chits & Item)",
    clinic_light: "Dress Wounds (1 Bandage/Antiseptic or 10 Chits)",
    hire_convoy: "Convoy Hiring Available in Raid Tab"
  };
  return `
    <div class="action-bar">
      ${services.map((s) =>
        s === "hire_convoy"
          ? `<span class="poi-tag">Temporary Raiding Convoy available in Raid tab</span>`
          : `<button data-service="${s}">${labelMap[s] || s}</button>`
      ).join("")}
      ${state.vehicle_state.is_live_in_shelter ? `<button class="btn-primary" id="btn-stop-rv-sleep">Sleep in Live-In RV (Full Ceiling)</button>` : ""}
    </div>
  `;
}

function renderLootTab(stop, def, isCp) {
  return `
    <div class="action-bar">
      <button data-service="inspect" ${stop.inspected ? "disabled" : ""}>
        ${stop.inspected ? "Perimeter Surveyed" : "Inspect Sight & Look for Landmark Clues (+1t)"}
      </button>
      ${!isCp ? `<button data-service="scavenge" ${stop.scavenged ? "disabled" : ""}>
        ${stop.scavenged ? "Scrap Picked Clean" : "Scavenge Loose Salvage (-14 Ch1, +1t)"}
      </button>` : ""}
    </div>
    <p class="poi-desc">${def?.desc || ""}</p>
  `;
}

function renderRaidLaunchTab(state, stop, def) {
  if (stop.raided) {
    return `<p class="poi-desc">This stop has already been raided clean. No defenders or stash remain.</p>`;
  }
  const defenders = def?.defenders || [];
  const z = DATA.ZONES[state.world_state.current_zone];
  const extraCount = z?.loud_raid_reinforcement && stop.kind !== "checkpoint" ? 1 : 0;
  const totalDefenders = defenders.length + extraCount;
  const soloRounds = CONFIG.RAID_MANUAL_ROUNDS(totalDefenders, 0);
  const convoyRounds = CONFIG.RAID_MANUAL_ROUNDS(totalDefenders, 2);
  const hasConvoyHire = (def?.services || []).includes("hire_convoy");

  return `
    <p class="poi-desc" style="margin-bottom:10px;">
      Defenders: <strong>${totalDefenders}</strong>${extraCount ? " (incl. noise-drawn shambler)" : ""} ·
      Mask: <strong>${state.player_state.equipped_mask ? "ON (Identity Concealed)" : "OFF (Rep Loss!)"}</strong>
    </p>
    <div class="action-bar">
      <button class="btn-danger" id="btn-launch-raid-solo">
        Solo Raid (${soloRounds} manual 1v1 round${soloRounds > 1 ? "s" : ""})
      </button>
      ${hasConvoyHire ? `
        <button class="btn-brass" id="btn-launch-raid-convoy" ${state.currencies.kiln_marks < 18 ? "disabled" : ""}>
          Hire Convoy &amp; Raid (18 Chits · ${convoyRounds} manual round${convoyRounds > 1 ? "s" : ""})
        </button>
      ` : ""}
    </div>
  `;
}

export function renderContextPanel(state, callbacks) {
  const body = document.getElementById("context-panel-body");
  if (!body) return;

  const { onRenderAll, onOpenRaidModal } = callbacks;

  if (!state.active_stop) {
    const area = state.current_area;
    const z = DATA.ZONES[state.world_state.current_zone];
    const lm = state.world_state.active_landmark_target;
    const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
    const crippled = state.vehicle_state.integrity <= 20 && state.vehicle_state.chassis_id !== "rusty_tricycle";
    const lowFuel = veh.fuel_per_area > 0 && state.vehicle_state.fuel < veh.fuel_per_area;

    body.innerHTML = `
      <div class="action-bar">
        ${!area.is_checkpoint ? `
          <button class="btn-primary" id="btn-travel-forward" ${crippled ? "disabled" : ""}>
            ${lowFuel ? "Emergency Push Forward (-14 Ch1)" : `Drive Forward (-${veh.fuel_per_area} Fuel, +${CONFIG.TICKS_PER_AREA_TRAVEL}t)`}
          </button>
        ` : `<span class="poi-tag">Border Reached — Pull into Skardgrind Gate below</span>`}
        ${lm && lm.zone === z.id && lm.areas_remaining > 0 ? `
          <button class="btn-brass" id="btn-travel-landmark" ${crippled ? "disabled" : ""}>
            Steer to ${lm.name} (${lm.areas_remaining} left)
          </button>
        ` : ""}
        <button id="btn-road-rest">
          ${state.vehicle_state.is_live_in_shelter ? "Sleep in RV (+8t, Full Cap)" : "Camp by Road (+8t)"}
        </button>
        ${crippled ? `
          <button class="btn-brass" id="btn-road-pry">Pry Jammed Trunk</button>
          <button class="btn-danger" id="btn-road-abandon">Abandon Rig &rarr; Tricycle</button>
        ` : ""}
      </div>

      <div class="section-head">
        <span>Detected Along ${z.name}</span>
        <span>${area.pois.length} locations</span>
      </div>
      <div class="poi-grid">
        ${area.pois.map((poi) => {
          const def = poi.kind === "checkpoint" ? DATA.CHECKPOINT : DATA.STOP_ARCHETYPES[poi.stop_id];
          const visited = poi.visited_state;
          const cardCls = poi.kind === "landmark" ? "landmark-card" : poi.kind === "checkpoint" ? "checkpoint-card" : "";
          const badge = poi.kind === "checkpoint" ? "BORDER GATE" : poi.kind === "landmark" ? "LANDMARK" : (def?.archetype || "STOP").toUpperCase();
          return `
            <div class="poi-card ${cardCls}">
              <div class="poi-title">
                <span>${poi.name}</span>
                <span class="poi-tag">${badge}</span>
              </div>
              <div class="poi-desc">${poi.desc}</div>
              <div style="display:flex; align-items:center; justify-content:space-between; margin-top:auto; padding-top:4px;">
                <span class="poi-desc" style="font-size:11px;">${visited?.raided ? "Raided" : visited ? "Visited" : (def?.npc || "")}</span>
                <button class="btn-sm btn-primary" data-enter-poi="${poi.uid}">Pull In</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    body.querySelector("#btn-travel-forward")?.addEventListener("click", () => {
      const res = ENGINE.travelForward(state, { emergencyPush: lowFuel });
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
    body.querySelector("#btn-travel-landmark")?.addEventListener("click", () => {
      const res = ENGINE.travelForward(state, { towardLandmark: true, emergencyPush: lowFuel });
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
    body.querySelector("#btn-road-rest")?.addEventListener("click", () => {
      ENGINE.executeRest(state, "auto");
      onRenderAll();
    });
    body.querySelector("#btn-road-pry")?.addEventListener("click", () => {
      ENGINE.pryJammedTrunk(state);
      onRenderAll();
    });
    body.querySelector("#btn-road-abandon")?.addEventListener("click", () => {
      ENGINE.abandonCrippledVehicle(state);
      onRenderAll();
    });
    body.querySelectorAll("[data-enter-poi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.enterStop(state, btn.dataset.enterPoi);
        if (res.ok) {
          resetViewState(state.active_stop?.kind === "checkpoint" ? "checkpoint" : "barter");
        }
        onRenderAll();
      });
    });
    return;
  }

  // Active Stop View
  const stop = state.active_stop;
  const isCp = stop.kind === "checkpoint";
  const def = isCp ? DATA.CHECKPOINT : DATA.STOP_ARCHETYPES[stop.stop_id];
  const tabs = isCp
    ? [
        { id: "checkpoint", label: "Gate & City Facilities" },
        { id: "services", label: "Restrooms & Wash" },
        { id: "loot", label: "Survey" },
        { id: "raid", label: "Assault Gate" }
      ]
    : [
        { id: "barter", label: "Barter" },
        { id: "services", label: "Services & Rest" },
        { id: "loot", label: "Loot & Clues" },
        { id: "raid", label: "Raid" }
      ];

  if (!tabs.some((t) => t.id === ACTIVE_TAB)) ACTIVE_TAB = tabs[0].id;

  let tabHtml = "";
  if (ACTIVE_TAB === "checkpoint") tabHtml = renderCheckpointTab(state, stop);
  else if (ACTIVE_TAB === "barter") tabHtml = renderBarterTab(state, stop);
  else if (ACTIVE_TAB === "services") tabHtml = renderServicesTab(state, stop, def, isCp);
  else if (ACTIVE_TAB === "loot") tabHtml = renderLootTab(stop, def, isCp);
  else if (ACTIVE_TAB === "raid") tabHtml = renderRaidLaunchTab(state, stop, def);

  body.innerHTML = `
    <div class="stop-header-row">
      <div>
        <strong>${stop.name}</strong>
        <span class="poi-tag" style="margin-left:6px;">${DATA.FACTIONS[stop.faction]?.name || stop.faction}</span>
      </div>
      <button class="btn-sm wada-btn" id="btn-leave-stop">&larr; Return to Road</button>
    </div>
    <div class="stop-tabs">
      ${tabs.map((t) => `<button class="tab-btn ${ACTIVE_TAB === t.id ? "active" : ""}" data-stop-tab="${t.id}">${t.label}</button>`).join("")}
    </div>
    ${tabHtml}
  `;

  body.querySelector("#btn-leave-stop")?.addEventListener("click", () => {
    ENGINE.leaveStop(state);
    resetViewState();
    onRenderAll();
  });

  body.querySelectorAll("[data-stop-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ACTIVE_TAB = btn.dataset.stopTab;
      onRenderAll();
    });
  });

  // Barter wiring
  body.querySelector("#btn-toggle-labor")?.addEventListener("click", () => {
    BARTER_LABOR = BARTER_LABOR > 0 ? 0 : 20;
    onRenderAll();
  });
  body.querySelectorAll("[data-offer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [container, idxStr] = btn.dataset.offer.split(":");
      const index = Number(idxStr);
      const pos = BARTER_OFFER.findIndex((o) => o.container === container && o.index === index);
      if (pos !== -1) BARTER_OFFER.splice(pos, 1);
      else BARTER_OFFER.push({ container, index });
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-ask-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.askIdx);
      const pos = BARTER_ASK_INDICES.indexOf(idx);
      if (pos !== -1) BARTER_ASK_INDICES.splice(pos, 1);
      else BARTER_ASK_INDICES.push(idx);
      onRenderAll();
    });
  });
  body.querySelector("#btn-exec-barter")?.addEventListener("click", () => {
    const askIds = BARTER_ASK_INDICES.map((i) => stop.stock[i]).filter(Boolean);
    const res = ENGINE.executeBarter(state, BARTER_OFFER, askIds, BARTER_LABOR);
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    else {
      BARTER_OFFER = [];
      BARTER_ASK_INDICES = [];
      BARTER_LABOR = 0;
      ENGINE.syncActiveStopToPoi(state);
    }
    onRenderAll();
  });

  // Services & Loot wiring
  body.querySelectorAll("[data-service]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.useStopService(state, btn.dataset.service);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      ENGINE.syncActiveStopToPoi(state);
      onRenderAll();
    });
  });
  body.querySelector("#btn-stop-rv-sleep")?.addEventListener("click", () => {
    ENGINE.executeRest(state, "rv");
    onRenderAll();
  });

  // Raid launch wiring
  body.querySelector("#btn-launch-raid-solo")?.addEventListener("click", () => {
    const res = ENGINE.startRaid(state, { hireConvoy: false });
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    else onOpenRaidModal();
    onRenderAll();
  });
  body.querySelector("#btn-launch-raid-convoy")?.addEventListener("click", () => {
    const res = ENGINE.startRaid(state, { hireConvoy: true, convoyCost: 18 });
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    else onOpenRaidModal();
    onRenderAll();
  });

  // Checkpoint wiring
  body.querySelectorAll("[data-cp-enter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.enterCheckpoint(state, btn.dataset.cpEnter);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-cp-offer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [container, idxStr] = btn.dataset.cpOffer.split(":");
      const index = Number(idxStr);
      const pos = CP_BARTER_OFFER.findIndex((o) => o.container === container && o.index === index);
      if (pos !== -1) CP_BARTER_OFFER.splice(pos, 1);
      else CP_BARTER_OFFER.push({ container, index });
      onRenderAll();
    });
  });
  body.querySelector("#btn-cp-barter-enter")?.addEventListener("click", () => {
    const res = ENGINE.enterCheckpoint(state, "barter", CP_BARTER_OFFER);
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    else CP_BARTER_OFFER = [];
    onRenderAll();
  });
  body.querySelector("[data-cp-cross]")?.addEventListener("click", () => {
    const res = ENGINE.crossCheckpointToNextZone(state);
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    else resetViewState("barter");
    onRenderAll();
  });
  body.querySelectorAll("[data-cp-act]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, btn.dataset.cpAct);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-cp-buy-veh]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, "buy_vehicle", btn.dataset.cpBuyVeh);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-cp-buy-mount]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, "buy_mount", btn.dataset.cpBuyMount);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-cp-buy-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, "buy_item", btn.dataset.cpBuyItem);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
  body.querySelectorAll("[data-cp-sell]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [container, idxStr] = btn.dataset.cpSell.split(":");
      const res = ENGINE.checkpointAction(state, "sell_item", { container, index: Number(idxStr) });
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
  });
}
