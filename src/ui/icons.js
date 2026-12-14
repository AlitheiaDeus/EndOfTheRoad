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

const OUTFIT_PALETTES = {
  outfit_courier: { coat: '#c9a633', trim: '#3e7f88', pants: '#465866', hat: 'helmet' },
  outfit_scavenger: { coat: '#6b7556', trim: '#3f4535', pants: '#4e5940', hat: 'none' },
  outfit_nomad: { coat: '#7e553b', trim: '#533928', pants: '#6d624c', hat: 'brim' },
  outfit_riot: { coat: '#29303b', trim: '#191d24', pants: '#232830', hat: 'riot' },
  outfit_specops: { coat: '#1e2120', trim: '#333b37', pants: '#171918', hat: 'visor' },
  outfit_arctic: { coat: '#566052', trim: '#a69d8b', pants: '#3b4238', hat: 'hood' },
};

function renderHeadgearSvg(hat, maskId) {
  let head = `
    <path d="M46 34c0-11 7-18 14-18s14 7 14 18c0 10-6 17-14 17s-14-7-14-17z" fill="#d7b69d" stroke="#090A08" stroke-width="2.2"/>
    <path d="M44 31c1-12 9-18 16-18s15 6 16 18c-3-6-9-9-16-9s-13 3-16 9z" fill="#463326" stroke="#090A08" stroke-width="2"/>
    <path d="M45 42c-3 6-2 10 2 13" fill="none" stroke="#463326" stroke-width="3" stroke-linecap="round"/>
    <circle cx="55" cy="34" r="1.5" fill="#090A08"/>
    <circle cx="65" cy="34" r="1.5" fill="#090A08"/>
    <path d="M56 43h8" stroke="#090A08" stroke-width="1.6"/>
  `;
  if (hat === 'helmet') {
    head += `<path d="M42 32c0-13 8-20 18-20s18 7 18 20l-4 4H46z" fill="#c9a633" stroke="#090A08" stroke-width="2.2"/><rect x="48" y="25" width="24" height="9" fill="#9fb8c4" stroke="#090A08" stroke-width="1.8"/>`;
  } else if (hat === 'brim') {
    head += `<path d="M36 26h48l-6-4H42z" fill="#8b7d65" stroke="#090A08" stroke-width="2"/><path d="M47 22l3-9h20l3 9z" fill="#8b7d65" stroke="#090A08" stroke-width="2"/>`;
  } else if (hat === 'riot') {
    head += `<path d="M43 30c0-11 8-18 17-18s17 7 17 18H43z" fill="#29303b" stroke="#090A08" stroke-width="2.2"/><rect x="49" y="21" width="22" height="6" fill="#4a5866" stroke="#090A08" stroke-width="1.5"/>`;
  } else if (hat === 'visor') {
    head += `<path d="M43 32c0-12 8-19 17-19s17 7 17 19l-2 12H45z" fill="#1e2120" stroke="#090A08" stroke-width="2.2"/><rect x="48" y="26" width="24" height="8" fill="#111210" stroke="#090A08" stroke-width="1.5"/><circle cx="67" cy="30" r="3" fill="#6E8F52" stroke="#090A08" stroke-width="1.2"/>`;
  } else if (hat === 'hood') {
    head += `<path d="M40 44c-2-18 6-30 20-30s22 12 20 30l-5 4H45z" fill="none" stroke="#a69d8b" stroke-width="5"/><path d="M40 44c-2-18 6-30 20-30s22 12 20 30" fill="none" stroke="#090A08" stroke-width="2.2"/><rect x="49" y="27" width="22" height="8" fill="#23282b" stroke="#090A08" stroke-width="1.5"/>`;
  }

  if (maskId === 'bandana_mask') {
    head += `<path d="M47 38l13 4 13-4-3 12-10 3-10-3z" fill="#7c3329" stroke="#090A08" stroke-width="1.8"/>`;
  } else if (maskId === 'respirator_mask') {
    head += `<path d="M48 37h24l-3 13H51z" fill="#2a2d28" stroke="#090A08" stroke-width="1.8"/><circle cx="53" cy="44" r="4" fill="#4f564b" stroke="#090A08" stroke-width="1.5"/><circle cx="67" cy="44" r="4" fill="#4f564b" stroke="#090A08" stroke-width="1.5"/>`;
  }
  return head;
}

function renderWeaponSvg(weaponId) {
  if (weaponId === 'fire_axe') {
    return `<line x1="92" y1="62" x2="78" y2="118" stroke="#855a36" stroke-width="4" stroke-linecap="round"/><path d="M84 56l14 4-4 14-12-6z" fill="#B83B2A" stroke="#090A08" stroke-width="1.8"/>`;
  }
  if (weaponId === 'sawed_shotgun') {
    return `<path d="M78 96l26-14 4 6-22 14-10 4z" fill="#3a3d38" stroke="#090A08" stroke-width="2"/>`;
  }
  if (weaponId === 'lug_wrench') {
    return `<path d="M84 108l16-32 6 3" fill="none" stroke="#7c8385" stroke-width="4" stroke-linecap="square"/>`;
  }
  if (weaponId === 'combat_knife') {
    return `<path d="M84 98l16-18 3 3-14 19z" fill="#9ea6a8" stroke="#090A08" stroke-width="1.5"/>`;
  }
  return '';
}

