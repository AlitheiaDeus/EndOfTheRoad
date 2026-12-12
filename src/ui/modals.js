import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

export function renderCargoModal(state, onRenderAll) {
  const veh = DATA.VEHICLES[state.vehicle_state.chassis_id];
  const inv = state.player_state.inventory;
  const crippled = state.vehicle_state.integrity <= 20 && veh.id !== "rusty_tricycle";

  const html = `
    <p class="poi-desc" style="margin-bottom:8px;">
      <strong>Cab-vs-Trunk Rule:</strong> Items in your Passenger Go-Bag stay with you if the vehicle is destroyed and can be used mid-duel.
      Trunk items are lost if the hull burns—or require Exertion to pry free if crippled.
    </p>
    ${crippled ? `<div class="autopause-banner">
      <span>Vehicle crippled (${state.vehicle_state.integrity} Integrity). Pry Trunk (22 Ch1, +1t) or abandon frame.</span>
      <div style="display:flex; gap:6px;">
        <button class="btn-brass btn-sm" id="btn-pry-trunk">Pry Jammed Trunk</button>
        <button class="btn-danger btn-sm" id="btn-modal-abandon">Abandon to Tricycle</button>
      </div>
    </div>` : ""}
    <div class="barter-grid">
      <div class="barter-col">
        <h4>Passenger Seat / Go-Bag <span>${inv.passenger_go_bag.length}/${veh.passenger_slots}</span></h4>
        ${inv.passenger_go_bag.map((id, idx) => `<div class="item-row">
          <span>${DATA.ITEMS[id].name}</span>
          <span style="display:flex; gap:4px;">
            <button class="btn-sm" data-use-cargo="passenger_go_bag:${idx}">Use</button>
            <button class="btn-sm" data-move="passenger_go_bag:${idx}:vehicle_trunk">&rarr; Trunk</button>
          </span>
        </div>`).join("")}
      </div>
      <div class="barter-col">
        <h4>Vehicle Trunk / Cargo Hold <span>${inv.vehicle_trunk.length}/${veh.trunk_slots}</span></h4>
        ${inv.vehicle_trunk.map((id, idx) => `<div class="item-row">
          <span>${DATA.ITEMS[id].name}</span>
          <span style="display:flex; gap:4px;">
            <button class="btn-sm" data-use-cargo="vehicle_trunk:${idx}">Use</button>
            <button class="btn-sm" data-move="vehicle_trunk:${idx}:passenger_go_bag">&larr; Go-Bag</button>
          </span>
        </div>`).join("")}
      </div>
    </div>
  `;
  const body = document.getElementById("cargo-modal-body");
  body.innerHTML = html;

  body.querySelectorAll("[data-move]").forEach((b) =>
    b.addEventListener("click", () => {
      const [from, idx, to] = b.dataset.move.split(":");
      const res = ENGINE.moveCargo(state, from, Number(idx), to);
      if (!res.ok && res.msg) ENGINE.pushLog(state, res.msg, "warn");
      onRenderAll();
    })
  );
  body.querySelectorAll("[data-use-cargo]").forEach((b) =>
    b.addEventListener("click", () => {
      const [cont, idx] = b.dataset.useCargo.split(":");
      ENGINE.useItem(state, cont, Number(idx));
      onRenderAll();
    })
  );
  document.getElementById("btn-pry-trunk")?.addEventListener("click", () => {
    ENGINE.pryJammedTrunk(state);
    onRenderAll();
  });
  document.getElementById("btn-modal-abandon")?.addEventListener("click", () => {
    ENGINE.abandonCrippledVehicle(state);
    onRenderAll();
  });
}

export function openCargoModal(state, onRenderAll) {
  document.getElementById("cargo-modal").classList.add("open");
  renderCargoModal(state, onRenderAll);
}

