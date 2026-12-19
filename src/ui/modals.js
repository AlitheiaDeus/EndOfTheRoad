/**
 * Modals: Gear & Paper-Doll Modal, Rig Modal, Save Modal, Capture Modal, Game Over Modal.
 */
import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { HINDRANCE_LABELS, MAX_VEHICLE_HINDRANCES, VEHICLES } from '../data/vehicles.js';
import { getTrunkCapacity } from '../engine/cargo.js';
import { exportSaveString } from '../engine/state.js';
import { FALLBACK_SILHOUETTE_SVG, renderPaperDollSvg } from './icons.js';

export function renderModals(state, uiState, dispatch) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  if (state.gameOver) {
    root.innerHTML = renderGameOverModal(state);
    root.querySelector('[data-action="restart"]')?.addEventListener('click', () => dispatch({ type: 'resetRun' }));
    return;
  }

  if (state.mode === 'capture' && state.capture) {
    root.innerHTML = renderCaptureModal(state);
    root.querySelectorAll('[data-cap-choice]').forEach((b) => {
      b.addEventListener('click', () => dispatch({ type: 'resolveCapture', choice: b.dataset.capChoice }));
    });
    return;
  }

  if (!uiState.activeModal) {
    root.innerHTML = '';
    return;
  }

  if (uiState.activeModal === 'gear') {
    root.innerHTML = renderGearModal(state, uiState);
    bindGearEvents(root, dispatch);
  } else if (uiState.activeModal === 'rig') {
    root.innerHTML = renderRigModal(state);
    bindRigEvents(root, dispatch);
  } else if (uiState.activeModal === 'save') {
    root.innerHTML = renderSaveModal(state);
    bindSaveEvents(root, state, dispatch);
  }
}

