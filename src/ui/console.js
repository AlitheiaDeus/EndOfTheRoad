/**
 * Bottom 3-Column Command Console:
 * Left: Survivor Dossier | Center: Tactical Deck (Cruise / Stop / Barter / Raid / Checkpoint) | Right: Field Log
 */
import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { VEHICLES } from '../data/vehicles.js';
import { CHECKPOINT, ZONES } from '../data/zones.js';
import { getBarterValue, getTrunkCapacity, isItemFavored } from '../engine/cargo.js';
import { getProtectionStats } from '../engine/channels.js';
import { FALLBACK_SILHOUETTE_SVG, iconSvg } from './icons.js';

export function renderConsole(state, uiState, dispatch) {
  renderDossierCol(state, dispatch);
  renderTacticalCol(state, uiState, dispatch);
  renderLogCol(state);
}

function renderDossierCol(state, dispatch) {
  const el = document.getElementById('dossier-col');
  if (!el) return;

  const outfit = ITEMS[state.equip.outfit] || ITEMS.outfit_scavenger;
  const prot = getProtectionStats(state);
  const sprite = outfit.outfitSprite;

  // Use Apocalypse Girl.jpeg for default Scavenger Rig, or 3x2 grid crop from Outfits.jpeg when changed
  const useGridSprite = outfit.id !== 'outfit_scavenger' && sprite;
  const bgPosX = sprite ? `${sprite.col * 50}%` : '50%';
  const bgPosY = sprite ? `${sprite.row * 100}%` : '0%';

  const portraitHtml = useGridSprite
    ? `<div class="portrait-sprite" style="background-position: ${bgPosX} ${bgPosY};" title="${outfit.name}"></div>`
    : `<img src="./artstyle_references/Apocalypse%20Girl.jpeg" alt="${outfit.name}" onerror="this.parentElement.innerHTML = window.__FALLBACK_SILHOUETTE__;">`;

  const woundsHtml = state.channels.ch3.length === 0
    ? '<div class="muted-note">No active CH3 injuries.</div>'
    : state.channels.ch3.map((w) => `
        <button type="button" class="wound-tag ${w.treated ? 'is-treated' : ''}" data-action="click-wound" data-uid="${w.uid}" title="Click to treat in Gear">
          <span>${w.name}</span>
          <span>${w.treated ? 'TREATED' : w.requiredTreatment.toUpperCase()}</span>
        </button>
      `).join('');

  el.innerHTML = `
    <div class="col-header">
      <span>Survivor Dossier</span>
      <span>${state.credits} CR</span>
    </div>
    <div class="dossier-layout">
      <div class="dossier-top">
        <div class="portrait-card">${portraitHtml}</div>
        <div class="dossier-meta">
          <div class="outfit-tag">${outfit.tagLabel || outfit.name}</div>
          <div class="prot-grid">
            <div class="prot-cell">COLD <b>${Math.round(prot.coldProt * 100)}%</b></div>
            <div class="prot-cell">HEAT <b>${Math.round(prot.heatProt * 100)}%</b></div>
            <div class="prot-cell">SPORE <b>${Math.round(prot.sporeProt * 100)}%</b></div>
            <div class="prot-cell">ARMOR <b>${prot.armor}</b></div>
          </div>
          <div class="muted-note" style="font-family:var(--font-mono);font-size:0.68rem;">
            BAG ${state.cargo.goBag.length}/${CONFIG.GOBAG_SLOTS} · TRUNK ${state.cargo.trunk.length}/${getTrunkCapacity(state)}
          </div>
        </div>
      </div>

      <div class="wound-list">${woundsHtml}</div>

      <div class="dossier-actions">
        <button type="button" class="dossier-btn" data-action="open-gear">GEAR [I]</button>
        <button type="button" class="dossier-btn" data-action="open-rig">RIG</button>
      </div>
    </div>
  `;

  el.querySelector('[data-action="open-gear"]')?.addEventListener('click', () => dispatch({ type: 'openModal', modal: 'gear' }));
  el.querySelector('[data-action="open-rig"]')?.addEventListener('click', () => dispatch({ type: 'openModal', modal: 'rig' }));
  el.querySelectorAll('[data-action="click-wound"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = Number(btn.dataset.uid);
      const w = state.channels.ch3.find((c) => c.uid === uid);
      dispatch({ type: 'openModal', modal: 'gear', highlightTreat: w?.requiredTreatment || null, woundUid: uid });
    });
  });
}

