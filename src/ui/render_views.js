import { buildVignetteSvg } from "../../assets/vignettes.js";
import { CONFIG } from "../config.js";
import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

let ACTIVE_TAB = "barter";
let BARTER_OFFER = [];
let BARTER_ASK = [];
let BARTER_LABOR = 0;

export function resetViewState(tab = "barter") {
  ACTIVE_TAB = tab;
  BARTER_OFFER = [];
  BARTER_ASK = [];
  BARTER_LABOR = 0;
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

  stage.innerHTML = buildVignetteSvg({
    vignetteType: def?.vignette || "default_camp",
    skyTop: isNight ? z.palette.skyNightTop : z.palette.skyDayTop,
    skyBot: isNight ? z.palette.skyNightBot : z.palette.skyDayBot,
    roadColor: z.palette.road
  });
}

function renderCheckpointTab(state, stop) {
  if (!stop.entered_gate) {
    const rep = state.player_state.reputation.checkpoint_union || 0;
    const hasPermit = ENGINE.hasItemAnywhere(state, "transit_permit");
    return `
      <p class="poi-desc" style="margin-bottom:10px;">
        Kilnwall Gate bars the border between macro-zones. Pass entry control to reach the inner city-state:
      </p>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        <button class="btn-brass" data-cp-enter="marks" ${state.currencies.kiln_marks < DATA.CHECKPOINT.toll_marks ? "disabled" : ""}>
          Pay Tariff (${DATA.CHECKPOINT.toll_marks} Marks)
        </button>
        <button class="btn-primary" data-cp-enter="reputation" ${rep < DATA.CHECKPOINT.rep_threshold ? "disabled" : ""}>
          Union Reputation (${rep}/${DATA.CHECKPOINT.rep_threshold})
        </button>
        <button class="btn-primary" data-cp-enter="permit" ${!hasPermit ? "disabled" : ""}>
          Present Transit Permit
        </button>
        <button data-cp-enter="labor">
          Gate Labor Shift (-28 Ch1 Exertion, +2 Ticks)
        </button>
      </div>
    `;
  }

  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const tradeIn = Math.round(veh.price * 0.5);
  return `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
      <button class="btn-primary" data-cp-cross="1">Cross Gate into Next Zone &rarr;</button>
      <button class="btn-brass" data-cp-act="exchange_scrip">Mint 12 Scrip (10 Marks)</button>
      <button data-cp-act="clinic_heal">Civic Clinic: Clear All Ch3 (22 Marks)</button>
      <button data-cp-act="inn_sleep">Walled Inn Rest: Full Ceiling (14 Marks)</button>
    </div>
    <div class="barter-grid">
      <div class="barter-col">
        <h4>Chassis Dealership &amp; RV Mounts</h4>
        ${Object.values(DATA.VEHICLES)
          .filter((v) => v.id !== veh.id && v.price > 0)
          .map((v) => {
            const net = Math.max(0, v.price - tradeIn);
            return `<div class="item-row">
              <span>${v.name} (${v.is_live_in_shelter ? "Live-In Shelter" : "Open"})</span>
              <button class="btn-sm btn-brass" data-cp-buy-veh="${v.id}">${net} Marks</button>
            </div>`;
          }).join("")}
        ${state.vehicle_state.is_live_in_shelter
          ? Object.values(DATA.MOUNTS).map((m) => {
              const owned = state.vehicle_state.mounts.includes(m.id);
              return `<div class="item-row">
                <span>${m.name}</span>
                <button class="btn-sm" data-cp-buy-mount="${m.id}" ${owned ? "disabled" : ""}>${owned ? "Installed" : `${m.price}M`}</button>
              </div>`;
            }).join("")
          : `<div class="poi-desc" style="margin-top:6px;">Purchase the Live-In RV to unlock Solar, Water Tank &amp; Toilet mounts.</div>`}
      </div>
      <div class="barter-col">
        <h4>Union Supply &amp; Cargo Sale</h4>
        ${["jerrycan", "spare_parts", "antiseptic", "stim_ampoule", "tarp_tent", "cloth_mask", "shield_plate"]
          .map((id) => `<div class="item-row">
            <span>${DATA.ITEMS[id].name}</span>
            <button class="btn-sm" data-cp-buy-item="${id}">${Math.round(DATA.ITEMS[id].base_value * 1.15)}M</button>
          </div>`).join("")}
        <h4 style="margin-top:8px;">Sell Your Cargo</h4>
        ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
          state.player_state.inventory[cKey].map((id, idx) => `<div class="item-row">
            <span>${DATA.ITEMS[id].name} (${cKey === "passenger_go_bag" ? "Bag" : "Trunk"})</span>
            <button class="btn-sm btn-brass" data-cp-sell="${cKey}:${idx}">+${Math.max(4, Math.round(DATA.ITEMS[id].base_value * 0.9))}M</button>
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
  for (const id of BARTER_ASK) askSum += ENGINE.computeBarterValue(state, id, stop, false);

  return `
    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
      <span class="poi-desc">No coins outside Checkpoints. Local bias: <strong>${z.shortName}</strong>.</span>
      <div style="display:flex; gap:6px; align-items:center;">
        <button class="btn-sm ${BARTER_LABOR > 0 ? "btn-primary" : ""}" id="btn-toggle-labor">
          ${BARTER_LABOR > 0 ? "Labor Credit: +15 val (-20 Ch1)" : "+ Add Labor Credit (-20 Ch1)"}
        </button>
        <button class="btn-primary btn-sm" id="btn-exec-barter" ${offerSum < askSum || (BARTER_ASK.length === 0 && BARTER_OFFER.length === 0) ? "disabled" : ""}>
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
              <span>${DATA.ITEMS[id].name} <small style="color:var(--ink-faint)">(${cKey === "passenger_go_bag" ? "Bag" : "Trunk"})</small></span>
              <span>
                <span class="item-val">${val}</span>
                <button class="btn-sm" data-offer="${cKey}:${idx}">${sel ? "Remove" : "Offer"}</button>
              </span>
            </div>`;
          })
        ).join("")}
      </div>
      <div class="barter-col">
        <h4>${stop.name} Stock <span>Ask: ${askSum}</span></h4>
        ${stop.stock.length === 0
          ? `<div class="poi-desc">Stock traded out.</div>`
          : stop.stock.map((id, idx) => {
              const selCount = BARTER_ASK.filter((x) => x === id).length;
              const val = ENGINE.computeBarterValue(state, id, stop, false);
              return `<div class="item-row ${selCount > 0 ? "selected" : ""}">
                <span>${DATA.ITEMS[id].name}</span>
                <span>
                  <span class="item-val">${val}</span>
                  <button class="btn-sm" data-ask="${id}:${idx}">${BARTER_ASK.includes(id) ? "Drop" : "Request"}</button>
                </span>
              </div>`;
            }).join("")}
      </div>
    </div>
  `;
}

function renderServicesTab(state, _stop, def, isCp) {
  const services = isCp ? ["bathroom", "bath"] : (def?.services || []);
  const labelMap = {
    warm_up: "Warm Up by Vents/Fire (+1t, clears Temp)",
    bath: "Wash Up (+35 Hygiene, +6 Fortitude, +1t)",
    bathroom: "Use Clean Restroom (Clears Bladder)",
    repair: "Shop Weld (+35 Integrity · 1 Scrap or 12M)",
    rest_rented: "Sleep in Rented Bunk (+8t, partial ceiling)",
    rest_rough_safe: "Camp by Perimeter (Auto-Shelter/Exposure)",
    labor_trade: "Work Haul/Pest Shift (-20 Ch1, +14M & Item)",
    clinic_light: "Dress Wounds (10M, treats all Ch3)",
    hire_convoy: "Convoy Hiring Available in Raid Tab"
  };
  return `
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      ${services.map((s) =>
        s === "hire_convoy"
          ? `<span class="brand-sub">Temporary Raiding Convoy can be hired on the Raid tab.</span>`
          : `<button data-service="${s}">${labelMap[s] || s}</button>`
      ).join("")}
      ${state.vehicle_state.is_live_in_shelter ? `<button class="btn-primary" id="btn-stop-rv-sleep">Sleep in Live-In RV (Full Ceiling)</button>` : ""}
    </div>
  `;
}

function renderLootTab(stop, def, isCp) {
  return `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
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

