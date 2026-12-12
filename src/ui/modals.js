import { renderItemIcon } from "../../assets/icons.js";
import { renderEnemySprite, renderPlayerSprite } from "../../assets/sprites.js";
import { DATA } from "../data/index.js";
import { ENGINE } from "../engine/index.js";

export function openCargoModal(_state, _onRenderAll) {
  // Cargo & Gear now lives cleanly in the Command Deck's "Cargo & Gear" tab
  const btn = document.getElementById("tab-btn-cargo");
  if (btn) btn.click();
}

export function openRaidModal(state, onRenderAll) {
  const modal = document.getElementById("raid-modal");
  const body = document.getElementById("raid-modal-body");
  const title = document.getElementById("raid-modal-title");
  const closeBtn = document.getElementById("btn-close-raid");
  if (!modal || !body || !state.active_raid) return;

  const raid = state.active_raid;
  modal.classList.add("open");
  if (title) {
    title.textContent = `${raid.is_offensive ? "Raid" : "Ambush Defense"} · ${raid.stop_name} (Round ${raid.current_round}/${raid.manual_rounds_total})`;
  }
  if (closeBtn) {
    const done = raid.outcome !== "ongoing";
    closeBtn.disabled = !done;
    closeBtn.textContent = done ? "Close" : "In Combat";
  }

  const gear = state.player_state.equipped_gear || { mask: Boolean(state.player_state.equipped_mask) };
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

  body.innerHTML = `
    <div class="raid-arena">
      <div class="raid-side">
        <div class="combatant-card">
          ${renderPlayerSprite({
            pose: raid.player_guard ? "guard" : "combat",
            mask: Boolean(gear.mask),
            weapon: gear.weapon || (state.player_state.inventory.passenger_go_bag.includes("machete") ? "machete" : null),
            armor: gear.armor || (state.player_state.inventory.passenger_go_bag.includes("shield_plate") ? "shield_plate" : null),
            shelter: gear.shelter || null,
            injured,
            fatigued,
            facing: "right",
            size: 86
          })}
          <strong>You</strong>
          <span class="item-val">HP ${raid.player_hp}/${raid.player_max_hp} · Ch1 ${ch1.current}</span>
        </div>
        ${raid.allies.map((a) => `
          <div class="combatant-card ${a.status !== "active" ? "downed" : ""}">
            ${renderEnemySprite({ name: a.name, ally: true, downed: a.status !== "active", size: 78 })}
            <strong style="font-size:11px;">${a.name}</strong>
            <span class="item-val">HP ${a.hp}/${a.max_hp}</span>
          </div>
        `).join("")}
      </div>

      <div class="raid-vs">VS</div>

      <div class="raid-side">
        ${raid.enemies.map((e) => {
          const targeted = raid.locked_enemy_id === e.id && e.status === "active";
          return `
            <div class="combatant-card ${targeted ? "targeted" : ""} ${e.status !== "active" ? "downed" : ""}" data-select-enemy="${e.id}">
              ${renderEnemySprite({ name: e.name, ally: false, downed: e.status !== "active", targeted, size: 84 })}
              <strong style="font-size:11px; text-align:center;">${e.name}</strong>
              <span class="item-val">${e.status === "active" ? `HP ${e.hp}/${e.max_hp} · ATK ${e.atk}` : e.status.toUpperCase()}</span>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    ${raid.auto_pause_reason ? `
      <div class="log-entry danger" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <span><strong>AUTO-PAUSE:</strong> ${raid.auto_pause_reason}</span>
        <button class="btn-sm wada-btn" data-raid-act="dismiss_pause">Keep Fighting</button>
      </div>
    ` : ""}

    ${raid.outcome === "ongoing" ? `
      <div class="action-bar" style="margin-bottom:0;">
        <button class="btn-primary" data-raid-act="strike" ${!raid.locked_enemy_id ? "disabled" : ""}>Strike (-7 Ch1)</button>
        <button class="btn-brass" data-raid-act="heavy" ${!raid.locked_enemy_id || ch1.current < 10 ? "disabled" : ""}>Heavy Blow (-16 Ch1)</button>
        <button data-raid-act="guard" ${!raid.locked_enemy_id ? "disabled" : ""}>Guard (+12 Ch1, ½ Dmg)</button>
        <button class="btn-danger" data-raid-act="flee">Flee (-10 Ch1)</button>
        <button class="wada-btn" data-raid-act="surrender">Surrender</button>
        ${canBetray ? `<button class="btn-brass" id="btn-raid-betray">Betray Convoy &amp; Defend Stop</button>` : ""}
      </div>
      ${!raid.locked_enemy_id ? `<div class="poi-desc" style="color:var(--wada-accent); font-weight:700;">Click an active enemy sprite above to lock into a 1v1 duel for Round ${raid.current_round}.</div>` : ""}
      ${combatItems.length > 0 ? `
        <div class="action-bar" style="margin-bottom:0;">
          <span class="poi-desc">Go-Bag Combat Gear:</span>
          ${combatItems.map((ci) => `
            <button class="btn-sm wada-btn" data-raid-item="${ci.idx}" ${!raid.locked_enemy_id ? "disabled" : ""}>
              ${renderItemIcon(ci.id, 16)}<span>${ci.item.name}</span>
            </button>
          `).join("")}
        </div>
      ` : ""}
    ` : `
      <div class="log-entry ${raid.outcome === "victory" ? "good" : "warn"}">
        <strong>Encounter Result: ${raid.outcome.toUpperCase()}</strong> — Click Close in the header to continue.
      </div>
    `}

    <div class="log-panel" style="background:var(--wada-elevated); border-color:var(--wada-border);">
      <div class="section-head" style="color:var(--wada-muted);"><span>Combat Log</span><span>${raid.combat_log.length} lines</span></div>
      <div class="log-list" style="max-height:130px;">
        ${raid.combat_log.map((line) => `<div class="log-entry" style="background:var(--wada-surface); color:var(--wada-ink);">${line}</div>`).join("")}
      </div>
    </div>
  `;

  body.querySelectorAll("[data-select-enemy]").forEach((card) => {
    card.addEventListener("click", () => {
      ENGINE.selectRaidTarget(state, card.dataset.selectEnemy);
      onRenderAll();
    });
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

  body.querySelector("#btn-raid-betray")?.addEventListener("click", () => {
    ENGINE.betrayConvoy(state);
    onRenderAll();
  });
}

export function openSaveModal(state, callbacks) {
  const modal = document.getElementById("save-modal");
  const body = document.getElementById("save-modal-body");
  if (!modal || !body) return;
  modal.classList.add("open");
  const jsonStr = ENGINE.exportSaveString(state);

  body.innerHTML = `
    <p class="poi-desc" style="color:var(--wada-muted);">
      Strictly in-memory state (zero browser persistence). Download or copy JSON to back up your run.
    </p>
    <div class="action-bar" style="margin-bottom:0;">
      <button class="btn-primary" id="btn-download-save">Download Save JSON</button>
      <button class="wada-btn" id="btn-import-save">Import From Box</button>
      <button class="btn-brass" id="btn-new-moped">New Run (Moped)</button>
      <button class="btn-danger" id="btn-new-trike">New Run (Tricycle)</button>
    </div>
    <textarea id="save-json-area" rows="10" style="width:100%; font-family:var(--font-mono); font-size:11px; padding:8px; background:var(--wada-elevated); color:var(--wada-ink); border:1.5px solid var(--wada-border); border-radius:4px;">${jsonStr}</textarea>
  `;

  body.querySelector("#btn-download-save")?.addEventListener("click", () => {
    const blob = new Blob([ENGINE.exportSaveString(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sledline-save-t${state.world_state.time_ticks}.json`;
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

  body.querySelector("#btn-new-moped")?.addEventListener("click", () => {
    modal.classList.remove("open");
    callbacks.onSetState(ENGINE.createInitialState({ preset: "moped" }));
  });

  body.querySelector("#btn-new-trike")?.addEventListener("click", () => {
    modal.classList.remove("open");
    callbacks.onSetState(ENGINE.createInitialState({ preset: "tricycle" }));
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
  modal.classList.add("open");
  if (title) title.textContent = cap.type === "city_jail" ? "Detained · Authority Lockup" : "Captured · Raider Camp";

  body.innerHTML = `
    <p><strong>Location:</strong> ${cap.location}</p>
    <p class="poi-desc" style="color:var(--wada-muted);">Reason: ${cap.reason}</p>
    <div class="action-bar" style="margin-bottom:0;">
      ${cap.type === "city_jail" ? `
        <button class="btn-brass" data-cap-choice="pay_fine" ${state.currencies.kiln_marks < 18 ? "disabled" : ""}>
          Pay 18 Chits Bail (+4t)
        </button>
        <button class="btn-primary" data-cap-choice="work_off">
          Work Labor Gang (-24 Ch1, +8t)
        </button>
      ` : `
        <button class="btn-danger" data-cap-choice="escape">
          Break Out of Camp (-18 Ch1, lose up to 2 Trunk items, +6t)
        </button>
      `}
    </div>
  `;

  body.querySelectorAll("[data-cap-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ENGINE.resolveCaptureOutcome(state, btn.dataset.capChoice);
      document.getElementById("raid-modal")?.classList.remove("open");
      modal.classList.remove("open");
      onRenderAll();
    });
  });
}

export function renderModalsIfOpen(state, callbacks) {
  if (state.active_raid) {
    openRaidModal(state, callbacks.onRenderAll);
  }
  renderCaptureModalIfNeeded(state, callbacks.onRenderAll);
}