function renderTacticalCol(state, uiState, dispatch) {
  const el = document.getElementById('tactical-col');
  if (!el) return;

  const banner = uiState.notice
    ? `<div class="inline-msg">${uiState.notice}</div>`
    : '';

  if (state.mode === 'cruise') {
    renderCruiseDeck(el, state, banner, dispatch);
  } else if (state.mode === 'stop') {
    renderStopDeck(el, state, uiState, banner, dispatch);
  } else if (state.mode === 'raid') {
    renderRaidDeck(el, state, banner, dispatch);
  } else if (state.mode === 'checkpoint') {
    renderCheckpointDeck(el, state, uiState, banner, dispatch);
  } else {
    el.innerHTML = `<div class="col-header"><span>Tactical Deck</span></div><div class="deck-scroll">${banner}<p class="muted-note">Resolve active encounter modal.</p></div>`;
  }
}

function renderCruiseDeck(el, state, banner, dispatch) {
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.rusty_trike;
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const clue = state.world.landmarkClue;

  const poisHtml = state.world.pois.map((poi, idx) => `
    <div class="poi-card ${poi.isLandmark ? 'is-landmark' : ''}">
      <div>
        <div class="poi-head">
          <span class="poi-title">${iconSvg(poi.icon)}${poi.title}</span>
          <span class="risk-tag risk-${poi.risk}">${poi.risk}</span>
        </div>
        <p class="poi-tell">${poi.tell}</p>
      </div>
      <button type="button" class="dossier-btn btn-sm" data-pull="${idx}">PULL OVER</button>
    </div>
  `).join('');

  const driveCost = veh.id === 'rusty_trike'
    ? `${CONFIG.MINS_PER_TRAVEL}m · -${veh.pedalCh1PerArea} CH1 · -${Math.round(veh.hullWearPerArea * zone.hullWearMult)} HULL`
    : `${CONFIG.MINS_PER_TRAVEL}m · -${veh.fuelPerArea} FUEL · -${Math.round(veh.hullWearPerArea * zone.hullWearMult)} HULL`;

  const canDrive = veh.id === 'rusty_trike' || (state.vehicle.fuel >= veh.fuelPerArea && state.vehicle.hull > 0);

  el.innerHTML = `
    <div class="col-header">
      <span>Road Radar · ${zone.name}</span>
      <span>${state.allies.length ? `${state.allies.length} ALLY` : 'SOLO'}</span>
    </div>
    <div class="deck-wrap">
      <div class="deck-scroll">
        ${banner}
        <div class="poi-grid">${poisHtml}</div>
        ${!canDrive ? `<div class="inline-msg">Rig cannot drive (check fuel or hull in RIG modal, or abandon to Rusty Trike).</div>` : ''}
      </div>
      <div class="deck-footer">
        ${clue ? `<button type="button" class="dossier-btn btn-primary" data-drive="landmark">HEAD TO LANDMARK (${clue.areasRemaining})</button>` : ''}
        <button type="button" class="dossier-btn btn-primary ignition-btn" data-drive="forward" ${canDrive ? '' : 'disabled'}>
          <span>DRIVE FORWARD [SPACE]</span>
          <span class="ignition-cost">${driveCost}</span>
        </button>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-pull]').forEach((btn) => {
    btn.addEventListener('click', () => dispatch({ type: 'pullOver', index: Number(btn.dataset.pull) }));
  });
  el.querySelector('[data-drive="forward"]')?.addEventListener('click', () => dispatch({ type: 'driveForward', landmark: false }));
  el.querySelector('[data-drive="landmark"]')?.addEventListener('click', () => dispatch({ type: 'driveForward', landmark: true }));
}

function renderStopDeck(el, state, uiState, banner, dispatch) {
  const stop = state.world.currentStop;
  if (!stop) return;

  const actions = stop.actions || [];
  const sub = uiState.stopSubView || (actions.includes('barter') ? 'barter' : 'info');

  let bodyHtml = `<p class="poi-tell">${stop.tell}</p>`;

  if (sub === 'barter' && actions.includes('barter')) {
    bodyHtml = renderBarterSubview(state, stop, uiState);
  } else if (sub === 'services' && actions.includes('services')) {
    bodyHtml = `
      <div class="subview-box">
        <div class="muted-note">Stop facilities and convoy recruits:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="dossier-btn btn-sm" data-svc="wash">LATRINE &amp; WASH (20m · -BLADDER / +HYGIENE)</button>
          <button type="button" class="dossier-btn btn-sm" data-svc="warmth">STOVE / SHADE (20m · -TEMP STRESS)</button>
          ${stop.hasAllyHire ? `<button type="button" class="dossier-btn btn-sm btn-primary" data-svc="hire_ally" ${stop.allyHired ? 'disabled' : ''}>${stop.allyHired ? 'OUTRIDER HIRED' : 'HIRE OUTRIDER (18 CR)'}</button>` : ''}
        </div>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="col-header">
      <span>${stop.title}</span>
      <span class="risk-tag risk-${stop.risk}">${stop.risk} RISK</span>
    </div>
    <div class="deck-wrap">
      <div class="deck-scroll">
        ${banner}
        <div class="stop-action-bar">
          ${actions.includes('barter') ? `<button type="button" class="dossier-btn btn-sm ${sub === 'barter' ? 'btn-primary' : ''}" data-sub="barter">BARTER</button>` : ''}
          ${actions.includes('scavenge') ? `<button type="button" class="dossier-btn btn-sm" data-stop-act="scavenge" ${stop.scavenged ? 'disabled' : ''}>${stop.scavenged ? 'SCAVENGED' : 'SCAVENGE (20m)'}</button>` : ''}
          ${actions.includes('services') ? `<button type="button" class="dossier-btn btn-sm ${sub === 'services' ? 'btn-primary' : ''}" data-sub="services">SERVICES</button>` : ''}
          ${actions.includes('rest') ? `<button type="button" class="dossier-btn btn-sm" data-stop-act="rest" ${stop.rested ? 'disabled' : ''}>${stop.rested ? 'RESTED' : 'REST (7h)'}</button>` : ''}
          ${actions.includes('raid') && stop.defenders?.length ? `<button type="button" class="dossier-btn btn-sm btn-danger" data-stop-act="raid" ${stop.raided ? 'disabled' : ''}>${stop.raided ? 'CLEARED' : 'RAID'}</button>` : ''}
        </div>
        ${bodyHtml}
      </div>
      <div class="deck-footer">
        <button type="button" class="dossier-btn" data-stop-act="leave">BACK TO ROAD</button>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-sub]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'setStopSubView', sub: b.dataset.sub }));
  });
  el.querySelector('[data-stop-act="scavenge"]')?.addEventListener('click', () => dispatch({ type: 'scavenge' }));
  el.querySelector('[data-stop-act="rest"]')?.addEventListener('click', () => dispatch({ type: 'restStop' }));
  el.querySelector('[data-stop-act="raid"]')?.addEventListener('click', () => dispatch({ type: 'startRaid' }));
  el.querySelector('[data-stop-act="leave"]')?.addEventListener('click', () => dispatch({ type: 'leaveStop' }));

  el.querySelectorAll('[data-svc]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'stopService', service: b.dataset.svc }));
  });

  // Barter click handlers
  el.querySelectorAll('[data-offer-key]').forEach((row) => {
    row.addEventListener('click', () => dispatch({ type: 'togglePlayerOffer', key: row.dataset.offerKey }));
  });
  el.querySelectorAll('[data-trader-idx]').forEach((row) => {
    row.addEventListener('click', () => dispatch({ type: 'toggleTraderOffer', index: Number(row.dataset.traderIdx) }));
  });
  el.querySelector('[data-action="execute-barter"]')?.addEventListener('click', () => dispatch({ type: 'executeBarter' }));
}

