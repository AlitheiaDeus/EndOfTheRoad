/**
 * Dev Mode floating drawer:
 * - Scene Injector (spools up any zone/mode/stop/vehicle/background/surge/time/hostility/hindrance live)
 * - Animated Asset Sheet (live rolling-mountain StageRenderer canvases + every external PNG/SVG asset)
 *
 * Dynamically imported by src/main.js ONLY when devMode is active.
 */
import { BACKGROUNDS } from '../data/backgrounds.js';
import { ENCOUNTERS } from '../data/encounters.js';
import { ITEMS } from '../data/items.js';
import { STOPS } from '../data/stops.js';
import { VEHICLE_ORDER, VEHICLES } from '../data/vehicles.js';
import { ZONES, ZONE_ORDER } from '../data/zones.js';
import { StageRenderer } from './canvas_stage.js';

const PROP_FILES = [
  'pine_snow_a.svg', 'pine_snow_b.svg', 'ski_pylon.svg', 'frost_shack.svg',
  'fungal_stalk_a.svg', 'fungal_cluster.svg', 'spore_pod.svg', 'vine_ruin.svg',
  'utility_pole.svg', 'cactus_saguaro.svg', 'ruined_shack.svg', 'water_tower.svg',
];

const PAPERDOLL_FILES = [
  'backpack.svg', 'character.svg', 'eyes.svg', 'face.svg', 'feet.svg',
  'hands.svg', 'head.svg', 'hip.svg', 'legs.svg', 'melee.svg',
  'primary.svg', 'secondary.svg', 'torso.svg', 'wrist.svg',
];

let previewRafId = null;
let previewRenderers = [];
let calState = null;

function ensureCalState() {
  if (calState) return calState;
  const widths = {};
  const xs = { survivor: 24 };
  const ys = { survivor: 0 };
  const visible = { survivor: true };
  let xCursor = 100;
  for (const vid of VEHICLE_ORDER) {
    widths[vid] = VEHICLES[vid].widthPx;
    xs[vid] = xCursor;
    ys[vid] = 0;
    visible[vid] = vid === 'sunburst_moped' || vid === 'dusty_commuter' || vid === 'flatbed_tuktuk' || vid === 'mauve_camper';
    xCursor += Math.round(VEHICLES[vid].widthPx * 0.44) + 18;
  }
  calState = {
    mode: 'driving', // 'driving' | 'parked'
    opacity: 0.9,
    scaleFactor: 0.44, // matches StageRenderer (1m = 44px)
    survivorH: 60,
    widths,
    xs,
    ys,
    visible,
    zOrder: ['survivor', ...VEHICLE_ORDER],
  };
  return calState;
}

function buildScaleJson(cs) {
  const out = {};
  for (const vid of VEHICLE_ORDER) {
    out[vid] = { widthPx: Math.round(cs.widths[vid]) };
  }
  return JSON.stringify(out, null, 2);
}

