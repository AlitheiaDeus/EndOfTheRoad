/**
 * Interactive Title Screen & Menu Overlay (#title-menu-overlay).
 * Features: Continue Run, 3-Background Carousel (with Evolution & Starting Rig preview), Garage & Roster, Settings.
 */
import { BACKGROUNDS, STARTING_BACKGROUNDS } from '../data/backgrounds.js';
import { VEHICLE_ORDER, VEHICLES } from '../data/vehicles.js';
import { ZONES } from '../data/zones.js';

export function renderTitleMenu(state, uiState, hasSavedRun, dispatch) {
  let root = document.getElementById('title-menu-overlay');
  if (!uiState.menuOpen) {
    if (root) root.remove();
    return;
  }

  if (!root) {
    root = document.createElement('div');
    root.id = 'title-menu-overlay';
    document.body.appendChild(root);
  }

  const tab = uiState.menuTab || 'play';
  const selBgId = uiState.selectedBgId || 'delivery_rider';
  const bg = BACKGROUNDS[selBgId] || BACKGROUNDS.delivery_rider;
  const evoBg = bg.evolvesTo ? BACKGROUNDS[bg.evolvesTo] : null;
  const startVeh = VEHICLES[bg.startingVehicle] || VEHICLES.sunburst_moped;

  const savedBg = BACKGROUNDS[state.backgroundId] || BACKGROUNDS.delivery_rider;
  const savedVeh = VEHICLES[state.vehicle?.id] || VEHICLES.sunburst_moped;
  const savedZone = ZONES[state.world?.zoneId] || ZONES.permafrost;

  let bodyHtml = '';

  if (tab === 'play') {
    const selectableIds = uiState.ngPlusUnlocked
      ? [...STARTING_BACKGROUNDS, 'enforcer', 'operative', 'whiteout']
      : STARTING_BACKGROUNDS;
    const bgCardsHtml = selectableIds.map((id) => {
      const b = BACKGROUNDS[id];
      const v = VEHICLES[b.startingVehicle];
      const active = id === selBgId;
      return `
        <button type="button" class="menu-bg-tab ${active ? 'is-active' : ''}" data-select-bg="${id}">
          <img src="${b.portrait}" alt="${b.name}">
          <div>
            <strong>${b.name} ${b.tier === 'evolved' ? '<em class="badge-tier is-evolved">NG+</em>' : ''}</strong>
            <span>${v?.name || ''}</span>
          </div>
        </button>
      `;
    }).join('');

    const skillsHtml = Object.entries(bg.skills).map(([k, v]) => `
      <div class="menu-skill-bar">
        <span>${k.toUpperCase()}</span>
        <div class="skill-dots">${Array.from({ length: 5 }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</div>
        <strong>${v}</strong>
      </div>
    `).join('');

    bodyHtml = `
      <div class="menu-play-grid">
        <div class="menu-left-col">
          ${hasSavedRun ? `
            <div class="menu-continue-box">
              <div class="menu-box-label">ACTIVE ROAD RUN</div>
              <div class="continue-meta">
                <strong>${savedBg.name}</strong> · ${savedVeh.name}<br>
                <span>${savedZone.name} · Area ${state.world.area}/${state.world.areasPerZone}</span>
              </div>
              <button type="button" class="dossier-btn btn-primary btn-lg" data-menu-act="continue">CONTINUE RUN</button>
            </div>
          ` : ''}

          <div class="menu-box-label">CHOOSE STARTING BACKGROUND</div>
          <div class="menu-bg-list">${bgCardsHtml}</div>

          <label class="menu-toggle-row">
            <input type="checkbox" id="chk-endless-mode" ${uiState.menuEndless ? 'checked' : ''}>
            <span>Start in Endless Road Mode (skip 3-Zone Finale)</span>
          </label>

          <button type="button" class="dossier-btn btn-primary btn-lg" data-menu-act="start-new">HIT THE ROAD AS ${bg.name.toUpperCase()}</button>
        </div>

        <div class="menu-preview-col">
          <div class="preview-stage">
            <div class="preview-portrait-wrap">
              <img class="preview-char-img" src="${bg.portrait}" alt="${bg.name}">
            </div>
            <div class="preview-details">
              <div class="preview-header">
                <h2>${bg.name}</h2>
                <span class="badge-tier ${bg.tier === 'evolved' ? 'is-evolved' : ''}">${bg.tier === 'evolved' ? 'NG+ EVOLVED' : 'STARTER'}</span>
              </div>
              <p class="preview-summary">${bg.summary} <span class="muted-note">(Pre-collapse identity &amp; carried-over instincts.)</span></p>
              <div class="preview-loadout">
                <div><span>OUTFIT</span><strong>${bg.outfitName}</strong></div>
                <div><span>WEAPON</span><strong>${bg.weaponName} (${bg.weaponDamage} DMG)</strong></div>
                <div><span>PERK</span><strong>${bg.perkName}</strong> — ${bg.perkDesc}</div>
              </div>
              <div class="menu-skills-grid">${skillsHtml}</div>
              <div class="preview-vehicle-strip">
                <img src="${startVeh.pngAsset}" alt="${startVeh.name}">
                <div>
                  <strong>Starting Rig: ${startVeh.name}</strong>
                  <span>Fuel ${startVeh.maxFuel} · Trunk ${startVeh.trunkCols}×${startVeh.trunkRows}</span>
                </div>
              </div>
              ${evoBg ? `
                <div class="preview-evo-strip">
                  <img src="${evoBg.portrait}" alt="${evoBg.name}">
                  <div>
                    <strong>Evolves → ${evoBg.name}</strong>
                    <span>${bg.evolutionHint}</span>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'garage') {
    const vehCards = VEHICLE_ORDER.map((vid) => {
      const v = VEHICLES[vid];
      return `
        <div class="garage-card">
          <div class="garage-img-wrap"><img src="${v.pngAsset}" alt="${v.name}"></div>
          <div class="garage-info">
            <strong>${v.name}</strong>
            <span>Fuel ${v.maxFuel} · Trunk ${v.trunkCols}×${v.trunkRows}</span>
            <p>${v.desc}</p>
          </div>
        </div>
      `;
    }).join('');
    bodyHtml = `<div class="garage-grid">${vehCards}</div>`;
  } else if (tab === 'roster') {
    const charCards = Object.values(BACKGROUNDS).map((b) => `
      <div class="garage-card">
        <div class="garage-img-wrap is-char"><img src="${b.portrait}" alt="${b.name}"></div>
        <div class="garage-info">
          <strong>${b.name} <em class="badge-tier ${b.tier === 'evolved' ? 'is-evolved' : ''}">${b.tier.toUpperCase()}</em></strong>
          <span>${b.weaponName} (${b.weaponDamage} DMG) · ARM ${b.armor}</span>
          <p>${b.summary}</p>
        </div>
      </div>
    `).join('');
    bodyHtml = `<div class="garage-grid">${charCards}</div>`;
  } else {
    bodyHtml = `
      <div class="menu-settings-box">
        <h3>Run &amp; Save Data</h3>
        <p>Your road progress is automatically saved to <code>.save/autosave.json</code>.</p>
        <div class="menu-settings-actions">
          <button type="button" class="dossier-btn btn-danger" data-menu-act="wipe-save">CLEAR AUTOSAVE &amp; RESET</button>
        </div>
      </div>
    `;
  }

  root.innerHTML = `
    <div class="menu-backdrop-road"></div>
    <div class="menu-shell">
      <header class="menu-topbar">
        <div class="menu-brand">
          <span class="menu-kicker">ROAD STORY &amp; RIG SURVIVAL</span>
          <h1>END OF THE ROAD</h1>
        </div>
        <nav class="menu-nav">
          <button type="button" class="menu-nav-btn ${tab === 'play' ? 'is-active' : ''}" data-menu-tab="play">PLAY / NEW RUN</button>
          <button type="button" class="menu-nav-btn ${tab === 'garage' ? 'is-active' : ''}" data-menu-tab="garage">9-RIG GARAGE</button>
          <button type="button" class="menu-nav-btn ${tab === 'roster' ? 'is-active' : ''}" data-menu-tab="roster">6 SURVIVOR BUILDS</button>
          <button type="button" class="menu-nav-btn ${tab === 'settings' ? 'is-active' : ''}" data-menu-tab="settings">SETTINGS</button>
          ${hasSavedRun ? `<button type="button" class="menu-nav-btn" data-menu-act="continue">RESUME ×</button>` : ''}
        </nav>
      </header>
      <div class="menu-body">${bodyHtml}</div>
    </div>
  `;

  root.querySelectorAll('[data-menu-tab]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'setMenuTab', tab: b.dataset.menuTab }));
  });
  root.querySelectorAll('[data-select-bg]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'selectMenuBg', backgroundId: b.dataset.selectBg }));
  });
  root.querySelector('#chk-endless-mode')?.addEventListener('change', (e) => {
    dispatch({ type: 'setMenuEndless', endless: Boolean(e.target.checked) });
  });
  root.querySelectorAll('[data-menu-act="continue"]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'closeMenu' }));
  });
  root.querySelector('[data-menu-act="start-new"]')?.addEventListener('click', () => {
    dispatch({ type: 'startNewRun', backgroundId: selBgId, endlessMode: Boolean(uiState.menuEndless) });
  });
  root.querySelector('[data-menu-act="wipe-save"]')?.addEventListener('click', () => {
    dispatch({ type: 'resetRun' });
  });
}
