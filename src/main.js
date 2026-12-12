import { createCruiseRenderer } from "../assets/cruise_art.js";
import { CONFIG } from "./config.js";
import { DATA } from "./data/index.js";
import { ENGINE } from "./engine/index.js";
import {
  renderQuickCareAndRep,
  renderRigAndLog,
  renderStatusStrip,
  renderTopHud
} from "./ui/render_hud.js";
import { renderContextPanel, renderVignette, resetViewState } from "./ui/render_views.js";
import { openCargoModal, openRaidModal, openSaveModal, renderModalsIfOpen } from "./ui/modals.js";

let STATE = ENGINE.createInitialState();
const cruiseRenderer = createCruiseRenderer();

function setState(newState) {
  STATE = newState;
  resetViewState(STATE.active_stop?.kind === "checkpoint" ? "checkpoint" : "barter");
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

  document.getElementById("btn-toggle-mask")?.addEventListener("click", () => {
    const res = ENGINE.toggleMask(STATE);
    if (!res.ok && res.msg) ENGINE.pushLog(STATE, res.msg, "warn");
    renderAll();
  });
  document.getElementById("btn-open-cargo")?.addEventListener("click", () =>
    openCargoModal(STATE, renderAll)
  );
  document.getElementById("btn-close-cargo")?.addEventListener("click", () =>
    document.getElementById("cargo-modal").classList.remove("open")
  );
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
      cruiseRenderer.drawCruiseFrame(canvas, ts, {
        zoneId: z.id,
        palette: z.palette,
        timeTicks: STATE.world_state.time_ticks,
        moving: !STATE.active_stop && !STATE.active_raid,
        chassisId: STATE.vehicle_state.chassis_id,
        landmarkAreasRemaining: lm && lm.zone === z.id ? lm.areas_remaining : null
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

if (typeof window !== "undefined") {
  window.__PATCHWORK__ = {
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