export function renderDossierPortraitSvg(equip = {}) {
  const pal = OUTFIT_PALETTES[equip.outfit] || OUTFIT_PALETTES.outfit_scavenger;
  return `
    <svg viewBox="0 0 120 154" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="154" fill="#dbd3c1"/>
      <path d="M6 6h108v142H6z" fill="none" stroke="#c2b8a3" stroke-width="1.5"/>
      <!-- Shoulders & Torso -->
      <path d="M24 154l8-66c2-14 12-20 28-20s26 6 28 20l8 66z" fill="${pal.coat}" stroke="#090A08" stroke-width="2.4"/>
      <path d="M44 68l16 18 16-18" fill="none" stroke="${pal.trim}" stroke-width="4"/>
      <line x1="60" y1="84" x2="60" y2="154" stroke="#090A08" stroke-width="2"/>
      <!-- Strap & Dogtags -->
      <path d="M42 68l32 58" stroke="#2f322a" stroke-width="5"/>
      <path d="M42 68l32 58" stroke="#090A08" stroke-width="1.5"/>
      <rect x="57" y="76" width="6" height="9" fill="#928E82" stroke="#090A08" stroke-width="1.2"/>
      ${renderHeadgearSvg(pal.hat, equip.mask)}
      ${renderWeaponSvg(equip.weapon || equip.sidearm || equip.melee)}
    </svg>`;
}

export function renderPaperDollSvg(equip = {}) {
  const pal = OUTFIT_PALETTES[equip.outfit] || OUTFIT_PALETTES.outfit_scavenger;
  return `
    <svg viewBox="0 0 140 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <rect width="140" height="210" fill="#dbd3c1"/>
      <line x1="70" y1="8" x2="70" y2="202" stroke="#c7bea9" stroke-width="1" stroke-dasharray="4 4"/>
      <!-- Legs -->
      <path d="M52 118l-4 72h14l6-48h4l6 48h14l-4-72z" fill="${pal.pants}" stroke="#090A08" stroke-width="2.2"/>
      <!-- Boots -->
      <path d="M46 186h18v12H44zM76 186h18l2 12H76z" fill="#232520" stroke="#090A08" stroke-width="2"/>
      <!-- Arms -->
      <path d="M46 66l-20 48 10 5 16-38zM94 66l20 48-10 5-16-38z" fill="#d7b69d" stroke="#090A08" stroke-width="2"/>
      <!-- Torso -->
      <path d="M44 64c4-6 14-8 26-8s22 2 26 8l-4 56H48z" fill="${pal.coat}" stroke="#090A08" stroke-width="2.4"/>
      <!-- Belt -->
      <rect x="47" y="112" width="46" height="8" fill="#252A21" stroke="#090A08" stroke-width="1.8"/>
      <rect x="65" y="112" width="10" height="8" fill="#D99B26" stroke="#090A08" stroke-width="1.4"/>
      <!-- Head shifted into 140px center -->
      <g transform="translate(10, 4)">
        ${renderHeadgearSvg(pal.hat, equip.mask)}
        ${renderWeaponSvg(equip.weapon || equip.sidearm || equip.melee)}
      </g>
      ${equip.tool === 'canvas_tarp' ? '<rect x="96" y="70" width="14" height="30" fill="#6E8F52" stroke="#090A08" stroke-width="1.6"/>' : ''}
    </svg>`;
}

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
      title: `Stamina · ${ch1Pct}/${effMax}`,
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
      title: `Acute Stress · ${ch2Val}/100 (${ch2Band.toUpperCase()})`,
      lines: [
        `Pain ${Math.round(ch2.pain)} · Temp ${Math.round(ch2.temperature)} · Shock ${Math.round(ch2.shock)}`,
        ch2Val >= 50 ? 'Spillover draining Stamina & Morale' : 'Below spillover threshold',
      ],
    },
    {
      key: 'ch3',
      icon: 'med',
      value: `${ch3Count}`,
      tone: ch3Count === 0 ? 'tone-ok' : ch3Untreated > 0 ? 'tone-crit' : 'tone-warn',
      title: `Bodily Toll · ${ch3Count} Active`,
      lines: ch3Count === 0
        ? ['No active wounds or illnesses']
        : state.channels.ch3.map((c) => `${c.name} (${c.treated ? 'Treated 3x' : `Needs ${c.requiredTreatment}`})`),
    },
    {
      key: 'ch4',
      icon: 'compass',
      value: `${ch4Val}`,
      tone: ch4Val >= 55 ? 'tone-ok' : ch4Val >= 30 ? 'tone-warn' : 'tone-crit',
      title: `Morale · ${ch4Val}/100`,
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
        hygVal < 30 ? 'Filth draining morale' : 'Acceptable road cleanliness',
        'Soap or stop wash restores hygiene',
      ],
    },
    {
      key: 'vehicle',
      icon: 'truck',
      value: state.vehicle.id === 'on_foot' ? 'FOOT' : (state.vehicle.hull > 0 ? 'OK' : 'BRKN'),
      tone: state.vehicle.id === 'on_foot' ? 'tone-warn' : (state.vehicle.hull > 0 ? 'tone-ok' : 'tone-crit'),
      title: `${vehDef.name} · ${state.vehicle.id === 'on_foot' ? 'On Foot' : (state.vehicle.hull > 0 ? 'Operational' : 'Broken')}`,
      lines: [
        vehDef.maxFuel > 0 ? `Fuel: ${state.vehicle.fuel}/${vehDef.maxFuel}` : 'Pedal powered (uses Stamina)',
        vehDef.shelter ? 'Enclosed Shelter: safe road sleep' : 'Exposed chassis: rough sleep risk',
      ],
    },
  ];
}