function renderScaleCalibrator(cs) {
  const items = cs.zOrder.map((id) => {
    if (!cs.visible[id]) return '';
    if (id === 'survivor') {
      return `
        <div class="cal-sprite is-survivor" data-cal-drag="survivor" style="left:${cs.xs.survivor}px;bottom:${26 + (cs.ys.survivor || 0)}px;height:${cs.survivorH}px;opacity:${cs.opacity};">
          <img src="./assets/png/characters/survivor_idle.png" alt="Survivor" draggable="false">
          <span class="cal-tag">SURVIVOR (${cs.survivorH}px)</span>
        </div>
      `;
    }
    const v = VEHICLES[id];
    const src = cs.mode === 'parked' ? (v.parkedPngAsset || v.pngAsset) : v.pngAsset;
    const drawW = Math.round(cs.widths[id] * cs.scaleFactor);
    return `
      <div class="cal-sprite" data-cal-drag="${id}" style="left:${cs.xs[id]}px;bottom:${26 + (cs.ys[id] || 0)}px;width:${drawW}px;opacity:${cs.opacity};">
        <img src="${src}" alt="${v.name}" draggable="false">
        <span class="cal-tag">${v.name} (${cs.widths[id]}px)</span>
      </div>
    `;
  }).join('');

  const rows = VEHICLE_ORDER.map((vid) => {
    const v = VEHICLES[vid];
    return `
      <div class="cal-row">
        <label class="cal-vis"><input type="checkbox" data-cal-vis="${vid}" ${cs.visible[vid] ? 'checked' : ''}><span>${v.name}</span></label>
        <input type="range" min="80" max="600" step="1" value="${cs.widths[vid]}" data-cal-width="${vid}">
        <span class="cal-val" data-cal-val="${vid}">${cs.widths[vid]}px (${(cs.widths[vid] / 100).toFixed(2)}m)</span>
      </div>
    `;
  }).join('');

  const rulerMarks = Array.from({ length: 14 }, (_, m) => `<div class="cal-tick" style="left:${m * 100 * cs.scaleFactor}px;"><span>${m}m</span></div>`).join('');

  return `
    <div class="dev-asset-controls">
      <button type="button" class="dossier-btn btn-sm ${cs.mode === 'driving' ? 'btn-primary' : ''}" data-cal-mode="driving">DRIVING PNG</button>
      <button type="button" class="dossier-btn btn-sm ${cs.mode === 'parked' ? 'btn-primary' : ''}" data-cal-mode="parked">PARKED PNG</button>
      <label class="dev-inline-range"><span>Opacity</span><input type="range" min="0.25" max="1" step="0.05" value="${cs.opacity}" id="cal-opacity"></label>
      <label class="dev-inline-range"><span>Survivor H</span><input type="range" min="36" max="110" step="1" value="${cs.survivorH}" id="cal-surv-h"><span id="cal-surv-val">${cs.survivorH}px</span></label>
      <button type="button" class="dossier-btn btn-sm" data-cal-act="show-all">SHOW ALL</button>
      <button type="button" class="dossier-btn btn-sm" data-cal-act="snap-ground">SNAP GROUND</button>
      <button type="button" class="dossier-btn btn-sm" data-cal-act="reset">RESET</button>
      <button type="button" class="dossier-btn btn-sm btn-primary" data-cal-act="copy-json">COPY SCALE JSON</button>
    </div>
    <div class="cal-stage" id="cal-stage">
      <div class="cal-ruler">${rulerMarks}</div>
      <div class="cal-ground"></div>
      ${items}
    </div>
    <div class="muted-note" style="font-size:0.7rem;">Drag any sprite freely in X &amp; Y to overlap heads or wheels. Click to bring to front; use SNAP GROUND to re-align tires.</div>
    <div class="cal-controls">${rows}</div>
    <pre class="dev-cli-box" id="cal-json-out">${buildScaleJson(cs)}</pre>
  `;
}

function stopPreviewAnimations() {
  if (previewRafId !== null) {
    cancelAnimationFrame(previewRafId);
    previewRafId = null;
  }
  previewRenderers = [];
}

function startPreviewAnimations(root, baseState, previewVehicleId) {
  stopPreviewAnimations();
  const canvases = Array.from(root.querySelectorAll('canvas[data-dev-zone-canvas]'));
  if (canvases.length === 0) return;

  previewRenderers = canvases.map((canvas) => {
    const zoneId = canvas.dataset.devZoneCanvas;
    const mode = canvas.dataset.devPreviewMode || 'cruise';
    const hour = Number(canvas.dataset.devPreviewHour ?? 12);
    const fakeState = {
      ...baseState,
      mode,
      clock: { totalMinutes: hour * 60 },
      world: {
        ...baseState.world,
        zoneId,
        currentStop: mode === 'stop' ? { id: 'preview', title: 'Preview Stop', sceneType: 'shelter', exposure: 'protected' } : null,
      },
      vehicle: {
        ...baseState.vehicle,
        id: previewVehicleId || baseState.vehicle?.id || 'sunburst_moped',
      },
    };
    return { renderer: new StageRenderer(canvas), fakeState };
  });

  let last = performance.now();
  const tick = (now) => {
    if (!document.getElementById('dev-drawer')) {
      stopPreviewAnimations();
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const item of previewRenderers) {
      item.renderer.render(item.fakeState, dt);
    }
    previewRafId = requestAnimationFrame(tick);
  };
  previewRafId = requestAnimationFrame(tick);
}

