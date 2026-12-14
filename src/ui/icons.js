/**
 * Crisp inline SVG stencil icons (24x24 viewBox, stroke="currentColor", stroke-width="1.75", sharp caps)
 * plus phased diegetic status gauges and inked silhouette portrait fallback.
 */
import { getCh2Band, getEffectiveCh1Max } from '../engine/channels.js';
import { VEHICLES } from '../data/vehicles.js';

const ICON_PATHS = {
  fire: '<path d="M12 2c2 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 3-6 0 2 1 3 2 3-1-2 0-5 0-7z"/>',
  truck: '<path d="M2 7h12v9H2zM14 10h4l4 3v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  shelter: '<path d="M3 11l9-7 9 7v9H3zM9 20v-6h6v6"/>',
  camp: '<path d="M12 4L3 20h18zM12 4v16M9 20l3-5 3 5"/>',
  leaf: '<path d="M19 4C11 4 5 10 5 18c0 1 0 2 1 2 8 0 14-6 14-14zM5 19l9-9"/>',
  med: '<path d="M4 6h16v14H4zM9 6V4h6v2M12 10v6M9 13h6"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2z"/>',
  booze: '<path d="M9 3h6v4l3 4v9H6v-9l3-4zM6 13h12"/>',
  fuel: '<path d="M5 4h9v16H5zM14 8h3l2 2v7a2 2 0 0 1-2 2h-1M8 9h3v4H8z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="10,10 16,8 14,14 8,16"/>',
  food: '<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM8 7v2M12 6v3M16 7v2"/>',
  water: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  hygiene: '<path d="M7 14l5-9 5 9a5 5 0 1 1-10 0zM9 15a3 3 0 0 0 3 3"/>',
  crate: '<path d="M3 5h18v14H3zM3 10h18M9 5v14"/>',
  bolt: '<polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/>',
  oil: '<path d="M4 15h11l4-5v7H4zM7 15v-4h5v4"/>',
  tarp: '<path d="M3 18l9-12 9 12H3zM12 6v12"/>',
  permit: '<path d="M4 5h16v14H4zM8 9h8M8 13h5M15 14l2 2 2-3"/>',
  axe: '<path d="M15 4l5 5-4 4-5-5zM13 10L4 19"/>',
  knife: '<path d="M19 4L9 14l-2 6 6-2L20 5zM7 16l2 2"/>',
  gun: '<path d="M3 10h14l2-2h2v4h-5l-2 5H9l1-5H3z"/>',
  outfit: '<path d="M8 4l4 2 4-2 5 4-3 4-1-1v9H7v-9l-1 1-3-4z"/>',
  mask: '<path d="M4 10c0-3 4-5 8-5s8 2 8 5v4c0 3-4 5-8 5s-8-2-8-5zM8 12h3M13 12h3"/>',
  shield: '<path d="M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6z"/>',
  skull: '<circle cx="12" cy="10" r="6"/><path d="M9 16v4h6v-4M9 10h2M13 10h2"/>',
};

export function iconSvg(name, cls = '') {
  const body = ICON_PATHS[name] || ICON_PATHS.crate;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" class="${cls}" aria-hidden="true">${body}</svg>`;
}

export const FALLBACK_SILHOUETTE_SVG = `
<svg viewBox="0 0 120 160" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <rect width="120" height="160" fill="#dbd3c1"/>
  <path d="M60 22c10 0 17 8 17 19s-7 19-17 19-17-8-17-19 7-19 17-19zm-28 52c8-8 19-10 28-10s20 2 28 10l8 38-14 4-4-24v56H42V92l-4 24-14-4 8-38z" fill="#252A21" stroke="#090A08" stroke-width="2.5"/>
</svg>`;

/**
 * Renders the 6 phased diegetic status icons with tone classes and concise numerical values.
 */
