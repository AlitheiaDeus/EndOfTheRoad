import { ENGINE } from "../engine/index.js";

export function openCargoModal(_state, _onRenderAll) {
  const btn = document.getElementById("tab-btn-cargo");
  if (btn) btn.click();
}

export function openRaidModal(_state, _onRenderAll) {
  const btn = document.getElementById("tab-btn-road");
  if (btn) btn.click();
}

export function openSaveModal(state, callbacks) {
  const modal = document.getElementById("save-modal");
  const body = document.getElementById("save-modal-body");
  if (!modal || !body) return;
  modal.classList.add("open");
  const jsonStr = ENGINE.exportSaveString(state);

  body.innerHTML = `
    <p class="poi-desc" style="color:var(--chrome-muted);">
      Auto-saved locally on the server (survives hard refreshes). You can also download or import a JSON snapshot below.
    </p>
    <div class="action-bar" style="margin-bottom:0;">
      <button class="btn-primary" id="btn-download-save">Download Save JSON</button>
      <button class="chrome-btn" id="btn-import-save">Import From Box</button>
      <button class="btn-brass" id="btn-new-run">New Run (Random Zone)</button>
    </div>
    <textarea id="save-json-area" rows="10" style="width:100%; font-family:var(--font-mono); font-size:11px; padding:8px; background:var(--chrome-canvas); color:var(--chrome-ink); border:1.5px solid var(--chrome-border); border-radius:4px;">${jsonStr}</textarea>
  `;

  body.querySelector("#btn-download-save")?.addEventListener("click", () => {
    const blob = new Blob([ENGINE.exportSaveString(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mylongdrive-save-${state.world_state.time_minutes}m.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  body.querySelector("#btn-import-save")?.addEventListener("click", () => {
    try {
      const txt = body.querySelector("#save-json-area").value;
      const imported = ENGINE.importSaveString(txt);
      modal.classList.remove("open");
      callbacks.onSetState(imported);
    } catch (err) {
      alert(`Import failed: ${err.message}`);
    }
  });

  body.querySelector("#btn-new-run")?.addEventListener("click", () => {
    modal.classList.remove("open");
    if (callbacks.onClearAutosave) callbacks.onClearAutosave();
    callbacks.onSetState(ENGINE.createInitialState());
  });
}

export function renderCaptureModalIfNeeded(state, onRenderAll) {
  const modal = document.getElementById("capture-modal");
  const body = document.getElementById("capture-modal-body");
  const title = document.getElementById("capture-modal-title");
  if (!modal || !body) return;

  if (!state.pending_capture) {
    modal.classList.remove("open");
    return;
  }

  const cap = state.pending_capture;
  const fId = cap.faction || "checkpoint_union";
  const pts = state.faction_points?.[fId] || 0;
  modal.classList.add("open");
  if (title) title.textContent = cap.type === "city_jail" ? "Detained · City Jail" : "Captured · Raider Camp";

  body.innerHTML = `
    <p><strong>Location:</strong> ${cap.location}</p>
    <p class="poi-desc" style="color:var(--chrome-muted);">Reason: ${cap.reason}</p>
    <div class="action-bar" style="margin-bottom:0;">
      ${cap.type === "city_jail" ? `
        <button class="btn-brass" data-cap-choice="pay_fine" ${pts < 18 ? "disabled" : ""}>
          Post 18 Faction Credit Bail (3h)
        </button>
        <button class="btn-primary" data-cap-choice="work_off">
          Work Labor Gang (6h)
        </button>
      ` : `
        <button class="btn-danger" data-cap-choice="escape">
          Break Out of Camp (4h, lose up to 2 Trunk items)
        </button>
      `}
    </div>
  `;

  body.querySelectorAll("[data-cap-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ENGINE.resolveCaptureOutcome(state, btn.dataset.capChoice);
      modal.classList.remove("open");
      onRenderAll();
    });
  });
}

export function renderModalsIfOpen(state, callbacks) {
  renderCaptureModalIfNeeded(state, callbacks.onRenderAll);
}
