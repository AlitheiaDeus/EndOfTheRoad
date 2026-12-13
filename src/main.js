import { createCruiseRenderer } from "../assets/cruise_art.js";
import { CONFIG } from "./config.js";
import { DATA } from "./data/index.js";
import { ENGINE } from "./engine/index.js";
import {
  renderCargoTab,
  renderQuickCareAndRep,
  renderRigAndLog,
  renderStatusStrip,
  renderTopHud
} from "./ui/render_hud.js";
import { renderContextPanel, renderVignette, resetViewState } from "./ui/render_views.js";
import { openCargoModal, openRaidModal, openSaveModal, renderModalsIfOpen } from "./ui/modals.js";

let STATE = ENGINE.createInitialState();
let ACTIVE_DECK_TAB = "road";
let AUTOSAVE_TIMER = null;
const cruiseRenderer = createCruiseRenderer();

function scheduleAutosave() {
  if (typeof fetch !== "function") return;
  if (AUTOSAVE_TIMER) clearTimeout(AUTOSAVE_TIMER);
  AUTOSAVE_TIMER = setTimeout(() => {
    fetch("/api/autosave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: ENGINE.exportSaveString(STATE)
    }).catch(() => {});
  }, 300);
}

function clearServerAutosave() {
  if (typeof fetch !== "function") return;
  fetch("/api/autosave", { method: "DELETE" }).catch(() => {});
}

function switchDeckTab(tabId) {
  ACTIVE_DECK_TAB = tabId;
  document.querySelectorAll("[data-deck-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.deckTab === tabId);
  });
  document.querySelectorAll(".deck-pane").forEach((pane) => {
    pane.classList.toggle("active", pane.id === `pane-${tabId}`);
  });
  renderVignette(STATE, ACTIVE_DECK_TAB);
}

function setState(newState) {
  STATE = newState;
  resetViewState("barter");
  switchDeckTab("road");
  renderAll();
}

function renderAll() {
  if (STATE.active_raid && ACTIVE_DECK_TAB !== "road") {
    switchDeckTab("road");
  }
  renderTopHud(STATE);
  renderStatusStrip(STATE);
  renderVignette(STATE, ACTIVE_DECK_TAB);
  renderContextPanel(STATE, {
    onRenderAll: renderAll,
    onOpenCargoModal: () => openCargoModal(STATE, renderAll),
    onOpenRaidModal: () => openRaidModal(STATE, renderAll)
  });
  renderCargoTab(STATE, renderAll);
  renderRigAndLog(STATE);
  renderQuickCareAndRep(STATE, renderAll);
  renderModalsIfOpen(STATE, {
    onRenderAll: renderAll,
    onSetState: setState
  });
  scheduleAutosave();
}

async function boot() {
  if (typeof document === "undefined") return;
  cruiseRenderer.initParticles();

  // Check --dev config & restore crash-safe server autosave before first paint
  if (typeof fetch === "function") {
    try {
      const cfgRes = await fetch("/api/config");
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        const devBtn = document.getElementById("btn-dev-gallery");
        if (devBtn && cfg.dev) devBtn.style.display = "";
      }
    } catch {}
    try {
      const saveRes = await fetch("/api/autosave");
      if (saveRes.status === 200) {
        const txt = await saveRes.text();
        if (txt) STATE = ENGINE.importSaveString(txt);
      }
    } catch {}
  }

  document.querySelectorAll("[data-deck-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchDeckTab(btn.dataset.deckTab));
  });

  document.getElementById("btn-toggle-theme")?.addEventListener("click", () => {
    STATE.theme_mode = STATE.theme_mode === "light" ? "dark" : "light";
    renderAll();
  });

  document.getElementById("btn-open-save")?.addEventListener("click", () =>
    openSaveModal(STATE, {
      onRenderAll: renderAll,
      onSetState: setState,
      onClearAutosave: clearServerAutosave
    })
  );

  document.getElementById("btn-close-save")?.addEventListener("click", () =>
    document.getElementById("save-modal").classList.remove("open")
  );

  renderAll();

  const canvas = document.getElementById("cruise-canvas");
  const loop = (ts) => {
    const showOverview = Boolean(
      STATE.active_stop ||
      STATE.active_raid ||
      STATE.world_state.settlement ||
      STATE.world_state.travel_state === "pulled_over" ||
      STATE.world_state.travel_state === "camped" ||
      ACTIVE_DECK_TAB === "cargo"
    );
    if (!showOverview) {
      const z = DATA.ZONES[STATE.world_state.current_zone];
      const lm = STATE.world_state.active_landmark_target;
      const veh = DATA.VEHICLES[STATE.vehicle_state.chassis_id];
      const hasOnRoadEncounter = Boolean(
        STATE.current_area?.pois?.some((p) => p.on_road_encounter) ||
        STATE.current_area?.exits?.some((e) => e.kind === "settlement_approach")
      );
      cruiseRenderer.drawCruiseFrame(canvas, ts, {
        zoneId: z.id,
        palette: z.palette,
        timeMinutes: STATE.world_state.time_minutes,
        moving: STATE.world_state.travel_state === "cruising" && !STATE.active_stop && !STATE.active_raid,
        chassisId: STATE.vehicle_state.chassis_id,
        integrityRatio: STATE.vehicle_state.integrity / Math.max(1, veh.max_integrity),
        mounts: STATE.vehicle_state.mounts || [],
        gear: STATE.player_state.equipment || {},
        injured: STATE.player_state.channels.ch3_bodily_toll.length > 0,
        fatigued: STATE.player_state.channels.ch1_exertion.current < 30,
        landmarkAreasRemaining: lm && lm.zone === z.id ? lm.areas_remaining : null,
        convoyPresent: hasOnRoadEncounter
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

if (typeof window !== "undefined") {
  window.__MYLONGDRIVE__ = {
    CONFIG,
    DATA,
    ENGINE,
    getState: () => STATE,
    setState
  };
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}
