/**
 * Rebuilt Inventory & Paper-Doll UI:
 * - UITHING.svgtxt 13-slot paper-doll with SVG silhouette placeholders & accurate callout lines
 * - Pointer-based drag-and-drop across Pockets, Go-Bag, Trunk, Open Bags, Loot Box, and Paper-Doll slots
 * - Live R-key rotation while dragging + cell validity highlight
 * - Click-to-open Hovering Item Card with contextual actions (Use, Equip, Open, Fold/Unfold, Rotate, Drop)
 */
import { ITEMS } from '../data/items.js';
import { ENGINE } from '../engine/index.js';

const DOLL_SLOTS = [
  { key: 'head', label: 'HEAD', file: 'head.svg', x: 115, y: 75, w: 96, h: 96, lx: 163, ly: 191, pts: '211,123 265,123 408,74', dx: 408, dy: 74 },
  { key: 'mask', label: 'FACE', file: 'face.svg', x: 115, y: 218, w: 96, h: 96, lx: 163, ly: 334, pts: '211,266 265,266 416,112', dx: 416, dy: 112 },
  { key: 'outfit', label: 'TORSO', file: 'torso.svg', x: 115, y: 361, w: 96, h: 96, lx: 163, ly: 477, pts: '211,409 265,409 376,260', dx: 376, dy: 260 },
  { key: 'tool', label: 'HIP ACC.', file: 'hip.svg', x: 115, y: 504, w: 96, h: 96, lx: 163, ly: 620, pts: '211,552 265,552 362,365', dx: 362, dy: 365 },
  { key: 'hands', label: 'HANDS', file: 'hands.svg', x: 115, y: 647, w: 96, h: 96, lx: 163, ly: 763, pts: '211,695 265,695 324,422', dx: 324, dy: 422 },
  { key: 'eyes', label: 'EYES', file: 'eyes.svg', x: 635, y: 218, w: 96, h: 96, lx: 683, ly: 334, pts: '635,266 580,266 436,94', dx: 436, dy: 94 },
  { key: 'wrist', label: 'WRIST ACC.', file: 'wrist.svg', x: 635, y: 361, w: 96, h: 96, lx: 683, ly: 477, pts: '635,409 580,409 526,392', dx: 526, dy: 392 },
  { key: 'legs', label: 'LEGS', file: 'legs.svg', x: 635, y: 518, w: 96, h: 96, lx: 683, ly: 634, pts: '635,566 580,566 472,512', dx: 472, dy: 512 },
  { key: 'feet', label: 'FEET', file: 'feet.svg', x: 635, y: 661, w: 96, h: 96, lx: 683, ly: 777, pts: '635,709 580,709 472,732', dx: 472, dy: 732 },
  { key: 'backpack', label: 'BACKPACK', file: 'backpack.svg', x: 830, y: 75, w: 220, h: 220, lx: 940, ly: 317 },
  { key: 'weapon', label: 'PRIMARY', file: 'primary.svg', x: 830, y: 361, w: 220, h: 96, lx: 940, ly: 477 },
  { key: 'sidearm', label: 'SECONDARY', file: 'secondary.svg', x: 830, y: 504, w: 220, h: 96, lx: 940, ly: 620 },
  { key: 'melee', label: 'MELEE', file: 'melee.svg', x: 830, y: 647, w: 220, h: 96, lx: 940, ly: 763 },
];