function renderGearModal(state, uiState) {
  window.__PAPERDOLL_FALLBACK__ = renderPaperDollSvg(state.equip);
  const slots = ['outfit', 'weapon', 'mask', 'tool'];
  const trunkCap = getTrunkCapacity(state);

  const renderBagList = (container, items) => {
    if (items.length === 0) return '<div class="muted-note">Empty</div>';
    return items.map((id, idx) => {
      const item = ITEMS[id];
      const isMedMatch = uiState.highlightTreat && item.treats === uiState.highlightTreat;
      const moveTarget = container === 'goBag' ? 'trunk' : 'goBag';
      const moveLabel = container === 'goBag' ? 'TO TRUNK' : 'TO BAG';
      const canUse = Boolean(item.slot || item.treats || ['consumable', 'med', 'vehicle'].includes(item.category));
      return `
        <div class="cargo-item ${isMedMatch ? 'is-med-highlight' : ''}">
          <div class="cargo-item-top">
            <span>${item.name}</span>
            <span class="muted-note">${item.baseValue}v</span>
          </div>
          <div class="cargo-item-desc">${item.desc}</div>
          <div class="cargo-item-btns">
            ${canUse ? `<button type="button" class="dossier-btn btn-sm btn-primary" data-gear-use="${container}:${idx}">${item.slot ? 'EQUIP' : 'USE'}</button>` : ''}
            <button type="button" class="dossier-btn btn-sm" data-gear-move="${container}:${idx}:${moveTarget}">${moveLabel}</button>
            <button type="button" class="dossier-btn btn-sm btn-danger" data-gear-drop="${container}:${idx}">DROP</button>
          </div>
        </div>
      `;
    }).join('');
  };

  return `
    <div class="modal-backdrop" data-backdrop="close">
      <div class="modal-box">
        <div class="modal-header">
          <span>Gear, Paper-Doll &amp; Cargo</span>
          <button type="button" class="dossier-btn btn-sm" data-modal-close>CLOSE [ESC]</button>
        </div>
        <div class="modal-body">
          ${uiState.highlightTreat ? `<div class="inline-msg">Highlighted meds treat: ${uiState.highlightTreat.toUpperCase()}</div>` : ''}
          <div class="gear-layout">
            <div>
              <div class="paperdoll-card">
                ${renderPaperDollSvg(state.equip)}
              </div>
              <div class="equip-slots">
                ${slots.map((slot) => {
                  const eqId = state.equip[slot];
                  const eqItem = eqId ? ITEMS[eqId] : null;
                  return `
                    <div class="equip-slot">
                      <div class="equip-slot-label">${slot}</div>
                      <div><b>${eqItem ? eqItem.name : 'Empty'}</b></div>
                      ${eqItem ? `<button type="button" class="dossier-btn btn-sm" style="margin-top:4px;" data-unequip="${slot}">UNEQUIP</button>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="cargo-grid">
              <div>
                <div class="equip-slot-label" style="margin-bottom:5px;">Passenger Go-Bag (${state.cargo.goBag.length}/${CONFIG.GOBAG_SLOTS})</div>
                <div class="cargo-list">${renderBagList('goBag', state.cargo.goBag)}</div>
              </div>
              <div>
                <div class="equip-slot-label" style="margin-bottom:5px;">Vehicle Trunk (${state.cargo.trunk.length}/${trunkCap})</div>
                <div class="cargo-list">${renderBagList('trunk', state.cargo.trunk)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindGearEvents(root, dispatch) {
  root.querySelector('[data-modal-close]')?.addEventListener('click', () => dispatch({ type: 'closeModal' }));
  root.querySelector('[data-backdrop="close"]')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) dispatch({ type: 'closeModal' });
  });
  root.querySelectorAll('[data-gear-use]').forEach((b) => {
    const [container, idx] = b.dataset.gearUse.split(':');
    b.addEventListener('click', () => dispatch({ type: 'useItem', container, index: Number(idx) }));
  });
  root.querySelectorAll('[data-gear-move]').forEach((b) => {
    const [from, idx, to] = b.dataset.gearMove.split(':');
    b.addEventListener('click', () => dispatch({ type: 'moveItem', from, index: Number(idx), to }));
  });
  root.querySelectorAll('[data-gear-drop]').forEach((b) => {
    const [container, idx] = b.dataset.gearDrop.split(':');
    b.addEventListener('click', () => dispatch({ type: 'dropItem', container, index: Number(idx) }));
  });
  root.querySelectorAll('[data-unequip]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'unequipSlot', slot: b.dataset.unequip }));
  });
}

function renderRigModal(state) {
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
  const hasFuelCan = state.cargo.goBag.items.some((i) => i.id === 'fuel_can') || state.cargo.trunk.items.some((i) => i.id === 'fuel_can');
  const hasScrap = state.cargo.goBag.items.some((i) => i.id === 'scrap_parts') || state.cargo.trunk.items.some((i) => i.id === 'scrap_parts');
  const isCrippled = veh.id !== 'on_foot' && (state.vehicle.broken || state.vehicle.fuel < veh.fuelPerArea);
  const hindrances = Array.isArray(state.vehicle.hindrances) ? state.vehicle.hindrances : [];
  const hindranceHtml = hindrances.length > 0
    ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">${hindrances.map((h) => `<span class="badge-tier is-hostile">${HINDRANCE_LABELS[h] || h}</span>`).join('')}</div>`
    : '';

  return `
    <div class="modal-backdrop" data-backdrop="close">
      <div class="modal-box modal-narrow">
        <div class="modal-header">
          <span>Vehicle Rig · ${veh.name}</span>
          <button type="button" class="dossier-btn btn-sm" data-modal-close>CLOSE [ESC]</button>
        </div>
        <div class="modal-body">
          <div class="rig-schematic-box">
            <img src="${veh.pngAsset || veh.svgAsset || ''}" alt="${veh.name}">
            <span class="rig-scale-tag">${veh.lengthM.toFixed(2)}m L × ${veh.heightM.toFixed(2)}m H</span>
          </div>
          <p class="poi-tell">${veh.desc}</p>
          <div class="subview-box" style="font-family:var(--font-mono);font-size:0.78rem;">
            <div>STATUS: <b>${state.vehicle.id === 'on_foot' ? 'ON FOOT' : (!state.vehicle.broken ? 'OPERATIONAL' : 'BROKEN')}</b></div>
            <div>FUEL: <b>${veh.maxFuel > 0 ? `${state.vehicle.fuel} / ${veh.maxFuel}` : 'NONE (PEDAL)'}</b></div>
            <div>TRUNK SLOTS: <b>${veh.trunkSlots}</b> · FIT: <b>${(veh.sizeTier || 'person').toUpperCase()}</b></div>
            <div>HINDRANCES: <b>${hindrances.length} / ${MAX_VEHICLE_HINDRANCES}</b></div>
            ${hindranceHtml}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="dossier-btn btn-sm btn-primary" data-rig-act="refuel" ${hasFuelCan && veh.maxFuel > 0 ? '' : 'disabled'}>REFUEL (FUEL CAN)</button>
            <button type="button" class="dossier-btn btn-sm btn-primary" data-rig-act="repair" ${hasScrap && (state.vehicle.broken || hindrances.length > 0) ? '' : 'disabled'}>REPAIR RIG (SCRAP PARTS)</button>
            ${veh.id !== 'on_foot' ? `<button type="button" class="dossier-btn btn-sm btn-danger" data-rig-act="pry">${isCrippled ? 'PRY TRUNK &amp; ABANDON RIG' : 'ABANDON RIG'}</button>` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindRigEvents(root, dispatch) {
  root.querySelector('[data-modal-close]')?.addEventListener('click', () => dispatch({ type: 'closeModal' }));
  root.querySelector('[data-backdrop="close"]')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) dispatch({ type: 'closeModal' });
  });
  root.querySelectorAll('[data-rig-act]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'rigAction', action: b.dataset.rigAct }));
  });
}

function renderSaveModal(state) {
  const jsonStr = exportSaveString(state);
  return `
    <div class="modal-backdrop" data-backdrop="close">
      <div class="modal-box modal-narrow">
        <div class="modal-header">
          <span>Autosave &amp; State Transfer</span>
          <button type="button" class="dossier-btn btn-sm" data-modal-close>CLOSE [ESC]</button>
        </div>
        <div class="modal-body">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="dossier-btn btn-sm btn-primary" data-save-act="save-now">SAVE TO SERVER</button>
            <button type="button" class="dossier-btn btn-sm" data-save-act="copy">COPY JSON</button>
            <button type="button" class="dossier-btn btn-sm btn-danger" data-save-act="reset">NEW RUN</button>
          </div>
          <div class="equip-slot-label">Export / Import Save JSON</div>
          <textarea class="save-textarea" id="save-json-box">${jsonStr}</textarea>
          <button type="button" class="dossier-btn btn-sm btn-moss" data-save-act="import">IMPORT JSON STATE</button>
        </div>
      </div>
    </div>
  `;
}

function bindSaveEvents(root, state, dispatch) {
  root.querySelector('[data-modal-close]')?.addEventListener('click', () => dispatch({ type: 'closeModal' }));
  root.querySelector('[data-backdrop="close"]')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) dispatch({ type: 'closeModal' });
  });
  root.querySelector('[data-save-act="save-now"]')?.addEventListener('click', () => dispatch({ type: 'saveNow' }));
  root.querySelector('[data-save-act="copy"]')?.addEventListener('click', () => {
    const box = root.querySelector('#save-json-box');
    if (box) {
      box.select();
      navigator.clipboard?.writeText(box.value).catch(() => {});
    }
    dispatch({ type: 'notify', msg: 'Save JSON copied.' });
  });
  root.querySelector('[data-save-act="import"]')?.addEventListener('click', () => {
    const box = root.querySelector('#save-json-box');
    dispatch({ type: 'importJson', raw: box?.value || '' });
  });
  root.querySelector('[data-save-act="reset"]')?.addEventListener('click', () => dispatch({ type: 'resetRun' }));
}

function renderCaptureModal(state) {
  const cap = state.capture;
  const isJail = cap.type === 'city_jail';
  return `
    <div class="modal-backdrop">
      <div class="modal-box modal-narrow">
        <div class="modal-header">
          <span>${isJail ? 'Captured · City Jail' : 'Captured · Raider Camp'}</span>
        </div>
        <div class="modal-body">
          <p class="poi-tell">${cap.reason} ${isJail ? 'Marshals locked your boots in a holding cell.' : 'Raiders threw you behind razor-wire fencing.'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${isJail
              ? `
                <button type="button" class="dossier-btn btn-primary" data-cap-choice="work">WORK OFF SENTENCE (${cap.workMinutes}m · -20 STAMINA)</button>
                <button type="button" class="dossier-btn btn-moss" data-cap-choice="pay" ${(state.cargo.goBag.length + state.cargo.trunk.length) > 0 ? '' : 'disabled'}>BARTER BAIL (1 CARGO)</button>
              `
              : `
                <button type="button" class="dossier-btn btn-primary" data-cap-choice="escape">ATTEMPT ESCAPE (60m · -16 STAMINA)</button>
                <button type="button" class="dossier-btn btn-danger" data-cap-choice="ransom">PAY RANSOM (FORFEIT CARGO)</button>
              `
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderGameOverModal(state) {
  return `
    <div class="modal-backdrop">
      <div class="modal-box modal-narrow">
        <div class="modal-header">
          <span>Run Ended · Casualty Report</span>
          <span>AREA ${state.world.area}/${state.world.areasPerZone}</span>
        </div>
        <div class="modal-body">
          <p class="poi-tell">${state.gameOverReason || 'Untreated trauma claimed the survivor.'}</p>
          <div class="subview-box" style="font-family:var(--font-mono);font-size:0.76rem;">
            <div>STOPS VISITED: <b>${state.stats.stopsVisited}</b> · RAIDS WON: <b>${state.stats.raidsWon}</b></div>
            <div>LANDMARKS: <b>${state.stats.landmarksFound}</b></div>
          </div>
          <button type="button" class="dossier-btn btn-primary" data-action="restart">START NEW RUN</button>
        </div>
      </div>
    </div>
  `;
}
