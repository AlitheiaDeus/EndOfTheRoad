/**
 * Bottom 3-Column Command Console:
 * Left: Survivor Dossier | Center: Tactical Deck (Cruise / Stop / Barter / Raid / Checkpoint) | Right: Field Log
 */
import { CONFIG } from '../config.js';
import { BACKGROUNDS } from '../data/backgrounds.js';
import { FACTIONS } from '../data/factions.js';
import { ITEMS } from '../data/items.js';
import { OFFROAD_VEHICLES, ROUTES } from '../data/routes.js';
import { VEHICLE_ORDER, VEHICLES } from '../data/vehicles.js';
import { CHECKPOINT, ZONES } from '../data/zones.js';
import { getBarterValue, getTrunkCapacity, isItemFavored } from '../engine/cargo.js';
import { getProtectionStats } from '../engine/channels.js';
import { ENGINE } from '../engine/index.js';
import { iconSvg } from './icons.js';
import { renderGridContainer, renderInventoryOverlays } from './inventory_ui.js';

export function renderConsole(state, uiState, dispatch) {
  renderDossierCol(state, dispatch);
  renderTacticalCol(state, uiState, dispatch);
  renderLogCol(state, uiState, dispatch);
}

function renderDossierCol(state, dispatch) {
  const el = document.getElementById('dossier-col');
  if (!el) return;

  const bg = BACKGROUNDS[state.backgroundId] || BACKGROUNDS.delivery_rider;
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
  const skillsHtml = Object.entries(bg.skills || {}).map(([k, v]) => `
    <span class="skill-pill"><span>${k.slice(0, 4).toUpperCase()}</span><strong>${v}</strong></span>
  `).join('');

  const woundsHtml = state.channels.ch3.length === 0
    ? ''
    : state.channels.ch3.map((w) => `
        <button type="button" class="wound-tag ${w.treated ? 'is-treated' : ''}" data-action="click-wound" data-uid="${w.uid}" title="${w.treated ? 'Treated' : `Needs ${w.requiredTreatment}`}">
          <span>${w.name}</span>
          <span>${w.treated ? 'TREATED' : w.requiredTreatment.toUpperCase()}</span>
        </button>
      `).join('');

  el.innerHTML = `
    <div class="col-header">
      <span>${bg.name}</span>
      <span class="badge-tier ${bg.tier === 'evolved' ? 'is-evolved' : ''}">${bg.tier === 'evolved' ? 'EVOLVED' : 'STARTER'}</span>
    </div>
    <div class="dossier-layout">
      <div class="dossier-hero">
        <div class="portrait-full-wrap">
          <img class="bg-full-portrait" src="${bg.portrait}" alt="${bg.name}">
        </div>
        <div class="dossier-hero-info">
          <div class="loadout-card">
            <div class="loadout-line"><span>GEAR</span><strong>${bg.outfitName}</strong></div>
            <div class="loadout-line"><span>ARM</span><strong>${bg.weaponName} (${bg.weaponDamage} DMG)</strong></div>
            <div class="loadout-line"><span>RIG</span><strong>${veh.name}</strong></div>
          </div>
          <div class="skill-pills-row">${skillsHtml}</div>
          <p class="perk-line"><strong>${bg.perkName}:</strong> ${bg.perkDesc}</p>
        </div>
      </div>

      <div id="status-strip" aria-label="Survivor Telemetry"></div>

      <div class="dossier-cargo-btns">
        <button type="button" class="dossier-btn" data-action="open-gear">GO-BAG &amp; POCKETS</button>
        <button type="button" class="dossier-btn" data-action="open-rig">RIG &amp; TRUNK</button>
      </div>

      ${woundsHtml ? `<div class="wound-list">${woundsHtml}</div>` : ''}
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

  const banner = '';

  if (state.mode === 'cruise') {
    renderCruiseDeck(el, state, banner, dispatch);
  } else if (state.mode === 'encounter') {
    renderEncounterDeck(el, state, dispatch);
  } else if (state.mode === 'stop') {
    renderStopDeck(el, state, uiState, banner, dispatch);
  } else if (state.mode === 'raid') {
    renderRaidDeck(el, state, banner, dispatch);
  } else if (state.mode === 'checkpoint') {
    renderCheckpointDeck(el, state, uiState, banner, dispatch);
  } else if (state.mode === 'ending') {
    renderEndingDeck(el, state, dispatch);
  } else {
    el.innerHTML = `<div class="col-header"><span>Tactical Deck</span></div><div class="deck-scroll">${banner}<p class="muted-note">Resolve active encounter modal.</p></div>`;
  }
}

function renderEncounterDeck(el, state, dispatch) {
  const enc = state.world.activeEncounter;
  if (!enc) return;
  const bg = BACKGROUNDS[state.backgroundId] || BACKGROUNDS.delivery_rider;

  if (enc.resolution) {
    const res = enc.resolution;
    el.innerHTML = `
      <div class="col-header">
        <span>Story Encounter · ${enc.tag || 'EVENT'}</span>
        <span class="badge-tier ${res.passed ? 'is-evolved' : ''}">${res.passed ? 'SUCCESS' : 'COMPLICATION'}</span>
      </div>
      <div class="deck-scroll">
        <div class="encounter-card">
          <h3 class="encounter-title">${enc.title}</h3>
          ${res.checkNote ? `<div class="encounter-check-note">${res.checkNote}</div>` : ''}
          <p class="encounter-prose">${res.text}</p>
          ${res.evolvedTo ? `<div class="evolution-banner">BACKGROUND EVOLVED → <strong>${res.evolvedTo}</strong>! New portrait, skillset, and weapon unlocked.</div>` : ''}
          <div class="encounter-actions">
            <button type="button" class="dossier-btn btn-primary" data-action="close-encounter">BACK ON THE ROAD</button>
          </div>
        </div>
      </div>
    `;
    el.querySelector('[data-action="close-encounter"]')?.addEventListener('click', () => dispatch({ type: 'closeEncounter' }));
    return;
  }

  const choicesHtml = enc.choices.map((c) => {
    const hasReq = !c.requireItem || ENGINE.hasItemInCargo(state, c.requireItem);
    const skillBadge = c.skillCheck
      ? `<span class="choice-tag">[${c.skillCheck.skill.toUpperCase()} ${bg.skills?.[c.skillCheck.skill] || 1} vs DC ${c.skillCheck.dc}]</span>`
      : c.requireItem
        ? `<span class="choice-tag ${hasReq ? 'is-ready' : 'is-locked'}">[ITEM: ${ITEMS[c.requireItem]?.name || c.requireItem}]</span>`
        : '';
    return `
      <button type="button" class="encounter-choice-btn" data-enc-choice="${c.id}" ${hasReq ? '' : 'disabled'}>
        <div class="choice-top">
          <strong>${c.label}</strong>
          ${skillBadge}
        </div>
        <span class="choice-hint">${c.hint}</span>
      </button>
    `;
  }).join('');

  el.innerHTML = `
    <div class="col-header">
      <span>Story Encounter · ${enc.tag || 'EVENT'}</span>
    </div>
    <div class="deck-scroll">
      <div class="encounter-card">
        <h3 class="encounter-title">${enc.title}</h3>
        <p class="encounter-prose">${enc.lead}</p>
        <div class="encounter-choices">${choicesHtml}</div>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-enc-choice]').forEach((btn) => {
    btn.addEventListener('click', () => dispatch({ type: 'resolveEncounter', choiceId: btn.dataset.encChoice }));
  });
}