function buildCliCommand(spec) {
  const parts = ['uv run serve.py --dev'];
  if (spec.zone) parts.push(`--zone ${spec.zone}`);
  if (spec.mode) parts.push(`--mode ${spec.mode}`);
  if (spec.stop) parts.push(`--stop ${spec.stop}`);
  if (spec.vehicle) parts.push(`--vehicle ${spec.vehicle}`);
  if (spec.bg) parts.push(`--bg ${spec.bg}`);
  if (spec.surge) parts.push(`--surge ${spec.surge}`);
  if (spec.time) parts.push(`--time ${spec.time}`);
  if (spec.hostile) parts.push('--hostile');
  if (spec.hindrances && Number(spec.hindrances) > 0) parts.push(`--hindrances ${spec.hindrances}`);
  if (spec.modal) parts.push(`--modal ${spec.modal}`);
  return parts.join(' ');
}

function renderSceneForm(state, spec, canGoBack) {
  const zoneOpts = ZONE_ORDER.map((z) => `<option value="${z}" ${spec.zone === z ? 'selected' : ''}>${ZONES[z].name}</option>`).join('');
  const modeOpts = ['cruise', 'stop', 'encounter', 'raid', 'capture', 'checkpoint', 'ending']
    .map((m) => `<option value="${m}" ${spec.mode === m ? 'selected' : ''}>${m.toUpperCase()}</option>`).join('');
  const stopOpts = [
    '<option value="">(random / area default)</option>',
    '<option value="traveller_camp" ' + (spec.stop === 'traveller_camp' ? 'selected' : '') + '>Traveller\'s Camp (ephemeral)</option>',
    '<option value="armored_convoy" ' + (spec.stop === 'armored_convoy' ? 'selected' : '') + '>Armored Trade Convoy (ephemeral, surge-safe)</option>',
    '<option value="city" ' + (spec.stop === 'city' ? 'selected' : '') + '>City Ward (high-density area)</option>',
    ...Object.values(STOPS).map((s) => `<option value="${s.id}" ${spec.stop === s.id ? 'selected' : ''}>[${s.zone.slice(0, 4).toUpperCase()}] ${s.title} (${s.exposure}/${s.space})</option>`),
  ].join('');
  const vehOpts = ['on_foot', ...VEHICLE_ORDER]
    .map((v) => `<option value="${v}" ${spec.vehicle === v ? 'selected' : ''}>${VEHICLES[v]?.name || v}</option>`).join('');
  const bgOpts = Object.values(BACKGROUNDS)
    .map((b) => `<option value="${b.id}" ${spec.bg === b.id ? 'selected' : ''}>${b.name}${b.tier === 'evolved' ? ' (NG+)' : ''}</option>`).join('');
  const encOpts = [
    '<option value="">(zone default)</option>',
    ...ENCOUNTERS.map((e) => `<option value="${e.id}" ${spec.encounter === e.id ? 'selected' : ''}>${e.title}</option>`),
  ].join('');
  const cli = buildCliCommand(spec);

  return `
    <div class="dev-form-grid">
      <label><span>Zone</span><select id="dev-zone">${zoneOpts}</select></label>
      <label><span>Mode</span><select id="dev-mode">${modeOpts}</select></label>
      <label><span>Stop / Special</span><select id="dev-stop">${stopOpts}</select></label>
      <label><span>Vehicle</span><select id="dev-vehicle">${vehOpts}</select></label>
      <label><span>Background</span><select id="dev-bg">${bgOpts}</select></label>
      <label><span>Encounter</span><select id="dev-encounter">${encOpts}</select></label>
      <label><span>Surge</span>
        <select id="dev-surge">
          <option value="calm" ${spec.surge === 'calm' ? 'selected' : ''}>Calm</option>
          <option value="warning" ${spec.surge === 'warning' ? 'selected' : ''}>Warning</option>
        </select>
      </label>
      <label><span>Time (HH:MM)</span><input id="dev-time" type="text" value="${spec.time || '12:00'}" placeholder="08:00 / 22:00"></label>
      <label><span>Hindrances (0-3)</span><input id="dev-hindrances" type="number" min="0" max="3" value="${spec.hindrances ?? (state.vehicle.hindrances?.length || 0)}"></label>
      <label><span>Modal</span>
        <select id="dev-modal">
          <option value="" ${!spec.modal ? 'selected' : ''}>(none)</option>
          <option value="gear" ${spec.modal === 'gear' ? 'selected' : ''}>Gear &amp; Cargo</option>
          <option value="rig" ${spec.modal === 'rig' ? 'selected' : ''}>Rig &amp; Trunk</option>
          <option value="save" ${spec.modal === 'save' ? 'selected' : ''}>Save</option>
        </select>
      </label>
      <label class="dev-check-row"><input id="dev-hostile" type="checkbox" ${spec.hostile ? 'checked' : ''}><span>Force faction hostile</span></label>
    </div>
    <div class="dev-actions">
      <button type="button" class="dossier-btn btn-sm btn-primary" data-dev-act="apply">APPLY &amp; VIEW SCENE</button>
      ${canGoBack ? `<button type="button" class="dossier-btn btn-sm" data-dev-act="back">← BACK TO PREVIOUS</button>` : ''}
      <button type="button" class="dossier-btn btn-sm" data-dev-act="copy-cli">COPY CLI COMMAND</button>
    </div>
    <code class="dev-cli-box" id="dev-cli-preview">${cli}</code>
  `;
}

