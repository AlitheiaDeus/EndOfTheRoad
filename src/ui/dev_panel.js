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

function stopPreviewAnimations() {
  if (previewRafId !== null) {
    cancelAnimationFrame(previewRafId);
    previewRafId = null;
  }
  previewRenderers = [];
}

function startPreviewAnimations(root, baseState) {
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
        id: baseState.vehicle?.id || 'sunburst_moped',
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

function renderSceneForm(state, spec) {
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
      <button type="button" class="dossier-btn btn-sm btn-primary" data-dev-act="apply">APPLY SCENE</button>
      <button type="button" class="dossier-btn btn-sm" data-dev-act="copy-cli">COPY CLI COMMAND</button>
    </div>
    <code class="dev-cli-box" id="dev-cli-preview">${cli}</code>
  `;
}

function renderAssetSheet(hour) {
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
      </div>
      <button type="button" class="dossier-btn btn-sm" data-dev-close>CLOSE</button>
    </div>
    <div class="dev-drawer-body">
      ${tab === 'assets' ? renderAssetSheet(hour) : renderSceneForm(state, spec)}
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
      dispatch({ type: 'devApplyScene', spec: readSpec() });
    });
    drawer.querySelector('[data-dev-act="copy-cli"]')?.addEventListener('click', () => {
      const cmd = buildCliCommand(readSpec());
      navigator.clipboard?.writeText(cmd).catch(() => {});
      const box = drawer.querySelector('#dev-cli-preview');
      if (box) box.textContent = `Copied: ${cmd}`;
    });
  } else {
    startPreviewAnimations(drawer, state);
  }
}
