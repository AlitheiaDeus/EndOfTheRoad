/**
 * Patchwork Mile boot orchestration, /api/autosave hydration, shortcuts, and 60 FPS canvas loop.
 */
import { ENGINE } from './engine/index.js';
import { StageRenderer } from './ui/canvas_stage.js';
import { renderConsole } from './ui/console.js';
import { bindTooltipPortal, renderHud } from './ui/hud.js';
import { renderTitleMenu } from './ui/menu.js';
import { renderModals } from './ui/modals.js';

let gameState = ENGINE.createInitialState(Date.now() & 0xffffff);
let hasSavedRun = false;

function readNgPlus() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('etr_ng_plus') === '1';
  } catch {
    return false;
  }
}

function unlockNgPlus() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('etr_ng_plus', '1');
  } catch {
    // Ignore storage restriction
  }
}

const uiState = {
  menuOpen: true,
  menuTab: 'play',
  selectedBgId: 'delivery_rider',
  menuEndless: false,
  ngPlusUnlocked: readNgPlus(),
  activeModal: null,
  highlightTreat: null,
  woundUid: null,
  stopSubView: 'barter',
  barterPlayerKeys: new Set(),
  barterTraderIndices: new Set(),
  shelterOfferKeys: new Set(),
  cpTariffKeys: new Set(),
  openBagRefs: [],
  inspectedItem: null,
  notice: '',
  devMode: false,
  devOpen: false,
  devTab: 'scene',
  devPreviewHour: 12,
  devPreviewVehicle: null,
  devHistory: [],
  devSpec: null,
};

let devPanelRenderer = null;

let saveTimer = null;
let stageRenderer = null;

async function loadAutosave() {
  try {
    const res = await fetch('/api/autosave', { cache: 'no-store' });
    if (res.status === 200) {
      const data = await res.json();
      const valid = ENGINE.validateAndMigrateState(data);
      if (valid) {
        gameState = valid;
        hasSavedRun = true;
        return;
      }
    }
  } catch {
    // Fall back to fresh run if server autosave absent
  }
}

function scheduleAutosave() {
  if (uiState.devMode) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistAutosave();
  }, 250);
}

async function persistAutosave() {
  if (uiState.devMode) return;
  try {
    await fetch('/api/autosave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: ENGINE.exportSaveString(gameState),
    });
  } catch {
    // Ignore transient network errors during local dev
  }
}

async function clearAutosaveAndReset() {
  if (!uiState.devMode) {
    try {
      await fetch('/api/autosave', { method: 'DELETE' });
    } catch {
      // Ignore
    }
  }
  gameState = ENGINE.createInitialState(Date.now() & 0xffffff);
  uiState.activeModal = null;
  uiState.highlightTreat = null;
  uiState.woundUid = null;
  uiState.barterPlayerKeys.clear();
  uiState.barterTraderIndices.clear();
  uiState.cpTariffKeys.clear();
  uiState.notice = 'Started fresh road run.';
  renderAll();
  persistAutosave();
}

function setNotice(msg) {
  uiState.notice = msg || '';
}

