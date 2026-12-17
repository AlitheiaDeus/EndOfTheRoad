/**
 * Top Telemetry Bar, Stage Caption, Phased Status Strip, and Tooltip Portal.
 */
import { formatClock } from '../engine/state.js';
import { getProtectionStats } from '../engine/channels.js';
import { VEHICLES } from '../data/vehicles.js';
import { ZONES } from '../data/zones.js';
import { getStatusInstruments, iconSvg } from './icons.js';

export function bindTooltipPortal() {
  const portal = document.getElementById('tooltip-portal');
  if (!portal) return;

  const hide = () => {
    portal.style.display = 'none';
  };

  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-tt-title]');
    if (!el) return;
    const title = el.dataset.ttTitle || '';
    const lines = (el.dataset.ttLines || '').split('|').filter(Boolean);
    portal.innerHTML = `<div class="tt-title">${title}</div>${lines.map((l) => `<div class="tt-line">${l}</div>`).join('')}`;
    portal.style.display = 'block';
    positionPortal(portal, el.getBoundingClientRect());
  });

  document.addEventListener('pointerout', (e) => {
    if (e.target.closest('[data-tt-title]')) hide();
  });
}

function positionPortal(portal, rect) {
  const pw = portal.offsetWidth || 220;
  const ph = portal.offsetHeight || 80;
  let left = rect.left;
  let top = rect.top - ph - 8;
  if (top < 8) top = rect.bottom + 8;
  if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
  if (left < 8) left = 8;
  portal.style.left = `${left}px`;
  portal.style.top = `${top}px`;
}

export function renderHud(state) {
  const zone = ZONES[state.world.zoneId] || ZONES.permafrost;
  const vehDef = VEHICLES[state.vehicle.id] || VEHICLES.sunburst_moped;
  const clock = formatClock(state.clock.totalMinutes);
  const prot = getProtectionStats(state);

  const zoneStrip = document.getElementById('hud-zone-strip');
  const zoneName = document.getElementById('hud-zone-name');
  if (zoneStrip) zoneStrip.style.background = zone.color;
  if (zoneName) zoneName.textContent = zone.name.toUpperCase();

  const areaEl = document.getElementById('hud-area');
  if (areaEl) {
    const a = String(Math.min(state.world.area, state.world.areasPerZone)).padStart(2, '0');
    const tot = String(state.world.areasPerZone).padStart(2, '0');
    areaEl.textContent = `AREA ${a} / ${tot}`;
  }

  const clockEl = document.getElementById('hud-clock');
  if (clockEl) clockEl.textContent = clock.label.toUpperCase();

  const lmEl = document.getElementById('hud-landmark-tracker');
  if (lmEl) {
    const surge = state.surge;
    const clue = state.world.landmarkClue;
    if (surge && surge.phase === 'warning') {
      lmEl.textContent = `${zone.surgeName.toUpperCase()} IN ${surge.minutesLeft}M · SEEK SHELTER`;
      lmEl.style.color = '#e06452';
    } else {
      lmEl.style.color = '';
      lmEl.textContent = clue
        ? `TARGET: ${clue.name.toUpperCase()} · ${clue.areasRemaining} AREA${clue.areasRemaining === 1 ? '' : 'S'} AHEAD`
        : `${zone.surgeName.toUpperCase()} ~${surge?.minutesLeft ?? 210}M`;
    }
  }

  const rigEl = document.getElementById('hud-vehicle-readout');
  if (rigEl) {
    if (state.vehicle.id === 'on_foot') {
      rigEl.textContent = 'ON FOOT';
    } else if (vehDef.maxFuel > 0) {
      const fuelPct = Math.round((state.vehicle.fuel / vehDef.maxFuel) * 100);
      rigEl.textContent = `FUEL ${fuelPct}%`;
    } else {
      rigEl.textContent = 'PEDAL';
    }
  }

  const maskEl = document.getElementById('hud-mask-indicator');
  if (maskEl) {
    maskEl.textContent = prot.concealment ? 'MASKED' : 'EXPOSED';
    maskEl.classList.toggle('is-masked', prot.concealment);
  }

  const modeLabel = document.getElementById('stage-mode-label');
  const weatherLabel = document.getElementById('stage-weather-label');
  if (modeLabel) {
    const modeTag = state.mode === 'cruise'
      ? `CRUISE · ${vehDef.name}`
      : state.mode === 'checkpoint'
        ? 'CHECKPOINT · IRONWALL GATE'
        : state.mode === 'raid'
          ? `RAID · ${state.raid?.stopTitle || ''}`
          : `STOP · ${state.world.currentStop?.title || ''}`;
    modeLabel.textContent = modeTag.toUpperCase();
  }
  if (weatherLabel) {
    weatherLabel.textContent = zone.weatherLabel.toUpperCase();
  }

  const strip = document.getElementById('status-strip');
  if (strip) {
    const instruments = getStatusInstruments(state);
    strip.innerHTML = instruments.map((inst) => `
      <div class="stat-instrument ${inst.tone}"
           data-tt-title="${escapeAttr(inst.title)}"
           data-tt-lines="${escapeAttr(inst.lines.join('|'))}">
        ${iconSvg(inst.icon)}
        <span class="stat-val">${inst.value}</span>
      </div>
    `).join('');
  }
}

function escapeAttr(str) {
  return String(str).replace(/"/g, '&quot;');
}