function renderEndingDeck(el, state, dispatch) {
  const end = state.ending;
  if (!end) return;
  el.innerHTML = `
    <div class="col-header">
      <span>Campaign Finale</span>
      <span class="badge-tier is-evolved">${end.rank}</span>
    </div>
    <div class="deck-scroll">
      <div class="encounter-card is-ending">
        <h3 class="encounter-title">${end.title}</h3>
        <p class="encounter-prose">${end.epilogue}</p>
        <div class="ending-stats">
          <span><strong>Background:</strong> ${end.backgroundName}</span>
          <span><strong>Rig:</strong> ${end.vehicleName}</span>
          <span><strong>Stories:</strong> ${end.encounters}</span>
          <span><strong>Raids Won:</strong> ${end.raidsWon}</span>
        </div>
        <div class="encounter-actions">
          <button type="button" class="dossier-btn btn-primary" data-action="endless">CONTINUE IN ENDLESS MODE</button>
          <button type="button" class="dossier-btn" data-action="open-menu">RETURN TO TITLE MENU</button>
        </div>
      </div>
    </div>
  `;
  el.querySelector('[data-action="endless"]')?.addEventListener('click', () => dispatch({ type: 'enableEndlessMode' }));
  el.querySelector('[data-action="open-menu"]')?.addEventListener('click', () => dispatch({ type: 'openMenu' }));
}

