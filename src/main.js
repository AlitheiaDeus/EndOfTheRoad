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
const cruiseRenderer = createCruiseRenderer();

function switchDeckTab(tabId) {
  ACTIVE_DECK_TAB = tabId;
  document.querySelectorAll("[data-deck-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.deckTab === tabId);
  });
  document.querySelectorAll(".deck-pane").forEach((pane) => {
    pane.classList.toggle("active", pane.id === `pane-${tabId}`);
  });
}

function setState(newState) {
  STATE = newState;
  resetViewState(STATE.active_stop?.kind === "checkpoint" ? "checkpoint" : "barter");
  switchDeckTab("road");
  renderAll();
}

function renderAll() {
  renderTopHud(STATE);
  renderStatusStrip(STATE);
  renderVignette(STATE);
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
}

function boot() {
  if (typeof document === "undefined") return;
  cruiseRenderer.initParticles();

  document.querySelectorAll("[data-deck-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchDeckTab(btn.dataset.deckTab));
  });

  document.getElementById("btn-toggle-mask")?.addEventListener("click", () => {
    const res = ENGINE.toggleMask(STATE);
    if (!res.ok && res.msg) ENGINE.pushLog(STATE, res.msg, "warn");
    renderAll();
  });

  document.getElementById("btn-close-raid")?.addEventListener("click", () => {
    if (STATE.active_raid && STATE.active_raid.outcome !== "ongoing") {
      STATE.active_raid = null;
      document.getElementById("raid-modal").classList.remove("open");
      renderAll();
    }
  });

  document.getElementById("btn-open-save")?.addEventListener("click", () =>
    openSaveModal(STATE, { onRenderAll: renderAll, onSetState: setState })
  );

  document.getElementById("btn-close-save")?.addEventListener("click", () =>
    document.getElementById("save-modal").classList.remove("open")
  );

  renderAll();

  const canvas = document.getElementById("cruise-canvas");
  const loop = (ts) => {
    if (!STATE.active_stop) {
      const z = DATA.ZONES[STATE.world_state.current_zone];
      const lm = STATE.world_state.active_landmark_target;
      const veh = DATA.VEHICLES[STATE.vehicle_state.chassis_id];
      const hasConvoyPoi = Boolean(
        STATE.current_area?.pois?.some((p) => {
          const def = DATA.STOP_ARCHETYPES[p.stop_id];
          return def?.archetype === "convoy" || p.kind === "checkpoint";
        })
      );
      cruiseRenderer.drawCruiseFrame(canvas, ts, {
        zoneId: z.id,
        palette: z.palette,
        timeTicks: STATE.world_state.time_ticks,
        moving: !STATE.active_stop && !STATE.active_raid,
        chassisId: STATE.vehicle_state.chassis_id,
        integrityRatio: STATE.vehicle_state.integrity / Math.max(1, veh.max_integrity),
        mounts: STATE.vehicle_state.mounts || [],
        gear: STATE.player_state.equipped_gear || { mask: Boolean(STATE.player_state.equipped_mask) },
        injured: STATE.player_state.channels.ch3_bodily_toll.length > 0,
        fatigued: STATE.player_state.channels.ch1_exertion.current < 30,
        landmarkAreasRemaining: lm && lm.zone === z.id ? lm.areas_remaining : null,
        convoyPresent: hasConvoyPoi
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

if (typeof window !== "undefined") {
  const api = {
    CONFIG,
    DATA,
    ENGINE,
    getState: () => STATE,
    setState
  };
  window.__SLEDLINE__ = api;
  window.__PATCHWORK__ = api;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}