function renderBarterSubview(state, stop, uiState) {
  const zone = ZONES[state.world.zoneId];
  const playerItems = [
    ...state.cargo.goBag.map((id, index) => ({ container: 'goBag', index, id, key: `goBag:${index}` })),
    ...state.cargo.trunk.map((id, index) => ({ container: 'trunk', index, id, key: `trunk:${index}` })),
  ];

  let offerVal = 0;
  for (const key of uiState.barterPlayerKeys) {
    const found = playerItems.find((p) => p.key === key);
    if (found) offerVal += getBarterValue(state, found.id, 'player', stop);
  }

  let askVal = 0;
  for (const idx of uiState.barterTraderIndices) {
    const id = stop.traderStock[idx];
    if (id) askVal += getBarterValue(state, id, 'trader', stop);
  }

  const playerRows = playerItems.length === 0
    ? '<div class="muted-note">No items in pack or trunk.</div>'
    : playerItems.map((p) => {
      const item = ITEMS[p.id];
      const val = getBarterValue(state, p.id, 'player', stop);
      const fav = isItemFavored(state, p.id, stop);
      const sel = uiState.barterPlayerKeys.has(p.key);
      return `
        <div class="barter-row ${sel ? 'is-selected' : ''}" data-offer-key="${p.key}">
          <span>${item.name} <small class="muted-note">[${p.container === 'goBag' ? 'BAG' : 'TRK'}]</small></span>
          <span>${fav ? '<span class="fav-mark">FAV </span>' : ''}${val}</span>
        </div>
      `;
    }).join('');

  const traderRows = stop.traderStock.length === 0
    ? '<div class="muted-note">Trader stock depleted.</div>'
    : stop.traderStock.map((id, idx) => {
      const item = ITEMS[id];
      const val = getBarterValue(state, id, 'trader', stop);
      const fav = isItemFavored(state, id, stop);
      const sel = uiState.barterTraderIndices.has(idx);
      return `
        <div class="barter-row ${sel ? 'is-selected' : ''}" data-trader-idx="${idx}">
          <span>${item.name}</span>
          <span>${fav ? '<span class="fav-mark">FAV </span>' : ''}${val}</span>
        </div>
      `;
    }).join('');

  const balanced = askVal > 0 && offerVal >= askVal;
  const favoredTags = [...new Set([...(zone?.barterFavored || []), ...(stop.traderBias || [])])].join(', ').toUpperCase();

  return `
    <div class="subview-box">
      <div class="muted-note">Trader favors: <b>${favoredTags}</b> (${zone.barterMult}x zone premium).</div>
      <div class="barter-grid">
        <div class="barter-col">
          <div class="equip-slot-label">Your Offer (Bag + Trunk)</div>
          ${playerRows}
        </div>
        <div class="barter-col">
          <div class="equip-slot-label">Trader Stock</div>
          ${traderRows}
        </div>
      </div>
      <div class="barter-scale-bar">
        <span>OFFER: <b>${offerVal}</b> vs ASK: <b>${askVal}</b></span>
        <button type="button" class="dossier-btn btn-sm ${balanced ? 'btn-moss' : ''}" data-action="execute-barter" ${balanced ? '' : 'disabled'}>TRADE (20m)</button>
      </div>
    </div>
  `;
}

