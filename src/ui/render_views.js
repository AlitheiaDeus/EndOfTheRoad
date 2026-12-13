import { buildVignetteSvg } from "../../assets/vignettes.js";
import { renderItemIcon, renderUnitIcon } from "../../assets/icons.js";
import { renderEnemySprite, renderPlayerSprite } from "../../assets/sprites.js";
import { CONFIG } from "../config.js";
import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

let ACTIVE_TAB = "barter";
let BARTER_OFFER = [];
let BARTER_ASK_INDICES = [];
let BARTER_LABOR = 0;
let CP_BARTER_OFFER = [];

export function resetViewState(tab = "barter") {
  ACTIVE_TAB = tab;
  BARTER_OFFER = [];
  BARTER_ASK_INDICES = [];
  BARTER_LABOR = 0;
  CP_BARTER_OFFER = [];
}

export function renderVignette(state, activeDeckTab = "road") {
  const stage = document.getElementById("vignette-stage");
  if (!stage) return;

  const showOverview = Boolean(
    state.active_stop ||
    state.active_raid ||
    state.world_state.settlement ||
    state.world_state.travel_state === "pulled_over" ||
    state.world_state.travel_state === "camped" ||
    activeDeckTab === "cargo"
  );

  if (!showOverview) {
    stage.classList.remove("active");
    stage.innerHTML = "";
    return;
  }

  stage.classList.add("active");
  const stop = state.active_stop;
  const def = stop
    ? (stop.kind === "border_checkpoint" ? DATA.CHECKPOINT : DATA.STOP_ARCHETYPES[stop.stop_id])
    : null;
  const z = DATA.ZONES[state.world_state.current_zone];
  const hour = Math.floor((state.world_state.time_minutes % 1440) / 60);
  const isNight = hour < 6 || hour >= 19;
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];

  let vigType = def?.vignette || "default_camp";
  if (!stop && state.world_state.settlement) {
    vigType = state.world_state.settlement.tier === "large_city" ? "checkpoint" : "saloon";
  }

  stage.innerHTML = buildVignetteSvg({
    vignetteType: vigType,
    skyTop: isNight ? z.palette.skyNightTop : z.palette.skyDayTop,
    skyBot: isNight ? z.palette.skyNightBot : z.palette.skyDayBot,
    roadColor: z.palette.road,
    accentColor: z.palette.stripe,
    chassisId: state.vehicle_state.chassis_id,
    integrityRatio: state.vehicle_state.integrity / Math.max(1, veh.max_integrity),
    mounts: state.vehicle_state.mounts || [],
    gear: state.player_state.equipment || {},
    injured: state.player_state.channels.ch3_bodily_toll.length > 0,
    fatigued: state.player_state.channels.ch1_exertion.current < 30
  });
}