export function renderRaidModal(state, onRenderAll) {
  const raid = state.active_raid;
  if (!raid) {
    document.getElementById("raid-modal").classList.remove("open");
    return;
  }
  const closeBtn = document.getElementById("btn-close-raid");
  const done = raid.outcome !== "ongoing";
  closeBtn.disabled = !done;
  closeBtn.textContent = done ? "Close Raid Report" : "In Combat";

  const rep = state.player_state.reputation[raid.faction] || 0;
  const canBetray = raid.convoy_hired && !raid.betrayed && rep >= 5 && !done;
  const bagCombatItems = state.player_state.inventory.passenger_go_bag
    .map((id, idx) => ({ id, idx, item: DATA.ITEMS[id] }))
    .filter((x) => x.item && x.item.usable_in_combat);

  let html = `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
      <span class="brand-sub">Round ${raid.current_round}/${raid.manual_rounds_total} · Your HP: ${raid.player_hp}/${raid.player_max_hp} · Mask: ${state.player_state.equipped_mask ? "ON" : "OFF"}</span>
      <span class="brand-sub">Outcome: ${raid.outcome.toUpperCase()}</span>
    </div>
  `;

  if (raid.auto_pause_reason && !done) {
    html += `
      <div class="autopause-banner">
        <span><strong>AUTO-PAUSE:</strong> ${raid.auto_pause_reason}</span>
        <div style="display:flex; gap:6px;">
          <button class="btn-brass btn-sm" data-raid-act="flee">Attempt Flee</button>
          <button class="btn-danger btn-sm" data-raid-act="surrender">Surrender</button>
          <button class="btn-sm" data-raid-act="dismiss_pause">Push On</button>
        </div>
      </div>
    `;
  }

  html += `<div class="raid-pools">
    <div class="barter-col">
      <h4>Your Side (Ephemeral Pool)</h4>
      <div class="fighter-card locked">
        <span>You (Player)</span>
        <span class="item-val">${raid.player_hp}/${raid.player_max_hp} HP</span>
      </div>
      ${raid.allies.map((a) => `<div class="fighter-card ${a.status !== "active" ? "down" : ""}">
        <span>${a.name}</span>
        <span class="item-val">${a.hp}/${a.max_hp} (${a.status})</span>
      </div>`).join("")}
      ${canBetray ? `<button class="btn-primary btn-sm" id="btn-betray-convoy" style="margin-top:6px;">Mid-Raid Betrayal: Defend Stop!</button>` : ""}
    </div>
    <div class="barter-col">
      <h4>Opposing Pool (Select 1v1 Target)</h4>
      ${raid.enemies.map((e) => `<div class="fighter-card ${raid.locked_enemy_id === e.id ? "locked" : ""} ${e.status !== "active" ? "down" : ""}">
        <span>${e.name}</span>
        <span style="display:flex; align-items:center; gap:6px;">
          <span class="item-val">${e.hp}/${e.max_hp} (${e.status})</span>
          ${e.status === "active" && !raid.locked_enemy_id && !done ? `<button class="btn-sm btn-danger" data-pick-enemy="${e.id}">Duel</button>` : ""}
        </span>
      </div>`).join("")}
    </div>
  </div>`;

  if (!done) {
    if (raid.locked_enemy_id) {
      html += `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
        <button class="btn-danger" data-raid-act="strike">Strike (-7 Ch1)</button>
        <button class="btn-danger" data-raid-act="heavy">Heavy Blow (-16 Ch1)</button>
        <button class="btn-primary" data-raid-act="guard">Guard &amp; Breathe (+12 Ch1)</button>
        <button class="btn-brass" data-raid-act="flee">Flee (-10 Ch1)</button>
        <button data-raid-act="surrender">Surrender</button>
        ${bagCombatItems.map((b) => `<button class="btn-sm" data-raid-item="${b.idx}">Go-Bag: ${b.item.name}</button>`).join("")}
      </div>`;
    } else {
      html += `<p class="poi-desc" style="margin-bottom:10px;">Select an active opponent above to lock your 1v1 duel for Round ${raid.current_round}.</p>`;
    }
  }

  html += `<div class="log-list" style="max-height:170px; overflow-y:auto;">
    ${raid.combat_log.map((l) => `<div class="log-entry">${l}</div>`).join("")}
  </div>`;

  const body = document.getElementById("raid-modal-body");
  body.innerHTML = html;

  body.querySelectorAll("[data-pick-enemy]").forEach((b) =>
    b.addEventListener("click", () => {
      ENGINE.selectRaidTarget(state, b.dataset.pickEnemy);
      onRenderAll();
    })
  );
  body.querySelectorAll("[data-raid-act]").forEach((b) =>
    b.addEventListener("click", () => {
      ENGINE.raidTurn(state, b.dataset.raidAct);
      onRenderAll();
    })
  );
  body.querySelectorAll("[data-raid-item]").forEach((b) =>
    b.addEventListener("click", () => {
      ENGINE.raidTurn(state, "item", Number(b.dataset.raidItem));
      onRenderAll();
    })
  );
  document.getElementById("btn-betray-convoy")?.addEventListener("click", () => {
    ENGINE.betrayConvoy(state);
    onRenderAll();
  });
}

export function openRaidModal(state, onRenderAll) {
  document.getElementById("raid-modal").classList.add("open");
  renderRaidModal(state, onRenderAll);
}