function renderCruiseDeck(el, state, banner, dispatch) {
  const veh = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const surge = state.surge || { phase: 'calm', minutesLeft: 210 };

  const poisHtml = state.world.pois.map((poi, idx) => {
    const exposure = poi.exposure || (poi.isDedicatedShelter ? 'protected' : 'exposed');
    const expClass = exposure === 'protected' ? 'is-protected' : exposure === 'covered' ? 'is-covered' : '';
    const spaceLabel = (poi.space || 'comfortable').toUpperCase();
    const garageTag = poi.hasGarage ? ' + GARAGE' : '';
    const factionName = poi.factionId ? (FACTIONS[poi.factionId]?.name || poi.factionId) : '';
    const badges = [
      `<span class="badge-tier ${expClass}">${exposure.toUpperCase()}</span>`,
      `<span class="badge-tier">${spaceLabel}${garageTag}</span>`,
      poi.hostile ? `<span class="badge-tier is-hostile">HOSTILE</span>` : '',
      poi.ephemeral ? `<span class="badge-tier is-ephemeral">${poi.survivesSurge ? 'ARMORED CAMP' : 'EPHEMERAL'}</span>` : '',
    ].filter(Boolean).join(' ');
    const metaLine = [
      poi.order ? poi.order.toUpperCase() : '',
      factionName,
    ].filter(Boolean).join(' · ');
    return `
      <div class="poi-card is-clickable ${poi.isLandmark ? 'is-landmark' : ''} ${poi.hostile ? 'is-surge-warn' : ''}" role="button" tabindex="0" data-pull="${idx}">
        <div>
          <div class="poi-head">
            <span class="poi-title">${iconSvg(poi.icon)}${poi.title}</span>
          </div>
          <div class="poi-meta-badges">${badges}</div>
          ${metaLine ? `<div class="muted-note" style="font-size:0.68rem;">${metaLine}</div>` : ''}
          <p class="poi-tell">${poi.tell}</p>
        </div>
        <span class="dossier-btn btn-sm" aria-hidden="true">${poi.hostile ? 'ENGAGE / RAID' : 'PULL OVER'}</span>
      </div>
    `;
  }).join('');

  const surgeCardHtml = `
    <div class="poi-card ${surge.phase === 'warning' ? 'is-surge-warn' : ''}">
      <div>
        <div class="poi-head">
          <span class="poi-title">${iconSvg('fire')}${zone.surgeName.toUpperCase()}</span>
          <span class="risk-tag ${surge.phase === 'warning' ? 'risk-high' : 'risk-low'}">${surge.phase === 'warning' ? `IN ${surge.minutesLeft}M` : `~${surge.minutesLeft}M`}</span>
        </div>
        <p class="poi-tell">${surge.phase === 'warning' ? 'SURGE APPROACHING! Reach a Dedicated Shelter or die outside.' : zone.surgeDesc}</p>
      </div>
      <span class="muted-note">No roadside camps — seek real walls.</span>
    </div>
  `;

  const areaLeft = state.world.areaSalvageLoot?.length || 0;
  const scavengeCardHtml = `
    <div class="poi-card is-clickable" role="button" tabindex="0" data-road-act="scavenge">
      <div>
        <div class="poi-head">
          <span class="poi-title">${iconSvg('wrench')}SCAVENGE SHOULDER</span>
          <span class="risk-tag">${areaLeft > 0 ? `${areaLeft} LEFT` : '35M'}</span>
        </div>
        <p class="poi-tell">Comb roadside wrecks and ditches for supplies or salvage.</p>
      </div>
      <span class="dossier-btn btn-sm" aria-hidden="true">${areaLeft > 0 ? `OPEN SALVAGE (${areaLeft} LEFT)` : 'SCAVENGE (35m)'}</span>
    </div>
  `;

  const rolledIds = state.world.rolledRoutes?.length ? state.world.rolledRoutes : ['main_highway', 'backroad_detour', 'city_streets'];
  const routesHtml = rolledIds.map((rid) => {
    const r = ROUTES[rid] || ROUTES.main_highway;
    const mins = Math.max(15, Math.round(CONFIG.MINS_PER_TRAVEL * (r.timeMult || 1)));
    const fuelNeed = veh.maxFuel > 0 ? Math.max(1, Math.round(veh.fuelPerArea * (r.fuelMult || 1))) : 0;
    const offroadOk = !r.requiresOffroad || OFFROAD_VEHICLES.has(veh.id);
    const hasFuel = veh.maxFuel <= 0 || state.vehicle.fuel >= fuelNeed;
    const ok = offroadOk && !state.vehicle.broken && hasFuel;
    const costLabel = veh.maxFuel <= 0 ? `${mins}m · -${veh.pedalCh1PerArea} STAM` : `${mins}m · -${fuelNeed} FUEL`;
    return `
      <div class="poi-card is-clickable ${ok ? '' : 'is-disabled'}" role="button" tabindex="${ok ? '0' : '-1'}" aria-disabled="${ok ? 'false' : 'true'}" ${ok ? `data-route-drive="${r.id}"` : ''}>
        <div>
          <div class="poi-head">
            <span class="poi-title">${iconSvg('road')}${r.name.toUpperCase()}</span>
            <span class="risk-tag">${costLabel}</span>
          </div>
          <p class="poi-tell">${r.desc}</p>
        </div>
        <span class="dossier-btn btn-sm ${ok ? 'btn-primary' : 'is-disabled'}" aria-hidden="true">
          ${!offroadOk ? 'NEEDS OFF-ROAD RIG' : !hasFuel ? 'LOW FUEL' : state.vehicle.broken ? 'RIG BROKEN' : `TAKE ${r.name.toUpperCase()}`}
        </span>
      </div>
    `;
  }).join('');

  el.innerHTML = `
    <div class="col-header">
      <span>Road Radar · ${zone.name}</span>
    </div>
    <div class="deck-wrap">
      <div class="deck-scroll">
        ${banner}
        <div class="poi-grid">
          <div class="poi-col">${poisHtml}</div>
          <div class="poi-col">${surgeCardHtml}${scavengeCardHtml}</div>
          <div class="poi-col">${routesHtml}</div>
        </div>
      </div>
    </div>
  `;

  const bindCardTrigger = (card, handler) => {
    card.addEventListener('click', handler);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    });
  };
  el.querySelectorAll('[data-pull]').forEach((card) => {
    bindCardTrigger(card, () => dispatch({ type: 'pullOver', index: Number(card.dataset.pull) }));
  });
  const scavengeCard = el.querySelector('[data-road-act="scavenge"]');
  if (scavengeCard) {
    bindCardTrigger(scavengeCard, () => dispatch({ type: 'scavengeRoad' }));
  }
  el.querySelectorAll('[data-route-drive]').forEach((card) => {
    bindCardTrigger(card, () => dispatch({ type: 'driveForward', routeId: card.dataset.routeDrive }));
  });
}