function renderDeckCombat(state) {
  const raid = state.active_raid;
  const eq = state.player_state.equipment || { slots: {}, accessories: [] };
  const bonuses = ENGINE.getEquipmentBonuses(state);
  const injured = state.player_state.channels.ch3_bodily_toll.length > 0;
  const fatigued = state.player_state.channels.ch1_exertion.current < 30;
  const ch1 = state.player_state.channels.ch1_exertion;
  const combatItems = state.player_state.inventory.passenger_go_bag
    .map((id, idx) => ({ id, idx, item: DATA.ITEMS[id] }))
    .filter((x) => x.item?.usable_in_combat);

  const canBetray =
    raid.convoy_hired &&
    !raid.betrayed &&
    raid.outcome === "ongoing" &&
    (state.player_state.reputation[raid.faction] || 0) >= 5;

  return `
    <div class="stop-header-row">
      <div>
        <strong>${raid.is_offensive ? "Raid" : "Ambush Defense"} · ${raid.stop_name}</strong>
        <span class="poi-tag" style="margin-left:6px;">Round ${raid.current_round}/${raid.manual_rounds_total}</span>
        ${bonuses.quick_draw_slots > 0 ? `<span class="poi-tag">Quick-Draw ${bonuses.quick_draw_slots}</span>` : ""}
      </div>
      ${raid.outcome !== "ongoing" ? `<button class="btn-primary btn-sm" id="btn-finish-combat">Continue &rarr;</button>` : ""}
    </div>

    <div class="raid-arena">
      <div class="raid-side">
        <div class="combatant-card">
          ${renderPlayerSprite({ pose: raid.player_guard ? "guard" : "combat", equipment: eq, injured, fatigued, facing: "right", size: 84 })}
          <strong>You</strong>
          <span class="item-val">${renderUnitIcon("poise")} ${raid.player_hp}/${raid.player_max_hp} · ${renderUnitIcon("stamina")} ${ch1.current}</span>
        </div>
        ${raid.allies.map((a) => `
          <div class="combatant-card ${a.status !== "active" ? "downed" : ""}">
            ${renderEnemySprite({ name: a.name, ally: true, downed: a.status !== "active", size: 74 })}
            <strong style="font-size:11px;">${a.name}</strong>
            <span class="item-val">${renderUnitIcon("poise")} ${a.hp}/${a.max_hp}</span>
          </div>
        `).join("")}
      </div>

      <div class="raid-vs">VS</div>

      <div class="raid-side">
        ${raid.enemies.map((e) => {
          const targeted = raid.locked_enemy_id === e.id && e.status === "active";
          return `
            <div class="combatant-card ${targeted ? "targeted" : ""} ${e.status !== "active" ? "downed" : ""}" data-select-enemy="${e.id}">
              ${renderEnemySprite({ name: e.name, ally: false, downed: e.status !== "active", targeted, size: 80 })}
              <strong style="font-size:11px; text-align:center;">${e.name}</strong>
              <span class="item-val">${e.status === "active" ? `${renderUnitIcon("poise")} ${e.hp}/${e.max_hp} · ${renderUnitIcon("attack")} ${e.atk}` : e.status.toUpperCase()}</span>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    ${raid.auto_pause_reason ? `
      <div class="log-entry danger" style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
        <span><strong>DANGER CHECK:</strong> ${raid.auto_pause_reason}</span>
        <button class="btn-sm chrome-btn" data-raid-act="dismiss_pause">Keep Fighting</button>
      </div>
    ` : ""}

    ${raid.outcome === "ongoing" ? `
      <div class="action-bar">
        <button class="btn-primary" data-raid-act="strike" ${!raid.locked_enemy_id ? "disabled" : ""}>Strike (${renderUnitIcon("stamina")} -7)</button>
        <button class="btn-brass" data-raid-act="heavy" ${!raid.locked_enemy_id || ch1.current < 10 ? "disabled" : ""}>Heavy Blow (${renderUnitIcon("stamina")} -16)</button>
        <button data-raid-act="guard" ${!raid.locked_enemy_id ? "disabled" : ""}>Guard (${renderUnitIcon("stamina")} +12, ½ Dmg)</button>
        <button class="btn-danger" data-raid-act="flee">Flee (${renderUnitIcon("stamina")} -10)</button>
        <button class="chrome-btn" data-raid-act="surrender">Surrender</button>
        ${canBetray ? `<button class="btn-brass" id="btn-raid-betray">Betray Convoy &amp; Defend Stop</button>` : ""}
      </div>
      ${!raid.locked_enemy_id ? `<div class="poi-desc" style="margin-bottom:8px; font-weight:700;">Select an active opponent above to lock into Round ${raid.current_round}.</div>` : ""}
      ${combatItems.length > 0 ? `
        <div class="action-bar">
          <span class="poi-desc">Quick-Draw / Go-Bag:</span>
          ${combatItems.map((ci) => `
            <button class="btn-sm chrome-btn" data-raid-item="${ci.idx}" ${!raid.locked_enemy_id ? "disabled" : ""}>
              ${renderItemIcon(ci.id, 16)}<span>${ci.item.name}</span>
            </button>
          `).join("")}
        </div>
      ` : ""}
    ` : `
      <div class="log-entry ${raid.outcome === "victory" ? "good" : "warn"}" style="margin-bottom:8px;">
        <strong>Outcome: ${raid.outcome.toUpperCase()}</strong>
      </div>
    `}

    <div class="log-panel">
      <div class="section-head"><span>Encounter Log</span><span>${raid.combat_log.length}</span></div>
      <div class="log-list" style="max-height:110px;">
        ${raid.combat_log.map((line) => `<div class="log-entry">${line}</div>`).join("")}
      </div>
    </div>
  `;
}

function renderBorderCheckpointView(state, stop) {
  const set = stop.settlement_target;
  const fId = set.faction;
  const fName = DATA.FACTIONS[fId]?.name || fId;
  const bonus = ENGINE.getEquipmentBonuses(state).faction_rep_bonus || 0;
  const rep = (state.player_state.reputation[fId] || 0) + bonus;
  const reqRep = set.gate_type === "full_checkpoint" ? DATA.CHECKPOINT.rep_threshold : 0;
  const pts = state.faction_points[fId] || 0;
  const hasPermit = ENGINE.hasItemAnywhere(state, "transit_permit");

  let cpOfferSum = 0;
  for (const e of CP_BARTER_OFFER) {
    const id = state.player_state.inventory[e.container]?.[e.index];
    if (id) cpOfferSum += ENGINE.computeBarterValue(state, id, null, true);
  }

  return `
    <div class="stop-header-row">
      <div>
        <strong>${stop.name}</strong>
        <span class="poi-tag" style="margin-left:6px;">${set.tier_label} · ${fName}</span>
      </div>
      <button class="btn-sm chrome-btn" id="btn-leave-stop">&larr; Back to Road (${renderUnitIcon("time")} ${CONFIG.MIN_LEAVE_STOP})</button>
    </div>
    <p class="poi-desc" style="margin-bottom:10px;">
      ${set.gate_type === "full_checkpoint"
        ? `Border checkpoint with pitstop facilities guarding ${set.name}. Clear entry to enter the city.`
        : `Border post guarding ${set.name}. Requires ${reqRep}+ standing with ${fName}, barter tariff, or labor.`}
    </p>
    <div class="action-bar">
      <button class="btn-primary" data-cp-enter="reputation" ${rep < reqRep ? "disabled" : ""}>
        Standing (${rep}/${reqRep})
      </button>
      ${set.uses_faction_points ? `
        <button class="btn-brass" data-cp-enter="faction_points" ${pts < 25 ? "disabled" : ""}>
          ${renderUnitIcon("points")} 25 (${pts})
        </button>
      ` : ""}
      ${set.gate_type === "full_checkpoint" ? `
        <button class="btn-primary" data-cp-enter="permit" ${!hasPermit ? "disabled" : ""}>Present Transit Permit</button>
      ` : ""}
      <button data-cp-enter="labor">Border Labor (${renderUnitIcon("stamina")} -28 · ${renderUnitIcon("time")} ${CONFIG.MIN_LABOR_SHIFT})</button>
      ${set.has_pitstop_facilities ? `
        <button data-service="bathroom">Restroom (${renderUnitIcon("time")} 5)</button>
        <button data-service="bath">Wash Up (${renderUnitIcon("time")} ${CONFIG.MIN_SERVICE_SHORT})</button>
      ` : ""}
    </div>
    <div class="barter-col">
      <h4>Barter Tariff <span>${renderUnitIcon("barter")} ${cpOfferSum} / ${DATA.CHECKPOINT.toll_barter_value}</span></h4>
      <div>
        <button class="btn-brass btn-sm" id="btn-cp-barter-enter" ${cpOfferSum < DATA.CHECKPOINT.toll_barter_value ? "disabled" : ""}>
          Clear Border (${renderUnitIcon("barter")} ${cpOfferSum}/${DATA.CHECKPOINT.toll_barter_value})
        </button>
      </div>
      ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
        state.player_state.inventory[cKey].map((id, idx) => {
          const sel = CP_BARTER_OFFER.some((o) => o.container === cKey && o.index === idx);
          const val = ENGINE.computeBarterValue(state, id, null, true);
          return `<div class="item-row ${sel ? "selected" : ""}">
            <div class="item-cell">
              <span class="item-icon">${renderItemIcon(id, 20)}</span>
              <span>${DATA.ITEMS[id].name} <small class="poi-desc">(${cKey === "passenger_go_bag" ? "Bag" : "Box"})</small></span>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="item-val">${renderUnitIcon("barter")} ${val}</span>
              <button class="btn-sm" data-cp-offer="${cKey}:${idx}">${sel ? "Remove" : "Offer"}</button>
            </div>
          </div>`;
        })
      ).join("")}
    </div>
  `;
}

function renderSettlementFacilities(state) {
  const set = state.world_state.settlement;
  if (!set || !set.uses_faction_points || !DATA.FACTIONS[set.faction]?.major) return "";
  const fId = set.faction;
  const fName = DATA.FACTIONS[fId].name;
  const pts = state.faction_points[fId] || 0;
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const tradeIn = Math.round(veh.price * 0.5);

  return `
    <div class="section-head" style="margin-top:12px;">
      <span>${set.name} · ${fName} Facilities</span>
      <span>${renderUnitIcon("points")} ${pts}</span>
    </div>
    <div class="action-bar">
      <button class="btn-primary" data-set-act="faction_work">Faction Shift (${renderUnitIcon("stamina")} -20 · ${renderUnitIcon("time")} ${CONFIG.MIN_LABOR_SHIFT} · ${renderUnitIcon("points")} +18)</button>
      <button data-set-act="clinic_heal" ${pts < 22 ? "disabled" : ""}>Civic Clinic (${renderUnitIcon("points")} 22 · ${renderUnitIcon("time")} 60)</button>
      <button data-set-act="inn_sleep" ${pts < 14 ? "disabled" : ""}>Secure Inn (${renderUnitIcon("points")} 14 · ${renderUnitIcon("time")} ${CONFIG.MIN_SLEEP_CYCLE})</button>
    </div>
    <div class="barter-grid" style="margin-bottom:12px;">
      <div class="barter-col">
        <h4>Chassis Yard &amp; RV Mounts</h4>
        ${Object.values(DATA.VEHICLES)
          .filter((v) => v.id !== veh.id && v.price > 0)
          .map((v) => {
            const net = Math.max(0, v.price - tradeIn);
            return `<div class="item-row">
              <span><strong>${v.name}</strong></span>
              <button class="btn-sm btn-brass" data-set-buy-veh="${v.id}" ${pts < net ? "disabled" : ""}>${renderUnitIcon("points")} ${net}</button>
            </div>`;
          }).join("")}
        ${state.vehicle_state.is_live_in_shelter
          ? Object.values(DATA.MOUNTS).map((m) => {
              const owned = state.vehicle_state.mounts.includes(m.id);
              return `<div class="item-row">
                <span>${m.name}</span>
                <button class="btn-sm" data-set-buy-mount="${m.id}" ${owned || pts < m.price ? "disabled" : ""}>${owned ? "Installed" : `${renderUnitIcon("points")} ${m.price}`}</button>
              </div>`;
            }).join("")
          : `<div class="poi-desc">Acquire the Live-In RV to install Solar, Water Tank &amp; Toilet mounts.</div>`}
      </div>
      <div class="barter-col">
        <h4>Faction Quartermaster</h4>
        ${["jerrycan", "spare_parts", "antiseptic", "burn_gel", "tarp_tent", "shield_plate", "machete", "thigh_pouch", "registry_band"]
          .map((id) => {
            const cost = Math.round(DATA.ITEMS[id].base_value * 1.15);
            return `<div class="item-row">
              <div class="item-cell">
                <span class="item-icon">${renderItemIcon(id, 20)}</span>
                <span>${DATA.ITEMS[id].name}</span>
              </div>
              <button class="btn-sm" data-set-buy-item="${id}" ${pts < cost ? "disabled" : ""}>${renderUnitIcon("points")} ${cost}</button>
            </div>`;
          }).join("")}
        <h4 style="margin-top:6px;">Turn In Cargo</h4>
        ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
          state.player_state.inventory[cKey].map((id, idx) => `<div class="item-row">
            <div class="item-cell">
              <span class="item-icon">${renderItemIcon(id, 20)}</span>
              <span>${DATA.ITEMS[id].name} <small class="poi-desc">(${cKey === "passenger_go_bag" ? "Bag" : "Box"})</small></span>
            </div>
            <button class="btn-sm btn-brass" data-set-sell="${cKey}:${idx}">+${renderUnitIcon("points")} ${Math.max(4, Math.round(DATA.ITEMS[id].base_value * 0.9))}</button>
          </div>`)
        ).join("")}
      </div>
    </div>
  `;
}

function renderBarterTab(state, stop) {
  const z = DATA.ZONES[state.world_state.current_zone];
  const isAlien = Boolean(DATA.FACTIONS[stop.faction]?.alien_rival);
  const hasTranslator = ENGINE.hasItemAnywhere(state, "xenotech_relay") || (state.player_state.reputation[stop.faction] || 0) >= 10;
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
    ${isAlien && !hasTranslator ? `<div class="log-entry warn" style="margin-bottom:8px;">Language Barrier: half of the crew cannot parse human speech (-25% barter leverage without a Vitreous Relay Coil or high standing).</div>` : ""}
    <div class="stop-header-row">
      <span class="poi-desc">Barter &amp; Labor · Regional demand: <strong>${z.name}</strong></span>
      <div style="display:flex; gap:6px; align-items:center;">
        <button class="btn-sm ${BARTER_LABOR > 0 ? "btn-primary" : ""}" id="btn-toggle-labor">
          ${BARTER_LABOR > 0 ? `Labor Credit +15 (${renderUnitIcon("stamina")} -20)` : `+ Labor Credit (${renderUnitIcon("stamina")} -20)`}
        </button>
        <button class="btn-primary btn-sm" id="btn-exec-barter" ${offerSum < askSum || (BARTER_ASK_INDICES.length === 0 && BARTER_OFFER.length === 0) ? "disabled" : ""}>
          Trade (${renderUnitIcon("barter")} ${offerSum} vs ${askSum})
        </button>
      </div>
    </div>
    <div class="barter-grid">
      <div class="barter-col">
        <h4>Your Cargo <span>${renderUnitIcon("barter")} ${offerSum}</span></h4>
        ${["passenger_go_bag", "vehicle_trunk"].flatMap((cKey) =>
          state.player_state.inventory[cKey].map((id, idx) => {
            const sel = BARTER_OFFER.some((o) => o.container === cKey && o.index === idx);
            const val = ENGINE.computeBarterValue(state, id, stop, true);
            return `<div class="item-row ${sel ? "selected" : ""}">
              <div class="item-cell">
                <span class="item-icon">${renderItemIcon(id, 20)}</span>
                <span>${DATA.ITEMS[id].name} <small class="poi-desc">(${cKey === "passenger_go_bag" ? "Bag" : "Box"})</small></span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <span class="item-val">${renderUnitIcon("barter")} ${val}</span>
                <button class="btn-sm" data-offer="${cKey}:${idx}">${sel ? "Remove" : "Offer"}</button>
              </div>
            </div>`;
          })
        ).join("")}
      </div>
      <div class="barter-col">
        <h4>${stop.name} Stock <span>${renderUnitIcon("barter")} ${askSum}</span></h4>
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
                  <span class="item-val">${renderUnitIcon("barter")} ${val}</span>
                  <button class="btn-sm" data-ask-idx="${idx}">${sel ? "Drop" : "Request"}</button>
                </div>
              </div>`;
            }).join("")}
      </div>
    </div>
  `;
}

function renderServicesTab(state, stop, def) {
  const services = def?.services || [];
  const f = DATA.FACTIONS[stop.faction];
  const canAlignAlien = Boolean(f?.alien_rival) && state.player_state.alien_allegiance !== stop.faction && !(state.player_state.locked_hostile_factions || []).includes(stop.faction);
  const labelMap = {
    warm_up: `Warm Up (${renderUnitIcon("time")} ${CONFIG.MIN_SERVICE_SHORT})`,
    bath: `Wash Up (${renderUnitIcon("time")} ${CONFIG.MIN_SERVICE_SHORT})`,
    bathroom: `Restroom (${renderUnitIcon("time")} 5)`,
    repair: `Shop Weld (${renderUnitIcon("hull")} +35 · Salvage or Labor)`,
    rest_rented: `Rented Bunk (${renderUnitIcon("time")} ${CONFIG.MIN_SLEEP_CYCLE})`,
    rest_rough_safe: `Perimeter Rest (${renderUnitIcon("time")} ${CONFIG.MIN_SLEEP_CYCLE})`,
    labor_trade: `Shift Labor (${renderUnitIcon("stamina")} -20 · ${renderUnitIcon("time")} ${CONFIG.MIN_LABOR_SHIFT})`,
    clinic_light: `Dress Wounds (${renderUnitIcon("time")} 25)`,
    hire_convoy: "Convoy Loot-Share in Raid Tab"
  };
  return `
    <div class="action-bar">
      ${services.map((s) =>
        s === "hire_convoy"
          ? `<span class="poi-tag">Temporary Raiding Convoy available in Raid tab</span>`
          : `<button data-service="${s}">${labelMap[s] || s}</button>`
      ).join("")}
      ${state.vehicle_state.is_live_in_shelter ? `<button class="btn-primary" id="btn-stop-rv-sleep">Sleep in RV (${renderUnitIcon("time")} ${CONFIG.MIN_SLEEP_CYCLE})</button>` : ""}
      ${canAlignAlien ? `<button class="btn-brass" id="btn-align-alien">Pledge to ${f.name} (Permanently Locks ${DATA.FACTIONS[f.alien_rival].name} Hostile!)</button>` : ""}
    </div>
  `;
}

function renderLootTab(stop, def) {
  return `
    <div class="action-bar">
      <button data-service="inspect" ${stop.inspected ? "disabled" : ""}>
        ${stop.inspected ? "Perimeter Surveyed" : `Inspect Horizon & Clues (${renderUnitIcon("time")} ${CONFIG.MIN_SERVICE_SHORT})`}
      </button>
      <button data-service="scavenge" ${stop.scavenged ? "disabled" : ""}>
        ${stop.scavenged ? "Picked Clean" : `Scavenge Salvage (${renderUnitIcon("stamina")} -14 · ${renderUnitIcon("time")} 30)`}
      </button>
    </div>
    <p class="poi-desc">${def?.desc || ""}</p>
  `;
}

function renderRaidLaunchTab(state, stop, def) {
  if (stop.raided) return `<p class="poi-desc">This stop has already been raided clean.</p>`;
  const defenders = def?.defenders || [];
  const z = DATA.ZONES[state.world_state.current_zone];
  const extraCount = z?.loud_raid_reinforcement ? 1 : 0;
  const totalDefenders = defenders.length + extraCount;
  const soloRounds = CONFIG.RAID_MANUAL_ROUNDS(totalDefenders, 0);
  const convoyRounds = CONFIG.RAID_MANUAL_ROUNDS(totalDefenders, 2);
  const hasConvoyHire = (def?.services || []).includes("hire_convoy");
  const concealed = ENGINE.getEquipmentBonuses(state).concealment;

  return `
    <p class="poi-desc" style="margin-bottom:10px;">
      Defenders: <strong>${totalDefenders}</strong>${extraCount ? " (incl. Z-Virus infected drawn by noise)" : ""} ·
      Identity: <strong>${concealed ? "Concealed" : "Exposed"}</strong> ·
      Duration: ${renderUnitIcon("time")} ${CONFIG.MIN_RAID}
    </p>
    <div class="action-bar">
      <button class="btn-danger" id="btn-launch-raid-solo">Solo Raid (${soloRounds} round${soloRounds > 1 ? "s" : ""})</button>
      ${hasConvoyHire ? `<button class="btn-brass" id="btn-launch-raid-convoy">Raid with Convoy (${convoyRounds} round${convoyRounds > 1 ? "s" : ""})</button>` : ""}
    </div>
  `;
}

export function renderContextPanel(state, callbacks) {
  const body = document.getElementById("context-panel-body");
  if (!body) return;
  const { onRenderAll } = callbacks;

  if (state.active_raid) {
    body.innerHTML = renderDeckCombat(state);
    body.querySelector("#btn-finish-combat")?.addEventListener("click", () => { state.active_raid = null; onRenderAll(); });
    body.querySelectorAll("[data-select-enemy]").forEach((card) => {
      card.addEventListener("click", () => { ENGINE.selectRaidTarget(state, card.dataset.selectEnemy); onRenderAll(); });
    });
    body.querySelectorAll("[data-raid-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.raidTurn(state, btn.dataset.raidAct);
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-raid-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.raidTurn(state, "item", Number(btn.dataset.raidItem));
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelector("#btn-raid-betray")?.addEventListener("click", () => { ENGINE.betrayConvoy(state); onRenderAll(); });
    return;
  }

  if (state.active_stop?.kind === "border_checkpoint") {
    body.innerHTML = renderBorderCheckpointView(state, state.active_stop);
    body.querySelector("#btn-leave-stop")?.addEventListener("click", () => { ENGINE.leaveStop(state); resetViewState(); onRenderAll(); });
    body.querySelectorAll("[data-cp-enter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.clearBorderCheckpoint(state, btn.dataset.cpEnter);
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        else CP_BARTER_OFFER = [];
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
      const res = ENGINE.clearBorderCheckpoint(state, "barter", CP_BARTER_OFFER);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      else CP_BARTER_OFFER = [];
      onRenderAll();
    });
    body.querySelectorAll("[data-service]").forEach((btn) => {
      btn.addEventListener("click", () => { ENGINE.useStopService(state, btn.dataset.service); onRenderAll(); });
    });
    return;
  }

  if (!state.active_stop) {
    const area = state.current_area;
    const ws = state.world_state;
    const z = DATA.ZONES[ws.current_zone];
    const set = ws.settlement;
    const lm = ws.active_landmark_target;
    const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
    const crippled = state.vehicle_state.integrity <= 20 && state.vehicle_state.chassis_id !== "rusty_tricycle";
    const lowFuel = veh.fuel_per_area > 0 && state.vehicle_state.fuel < veh.fuel_per_area;
    const exits = area.exits || [];
    const isCruising = ws.travel_state === "cruising";
    const isPulledOver = ws.travel_state === "pulled_over";
    const isCamped = ws.travel_state === "camped";
    const hasCampGear = state.vehicle_state.is_live_in_shelter || ENGINE.hasItemAnywhere(state, "tarp_tent");

    body.innerHTML = `
      <div class="action-bar">
        ${!isCamped ? `
          <button class="btn-primary" id="btn-travel-forward" ${crippled ? "disabled" : ""}>
            ${lowFuel
              ? `Emergency Push (${renderUnitIcon("stamina")} -14 · ${renderUnitIcon("time")} ${CONFIG.MIN_AREA_TRAVEL})`
              : set
                ? `Cruise Next Block (${renderUnitIcon("time")} ${CONFIG.MIN_AREA_TRAVEL})`
                : `Explore ${z.name} (${renderUnitIcon("fuel")} -${veh.fuel_per_area} · ${renderUnitIcon("time")} ${CONFIG.MIN_AREA_TRAVEL})`}
          </button>
        ` : ""}
        ${!set && !isCamped && lm && lm.zone === z.id && lm.areas_remaining > 0 ? `
          <button class="btn-brass" id="btn-travel-landmark" ${crippled ? "disabled" : ""}>
            Head to ${lm.name} (${lm.areas_remaining} left)
          </button>
        ` : ""}

        ${isCruising ? `
          <button id="btn-pull-over">Pull Over (${renderUnitIcon("time")} ${CONFIG.MIN_PULL_OVER})</button>
        ` : ""}

        ${isPulledOver ? `
          <button id="btn-roll-out">Roll Out (${renderUnitIcon("time")} ${CONFIG.MIN_ROLL_OUT})</button>
          <button class="btn-brass" id="btn-setup-camp">
            ${hasCampGear ? "Pitch Camp" : "Lay Rough Bedroll"} (${renderUnitIcon("time")} ${CONFIG.MIN_CAMP_SETUP})
          </button>
          ${z.id === "mycelium_forest" ? `
            <button id="btn-forage-mycelium">Forage Mushrooms (${renderUnitIcon("time")} 15)</button>
          ` : ""}
        ` : ""}

        ${isCamped ? `
          <button class="btn-primary" data-camp-act="sleep">Sleep (${renderUnitIcon("time")} ${CONFIG.MIN_SLEEP_CYCLE})</button>
          <button class="btn-brass" data-camp-act="cook_meal">Cook Hot Meal (${renderUnitIcon("time")} ${CONFIG.MIN_CAMP_COOK_CRAFT})</button>
          <button data-camp-act="craft_dressing">Craft Bandage (${renderUnitIcon("time")} ${CONFIG.MIN_CAMP_COOK_CRAFT})</button>
          ${z.id === "mycelium_forest" ? `<button id="btn-forage-mycelium">Forage Mushrooms (${renderUnitIcon("time")} 15)</button>` : ""}
          <button class="chrome-btn" id="btn-break-camp">Break Camp (${renderUnitIcon("time")} ${CONFIG.MIN_CAMP_BREAK})</button>
        ` : ""}

        ${crippled && !isCruising ? `
          <button class="btn-brass" id="btn-road-pry">Pry Jammed Trunk</button>
          <button class="btn-danger" id="btn-road-abandon">Abandon Rig &rarr; Tricycle</button>
        ` : ""}
      </div>

      ${exits.length > 0 && !isCamped ? `
        <div class="section-head">
          <span>${set ? "Outbound Road" : "Route Exits &amp; Approaches"}</span>
          <span>${exits.length}</span>
        </div>
        <div class="poi-grid">
          ${exits.map((ex) => {
            const cls = ex.kind === "wild_fork" ? "exit-fork-card" : "exit-civ-card";
            const tag = ex.kind === "wild_fork" ? "ZONE FORK" : ex.kind === "leave_settlement" ? "OUTBOUND" : ex.settlement.gate_type.replace("_", " ").toUpperCase();
            const btnLabel = ex.kind === "wild_fork"
              ? `Take Fork (${renderUnitIcon("time")} ${CONFIG.MIN_AREA_TRAVEL})`
              : ex.kind === "leave_settlement"
                ? `Exit to Wild (${renderUnitIcon("time")} ${CONFIG.MIN_LEAVE_STOP})`
                : `Approach (${renderUnitIcon("time")} ${CONFIG.MIN_PULL_IN})`;
            return `
              <div class="poi-card ${cls}">
                <div class="poi-title"><span>${ex.name}</span><span class="poi-tag">${tag}</span></div>
                <div class="poi-desc">${ex.desc}</div>
                <div style="display:flex; justify-content:flex-end; margin-top:auto; padding-top:4px;">
                  <button class="btn-sm btn-brass" data-exit-kind="${ex.kind}" data-exit-uid="${ex.uid}">${btnLabel}</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}

      <div class="section-head">
        <span>${set ? `Inside ${set.name} (Security: ${set.security.toUpperCase()} · ${z.biomeTag})` : `Spotted Along ${z.name}`}</span>
        <span>${area.pois.length}</span>
      </div>
      <div class="poi-grid">
        ${area.pois.map((poi) => {
          const def = DATA.STOP_ARCHETYPES[poi.stop_id];
          const visited = poi.visited_state;
          const cardCls = poi.kind === "landmark" ? "landmark-card" : "";
          const badge = poi.kind === "landmark" ? "LANDMARK" : poi.on_road_encounter ? "ON-ROAD" : (def?.archetype || "STOP").toUpperCase();
          return `
            <div class="poi-card ${cardCls}">
              <div class="poi-title"><span>${poi.name}</span><span class="poi-tag">${badge}</span></div>
              <div class="poi-desc">${poi.desc}</div>
              <div style="display:flex; align-items:center; justify-content:space-between; margin-top:auto; padding-top:4px;">
                <span class="poi-desc" style="font-size:11px;">${visited?.raided ? "Raided" : visited ? "Visited" : (def?.npc || "")}</span>
                <button class="btn-sm btn-primary" data-enter-poi="${poi.uid}" ${isCamped ? "disabled" : ""}>Pull In (${renderUnitIcon("time")} ${CONFIG.MIN_PULL_IN})</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      ${set ? renderSettlementFacilities(state) : ""}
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
    body.querySelector("#btn-pull-over")?.addEventListener("click", () => { ENGINE.pullOver(state); onRenderAll(); });
    body.querySelector("#btn-roll-out")?.addEventListener("click", () => { ENGINE.rollOut(state); onRenderAll(); });
    body.querySelector("#btn-setup-camp")?.addEventListener("click", () => { ENGINE.setupCamp(state); onRenderAll(); });
    body.querySelector("#btn-break-camp")?.addEventListener("click", () => { ENGINE.breakCamp(state); onRenderAll(); });
    body.querySelector("#btn-forage-mycelium")?.addEventListener("click", () => {
      const res = ENGINE.forageMycelium(state);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    });
    body.querySelectorAll("[data-camp-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.campAction(state, btn.dataset.campAct);
        if (res && !res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelector("#btn-road-pry")?.addEventListener("click", () => { ENGINE.pryJammedTrunk(state); onRenderAll(); });
    body.querySelector("#btn-road-abandon")?.addEventListener("click", () => { ENGINE.abandonCrippledVehicle(state); onRenderAll(); });
    body.querySelectorAll("[data-exit-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.exitKind;
        const uid = btn.dataset.exitUid;
        let res;
        if (kind === "wild_fork") res = ENGINE.takeWildFork(state, uid);
        else if (kind === "leave_settlement") res = ENGINE.leaveSettlement(state);
        else res = ENGINE.approachCivilization(state, uid);
        if (res && !res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        resetViewState("barter");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-enter-poi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.enterStop(state, btn.dataset.enterPoi);
        if (res.ok) resetViewState("barter");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-set-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.settlementAction(state, btn.dataset.setAct);
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-set-buy-veh]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.settlementAction(state, "buy_vehicle", btn.dataset.setBuyVeh);
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-set-buy-mount]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.settlementAction(state, "buy_mount", btn.dataset.setBuyMount);
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-set-buy-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = ENGINE.settlementAction(state, "buy_item", btn.dataset.setBuyItem);
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    body.querySelectorAll("[data-set-sell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [container, idxStr] = btn.dataset.setSell.split(":");
        const res = ENGINE.settlementAction(state, "sell_item", { container, index: Number(idxStr) });
        if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
        onRenderAll();
      });
    });
    return;
  }

  const stop = state.active_stop;
  const def = DATA.STOP_ARCHETYPES[stop.stop_id];
  const tabs = [
    { id: "barter", label: "Barter" },
    { id: "services", label: "Services & Rest" },
    { id: "loot", label: "Loot & Clues" },
    { id: "raid", label: "Raid" }
  ];
  if (!tabs.some((t) => t.id === ACTIVE_TAB)) ACTIVE_TAB = "barter";

  let tabHtml = "";
  if (ACTIVE_TAB === "barter") tabHtml = renderBarterTab(state, stop);
  else if (ACTIVE_TAB === "services") tabHtml = renderServicesTab(state, stop, def);
  else if (ACTIVE_TAB === "loot") tabHtml = renderLootTab(stop, def);
  else if (ACTIVE_TAB === "raid") tabHtml = renderRaidLaunchTab(state, stop, def);

  body.innerHTML = `
    <div class="stop-header-row">
      <div>
        <strong>${stop.name}</strong>
        <span class="poi-tag" style="margin-left:6px;">${DATA.FACTIONS[stop.faction]?.name || stop.faction}</span>
      </div>
      <button class="btn-sm chrome-btn" id="btn-leave-stop">&larr; Roll Out (${renderUnitIcon("time")} ${CONFIG.MIN_LEAVE_STOP})</button>
    </div>
    <div class="stop-tabs">
      ${tabs.map((t) => `<button class="tab-btn ${ACTIVE_TAB === t.id ? "active" : ""}" data-stop-tab="${t.id}">${t.label}</button>`).join("")}
    </div>
    ${tabHtml}
  `;

  body.querySelector("#btn-leave-stop")?.addEventListener("click", () => { ENGINE.leaveStop(state); resetViewState(); onRenderAll(); });
  body.querySelectorAll("[data-stop-tab]").forEach((btn) => {
    btn.addEventListener("click", () => { ACTIVE_TAB = btn.dataset.stopTab; onRenderAll(); });
  });
  body.querySelector("#btn-toggle-labor")?.addEventListener("click", () => { BARTER_LABOR = BARTER_LABOR > 0 ? 0 : 20; onRenderAll(); });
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
    else { BARTER_OFFER = []; BARTER_ASK_INDICES = []; BARTER_LABOR = 0; ENGINE.syncActiveStopToPoi(state); }
    onRenderAll();
  });
  body.querySelectorAll("[data-service]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = ENGINE.useStopService(state, btn.dataset.service);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      ENGINE.syncActiveStopToPoi(state);
      onRenderAll();
    });
  });
  body.querySelector("#btn-stop-rv-sleep")?.addEventListener("click", () => { ENGINE.executeRest(state, "rv"); onRenderAll(); });
  body.querySelector("#btn-align-alien")?.addEventListener("click", () => {
    const res = ENGINE.alignWithAlienFaction(state, stop.faction);
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    onRenderAll();
  });
  body.querySelector("#btn-launch-raid-solo")?.addEventListener("click", () => {
    const res = ENGINE.startRaid(state, { hireConvoy: false });
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    onRenderAll();
  });
  body.querySelector("#btn-launch-raid-convoy")?.addEventListener("click", () => {
    const res = ENGINE.startRaid(state, { hireConvoy: true });
    if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
    onRenderAll();
  });
}