export function renderPaperDollSvg(state) {
  const slotsHtml = DOLL_SLOTS.map((s) => {
    const id = state.equip[s.key];
    const it = id ? ITEMS[id] : null;
    const cx = s.x + s.w / 2;
    const name = it ? (it.name.length > 14 ? `${it.name.slice(0, 13)}…` : it.name) : '';
    const lineHtml = s.pts
      ? `<polyline class="doll-leader" points="${s.pts}"/><circle class="doll-dot" cx="${s.dx}" cy="${s.dy}" r="4"/>`
      : '';
    return `
      <g class="doll-slot ${it ? 'is-filled' : 'is-empty'}" data-doll-slot="${s.key}" style="cursor:${it ? 'grab' : 'default'};">
        ${lineHtml}
        <rect class="doll-box" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="4"/>
        <image href="./assets/paperdoll/${s.file}" x="${s.x + 6}" y="${s.y + 6}" width="${s.w - 12}" height="${s.h - 12}" preserveAspectRatio="xMidYMid meet" opacity="${it ? '0.95' : '0.72'}"/>
        ${it ? `<rect x="${s.x + 4}" y="${s.y + s.h - 24}" width="${s.w - 8}" height="20" rx="2" fill="rgba(16,18,15,0.9)"/><text x="${cx}" y="${s.y + s.h - 10}" text-anchor="middle" fill="#DFD8C8" font-family="Consolas, monospace" font-size="13" font-weight="700">${name}</text>` : ''}
        <text class="doll-label" x="${s.lx}" y="${s.ly}">${s.label}</text>
      </g>
    `;
  }).join('');

  return `
    <svg class="dossier-doll-svg" viewBox="0 0 1200 820" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          .doll-box { fill: #141613; stroke: #3A3F35; stroke-width: 2.5; }
          .doll-slot.is-filled .doll-box { fill: #20251C; stroke: #D99B26; }
          .doll-slot.is-drop-valid .doll-box { stroke: #6ea84b; stroke-width: 4; fill: #1f2b1b; }
          .doll-label { font-family: Consolas, monospace; font-size: 16px; font-weight: 700; fill: #928E82; text-anchor: middle; letter-spacing: 0.6px; }
          .icon-fill { fill: #494e43; }
          .icon-stroke { fill: none; stroke: #494e43; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
          .icon-cutout { fill: #141613; }
          .doll-icon-active .icon-fill { fill: #D99B26; }
          .doll-icon-active .icon-stroke { stroke: #D99B26; }
          .doll-icon-active .icon-cutout { fill: #20251C; }
          .doll-leader { fill: none; stroke: #D99B26; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; opacity: 0.78; }
          .doll-dot { fill: #D99B26; }
        </style>
        <g id="icon-head"><path class="icon-fill" d="M-24 2 C-24 -16, -13 -26, 0 -26 C13 -26, 24 -16, 24 2 L24 7 L16 11 L-16 11 L-24 7 Z"/><rect class="icon-cutout" x="-6" y="-20" width="12" height="9" rx="1.5"/><path class="icon-stroke" d="M-16 10 L-10 23 L10 23 L16 10"/><rect class="icon-fill" x="-7" y="20" width="14" height="5" rx="2"/></g>
        <g id="icon-face"><path class="icon-fill" d="M-25 -10 Q0 -4 25 -10 L19 10 L0 25 L-19 10 Z"/><path class="icon-stroke" d="M-23 -8 Q0 -2 23 -8"/><path class="icon-stroke" d="M-16 2 Q0 7 16 2"/><path class="icon-stroke" d="M-10 11 Q0 15 10 11"/><path class="icon-fill" d="M-5 -14 L0 -10 L-6 -7 Z M5 -14 L0 -10 L6 -7 Z"/></g>
        <g id="icon-torso"><path class="icon-fill" d="M-15 -24 L-7 -24 L-4 -15 L4 -15 L7 -24 L15 -24 L18 -10 L22 -6 L22 22 L-22 22 L-22 -6 L-18 -10 Z"/><rect class="icon-cutout" x="-14" y="-6" width="28" height="2.5" rx="1"/><rect class="icon-cutout" x="-14" y="1" width="28" height="2.5" rx="1"/><rect class="icon-cutout" x="-14" y="8" width="28" height="2.5" rx="1"/><rect class="icon-cutout" x="-14" y="15" width="28" height="2.5" rx="1"/></g>
        <g id="icon-hip"><path class="icon-fill" d="M-15 -14 L12 -14 L12 -7 L8 -7 L5 23 L-8 23 L-11 -3 L-15 -7 Z"/><path class="icon-fill" d="M-11 -14 L-11 -22 L1 -22 L1 -14 Z"/><rect class="icon-cutout" x="-4" y="-8" width="11" height="4" rx="1"/></g>
        <g id="icon-hands"><g transform="rotate(-18)"><path class="icon-fill" d="M-14 -4 L-14 14 L12 14 L12 -4 Z"/><rect class="icon-fill" x="-14" y="-15" width="5" height="12" rx="2"/><rect class="icon-fill" x="-7.5" y="-18" width="5" height="15" rx="2"/><rect class="icon-fill" x="-1" y="-17" width="5" height="14" rx="2"/><rect class="icon-fill" x="5.5" y="-14" width="5" height="11" rx="2"/><path class="icon-fill" d="M-14 3 L-22 -2 L-19 -7 L-12 -2 Z"/><rect class="icon-fill" x="-12" y="16" width="22" height="5" rx="2"/><circle class="icon-cutout" cx="0" cy="4" r="4"/></g></g>
        <g id="icon-eyes"><path class="icon-fill" d="M-26 -8 C-26 -13, -18 -14, -4 -11 L0 -8 L4 -11 C18 -14, 26 -13, 26 -8 L23 8 C21 13, 12 13, 4 9 L0 5 L-4 9 C-12 13, -21 13, -23 8 Z"/><path class="icon-cutout" d="M-21 -6 C-21 -9, -15 -10, -5 -7 L-4 5 C-11 8, -18 8, -19 4 Z"/><path class="icon-cutout" d="M21 -6 C21 -9, 15 -10, 5 -7 L4 5 C11 8, 18 8, 19 4 Z"/></g>
        <g id="icon-wrist"><g transform="rotate(32)"><rect class="icon-fill" x="-8" y="-26" width="16" height="52" rx="3"/><circle class="icon-fill" cx="0" cy="0" r="15" stroke="#141613" stroke-width="2"/><circle class="icon-cutout" cx="0" cy="0" r="11"/><polyline points="0,-7 0,0 5,3" fill="none" stroke="#494e43" stroke-width="2.5" stroke-linecap="round"/></g></g>
        <g id="icon-legs"><path class="icon-fill" d="M-15 -24 L15 -24 L18 24 L6 24 L1 -3 L-1 -3 L-6 24 L-18 24 Z"/><rect class="icon-fill" x="-20" y="-4" width="5" height="12" rx="1"/><rect class="icon-fill" x="15" y="-4" width="5" height="12" rx="1"/></g>
        <g id="icon-feet"><path class="icon-fill" d="M-16 -22 L-1 -22 L-1 -4 L16 2 C20 4, 21 9, 21 15 L-17 15 L-17 -22 Z"/><rect class="icon-fill" x="-18" y="17" width="40" height="5" rx="1.5"/></g>
        <g id="icon-backpack"><path class="icon-fill" d="M-36 -38 C-36 -58, 36 -58, 36 -38 L40 46 C40 54, 33 58, 25 58 L-25 58 C-33 58, -40 54, -40 46 Z"/><path class="icon-stroke" d="M-14 -52 C-14 -64, 14 -64, 14 -52" style="stroke-width: 5;"/><rect class="icon-cutout" x="-22" y="-26" width="7" height="32" rx="2"/><rect class="icon-cutout" x="15" y="-26" width="7" height="32" rx="2"/><rect class="icon-cutout" x="-24" y="16" width="48" height="32" rx="5"/><rect class="icon-fill" x="-20" y="20" width="40" height="24" rx="3"/></g>
        <g id="icon-primary"><path class="icon-fill" d="M-78 -6 L-44 -9 L-44 2 L-74 14 L-80 14 Z"/><rect class="icon-fill" x="-44" y="-10" width="46" height="14" rx="2"/><path class="icon-fill" d="M-38 -10 L-34 -18 L-6 -18 L-2 -10 Z"/><rect class="icon-cutout" x="-31" y="-15" width="22" height="4"/><path class="icon-fill" d="M-36 4 L-42 22 L-31 22 L-27 4 Z"/><path class="icon-fill" d="M-18 4 L-12 26 L-1 24 L-7 4 Z"/><rect class="icon-fill" x="2" y="-9" width="36" height="11" rx="2"/><rect class="icon-fill" x="38" y="-6" width="38" height="4"/></g>
        <g id="icon-secondary"><path class="icon-fill" d="M-34 -16 L32 -16 L34 -13 L34 -4 L-32 -4 L-36 -9 Z"/><path class="icon-fill" d="M-31 -4 L-38 22 L-21 22 L-13 -4 Z"/><path class="icon-stroke" d="M-14 -4 L-12 6 L-1 6 L1 -4" style="stroke-width: 3;"/></g>
        <g id="icon-melee"><g transform="rotate(-42)"><rect class="icon-fill" x="-44" y="-6" width="6" height="12" rx="2"/><rect class="icon-fill" x="-37" y="-5" width="24" height="10" rx="1"/><rect class="icon-fill" x="-13" y="-10" width="5" height="20" rx="1.5"/><path class="icon-fill" d="M-8 -6 L30 -6 C38 -6, 44 -2, 48 0 C42 4, 34 6, 26 6 L-8 6 Z"/></g></g>
      </defs>
      <rect width="1200" height="820" fill="#10120f" rx="4"/>
      <image href="./assets/paperdoll/character.svg" x="285" y="18" width="275" height="780" preserveAspectRatio="xMidYMid meet"/>
      ${slotsHtml}
    </svg>
  `;
}