function renderRaidDeck(el, state, banner, dispatch) {
  const raid = state.raid;
  if (!raid) return;
  const activeEnemy = raid.enemies.find((e) => e.uid === raid.activeEnemyUid && e.hp > 0);
  const goBagUseItems = state.cargo.goBag
    .map((id, index) => ({ id, index, item: ITEMS[id] }))
    .filter((x) => x.id === 'flare_stick' || x.id === 'stim_ampoule' || x.id === 'painkillers' || x.item?.treats);

  const poolHtml = raid.enemies.map((e) => {
    const dead = e.hp <= 0;
    const isAct = e.uid === raid.activeEnemyUid;
    const pct = Math.round((e.hp / e.maxHp) * 100);
    return `
      <div class="fighter-card ${isAct ? 'is-active' : ''} ${dead ? 'is-dead' : ''}">
        <div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:700;">
          <span>${e.name}</span>
          <span>${e.hp}/${e.maxHp}</span>
        </div>
        <div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
        ${!dead && !activeEnemy ? `<button type="button" class="dossier-btn btn-sm btn-primary" data-pick-foe="${e.uid}">DUEL 1v1</button>` : ''}
      </div>
    `;
  }).join('');

  const pauseHtml = raid.autoPause
    ? `<div class="autopause-banner">AUTO-PAUSE: ${raid.autoPause.reason}. ${raid.autoPause.composed ? 'Composure holds — Flee or Surrender available.' : 'Morale shaken!'}</div>`
    : '';

  const combatButtons = activeEnemy
    ? `
      <button type="button" class="dossier-btn btn-sm btn-primary" data-raid-act="strike">STRIKE</button>
      <button type="button" class="dossier-btn btn-sm btn-primary" data-raid-act="heavy">HEAVY SWING</button>
      <button type="button" class="dossier-btn btn-sm" data-raid-act="brace">BRACE (+CH1)</button>
      ${goBagUseItems.map((g) => `<button type="button" class="dossier-btn btn-sm btn-moss" data-raid-item="${g.index}">${g.item.name.toUpperCase()}</button>`).join('')}
      <button type="button" class="dossier-btn btn-sm" data-raid-act="flee">FLEE</button>
      <button type="button" class="dossier-btn btn-sm btn-danger" data-raid-act="surrender">SURRENDER</button>
    `
    : `<div class="muted-note">Select 1 enemy from the pool above to start the next 1v1 duel.</div>`;

  el.innerHTML = `
    <div class="col-header">
      <span>1v1 Duel Arena · ${raid.stopTitle}</span>
      <span>ROUND ${raid.round}/${raid.totalRounds} · ALLIES ${raid.allies.length}</span>
    </div>
    <div class="deck-wrap">
      <div class="deck-scroll">
        ${banner}
        ${pauseHtml}
        <div class="raid-pool">${poolHtml}</div>
        <div class="subview-box" style="font-family:var(--font-mono);font-size:0.72rem;">
          ${raid.roundLog.slice(0, 4).map((l) => `<div>&gt; ${l}</div>`).join('')}
        </div>
      </div>
      <div class="deck-footer" style="flex-wrap:wrap;">
        ${combatButtons}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-pick-foe]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'selectDuelTarget', uid: Number(b.dataset.pickFoe) }));
  });
  el.querySelectorAll('[data-raid-act]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'raidTurn', action: b.dataset.raidAct }));
  });
  el.querySelectorAll('[data-raid-item]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'raidTurn', action: 'item', goBagIndex: Number(b.dataset.raidItem) }));
  });
}

function renderCheckpointDeck(el, state, uiState, banner, dispatch) {
  if (!state.world.checkpointCleared) {
    const hasPermit = state.cargo.goBag.includes('transit_permit') || state.cargo.trunk.includes('transit_permit');
    const unionRep = state.reputation.checkpoint_union || 0;
    const allCargo = [
      ...state.cargo.goBag.map((id, index) => ({ container: 'goBag', index, id, key: `goBag:${index}` })),
      ...state.cargo.trunk.map((id, index) => ({ container: 'trunk', index, id, key: `trunk:${index}` })),
    ];
    let selVal = 0;
    for (const k of uiState.cpTariffKeys) {
      const ref = allCargo.find((c) => c.key === k);
      if (ref) selVal += getBarterValue(state, ref.id, 'player', null);
    }

    el.innerHTML = `
      <div class="col-header"><span>Ironwall Gate · Entry Check</span><span>${state.credits} CR</span></div>
      <div class="deck-wrap">
        <div class="deck-scroll">
          ${banner}
          <p class="poi-tell">Gate Union guards inspect your papers. Clear one entry requirement to enter the settlement.</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="dossier-btn btn-sm btn-primary" data-cp-enter="credits">PAY TARIFF (${CHECKPOINT.tariffCredits} CR)</button>
            <button type="button" class="dossier-btn btn-sm btn-moss" data-cp-enter="permit" ${hasPermit ? '' : 'disabled'}>USE TRANSIT PERMIT</button>
            <button type="button" class="dossier-btn btn-sm" data-cp-enter="rep" ${unionRep >= CHECKPOINT.repPassThreshold ? '' : 'disabled'}>UNION REP (${unionRep}/${CHECKPOINT.repPassThreshold})</button>
          </div>
          <div class="subview-box">
            <div class="equip-slot-label">Or Pay Goods Tariff (${selVal} / ${CHECKPOINT.tariffBarterValue} Value)</div>
            <div class="barter-col">
              ${allCargo.map((c) => {
                const sel = uiState.cpTariffKeys.has(c.key);
                return `<div class="barter-row ${sel ? 'is-selected' : ''}" data-cp-cargo="${c.key}"><span>${ITEMS[c.id].name}</span><span>${getBarterValue(state, c.id, 'player', null)}</span></div>`;
              }).join('')}
            </div>
            <button type="button" class="dossier-btn btn-sm ${selVal >= CHECKPOINT.tariffBarterValue ? 'btn-moss' : ''}" data-cp-enter="barter" ${selVal >= CHECKPOINT.tariffBarterValue ? '' : 'disabled'}>PAY GOODS TARIFF</button>
          </div>
        </div>
      </div>
    `;
    el.querySelectorAll('[data-cp-cargo]').forEach((r) => {
      r.addEventListener('click', () => dispatch({ type: 'toggleCpTariff', key: r.dataset.cpCargo }));
    });
    el.querySelectorAll('[data-cp-enter]').forEach((b) => {
      b.addEventListener('click', () => dispatch({ type: 'enterCheckpoint', method: b.dataset.cpEnter }));
    });
    return;
  }

  const tab = state.world.checkpointTab || 'market';
  let tabHtml = '';
  if (tab === 'market') {
    const playerItems = [
      ...state.cargo.goBag.map((id, index) => ({ container: 'goBag', index, id })),
      ...state.cargo.trunk.map((id, index) => ({ container: 'trunk', index, id })),
    ];
    tabHtml = `
      <div class="barter-grid">
        <div class="barter-col">
          <div class="equip-slot-label">Settlement Market (Buy)</div>
          ${CHECKPOINT.marketStock.map((id) => {
            const it = ITEMS[id];
            const cost = it.baseValue + 4;
            return `<div class="barter-row" data-cp-buy="${id}"><span>${it.name}</span><span>${cost} CR</span></div>`;
          }).join('')}
        </div>
        <div class="barter-col">
          <div class="equip-slot-label">Sell Gear (Credits)</div>
          ${playerItems.map((p) => {
            const val = Math.max(2, Math.round(getBarterValue(state, p.id, 'player', null) * 0.9));
            return `<div class="barter-row" data-cp-sell="${p.container}:${p.index}"><span>${ITEMS[p.id].name}</span><span>+${val} CR</span></div>`;
          }).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'clinic') {
    tabHtml = `
      <div class="subview-box">
        <div class="muted-note">Union Field Clinic clears all CH3 injuries and eases pain (${CHECKPOINT.clinicCost} CR).</div>
        <button type="button" class="dossier-btn btn-moss" data-cp-act="clinic">FULL CLINIC TREATMENT (${CHECKPOINT.clinicCost} CR)</button>
      </div>
    `;
  } else if (tab === 'garage') {
    const veh = VEHICLES[state.vehicle.id];
    const tradeIn = Math.round(veh.costCredits * 0.45);
    tabHtml = `
      <div class="subview-box">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="dossier-btn btn-sm" data-cp-act="repair">REPAIR HULL TO 100%</button>
          <button type="button" class="dossier-btn btn-sm" data-cp-act="refuel">FILL FUEL TANK</button>
        </div>
        <div class="equip-slot-label">Chassis Upgrades (Trade-in applied: -${tradeIn} CR)</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${['delivery_moped', 'camper_van'].map((vid) => {
            const v = VEHICLES[vid];
            const net = Math.max(0, v.costCredits - tradeIn);
            const isCurrent = state.vehicle.id === vid;
            return `<button type="button" class="dossier-btn btn-sm btn-primary" data-cp-upgrade="${vid}" ${isCurrent ? 'disabled' : ''}>${isCurrent ? `OWNED: ${v.name}` : `UPGRADE TO ${v.name.toUpperCase()} (${net} CR)`}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'inn') {
    tabHtml = `
      <div class="subview-box">
        <div class="muted-note">Locked dry bunk with hot wash. Restores CH1 ceiling, morale, and hygiene (${CHECKPOINT.innCost} CR).</div>
        <button type="button" class="dossier-btn btn-primary" data-cp-act="inn">RENT BUNK &amp; SLEEP (${CHECKPOINT.innCost} CR)</button>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="col-header"><span>Ironwall Gate · Settlement</span><span>${state.credits} CR</span></div>
    <div class="deck-wrap">
      <div class="deck-scroll">
        ${banner}
        <div class="stop-action-bar">
          ${['market', 'clinic', 'garage', 'inn'].map((t) => `<button type="button" class="dossier-btn btn-sm ${tab === t ? 'btn-primary' : ''}" data-cp-tab="${t}">${t.toUpperCase()}</button>`).join('')}
        </div>
        ${tabHtml}
      </div>
      <div class="deck-footer">
        <button type="button" class="dossier-btn btn-primary" data-cp-act="depart_gate">DEPART GATE → NEXT ZONE</button>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-cp-tab]').forEach((b) => b.addEventListener('click', () => dispatch({ type: 'setCheckpointTab', tab: b.dataset.cpTab })));
  el.querySelectorAll('[data-cp-buy]').forEach((r) => r.addEventListener('click', () => dispatch({ type: 'checkpointAction', action: 'buy', itemId: r.dataset.cpBuy })));
  el.querySelectorAll('[data-cp-sell]').forEach((r) => {
    const [container, index] = r.dataset.cpSell.split(':');
    r.addEventListener('click', () => dispatch({ type: 'checkpointAction', action: 'sell', container, index: Number(index) }));
  });
  el.querySelectorAll('[data-cp-act]').forEach((b) => b.addEventListener('click', () => dispatch({ type: 'checkpointAction', action: b.dataset.cpAct })));
  el.querySelectorAll('[data-cp-upgrade]').forEach((b) => b.addEventListener('click', () => dispatch({ type: 'checkpointAction', action: 'upgrade_vehicle', vehicleId: b.dataset.cpUpgrade })));
}

function renderLogCol(state) {
  const el = document.getElementById('log-col');
  if (!el) return;

  el.innerHTML = `
    <div class="col-header">
      <span>Field Log</span>
      <span>${state.log.length} ENTRIES</span>
    </div>
    <div class="log-list">
      ${state.log.map((entry) => `
        <div class="log-entry cat-${entry.category}">
          <span class="log-time">${entry.hhmm}</span>
          <span>${entry.text}</span>
        </div>
      `).join('')}
    </div>
  `;
}

window.__FALLBACK_SILHOUETTE__ = FALLBACK_SILHOUETTE_SVG;