export function renderCaptureModalIfNeeded(state, onRenderAll) {
  const modal = document.getElementById("capture-modal");
  if (!state.pending_capture) {
    modal.classList.remove("open");
    return;
  }
  const cap = state.pending_capture;
  document.getElementById("capture-modal-title").textContent =
    cap.type === "city_jail" ? "Captured — City Jail" : "Captured — Raider Nest";
  document.getElementById("capture-modal-body").innerHTML = `
    <p style="margin-bottom:10px;">You went down at <strong>${cap.location}</strong> (${cap.reason}) and were hauled to <strong>${cap.type === "city_jail" ? "City Jail" : "a Raider Nest"}</strong>.</p>
    <div style="display:flex; gap:8px; flex-wrap:wrap;">
      ${cap.type === "city_jail" && state.currencies.kiln_marks >= 18
        ? `<button class="btn-brass" id="btn-cap-bail">Pay 18 Marks Bail (+4 Ticks)</button>` : ""}
      <button class="btn-primary" id="btn-cap-work">${cap.type === "city_jail" ? "Work Off Damages (+8 Ticks, -24 Ch1)" : "Break Out Bruised (-2 Trunk Items, +6 Ticks)"}</button>
    </div>
  `;
  modal.classList.add("open");
  document.getElementById("btn-cap-bail")?.addEventListener("click", () => {
    ENGINE.resolveCaptureOutcome(state, "pay_fine");
    onRenderAll();
  });
  document.getElementById("btn-cap-work")?.addEventListener("click", () => {
    ENGINE.resolveCaptureOutcome(state, "work_off");
    onRenderAll();
  });
}

export function renderSaveModal(state, { onSetState, onRenderAll }) {
  const json = ENGINE.exportSaveString(state);
  const body = document.getElementById("save-modal-body");
  const zoneOptions = DATA.ZONE_ORDER.map((zId) => {
    const z = DATA.ZONES[zId];
    return `<option value="${zId}" ${zId === state.world_state.current_zone ? "selected" : ""}>${z.name}</option>`;
  }).join("");

  body.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px; align-items:center;">
      <label style="display:inline-flex; align-items:center; gap:6px;">
        <span class="poi-desc">Start Zone:</span>
        <select id="select-start-zone">${zoneOptions}</select>
      </label>
      <button class="btn-primary" id="btn-new-moped">New Run: Delivery Moped</button>
      <button class="btn-brass" id="btn-new-trike">New Run: Rusty Tricycle (Hard)</button>
      <button id="btn-download-save">Download .json</button>
      <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; background:var(--bg-raised); border:1px solid var(--seam-bright); padding:5px 10px; border-radius:4px;">
        Upload .json <input type="file" id="input-upload-save" accept=".json,application/json" style="display:none;">
      </label>
    </div>
    <p class="poi-desc" style="margin-bottom:8px;">In-memory state only (no browser storage or cookies). Export or paste JSON below to save/restore runs.</p>
    <textarea id="save-json-area" style="width:100%; height:240px; background:var(--bg-inset); border:1px solid var(--seam); padding:8px; font-family:var(--font-mono); font-size:11px; border-radius:4px;">${json.replace(/</g, "&lt;")}</textarea>
    <div style="display:flex; gap:8px; margin-top:8px;">
      <button class="btn-primary" id="btn-import-json">Import State from Textbox</button>
    </div>
  `;

  const selectedZone = () => document.getElementById("select-start-zone")?.value || "frosted_over";

  document.getElementById("btn-new-moped")?.addEventListener("click", () => {
    onSetState(ENGINE.createInitialState({ preset: "moped", zone: selectedZone() }));
    document.getElementById("save-modal").classList.remove("open");
  });
  document.getElementById("btn-new-trike")?.addEventListener("click", () => {
    onSetState(ENGINE.createInitialState({ preset: "tricycle", zone: selectedZone() }));
    document.getElementById("save-modal").classList.remove("open");
  });
  document.getElementById("btn-import-json")?.addEventListener("click", () => {
    try {
      const next = ENGINE.importSaveString(document.getElementById("save-json-area").value);
      onSetState(next);
      document.getElementById("save-modal").classList.remove("open");
    } catch (err) {
      ENGINE.pushLog(state, `Import error: ${err.message}`, "danger");
      onRenderAll();
    }
  });
  document.getElementById("btn-download-save")?.addEventListener("click", () => {
    const blob = new Blob([ENGINE.exportSaveString(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patchwork_mile_t${state.world_state.time_ticks}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
  document.getElementById("input-upload-save")?.addEventListener("change", (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onSetState(ENGINE.importSaveString(String(reader.result)));
        document.getElementById("save-modal").classList.remove("open");
      } catch (err) {
        ENGINE.pushLog(state, `File import error: ${err.message}`, "danger");
        onRenderAll();
      }
    };
    reader.readAsText(f);
  });
}

export function openSaveModal(state, handlers) {
  document.getElementById("save-modal").classList.add("open");
  renderSaveModal(state, handlers);
}

export function renderModalsIfOpen(state, handlers) {
  if (document.getElementById("cargo-modal").classList.contains("open")) {
    renderCargoModal(state, handlers.onRenderAll);
  }
  if (document.getElementById("raid-modal").classList.contains("open")) {
    renderRaidModal(state, handlers.onRenderAll);
  }
  if (document.getElementById("save-modal").classList.contains("open")) {
    renderSaveModal(state, handlers);
  }
  renderCaptureModalIfNeeded(state, handlers.onRenderAll);
}