export function renderGridContainer(containerRef, grid) {
  const cols = grid?.cols || 0;
  const rows = grid?.rows || 0;
  if (cols <= 0 || rows <= 0) return '';

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(`<div class="inv-cell" data-cell-x="${c}" data-cell-y="${r}" style="grid-column:${c + 1};grid-row:${r + 1};"></div>`);
    }
  }

  const itemsHtml = grid.items.map((entry, idx) => {
    const it = ITEMS[entry.id];
    const name = it ? it.name : entry.id;
    const tip = it?.desc ? `${name} — ${it.desc}` : name;
    const badges = [
      entry.folded ? 'FOLDED' : '',
      entry.contents?.items?.length ? `${entry.contents.items.length}` : '',
    ].filter(Boolean).join('·');
    const iconHtml = it?.pngIcon
      ? `<img class="inv-item-img" src="${it.pngIcon}" alt="">`
      : '';
    return `
      <div class="inv-item ${entry.folded ? 'is-folded' : ''}"
           style="grid-column:${entry.x + 1} / span ${entry.w};grid-row:${entry.y + 1} / span ${entry.h};"
           data-inv-item="${containerRef}:${idx}"
           data-w="${entry.w}"
           data-h="${entry.h}"
           title="${tip}">
        ${iconHtml}
        <span class="inv-item-name">${name}</span>
        <span class="inv-item-meta">${entry.w}×${entry.h}${badges ? ` · ${badges}` : ''}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="inv-grid"
         data-grid-ref="${containerRef}"
         data-cols="${cols}"
         data-rows="${rows}"
         style="max-width:${cols * 44}px;width:100%;aspect-ratio:${cols} / ${rows};grid-template-columns:repeat(${cols}, minmax(0, 1fr));grid-template-rows:repeat(${rows}, minmax(0, 1fr));">
      ${cells.join('')}
      ${itemsHtml}
    </div>
  `;
}

export function renderInventoryOverlays(state, uiState, dispatch) {
  let root = document.getElementById('inv-overlay-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'inv-overlay-root';
    document.body.appendChild(root);
  }

  const panels = [];

  // 1. Open unequipped unfolded bags
  for (const bagRef of uiState.openBagRefs || []) {
    const resolved = ENGINE.resolveGrid(state, bagRef);
    if (!resolved) continue;
    const name = ITEMS[resolved.ownerEntry.id]?.name || 'Bag';
    panels.push(`
      <div class="inv-float-panel">
        <div class="inv-float-head">
          <span>${name} (${resolved.cols}×${resolved.rows})</span>
          <button type="button" class="inv-float-close" data-close-bag="${bagRef}">×</button>
        </div>
        <div class="inv-float-body">
          ${renderGridContainer(bagRef, resolved.grid)}
        </div>
      </div>
    `);
  }

  // 2. Active Loot / Storage Box panel
  if (state.lootBox) {
    panels.push(`
      <div class="inv-float-panel is-loot">
        <div class="inv-float-head">
          <span>${state.lootBox.title} (${state.lootBox.cols}×${state.lootBox.rows})</span>
          <button type="button" class="inv-float-close" data-close-loot="1">Leave Box</button>
        </div>
        <div class="inv-float-body">
          ${renderGridContainer('loot', state.lootBox)}
        </div>
      </div>
    `);
  }

  // 3. Hovering Item Card on click
  let cardHtml = '';
  const insp = uiState.inspectedItem;
  if (insp) {
    let itemId = null;
    let entry = null;
    if (insp.type === 'grid') {
      entry = ENGINE.resolveGrid(state, insp.container)?.grid?.items?.[insp.index];
      itemId = entry?.id;
    } else if (insp.type === 'slot') {
      itemId = state.equip[insp.slot];
    }
    const it = itemId ? ITEMS[itemId] : null;
    if (it) {
      const actions = [];
      if (insp.type === 'slot') {
        actions.push(`<button type="button" class="btn-secondary" data-card-act="unequip">Unequip</button>`);
      } else {
        const usable = it.treats || ['ration_pack', 'hot_stew', 'clean_water', 'cheap_booze', 'hand_warmer', 'fire_starter', 'soap_bar', 'painkillers', 'stim_ampoule', 'fuel_can', 'scrap_parts'].includes(it.id);
        if (usable) actions.push(`<button type="button" class="btn-primary" data-card-act="use">Use</button>`);
        if (it.slot) actions.push(`<button type="button" class="btn-primary" data-card-act="equip">Equip</button>`);
        if (it.container && !entry.folded) actions.push(`<button type="button" class="btn-secondary" data-card-act="open">Open</button>`);
        if (it.foldable) {
          const hasItems = (entry.contents?.items?.length || 0) > 0;
          actions.push(`<button type="button" class="btn-secondary" data-card-act="fold" ${!entry.folded && hasItems ? 'disabled title="Empty container first"' : ''}>${entry.folded ? 'Unfold' : 'Fold'}</button>`);
        }
        if (entry.w !== entry.h) actions.push(`<button type="button" class="btn-secondary" data-card-act="rotate">Rotate</button>`);
        actions.push(`<button type="button" class="btn-danger" data-card-act="drop">Drop</button>`);
      }

      const left = Math.min(window.innerWidth - 260, Math.max(12, insp.x));
      const top = Math.min(window.innerHeight - 200, Math.max(12, insp.y));
      cardHtml = `
        <div class="inv-hover-card" style="left:${left}px;top:${top}px;">
          <div class="inv-hover-head">
            <span>${it.name}</span>
            <button type="button" class="inv-float-close" data-close-card="1">×</button>
          </div>
          <div class="inv-hover-meta">${entry ? `${entry.w}×${entry.h}${entry.folded ? ' · FOLDED' : ''}` : insp.slot.toUpperCase()} · ${it.category.toUpperCase()}</div>
          <div class="inv-hover-desc">${it.desc}</div>
          <div class="inv-hover-actions">${actions.join('')}</div>
        </div>
      `;
    }
  }

  root.innerHTML = `
    ${panels.length > 0 ? `<div class="inv-float-dock">${panels.join('')}</div>` : ''}
    ${cardHtml}
  `;

  root.querySelectorAll('[data-close-bag]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'closeBag', ref: b.dataset.closeBag }));
  });
  root.querySelector('[data-close-loot]')?.addEventListener('click', () => dispatch({ type: 'closeLootBox' }));
  root.querySelector('[data-close-card]')?.addEventListener('click', () => dispatch({ type: 'inspectItem', info: null }));

  root.querySelectorAll('[data-card-act]').forEach((b) => {
    b.addEventListener('click', () => {
      const act = b.dataset.cardAct;
      if (!insp) return;
      if (act === 'unequip') dispatch({ type: 'unequipSlot', slot: insp.slot });
      else if (act === 'use') dispatch({ type: 'useItem', container: insp.container, index: insp.index });
      else if (act === 'equip') dispatch({ type: 'equipItem', container: insp.container, index: insp.index });
      else if (act === 'open') dispatch({ type: 'openBag', container: insp.container, index: insp.index });
      else if (act === 'fold') dispatch({ type: 'toggleFold', container: insp.container, index: insp.index });
      else if (act === 'rotate') dispatch({ type: 'rotateItem', container: insp.container, index: insp.index });
      else if (act === 'drop') dispatch({ type: 'dropItem', container: insp.container, index: insp.index });
    });
  });

  bindInventoryInteractions(state, dispatch);
}