function dispatch(cmd) {
  setNotice('');
  let mutated = false;

  switch (cmd.type) {
    case 'openModal':
      uiState.activeModal = cmd.modal;
      uiState.highlightTreat = cmd.highlightTreat || null;
      uiState.woundUid = cmd.woundUid || null;
      break;

    case 'closeModal':
      uiState.activeModal = null;
      uiState.highlightTreat = null;
      uiState.woundUid = null;
      break;

    case 'notify':
      setNotice(cmd.msg);
      break;

    case 'driveForward': {
      const routeArg = cmd.routeId || (cmd.landmark ? 'landmark' : (gameState.world.rolledRoutes?.[0] || 'main_highway'));
      const res = ENGINE.driveForward(gameState, routeArg);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'pullOver': {
      const res = ENGINE.pullOver(gameState, cmd.index);
      if (!res.ok) setNotice(res.reason);
      else {
        const stop = gameState.world.currentStop;
        uiState.stopSubView = stop?.isDedicatedShelter ? 'shelter' : (stop?.actions?.includes('barter') ? 'barter' : 'info');
        uiState.barterPlayerKeys.clear();
        uiState.barterTraderIndices.clear();
        uiState.shelterOfferKeys.clear();
        mutated = true;
      }
      break;
    }

    case 'leaveStop':
      ENGINE.leaveStop(gameState);
      uiState.barterPlayerKeys.clear();
      uiState.barterTraderIndices.clear();
      uiState.shelterOfferKeys.clear();
      mutated = true;
      break;

    case 'setStopSubView':
      uiState.stopSubView = cmd.sub;
      break;

    case 'scavenge': {
      const res = ENGINE.scavengeStop(gameState);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'stopService': {
      const res = ENGINE.useStopService(gameState, cmd.service);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'toggleShelterOffer':
      if (uiState.shelterOfferKeys.has(cmd.key)) uiState.shelterOfferKeys.delete(cmd.key);
      else uiState.shelterOfferKeys.add(cmd.key);
      break;

    case 'shelterAction': {
      const offerRefs = [...uiState.shelterOfferKeys].map((k) => {
        const [container, idx] = k.split(':');
        return { container, index: Number(idx) };
      });
      const res = ENGINE.shelterAction(gameState, cmd.action, { ...cmd, offerRefs });
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.shelterOfferKeys.clear();
        mutated = true;
      }
      break;
    }
    case 'scavengeRoad': {
      const res = ENGINE.scavengeArea(gameState);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }
    case 'rotateItem': {
      const res = ENGINE.rotateItem(gameState, cmd.container, cmd.index);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }
    case 'restStop': {
      const res = ENGINE.restAtStop(gameState, cmd.hours);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'startRaid': {
      const res = ENGINE.startRaid(gameState);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'selectDuelTarget': {
      const res = ENGINE.selectDuelTarget(gameState, cmd.uid);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'raidTurn': {
      const res = ENGINE.raidTurn(gameState, cmd.action, { goBagIndex: cmd.goBagIndex });
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'resolveCapture': {
      const res = ENGINE.resolveCapture(gameState, cmd.choice);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'togglePlayerOffer':
      if (uiState.barterPlayerKeys.has(cmd.key)) uiState.barterPlayerKeys.delete(cmd.key);
      else uiState.barterPlayerKeys.add(cmd.key);
      break;

    case 'toggleTraderOffer':
      if (uiState.barterTraderIndices.has(cmd.index)) uiState.barterTraderIndices.delete(cmd.index);
      else uiState.barterTraderIndices.add(cmd.index);
      break;

    case 'executeBarter': {
      const offers = [...uiState.barterPlayerKeys].map((k) => {
        const [container, idx] = k.split(':');
        return { container, index: Number(idx) };
      });
      const asks = [...uiState.barterTraderIndices];
      const res = ENGINE.executeBarter(gameState, gameState.world.currentStop, offers, asks);
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.barterPlayerKeys.clear();
        uiState.barterTraderIndices.clear();
        mutated = true;
      }
      break;
    }

    case 'toggleCpTariff':
      if (uiState.cpTariffKeys.has(cmd.key)) uiState.cpTariffKeys.delete(cmd.key);
      else uiState.cpTariffKeys.add(cmd.key);
      break;

    case 'enterCheckpoint': {
      const refs = [...uiState.cpTariffKeys].map((k) => {
        const [container, idx] = k.split(':');
        return { container, index: Number(idx) };
      });
      const res = ENGINE.enterCheckpoint(gameState, cmd.method, refs);
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.cpTariffKeys.clear();
        mutated = true;
      }
      break;
    }

    case 'setCheckpointTab':
      gameState.world.checkpointTab = cmd.tab;
      mutated = true;
      break;

    case 'checkpointAction': {
      const res = ENGINE.checkpointAction(gameState, cmd.action, cmd);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'useItem': {
      const res = ENGINE.useItem(gameState, cmd.container, cmd.index, uiState.woundUid);
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.highlightTreat = null;
        uiState.woundUid = null;
        uiState.inspectedItem = null;
        mutated = true;
      }
      break;
    }

    case 'placeItem': {
      const res = ENGINE.placeItemAt(gameState, cmd.fromRef, cmd.index, cmd.toRef, cmd.x, cmd.y, cmd.w, cmd.h);
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.inspectedItem = null;
        mutated = true;
      }
      break;
    }

    case 'toggleFold': {
      const res = ENGINE.toggleFoldItem(gameState, cmd.container, cmd.index);
      if (!res.ok) setNotice(res.reason);
      else {
        if (res.folded) {
          const ref = `bag:${cmd.container}:${cmd.index}`;
          uiState.openBagRefs = uiState.openBagRefs.filter((r) => r !== ref);
        }
        mutated = true;
      }
      break;
    }

    case 'dropItem': {
      const res = ENGINE.dropItem(gameState, cmd.container, cmd.index);
      if (!res.ok) setNotice(res.reason);
      else {
        const ref = `bag:${cmd.container}:${cmd.index}`;
        uiState.openBagRefs = uiState.openBagRefs.filter((r) => r !== ref);
        uiState.inspectedItem = null;
        mutated = true;
      }
      break;
    }

    case 'openBag': {
      const ref = `bag:${cmd.container}:${cmd.index}`;
      if (!uiState.openBagRefs.includes(ref)) {
        uiState.openBagRefs.push(ref);
      }
      uiState.inspectedItem = null;
      break;
    }

    case 'closeBag':
      uiState.openBagRefs = uiState.openBagRefs.filter((r) => r !== cmd.ref);
      break;

    case 'closeLootBox':
      ENGINE.closeLootBox(gameState);
      uiState.inspectedItem = null;
      mutated = true;
      break;

    case 'inspectItem':
      uiState.inspectedItem = cmd.info || null;
      break;

    case 'moveItem': {
      const res = ENGINE.moveItem(gameState, cmd.from, cmd.index, cmd.to);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'equipItem': {
      const res = ENGINE.equipItem(gameState, cmd.container, cmd.index);
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.inspectedItem = null;
        mutated = true;
      }
      break;
    }

    case 'unequipSlot': {
      const res = ENGINE.unequipSlot(gameState, cmd.slot, cmd.targetRef || 'auto', cmd.x ?? null, cmd.y ?? null);
      if (!res.ok) setNotice(res.reason);
      else {
        uiState.inspectedItem = null;
        mutated = true;
      }
      break;
    }

    case 'rigAction': {
      if (cmd.action === 'refuel') {
        const idxGo = gameState.cargo.goBag.items.findIndex((i) => i.id === 'fuel_can');
        const idxTr = gameState.cargo.trunk.items.findIndex((i) => i.id === 'fuel_can');
        const res = idxGo >= 0
          ? ENGINE.useItem(gameState, 'goBag', idxGo)
          : idxTr >= 0
            ? ENGINE.useItem(gameState, 'trunk', idxTr)
            : { ok: false, reason: 'No fuel can.' };
        if (!res.ok) setNotice(res.reason);
        else mutated = true;
      } else if (cmd.action === 'repair') {
        let res;
        if (!gameState.vehicle.broken && (gameState.vehicle.hindrances?.length || 0) > 0) {
          res = ENGINE.repairHindrance(gameState);
        } else {
          const idxGo = gameState.cargo.goBag.items.findIndex((i) => i.id === 'scrap_parts');
          const idxTr = gameState.cargo.trunk.items.findIndex((i) => i.id === 'scrap_parts');
          res = idxGo >= 0
            ? ENGINE.useItem(gameState, 'goBag', idxGo)
            : idxTr >= 0
              ? ENGINE.useItem(gameState, 'trunk', idxTr)
              : { ok: false, reason: 'No scrap parts.' };
        }
        if (!res.ok) setNotice(res.reason);
        else mutated = true;
      } else if (cmd.action === 'pry') {
        const res = ENGINE.pryJammedTrunk(gameState);
        if (!res.ok) setNotice(res.reason);
        else mutated = true;
      }
      break;
    }

    case 'saveNow':
      persistAutosave();
      setNotice('Saved to server autosave.');
      break;

    case 'importJson': {
      const parsed = ENGINE.importSaveString(cmd.raw);
      if (!parsed) {
        setNotice('Invalid save JSON.');
      } else {
        gameState = parsed;
        uiState.activeModal = null;
        setNotice('Imported save state.');
        mutated = true;
      }
      break;
    }

    case 'openMenu':
      uiState.menuOpen = true;
      break;

    case 'closeMenu':
      uiState.menuOpen = false;
      break;

    case 'setMenuTab':
      uiState.menuTab = cmd.tab || 'play';
      break;

    case 'selectMenuBg':
      uiState.selectedBgId = cmd.backgroundId || 'delivery_rider';
      break;

    case 'setMenuEndless':
      uiState.menuEndless = Boolean(cmd.endless);
      break;

    case 'startNewRun':
      gameState = ENGINE.createInitialState(Date.now() & 0xffffff, cmd.backgroundId || 'delivery_rider', Boolean(cmd.endlessMode));
      hasSavedRun = true;
      uiState.menuOpen = false;
      uiState.activeModal = null;
      uiState.barterPlayerKeys.clear();
      uiState.barterTraderIndices.clear();
      uiState.shelterOfferKeys.clear();
      uiState.cpTariffKeys.clear();
      uiState.inspectedItem = null;
      uiState.openBagRefs = [];
      mutated = true;
      break;

    case 'resolveEncounter': {
      const res = ENGINE.resolveEncounterChoice(gameState, cmd.choiceId);
      if (!res.ok) setNotice(res.reason);
      else mutated = true;
      break;
    }

    case 'closeEncounter':
      ENGINE.closeEncounter(gameState);
      mutated = true;
      break;

    case 'enableEndlessMode':
      ENGINE.enableEndlessMode(gameState);
      mutated = true;
      break;

    case 'devTogglePanel':
      uiState.devOpen = !uiState.devOpen;
      break;

    case 'devSetTab':
      uiState.devTab = cmd.tab || 'scene';
      break;

    case 'devSetPreviewHour':
      uiState.devPreviewHour = Number(cmd.hour ?? 12);
      break;

    case 'devSetPreviewVehicle':
      uiState.devPreviewVehicle = cmd.vehicleId || null;
      break;

    case 'devGoBack': {
      const prev = uiState.devHistory.pop();
      if (prev) {
        gameState = prev.state;
        uiState.devSpec = prev.spec ? { ...prev.spec } : null;
        uiState.activeModal = prev.activeModal || null;
        uiState.stopSubView = prev.stopSubView || 'shelter';
        uiState.menuOpen = false;
      }
      break;
    }

    case 'devApplyScene': {
      uiState.devHistory.push({
        state: JSON.parse(JSON.stringify(gameState)),
        spec: uiState.devSpec ? { ...uiState.devSpec } : null,
        activeModal: uiState.activeModal,
        stopSubView: uiState.stopSubView,
      });
      if (uiState.devHistory.length > 10) uiState.devHistory.shift();
      const built = ENGINE.buildDevScene(cmd.spec || {});
      gameState = built.state;
      uiState.devSpec = { ...(cmd.spec || {}) };
      uiState.devPreviewVehicle = gameState.vehicle?.id || null;
      uiState.menuOpen = false;
      uiState.activeModal = built.uiOverrides.activeModal;
      if (cmd.closeDrawer) uiState.devOpen = false;
      uiState.barterPlayerKeys.clear();
      uiState.barterTraderIndices.clear();
      uiState.shelterOfferKeys.clear();
      uiState.cpTariffKeys.clear();
      uiState.stopSubView = gameState.world.currentStop?.order === 'wild' ? 'info' : 'shelter';
      break;
    }

    case 'resetRun':
      hasSavedRun = false;
      clearAutosaveAndReset();
      return;
  }

  renderAll();
  if (mutated) scheduleAutosave();
}

function renderAll() {
  if (gameState.evolved || gameState.campaignEnded) {
    unlockNgPlus();
    uiState.ngPlusUnlocked = true;
  }
  renderConsole(gameState, uiState, dispatch);
  renderHud(gameState);
  renderModals(gameState, uiState, dispatch);
  renderTitleMenu(gameState, uiState, hasSavedRun, dispatch);
  if (uiState.devMode && devPanelRenderer) {
    devPanelRenderer(gameState, uiState, dispatch);
  }
}

function bindGlobalControls() {
  document.getElementById('hud-vehicle-readout')?.addEventListener('click', () => dispatch({ type: 'openModal', modal: 'rig' }));
  document.getElementById('btn-top-menu')?.addEventListener('click', () => dispatch({ type: 'openMenu' }));
  document.getElementById('btn-top-save')?.addEventListener('click', () => dispatch({ type: 'openModal', modal: 'save' }));
  document.getElementById('btn-top-reset')?.addEventListener('click', () => dispatch({ type: 'resetRun' }));

  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT') return;

    if (e.key === 'Escape' && uiState.activeModal) {
      e.preventDefault();
      dispatch({ type: 'closeModal' });
      return;
    }
    if ((e.key === 'i' || e.key === 'I') && !gameState.gameOver && gameState.mode !== 'capture') {
      e.preventDefault();
      dispatch({ type: uiState.activeModal === 'gear' ? 'closeModal' : 'openModal', modal: 'gear' });
      return;
    }
    if (e.code === 'Space' && !uiState.activeModal && gameState.mode === 'cruise' && !gameState.gameOver) {
      e.preventDefault();
      dispatch({ type: 'driveForward', landmark: false });
    }
  });
}

async function readDevConfig() {
  const params = new URLSearchParams(window.location.search);
  let serverDev = false;
  let serverScene = {};
  try {
    const res = await fetch('/api/config', { cache: 'no-store' });
    if (res.ok) {
      const cfg = await res.json();
      serverDev = Boolean(cfg.dev);
      serverScene = cfg.scene && typeof cfg.scene === 'object' ? cfg.scene : {};
    }
  } catch {
    // Ignore config errors
  }
  const urlDev = params.get('dev') === '1';
  if (!serverDev && !urlDev) return { dev: false, scene: {} };
  const merged = { ...serverScene };
  for (const key of ['zone', 'mode', 'stop', 'vehicle', 'bg', 'surge', 'time', 'encounter', 'modal']) {
    const v = params.get(key);
    if (v) merged[key] = v;
  }
  if (params.get('hostile') === '1') merged.hostile = true;
  if (params.get('hindrances') !== null) merged.hindrances = Number(params.get('hindrances'));
  if (params.get('assetSheet') === '1') merged.assetSheet = true;
  if (params.get('openDrawer') === '1') merged.openDrawer = true;
  return { dev: true, scene: merged };
}

async function boot() {
  const devCfg = await readDevConfig();
  if (devCfg.dev) {
    uiState.devMode = true;
    const built = ENGINE.buildDevScene(devCfg.scene);
    gameState = built.state;
    uiState.devSpec = { ...devCfg.scene };
    uiState.menuOpen = false;
    uiState.activeModal = built.uiOverrides.activeModal;
    uiState.devTab = built.uiOverrides.devTab;
    uiState.devOpen = built.uiOverrides.devOpen;
    const mod = await import('./ui/dev_panel.js');
    devPanelRenderer = mod.renderDevPanel;
  } else {
    await loadAutosave();
  }
  bindTooltipPortal();
  bindGlobalControls();

  const canvas = document.getElementById('stage-canvas');
  if (canvas) {
    stageRenderer = new StageRenderer(canvas);
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stageRenderer.render(gameState, dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  renderAll();
}

boot();