function renderStopDeck(el, state, uiState, banner, dispatch) {
  const stop = state.world.currentStop;
  if (!stop) return;

  const actions = stop.actions || [];
  const defaultSub = stop.isDedicatedShelter ? 'shelter' : (actions.includes('barter') ? 'barter' : 'info');
  const sub = uiState.stopSubView || defaultSub;

  let bodyHtml = `<p class="poi-tell">${stop.tell}</p>`;

  if (sub === 'shelter' && stop.isDedicatedShelter && state.shelter) {
    bodyHtml = renderShelterSubview(state, stop, uiState);
  } else if (sub === 'barter' && actions.includes('barter')) {
    bodyHtml = renderBarterSubview(state, stop, uiState);
  } else if (sub === 'services' && actions.includes('services')) {
    bodyHtml = `
      <div class="subview-box">
        <div class="muted-note">Stop facilities:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="dossier-btn btn-sm" data-svc="warmth">WARMTH &amp; REST (20m · -STRESS)</button>
        </div>
      </div>
    `;
  }

  const shelterBadge = (() => {
    const exposure = stop.exposure || (stop.isDedicatedShelter ? 'protected' : 'exposed');
    const expClass = exposure === 'protected' ? 'is-protected' : exposure === 'covered' ? 'is-covered' : '';
    const gTag = stop.hasGarage ? ' + GARAGE' : '';
    return `<span class="badge-tier ${expClass}">${exposure.toUpperCase()} · ${(stop.space || 'comfortable').toUpperCase()}${gTag}</span>`;
  })();

  el.innerHTML = `
    <div class="col-header">
      <span>${stop.title}</span>
      ${shelterBadge}
    </div>
    <div class="deck-wrap">
      <div class="deck-scroll">
        ${banner}
        <div class="stop-action-bar">
          ${stop.isDedicatedShelter ? `<button type="button" class="dossier-btn btn-sm ${sub === 'shelter' ? 'btn-primary' : ''}" data-sub="shelter">SHELTER &amp; TRAVELLERS</button>` : ''}
          ${actions.includes('barter') ? `<button type="button" class="dossier-btn btn-sm ${sub === 'barter' ? 'btn-primary' : ''}" data-sub="barter">BARTER</button>` : ''}
          ${actions.includes('scavenge') ? (() => {
            const left = stop.leftoverLoot?.length || 0;
            if (left > 0) return `<button type="button" class="dossier-btn btn-sm btn-primary" data-stop-act="scavenge">OPEN CACHE (${left} LEFT)</button>`;
            return `<button type="button" class="dossier-btn btn-sm" data-stop-act="scavenge" ${stop.scavenged ? 'disabled' : ''}>${stop.scavenged ? 'SCAVENGED' : 'SCAVENGE (20m)'}</button>`;
          })() : ''}
          ${actions.includes('services') ? `<button type="button" class="dossier-btn btn-sm ${sub === 'services' ? 'btn-primary' : ''}" data-sub="services">SERVICES</button>` : ''}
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
  el.querySelector('[data-stop-act="raid"]')?.addEventListener('click', () => dispatch({ type: 'startRaid' }));
  el.querySelector('[data-stop-act="leave"]')?.addEventListener('click', () => dispatch({ type: 'leaveStop' }));

  el.querySelectorAll('[data-shelter-offer]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'toggleShelterOffer', key: b.dataset.shelterOffer }));
  });
  el.querySelectorAll('[data-shelter-act]').forEach((b) => {
    b.addEventListener('click', () => dispatch({ type: 'shelterAction', action: b.dataset.shelterAct }));
  });
  el.querySelectorAll('[data-trv-buy]').forEach((b) => {
    b.addEventListener('click', () => dispatch({
      type: 'shelterAction',
      action: 'trade_traveller',
      travellerId: b.dataset.trvId,
      stockIndex: Number(b.dataset.trvBuy),
    }));
  });
  el.querySelectorAll('[data-trv-rig]').forEach((b) => {
    b.addEventListener('click', () => dispatch({
      type: 'shelterAction',
      action: 'buy_traveller_rig',
      travellerId: b.dataset.trvRig,
    }));
  });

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

function renderShelterSubview(state, stop, uiState) {
  const sh = state.shelter;
  const surge = state.surge || { phase: 'calm', minutesLeft: 210 };
  const offerKeys = uiState.shelterOfferKeys || new Set();
  const stayCost = stop.hasGarage ? 20 : 12;
  const tradeIn = ENGINE.getRigTradeInValue(state);
  const garageNote = stop.hasGarage
    ? (sh.garagePaid ? 'GARAGE BAY PAID (RIG SAFE)' : 'GARAGE AVAILABLE (UNPAID — RIG AT RISK IN SURGE)')
    : 'NO GARAGE HERE (RIG EXPOSED OUTSIDE IF SURGE HITS)';

  const playerItems = [
    ...(state.cargo.goBag.items || []).map((e, index) => ({ container: 'goBag', index, id: e.id, key: `goBag:${index}` })),
    ...(state.cargo.trunk.items || []).map((e, index) => ({ container: 'trunk', index, id: e.id, key: `trunk:${index}` })),
  ];
  let offerVal = 0;
  for (const key of offerKeys) {
    const found = playerItems.find((p) => p.key === key);
    if (found) offerVal += getBarterValue(state, found.id, 'player', stop);
  }

  const offerPillsHtml = playerItems.length === 0
    ? '<span class="muted-note">No cargo to offer.</span>'
    : playerItems.map((p) => {
        const val = getBarterValue(state, p.id, 'player', stop);
        const sel = offerKeys.has(p.key);
        return `
          <button type="button" class="dossier-btn btn-sm ${sel ? 'btn-primary' : ''}" data-shelter-offer="${p.key}">
            ${ITEMS[p.id]?.name || p.id} (${val})
          </button>
        `;
      }).join('');

  const travellersHtml = (sh.travellers || []).map((t) => {
    const stockBtns = (t.stock || []).map((itemId, idx) => {
      const price = getBarterValue(state, itemId, 'trader', stop);
      return `
        <button type="button" class="dossier-btn btn-sm" data-trv-id="${t.id}" data-trv-buy="${idx}" ${offerVal >= price ? '' : 'disabled'}>
          ${ITEMS[itemId]?.name || itemId} (${price} VAL)
        </button>
      `;
    }).join('');
    const rigVeh = t.offerVehicleId ? VEHICLES[t.offerVehicleId] : null;
    let rigBtn = '';
    if (rigVeh) {
      const rigPrice = ENGINE.getRigBarterPrice(rigVeh);
      const netCost = Math.max(0, rigPrice - tradeIn);
      const label = tradeIn > 0
        ? `TRADE IN + ${netCost} VAL FOR ${rigVeh.name.toUpperCase()}`
        : `BUY ${rigVeh.name.toUpperCase()} (${netCost} VAL)`;
      rigBtn = `<button type="button" class="dossier-btn btn-sm btn-primary" data-trv-rig="${t.id}" ${offerVal >= netCost ? '' : 'disabled'}>${label}</button>`;
    }
    return `
      <div class="traveller-card">
        <div class="traveller-head"><strong>${t.name}</strong><span>${t.role}</span></div>
        <div class="traveller-actions">${stockBtns}${rigBtn}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="subview-box shelter-hub">
      <div class="shelter-status-row">
        <span>CYCLE: <strong>${sh.cyclePhase.toUpperCase()}</strong></span>
        <span>STAY: <strong>${sh.stayPaid ? 'COVERED' : 'UNPAID'}</strong></span>
        <span>SURGE: <strong>${surge.phase === 'warning' ? `IN ${surge.minutesLeft}M` : `~${surge.minutesLeft}M`}</strong></span>
      </div>
      <div class="muted-note">${garageNote}</div>
      <div class="shelter-btn-row">
        <button type="button" class="dossier-btn btn-sm" data-shelter-act="pay_stay" ${!sh.stayPaid && offerVal >= stayCost ? '' : 'disabled'}>PAY BUNK${stop.hasGarage ? ' &amp; GARAGE' : ''} (${stayCost} VAL)</button>
        <button type="button" class="dossier-btn btn-sm btn-danger" data-shelter-act="defend_night" ${sh.defendedTonight ? 'disabled' : ''}>JOIN NIGHTLY RAID DEFENSE</button>
        <button type="button" class="dossier-btn btn-sm btn-primary" data-shelter-act="pass_cycle" ${sh.stayPaid ? '' : 'disabled'}>PASS CYCLE (WAIT OUT SURGE / ROTATE TRAVELLERS)</button>
        ${stop.order === 'militarized' && !stop.hostile ? `<button type="button" class="dossier-btn btn-sm btn-moss" data-shelter-act="outpost_job" ${stop.jobCompleted ? 'disabled' : ''}>${stop.jobCompleted ? 'JOB DONE' : 'TAKE OUTPOST JOB (-HOSTILITY)'}</button>` : ''}
        ${state.vehicle.id !== 'on_foot' && (state.vehicle.hindrances?.length || 0) > 0 ? `<button type="button" class="dossier-btn btn-sm" data-shelter-act="hire_mechanic" ${offerVal >= 15 ? '' : 'disabled'}>HIRE SETTLER HELP (15 VAL · FIX 1 HINDRANCE)</button>` : ''}
        ${state.vehicle.id !== 'on_foot' ? `<button type="button" class="dossier-btn btn-sm" data-shelter-act="strip_rig">STRIP RIG FOR PARTS</button>` : ''}
      </div>
      <div class="menu-box-label" style="margin-top:6px;">SELECT CARGO TO OFFER · OFFERED VALUE: <strong>${offerVal}</strong>${tradeIn > 0 ? ` (RIG TRADE-IN: +${tradeIn})` : ''}</div>
      <div class="traveller-actions">${offerPillsHtml}</div>
      <div class="menu-box-label" style="margin-top:6px;">TRAVELLERS AT SHELTER</div>
      <div class="travellers-list">${travellersHtml || '<div class="muted-note">No travellers this cycle.</div>'}</div>
    </div>
  `;
}

function renderBarterSubview(state, stop, uiState) {
  const zone = ZONES[state.world.zoneId];
  const playerItems = [
    ...(state.cargo.goBag.items || []).map((e, index) => ({ container: 'goBag', index, id: e.id, key: `goBag:${index}` })),
    ...(state.cargo.trunk.items || []).map((e, index) => ({ container: 'trunk', index, id: e.id, key: `trunk:${index}` })),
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
    const selectable = !dead && !activeEnemy;
    return `
      <div class="fighter-card ${isAct ? 'is-active' : ''} ${dead ? 'is-dead' : ''} ${selectable ? 'is-clickable' : ''}" ${selectable ? `role="button" tabindex="0" data-pick-foe="${e.uid}"` : ''}>
        <div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:700;">
          <span>${e.name}</span>
          <span>${e.hp}/${e.maxHp}</span>
        </div>
        <div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
        ${selectable ? `<span class="dossier-btn btn-sm btn-primary" aria-hidden="true">DUEL 1v1</span>` : ''}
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
      <button type="button" class="dossier-btn btn-sm" data-raid-act="brace">BRACE (+STAMINA)</button>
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

  el.querySelectorAll('[data-pick-foe]').forEach((card) => {
    const pick = () => dispatch({ type: 'selectDuelTarget', uid: Number(card.dataset.pickFoe) });
    card.addEventListener('click', pick);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick();
      }
    });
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
      <div class="col-header"><span>Ironwall Gate · Entry Check</span><span>REP ${unionRep}</span></div>
      <div class="deck-wrap">
        <div class="deck-scroll">
          ${banner}
          <p class="poi-tell">Gate Union guards inspect your papers. Clear one entry requirement to enter the settlement.</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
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
          <div class="equip-slot-label">Settlement Requisition</div>
          ${CHECKPOINT.marketStock.map((id) => {
            const it = ITEMS[id];
            return `<div class="barter-row" data-cp-buy="${id}"><span>${it.name}</span><span>TAKE</span></div>`;
          }).join('')}
        </div>
        <div class="barter-col">
          <div class="equip-slot-label">Donate Gear (+Union Rep)</div>
          ${playerItems.map((p) => {
            const val = Math.max(1, Math.round(getBarterValue(state, p.id, 'player', null) / 5));
            return `<div class="barter-row" data-cp-sell="${p.container}:${p.index}"><span>${ITEMS[p.id].name}</span><span>+${val} REP</span></div>`;
          }).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'clinic') {
    tabHtml = `
      <div class="subview-box">
        <div class="muted-note">Union Field Clinic clears all injuries and eases pain (1 cargo barter, or free at 10+ Union Rep).</div>
        <button type="button" class="dossier-btn btn-moss" data-cp-act="clinic">FULL CLINIC TREATMENT</button>
      </div>
    `;
  } else if (tab === 'garage') {
    const veh = VEHICLES[state.vehicle.id];
    const tradeIn = Math.round(veh.costCredits * 0.45);
    tabHtml = `
      <div class="subview-box">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="dossier-btn btn-sm" data-cp-act="repair">REPAIR RIG</button>
          <button type="button" class="dossier-btn btn-sm" data-cp-act="refuel">FILL FUEL TANK</button>
        </div>
        <div class="equip-slot-label">Chassis Upgrades</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${VEHICLE_ORDER.filter((vid) => vid !== state.vehicle.id).map((vid) => {
            const v = VEHICLES[vid];
            const isCurrent = state.vehicle.id === vid;
            return `<button type="button" class="dossier-btn btn-sm btn-primary" data-cp-upgrade="${vid}" ${isCurrent ? 'disabled' : ''}>${isCurrent ? `OWNED: ${v.name}` : `${v.name.toUpperCase()} (${v.trunkSlots}T${v.shelter ? ' · SHELTER' : ''})`}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'inn') {
    tabHtml = `
      <div class="subview-box">
        <div class="muted-note">Locked dry bunk with hot wash. Restores stamina ceiling, morale, and hygiene (1 cargo barter, or free at 10+ Union Rep).</div>
        <button type="button" class="dossier-btn btn-primary" data-cp-act="inn">RENT BUNK &amp; SLEEP</button>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="col-header"><span>Ironwall Gate · Settlement</span><span>REP ${unionRep}</span></div>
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

function renderLogCol(state, uiState, dispatch) {
  const el = document.getElementById('log-col');
  if (!el) return;

  const pocketCols = state.equip.tool ? 1 : 2;
  const pocketNote = state.equip.tool ? ' (1×1 · Hip Slot Active)' : ' (2×1)';

  el.innerHTML = `
    <div class="col-header">
      <span>Grid Pack</span>
    </div>
    <div class="deck-scroll" style="padding:8px;display:flex;flex-direction:column;gap:8px;">
      <div class="equip-slot-label">Pockets${pocketNote}</div>
      ${renderGridContainer('pockets', { cols: pocketCols, rows: 1, items: state.cargo.pockets?.items || [] })}
      ${state.cargo.goBag.cols > 0 ? `<div class="equip-slot-label">Go-Bag (${state.cargo.goBag.cols}×${state.cargo.goBag.rows})</div>${renderGridContainer('goBag', state.cargo.goBag)}` : '<div class="muted-note">No backpack equipped.</div>'}
      ${state.cargo.trunk.cols > 0 ? `<div class="equip-slot-label">Trunk (${state.cargo.trunk.cols}×${state.cargo.trunk.rows})</div>${renderGridContainer('trunk', state.cargo.trunk)}` : '<div class="muted-note">No trunk on foot.</div>'}
    </div>
  `;

  renderInventoryOverlays(state, uiState, dispatch);
}