let dragSession = null;

function clearDragHighlights() {
  document.querySelectorAll('.inv-cell.is-valid, .inv-cell.is-invalid').forEach((el) => {
    el.classList.remove('is-valid', 'is-invalid');
  });
  document.querySelectorAll('.doll-slot.is-drop-valid').forEach((el) => {
    el.classList.remove('is-drop-valid');
  });
}

function getDropTargetAt(clientX, clientY, drag) {
  const els = document.elementsFromPoint(clientX, clientY);
  const gridEl = els.find((el) => el.classList?.contains('inv-grid'));
  if (gridEl) {
    const rect = gridEl.getBoundingClientRect();
    const cols = Number(gridEl.dataset.cols);
    const rows = Number(gridEl.dataset.rows);
    const cellW = rect.width / cols;
    const cellH = rect.height / rows;
    const rawX = Math.floor((clientX - rect.left) / cellW - (drag.w - 1) * 0.5);
    const rawY = Math.floor((clientY - rect.top) / cellH - (drag.h - 1) * 0.5);
    const x = Math.max(0, Math.min(cols - drag.w, rawX));
    const y = Math.max(0, Math.min(rows - drag.h, rawY));
    return { kind: 'grid', gridEl, ref: gridEl.dataset.gridRef, x, y, cols, rows };
  }
  const slotEl = els.find((el) => el.closest?.('[data-doll-slot]'))?.closest('[data-doll-slot]');
  if (slotEl) {
    return { kind: 'slot', slotEl, slot: slotEl.dataset.dollSlot };
  }
  return null;
}