function renderRaidLaunchTab(state, _stop, def) {
  const defenders = def?.defenders || [];
  const z = DATA.ZONES[state.world_state.current_zone];
  const extraCount = z?.loud_raid_reinforcement && state.active_stop?.kind !== "checkpoint" ? 1 : 0;
  const totalDefenders = defenders.length + extraCount;
  const soloRounds = CONFIG.RAID_MANUAL_ROUNDS(totalDefenders, 0);
  const convoyRounds = CONFIG.RAID_MANUAL_ROUNDS(totalDefenders, 2);
  const hasConvoyHire =
    (def?.services || []).includes("hire_convoy") ||
    ["wild_west", "frosted_over", "alien_occupation"].includes(state.world_state.current_zone);
  return `
    <p class="poi-desc" style="margin-bottom:10px;">
      Defenders in pool: <strong>${totalDefenders}</strong> (${defenders.map((d) => d.name).join(", ")}${extraCount ? ", +1 Noise-Drawn Shambler" : ""}).
      Mask status: <strong>${state.player_state.equipped_mask ? "CONCEALED (No rep penalty)" : "UNMASKED (Rep penalty on raid)"}</strong>.
      Fixed time cost: <strong>${CONFIG.TICKS_PER_RAID} ticks</strong>.
    </p>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <button class="btn-danger" id="btn-launch-solo-raid">
        Solo Raid (${soloRounds} Manual 1v1 Round${soloRounds > 1 ? "s" : ""} · Keep 100% Loot)
      </button>
      ${hasConvoyHire ? `<button class="btn-brass" id="btn-launch-convoy-raid" ${state.currencies.kiln_marks < 18 ? "disabled" : ""}>
        Hire 2-Fighter Convoy (18 Marks · ${convoyRounds} Manual Round${convoyRounds > 1 ? "s" : ""})
      </button>` : ""}
    </div>
  `;
}