export function getStatusInstruments(state) {
  const ch1 = state.channels.ch1;
  const effMax = getEffectiveCh1Max(state);
  const ch1Pct = Math.round(ch1.current);
  const ch1Curve = ch1.current > 40 ? 'Spring' : 'Damped';

  const ch2 = state.channels.ch2;
  const ch2Val = Math.round(ch2.total);
  const ch2Band = getCh2Band(ch2Val);

  const ch3Count = state.channels.ch3.length;
  const ch3Untreated = state.channels.ch3.filter((c) => !c.treated).length;

  const ch4Val = Math.round(state.channels.ch4);
  const hygVal = Math.round(state.channels.hygiene);

  const vehDef = VEHICLES[state.vehicle.id] || VEHICLES.rusty_trike;
  const hullPct = Math.round((state.vehicle.hull / vehDef.maxHull) * 100);

  return [
    {
      key: 'ch1',
      icon: 'bolt',
      value: `${ch1Pct}`,
      tone: ch1Pct > 40 ? 'tone-ok' : ch1Pct > 20 ? 'tone-warn' : 'tone-crit',
      title: `CH1 Exertion · ${ch1Pct}/${effMax}`,
      lines: [
        `Curve: ${ch1Curve} (${ch1Pct > 40 ? '+5.0' : '+1.5'} / 10m)`,
        `Ceiling: ${Math.round(ch1.currentMax)} / ${ch1.baseMax}`,
        ch1.stimMinutes > 0 ? `Stim buffer: ${ch1.stimMinutes}m` : 'Rest restores ceiling',
      ],
    },
    {
      key: 'ch2',
      icon: 'fire',
      value: `${ch2Val}`,
      tone: ch2Band === 'calm' ? 'tone-ok' : ch2Band === 'mild' ? 'tone-cold' : ch2Band === 'moderate' ? 'tone-warn' : 'tone-crit',
      title: `CH2 Acute Stress · ${ch2Val}/100 (${ch2Band.toUpperCase()})`,
      lines: [
        `Pain ${Math.round(ch2.pain)} · Temp ${Math.round(ch2.temperature)}`,
        `Bladder ${Math.round(ch2.bladder)} · Shock ${Math.round(ch2.shock)}`,
        ch2Val >= 50 ? 'Spillover draining CH1 & CH4' : 'Below spillover threshold',
      ],
    },
    {
      key: 'ch3',
      icon: 'med',
      value: `${ch3Count}`,
      tone: ch3Count === 0 ? 'tone-ok' : ch3Untreated > 0 ? 'tone-crit' : 'tone-warn',
      title: `CH3 Bodily Toll · ${ch3Count} Active`,
      lines: ch3Count === 0
        ? ['No active wounds or illnesses']
        : state.channels.ch3.map((c) => `${c.name} (${c.treated ? 'Treated 3x' : `Needs ${c.requiredTreatment}`})`),
    },
    {
      key: 'ch4',
      icon: 'compass',
      value: `${ch4Val}`,
      tone: ch4Val >= 55 ? 'tone-ok' : ch4Val >= 30 ? 'tone-warn' : 'tone-crit',
      title: `CH4 Morale · ${ch4Val}/100`,
      lines: [
        ch4Val >= 30 ? 'Composure holds during combat alerts' : 'Shaken: combat auto-pause rattled',
        `Barter leverage: ${(0.88 + (ch4Val / 100) * 0.24).toFixed(2)}x`,
      ],
    },
    {
      key: 'hygiene',
      icon: 'hygiene',
      value: `${hygVal}`,
      tone: hygVal >= 55 ? 'tone-ok' : hygVal >= 30 ? 'tone-warn' : 'tone-crit',
      title: `Hygiene · ${hygVal}/100`,
      lines: [
        hygVal < 30 ? 'Filth draining CH4 morale' : 'Acceptable road cleanliness',
        'Soap or stop wash restores hygiene',
      ],
    },
    {
      key: 'vehicle',
      icon: 'truck',
      value: `${hullPct}%`,
      tone: hullPct >= 60 ? 'tone-ok' : hullPct >= 30 ? 'tone-warn' : 'tone-crit',
      title: `${vehDef.name} · Hull ${state.vehicle.hull}/${vehDef.maxHull}`,
      lines: [
        vehDef.maxFuel > 0 ? `Fuel: ${state.vehicle.fuel}/${vehDef.maxFuel}` : 'Pedal powered (uses CH1)',
        vehDef.shelter ? 'Enclosed Shelter: safe road sleep' : 'Exposed chassis: rough sleep risk',
      ],
    },
  ];
}