function updateDragPreview(state, clientX, clientY) {
  if (!dragSession) return;
  dragSession.ghost.style.left = `${clientX + 10}px`;
  dragSession.ghost.style.top = `${clientY + 10}px`;
  dragSession.ghost.textContent = `${dragSession.name} (${dragSession.w}×${dragSession.h})`;
  clearDragHighlights();

  const target = getDropTargetAt(clientX, clientY, dragSession);
  if (!target) return;

  if (target.kind === 'grid') {
    const res = ENGINE.resolveGrid(state, target.ref);
    if (!res) return;
    const ignoreUid = dragSession.fromType === 'grid' && dragSession.fromRef === target.ref ? dragSession.uid : null;
    const ok = ENGINE.canPlaceInGrid(res.grid.items, res.cols, res.rows, target.x, target.y, dragSession.w, dragSession.h, ignoreUid);
    const cls = ok ? 'is-valid' : 'is-invalid';
    for (let dy = 0; dy < dragSession.h; dy++) {
      for (let dx = 0; dx < dragSession.w; dx++) {
        const cell = target.gridEl.querySelector(`[data-cell-x="${target.x + dx}"][data-cell-y="${target.y + dy}"]`);
        if (cell) cell.classList.add(cls);
      }
    }
  } else if (target.kind === 'slot' && dragSession.fromType === 'grid') {
    const it = ITEMS[dragSession.itemId];
    if (it?.slot === target.slot) {
      target.slotEl.classList.add('is-drop-valid');
    }
  }
}