function renderAssetSheet(hour, previewVehicleId) {
  const vehOpts = ['on_foot', ...VEHICLE_ORDER]
    .map((v) => `<option value="${v}" ${previewVehicleId === v ? 'selected' : ''}>${VEHICLES[v]?.name || v}</option>`).join('');
  const mountainCards = ZONE_ORDER.map((z) => `
    <div class="dev-stage-card">
      <div class="dev-asset-label">${ZONES[z].name} · Rolling Mountains (Live Canvas · ${String(hour).padStart(2, '0')}:00)</div>
      <canvas class="dev-stage-canvas" data-dev-zone-canvas="${z}" data-dev-preview-mode="cruise" data-dev-preview-hour="${hour}"></canvas>
    </div>
  `).join('');

  const vehicleCards = VEHICLE_ORDER.map((vid) => {
    const v = VEHICLES[vid];
    return `
      <div class="dev-asset-card">
        <div class="dev-asset-pair">
          <img src="${v.pngAsset}" alt="${v.name} driving" title="Driving PNG">
          <img src="${v.parkedPngAsset}" alt="${v.name} parked" title="Parked PNG">
        </div>
        <div class="dev-asset-label">${v.name} (${v.sizeTier})</div>
        <div class="dev-asset-sub">SVG fallback: <img class="dev-mini-svg" src="${v.svgAsset}" alt="${v.name} svg"></div>
      </div>
    `;
  }).join('');

  const charCards = [
    ...Object.values(BACKGROUNDS).map((b) => `
      <div class="dev-asset-card is-char">
        <img src="${b.portrait}" alt="${b.name}">
        <div class="dev-asset-label">${b.name}${b.tier === 'evolved' ? ' (NG+)' : ''}</div>
      </div>
    `),
    `<div class="dev-asset-card is-char"><img src="./assets/png/characters/survivor_idle.png" alt="Survivor Idle"><div class="dev-asset-label">survivor_idle.png</div></div>`,
    `<div class="dev-asset-card is-char"><img src="./assets/png/characters/survivor_walk_sheet.png" alt="Survivor Walk"><div class="dev-asset-label">survivor_walk_sheet.png</div></div>`,
  ].join('');

  const propCards = PROP_FILES.map((f) => `
    <div class="dev-asset-card is-prop">
      <img src="./assets/props/${f}" alt="${f}">
      <div class="dev-asset-label">${f}</div>
    </div>
  `).join('');

  const dollCards = PAPERDOLL_FILES.map((f) => `
    <div class="dev-asset-card is-prop">
      <img src="./assets/paperdoll/${f}" alt="${f}">
      <div class="dev-asset-label">${f}</div>
    </div>
  `).join('');

  const itemByIcon = new Map();
  for (const it of Object.values(ITEMS)) {
    if (it.iconPng) itemByIcon.set(it.iconPng, it.name);
  }
  const itemCards = Array.from({ length: 78 }, (_, i) => {
    const file = `item_${String(i).padStart(2, '0')}.png`;
    const src = `./assets/png/items/${file}`;
    const mapped = itemByIcon.get(src) || file;
    return `
      <div class="dev-item-tile" title="${mapped} (${file})">
        <img src="${src}" alt="${mapped}" loading="lazy">
        <span>${String(i).padStart(2, '0')}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="dev-asset-controls">
      <span class="dev-asset-label">Sky Time:</span>
      <button type="button" class="dossier-btn btn-sm ${hour === 6 ? 'btn-primary' : ''}" data-dev-hour="6">DAWN</button>
      <button type="button" class="dossier-btn btn-sm ${hour === 12 ? 'btn-primary' : ''}" data-dev-hour="12">DAY</button>
      <button type="button" class="dossier-btn btn-sm ${hour === 18 ? 'btn-primary' : ''}" data-dev-hour="18">DUSK</button>
      <button type="button" class="dossier-btn btn-sm ${hour === 23 ? 'btn-primary' : ''}" data-dev-hour="23">NIGHT</button>
      <span class="dev-asset-label" style="margin-left:10px;">Rig:</span>
      <select id="dev-preview-vehicle" class="dev-inline-select">${vehOpts}</select>
    </div>

    <div class="dev-section-title">Animated Stage Backdrops &amp; Rolling Mountains</div>
    <div class="dev-stage-list">${mountainCards}</div>

    <div class="dev-section-title">Vehicles (Driving PNG + Parked PNG + SVG)</div>
    <div class="dev-asset-grid">${vehicleCards}</div>

    <div class="dev-section-title">Characters &amp; Sprites</div>
    <div class="dev-asset-grid is-tight">${charCards}</div>

    <div class="dev-section-title">Zone Props (SVGs)</div>
    <div class="dev-asset-grid is-tight">${propCards}</div>

    <div class="dev-section-title">Paper-Doll Layers (SVGs)</div>
    <div class="dev-asset-grid is-tight">${dollCards}</div>

    <div class="dev-section-title">Item Icons (item_00.png – item_77.png)</div>
    <div class="dev-item-grid">${itemCards}</div>
  `;
}

export function renderDevPanel(state, uiState, dispatch) {
  let pill = document.getElementById('dev-pill');
  if (!pill) {
    pill = document.createElement('button');
    pill.id = 'dev-pill';
    pill.type = 'button';
    pill.className = 'dev-pill';
    pill.textContent = 'DEV · NO SAVE';
    pill.addEventListener('click', () => dispatch({ type: 'devTogglePanel' }));
    document.body.appendChild(pill);
  }

  let drawer = document.getElementById('dev-drawer');
  if (!uiState.devOpen) {
    stopPreviewAnimations();
    if (drawer) drawer.remove();
    return;
  }

  if (!drawer) {
    drawer = document.createElement('div');
    drawer.id = 'dev-drawer';
    drawer.className = 'dev-drawer';
    document.body.appendChild(drawer);
  }

  const tab = uiState.devTab || 'scene';
  const hour = Number(uiState.devPreviewHour ?? 12);
  const previewVehicleId = uiState.devPreviewVehicle || state.vehicle?.id || 'sunburst_moped';
  const canGoBack = Array.isArray(uiState.devHistory) && uiState.devHistory.length > 0;
  const spec = uiState.devSpec || {
    zone: state.world.zoneId,
    mode: state.mode,
    stop: state.world.currentStop?.id || '',
    vehicle: state.vehicle.id,
    bg: state.backgroundId,
    surge: state.surge?.phase || 'calm',
    time: '12:00',
    hostile: false,
    hindrances: state.vehicle.hindrances?.length || 0,
    modal: uiState.activeModal || '',
    encounter: '',
  };

  drawer.innerHTML = `
    <div class="dev-drawer-head">
      <div class="dev-tabs">
        <button type="button" class="dossier-btn btn-sm ${tab === 'scene' ? 'btn-primary' : ''}" data-dev-tab="scene">SCENE INJECTOR</button>
        <button type="button" class="dossier-btn btn-sm ${tab === 'assets' ? 'btn-primary' : ''}" data-dev-tab="assets">ASSET SHEET</button>
        <button type="button" class="dossier-btn btn-sm ${tab === 'scale' ? 'btn-primary' : ''}" data-dev-tab="scale">SCALE CALIBRATOR</button>
      </div>
      <button type="button" class="dossier-btn btn-sm" data-dev-close>CLOSE</button>
    </div>
    <div class="dev-drawer-body">
      ${tab === 'assets' ? renderAssetSheet(hour, previewVehicleId) : tab === 'scale' ? renderScaleCalibrator(ensureCalState()) : renderSceneForm(state, spec, canGoBack)}
    </div>
  `;

  drawer.querySelector('[data-dev-close]')?.addEventListener('click', () => dispatch({ type: 'devTogglePanel' }));
  drawer.querySelectorAll('[data-dev-tab]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'devSetTab', tab: b.dataset.devTab }));
  });
  drawer.querySelectorAll('[data-dev-hour]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'devSetPreviewHour', hour: Number(b.dataset.devHour) }));
  });

  if (tab === 'scene') {
    stopPreviewAnimations();
    const readSpec = () => ({
      zone: drawer.querySelector('#dev-zone')?.value || 'permafrost',
      mode: drawer.querySelector('#dev-mode')?.value || 'cruise',
      stop: drawer.querySelector('#dev-stop')?.value || '',
      vehicle: drawer.querySelector('#dev-vehicle')?.value || 'sunburst_moped',
      bg: drawer.querySelector('#dev-bg')?.value || 'delivery_rider',
      encounter: drawer.querySelector('#dev-encounter')?.value || '',
      surge: drawer.querySelector('#dev-surge')?.value || 'calm',
      time: drawer.querySelector('#dev-time')?.value || '12:00',
      hindrances: Number(drawer.querySelector('#dev-hindrances')?.value || 0),
      modal: drawer.querySelector('#dev-modal')?.value || '',
      hostile: Boolean(drawer.querySelector('#dev-hostile')?.checked),
    });
    const updatePreview = () => {
      const box = drawer.querySelector('#dev-cli-preview');
      if (box) box.textContent = buildCliCommand(readSpec());
    };
    drawer.querySelectorAll('select, input').forEach((el) => {
      el.addEventListener('change', updatePreview);
      el.addEventListener('input', updatePreview);
    });
    drawer.querySelector('[data-dev-act="apply"]')?.addEventListener('click', () => {
      dispatch({ type: 'devApplyScene', spec: readSpec(), closeDrawer: true });
    });
    drawer.querySelector('[data-dev-act="back"]')?.addEventListener('click', () => {
      dispatch({ type: 'devGoBack' });
    });
    drawer.querySelector('[data-dev-act="copy-cli"]')?.addEventListener('click', () => {
      const cmd = buildCliCommand(readSpec());
      navigator.clipboard?.writeText(cmd).catch(() => {});
      const box = drawer.querySelector('#dev-cli-preview');
      if (box) box.textContent = `Copied: ${cmd}`;
    });
  } else if (tab === 'scale') {
    stopPreviewAnimations();
    const cs = ensureCalState();
    const rerender = () => renderDevPanel(state, uiState, dispatch);
    drawer.querySelectorAll('[data-cal-mode]').forEach((b) => {
      b.addEventListener('click', () => { cs.mode = b.dataset.calMode; rerender(); });
    });
    drawer.querySelector('[data-cal-act="show-all"]')?.addEventListener('click', () => {
      cs.visible.survivor = true;
      for (const vid of VEHICLE_ORDER) cs.visible[vid] = true;
      rerender();
    });
    drawer.querySelector('[data-cal-act="snap-ground"]')?.addEventListener('click', () => {
      cs.ys.survivor = 0;
      for (const vid of VEHICLE_ORDER) cs.ys[vid] = 0;
      rerender();
    });
    drawer.querySelector('[data-cal-act="reset"]')?.addEventListener('click', () => {
      calState = null;
      rerender();
    });
    drawer.querySelector('[data-cal-act="copy-json"]')?.addEventListener('click', () => {
      const json = buildScaleJson(cs);
      navigator.clipboard?.writeText(json).catch(() => {});
      const out = drawer.querySelector('#cal-json-out');
      if (out) out.textContent = `// Copied to clipboard!\n${json}`;
    });
    drawer.querySelector('#cal-opacity')?.addEventListener('input', (e) => {
      cs.opacity = Number(e.target.value);
      drawer.querySelectorAll('.cal-sprite').forEach((el) => { el.style.opacity = String(cs.opacity); });
    });
    drawer.querySelector('#cal-surv-h')?.addEventListener('input', (e) => {
      cs.survivorH = Number(e.target.value);
      const valEl = drawer.querySelector('#cal-surv-val');
      if (valEl) valEl.textContent = `${cs.survivorH}px`;
      const sp = drawer.querySelector('[data-cal-drag="survivor"]');
      if (sp) {
        sp.style.height = `${cs.survivorH}px`;
        const tag = sp.querySelector('.cal-tag');
        if (tag) tag.textContent = `SURVIVOR (${cs.survivorH}px)`;
      }
    });
    drawer.querySelectorAll('[data-cal-vis]').forEach((chk) => {
      chk.addEventListener('change', (e) => { cs.visible[chk.dataset.calVis] = Boolean(e.target.checked); rerender(); });
    });
    drawer.querySelectorAll('[data-cal-width]').forEach((rng) => {
      rng.addEventListener('input', (e) => {
        const vid = rng.dataset.calWidth;
        cs.widths[vid] = Number(e.target.value);
        const valEl = drawer.querySelector(`[data-cal-val="${vid}"]`);
        if (valEl) valEl.textContent = `${cs.widths[vid]}px (${(cs.widths[vid] / 100).toFixed(2)}m)`;
        const sp = drawer.querySelector(`[data-cal-drag="${vid}"]`);
        if (sp) {
          sp.style.width = `${Math.round(cs.widths[vid] * cs.scaleFactor)}px`;
          const tag = sp.querySelector('.cal-tag');
          if (tag) tag.textContent = `${VEHICLES[vid].name} (${cs.widths[vid]}px)`;
        }
        const out = drawer.querySelector('#cal-json-out');
        if (out) out.textContent = buildScaleJson(cs);
      });
    });
    drawer.querySelectorAll('[data-cal-drag]').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        const id = el.dataset.calDrag;
        cs.zOrder = [...cs.zOrder.filter((k) => k !== id), id];
        el.style.zIndex = String(10 + cs.zOrder.length);
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = cs.xs[id] || 0;
        const origY = cs.ys[id] || 0;
        el.setPointerCapture?.(e.pointerId);
        const onMove = (ev) => {
          cs.xs[id] = Math.round(origX + (ev.clientX - startX));
          cs.ys[id] = Math.round(origY - (ev.clientY - startY));
          el.style.left = `${cs.xs[id]}px`;
          el.style.bottom = `${26 + cs.ys[id]}px`;
        };
        const onUp = () => {
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          el.removeEventListener('pointercancel', onUp);
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
      });
    });
  } else {
    drawer.querySelector('#dev-preview-vehicle')?.addEventListener('change', (e) => {
      dispatch({ type: 'devSetPreviewVehicle', vehicleId: e.target.value });
    });
    startPreviewAnimations(drawer, state, previewVehicleId);
  }
}