function wireActiveTabEvents(bodyEl, state, callbacks) {
  const { onRenderAll, onOpenRaidModal } = callbacks;
  const refreshPanel = () => renderContextPanel(state, callbacks);

  bodyEl.querySelectorAll("[data-cp-enter]").forEach((b) =>
    b.addEventListener("click", () => {
      const res = ENGINE.enterCheckpoint(state, b.dataset.cpEnter);
      if (!res.ok) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  bodyEl.querySelectorAll("[data-cp-cross]").forEach((b) =>
    b.addEventListener("click", () => {
      ENGINE.crossCheckpointToNextZone(state);
      onRenderAll();
    })
  );
  bodyEl.querySelectorAll("[data-cp-act]").forEach((b) =>
    b.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, b.dataset.cpAct);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  bodyEl.querySelectorAll("[data-cp-buy-veh]").forEach((b) =>
    b.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, "buy_vehicle", b.dataset.cpBuyVeh);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  bodyEl.querySelectorAll("[data-cp-buy-mount]").forEach((b) =>
    b.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, "buy_mount", b.dataset.cpBuyMount);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  bodyEl.querySelectorAll("[data-cp-buy-item]").forEach((b) =>
    b.addEventListener("click", () => {
      const res = ENGINE.checkpointAction(state, "buy_item", b.dataset.cpBuyItem);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  bodyEl.querySelectorAll("[data-cp-sell]").forEach((b) =>
    b.addEventListener("click", () => {
      const [container, idx] = b.dataset.cpSell.split(":");
      ENGINE.checkpointAction(state, "sell_item", { container, index: Number(idx) });
      onRenderAll();
    })
  );

  bodyEl.querySelectorAll("[data-offer]").forEach((b) =>
    b.addEventListener("click", () => {
      const [container, idxStr] = b.dataset.offer.split(":");
      const index = Number(idxStr);
      const pos = BARTER_OFFER.findIndex((o) => o.container === container && o.index === index);
      if (pos !== -1) BARTER_OFFER.splice(pos, 1);
      else BARTER_OFFER.push({ container, index });
      refreshPanel();
    })
  );
  bodyEl.querySelectorAll("[data-ask]").forEach((b) =>
    b.addEventListener("click", () => {
      const [id] = b.dataset.ask.split(":");
      const pos = BARTER_ASK.indexOf(id);
      if (pos !== -1) BARTER_ASK.splice(pos, 1);
      else BARTER_ASK.push(id);
      refreshPanel();
    })
  );
  document.getElementById("btn-toggle-labor")?.addEventListener("click", () => {
    BARTER_LABOR = BARTER_LABOR > 0 ? 0 : 20;
    refreshPanel();
  });
  document.getElementById("btn-exec-barter")?.addEventListener("click", () => {
    const res = ENGINE.executeBarter(state, BARTER_OFFER, BARTER_ASK, BARTER_LABOR);
    if (res.ok) {
      BARTER_OFFER = [];
      BARTER_ASK = [];
      BARTER_LABOR = 0;
    } else {
      ENGINE.pushLog(state, res.msg, "warn");
    }
    onRenderAll();
  });

  bodyEl.querySelectorAll("[data-service]").forEach((b) =>
    b.addEventListener("click", () => {
      const res = ENGINE.useStopService(state, b.dataset.service);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  document.getElementById("btn-stop-rv-sleep")?.addEventListener("click", () => {
    ENGINE.executeRest(state, "rv");
    onRenderAll();
  });

  document.getElementById("btn-launch-solo-raid")?.addEventListener("click", () => {
    ENGINE.startRaid(state, { hireConvoy: false });
    onRenderAll();
    onOpenRaidModal();
  });
  document.getElementById("btn-launch-convoy-raid")?.addEventListener("click", () => {
    const res = ENGINE.startRaid(state, { hireConvoy: true, convoyCost: 18 });
    if (!res.ok) {
      ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
      return;
    }
    onRenderAll();
    onOpenRaidModal();
  });
}

export function renderContextPanel(state, callbacks) {
  const { onRenderAll, onOpenCargoModal } = callbacks;
  const titleEl = document.getElementById("context-panel-title");
  const subEl = document.getElementById("context-panel-sub");
  const bodyEl = document.getElementById("context-panel-body");

  if (!state.active_stop) {
    const z = DATA.ZONES[state.world_state.current_zone];
    const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
    const lm = state.world_state.active_landmark_target;
    const crippled = state.vehicle_state.integrity <= 20 && veh.id !== "rusty_tricycle";
    const lowFuel = veh.fuel_per_area > 0 && state.vehicle_state.fuel < veh.fuel_per_area;

    titleEl.textContent = `Roadside Detection — ${z.name}`;
    subEl.textContent = `${state.current_area.pois.length} POIs spotted`;

    let html = `<div class="travel-controls">`;
    if (crippled) {
      html += `<button class="btn-danger" id="btn-crippled-cargo">Hull Crippled (&lt;=20 Int) — Open Cargo / Pry Trunk</button>`;
    } else if (lowFuel) {
      html += `<button class="btn-brass" id="btn-push-forward">Out of Fuel: Emergency Push (+14 Exertion, +${CONFIG.TICKS_PER_AREA_TRAVEL} ticks)</button>`;
      html += `<button class="btn-danger btn-sm" id="btn-abandon-trike">Abandon Rig to Tricycle</button>`;
    } else {
      html += `<button class="btn-primary" id="btn-drive-forward">Drive Past Forward (+${CONFIG.TICKS_PER_AREA_TRAVEL} ticks · -${veh.fuel_per_area} Fuel)</button>`;
    }

    if (lm && lm.zone === state.world_state.current_zone && lm.areas_remaining > 0 && !crippled && !lowFuel) {
      html += `<button class="btn-primary" id="btn-head-landmark">Head toward ${lm.name} — ${lm.areas_remaining} areas away</button>`;
    }
    html += `</div>`;

    html += `<div class="poi-grid">`;
    for (const poi of state.current_area.pois) {
      const cls = poi.kind === "landmark" ? "landmark-card" : poi.kind === "checkpoint" ? "checkpoint-card" : "";
      html += `
        <div class="poi-card ${cls}">
          <div>
            <div class="poi-title">
              <span>${poi.name}</span>
              <span class="poi-tag">${poi.kind}</span>
            </div>
            <div class="poi-desc">${poi.desc}</div>
          </div>
          <button data-enter-poi="${poi.uid}" class="${poi.kind === "checkpoint" ? "btn-brass" : ""}">Pull Up &amp; Stop</button>
        </div>
      `;
    }
    html += `</div>`;
    bodyEl.innerHTML = html;

    document.getElementById("btn-drive-forward")?.addEventListener("click", () => {
      ENGINE.travelForward(state);
      onRenderAll();
    });
    document.getElementById("btn-push-forward")?.addEventListener("click", () => {
      ENGINE.travelForward(state, { emergencyPush: true });
      onRenderAll();
    });
    document.getElementById("btn-abandon-trike")?.addEventListener("click", () => {
      ENGINE.abandonCrippledVehicle(state);
      onRenderAll();
    });
    document.getElementById("btn-crippled-cargo")?.addEventListener("click", () => onOpenCargoModal());
    document.getElementById("btn-head-landmark")?.addEventListener("click", () => {
      ENGINE.travelForward(state, { towardLandmark: true });
      onRenderAll();
    });
    bodyEl.querySelectorAll("[data-enter-poi]").forEach((btn) =>
      btn.addEventListener("click", () => {
        ENGINE.enterStop(state, btn.dataset.enterPoi);
        resetViewState(state.active_stop?.kind === "checkpoint" ? "checkpoint" : "barter");
        onRenderAll();
      })
    );
    return;
  }

  const stop = state.active_stop;
  const isCp = stop.kind === "checkpoint";
  const def = isCp ? DATA.CHECKPOINT : DATA.STOP_ARCHETYPES[stop.stop_id];
  titleEl.textContent = stop.name;
  subEl.textContent = isCp ? "Kilnwall Union Gate" : `${def.npc} · ${DATA.FACTIONS[stop.faction]?.name}`;

  let html = `<div class="tab-bar">`;
  if (isCp) {
    html += `<button class="tab-btn ${ACTIVE_TAB === "checkpoint" ? "active" : ""}" data-tab="checkpoint">Gate &amp; City Facilities</button>`;
  } else {
    html += `<button class="tab-btn ${ACTIVE_TAB === "barter" ? "active" : ""}" data-tab="barter">Barter</button>`;
  }
  html += `
    <button class="tab-btn ${ACTIVE_TAB === "services" ? "active" : ""}" data-tab="services">Services &amp; Rest</button>
    <button class="tab-btn ${ACTIVE_TAB === "loot" ? "active" : ""}" data-tab="loot">Loot &amp; Clues</button>
    <button class="tab-btn ${ACTIVE_TAB === "raid" ? "active" : ""}" data-tab="raid">Raid</button>
    <button class="btn-sm" id="btn-leave-stop" style="margin-left:auto;">Back onto Road</button>
  </div>`;

  if (ACTIVE_TAB === "checkpoint" && isCp) {
    html += renderCheckpointTab(state, stop);
  } else if (ACTIVE_TAB === "barter" && !isCp) {
    html += renderBarterTab(state, stop);
  } else if (ACTIVE_TAB === "services") {
    html += renderServicesTab(state, stop, def, isCp);
  } else if (ACTIVE_TAB === "loot") {
    html += renderLootTab(stop, def, isCp);
  } else if (ACTIVE_TAB === "raid") {
    html += renderRaidLaunchTab(state, stop, def);
  }

  bodyEl.innerHTML = html;

  bodyEl.querySelectorAll("[data-tab]").forEach((b) =>
    b.addEventListener("click", () => {
      ACTIVE_TAB = b.dataset.tab;
      renderContextPanel(state, callbacks);
    })
  );
  document.getElementById("btn-leave-stop")?.addEventListener("click", () => {
    ENGINE.leaveStop(state);
    onRenderAll();
  });
  wireActiveTabEvents(bodyEl, state, callbacks);
}