let listenersBound = false;
let latestState = null;
let latestDispatch = null;

export function bindInventoryInteractions(state, dispatch) {
  latestState = state;
  latestDispatch = dispatch;

  document.querySelectorAll('[data-inv-item]').forEach((el) => {
    el.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const raw = el.dataset.invItem;
      const lastColon = raw.lastIndexOf(':');
      const container = raw.slice(0, lastColon);
      const index = Number(raw.slice(lastColon + 1));
      const entry = ENGINE.resolveGrid(state, container)?.grid?.items?.[index];
      if (!entry) return;
      startPendingDrag({
        fromType: 'grid',
        fromRef: container,
        index,
        itemId: entry.id,
        uid: entry.uid,
        name: ITEMS[entry.id]?.name || entry.id,
        w: entry.w,
        h: entry.h,
        startX: e.clientX,
        startY: e.clientY,
      });
    };
  });

  document.querySelectorAll('[data-doll-slot]').forEach((el) => {
    el.onpointerdown = (e) => {
      if (e.button !== 0) return;
      const slot = el.dataset.dollSlot;
      const itemId = state.equip[slot];
      if (!itemId) return;
      e.preventDefault();
      const size = ENGINE.getItemSize(itemId, false);
      startPendingDrag({
        fromType: 'slot',
        slot,
        itemId,
        uid: null,
        name: ITEMS[itemId]?.name || itemId,
        w: size.w,
        h: size.h,
        startX: e.clientX,
        startY: e.clientY,
      });
    };
  });

  if (listenersBound) return;
  listenersBound = true;

  window.addEventListener('pointermove', (e) => {
    if (!dragSession || !latestState) return;
    if (!dragSession.active) {
      const dist = Math.hypot(e.clientX - dragSession.startX, e.clientY - dragSession.startY);
      if (dist < 5) return;
      dragSession.active = true;
      document.body.appendChild(dragSession.ghost);
    }
    updateDragPreview(latestState, e.clientX, e.clientY);
  });

  window.addEventListener('keydown', (e) => {
    if (!dragSession?.active || !latestState) return;
    if (e.key === 'r' || e.key === 'R') {
      if (dragSession.w !== dragSession.h) {
        const tmp = dragSession.w;
        dragSession.w = dragSession.h;
        dragSession.h = tmp;
        updateDragPreview(latestState, dragSession.lastX ?? dragSession.startX, dragSession.lastY ?? dragSession.startY);
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (dragSession) {
      dragSession.lastX = e.clientX;
      dragSession.lastY = e.clientY;
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!dragSession || !latestState || !latestDispatch) return;
    const sess = dragSession;
    dragSession = null;
    clearDragHighlights();
    sess.ghost.remove();

    if (!sess.active) {
      // Click -> open Hovering Item Card
      if (sess.fromType === 'grid') {
        latestDispatch({
          type: 'inspectItem',
          info: { type: 'grid', container: sess.fromRef, index: sess.index, x: e.clientX + 8, y: e.clientY + 8 },
        });
      } else {
        latestDispatch({
          type: 'inspectItem',
          info: { type: 'slot', slot: sess.slot, x: e.clientX + 8, y: e.clientY + 8 },
        });
      }
      return;
    }

    const target = getDropTargetAt(e.clientX, e.clientY, sess);
    if (!target) return;

    if (sess.fromType === 'grid' && target.kind === 'grid') {
      latestDispatch({
        type: 'placeItem',
        fromRef: sess.fromRef,
        index: sess.index,
        toRef: target.ref,
        x: target.x,
        y: target.y,
        w: sess.w,
        h: sess.h,
      });
    } else if (sess.fromType === 'grid' && target.kind === 'slot') {
      const it = ITEMS[sess.itemId];
      if (it?.slot === target.slot) {
        latestDispatch({ type: 'equipItem', container: sess.fromRef, index: sess.index });
      }
    } else if (sess.fromType === 'slot' && target.kind === 'grid') {
      latestDispatch({
        type: 'unequipSlot',
        slot: sess.slot,
        targetRef: target.ref,
        x: target.x,
        y: target.y,
      });
    }
  });
}

function startPendingDrag(info) {
  const ghost = document.createElement('div');
  ghost.className = 'inv-drag-ghost';
  dragSession = {
    ...info,
    active: false,
    ghost,
    lastX: info.startX,
    lastY: info.startY,
  };
}
