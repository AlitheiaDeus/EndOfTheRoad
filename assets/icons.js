// Intricate layered SVG icon sprites for status channels, all 28 items, factions, and currencies.
// Zero imports from src/ (strict asset layer isolation).

export const TIER_COLORS = {
  clear: "#3fa396",
  strained: "#c98b4b",
  critical: "#d96236",
  breaking: "#c4452d"
};

export function renderCh1Icon(color, tier, metrics = {}) {
  const ratio = Math.max(0, Math.min(1, Number(metrics.ratio ?? 1)));
  const fillH = Math.max(2, Math.round(13 * ratio));
  const crack = tier === "critical" || tier === "breaking"
    ? `<path d="M9 12 L13 15 L10 18" stroke="#120b0b" stroke-width="1.6" fill="none"/>`
    : "";
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="4" width="14" height="17" rx="2.5" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="1.8"/>
    <rect x="7.5" y="${19 - fillH}" width="9" height="${fillH}" rx="1" fill="${color}" fill-opacity="0.9"/>
    <path d="M12.5 2 L9.5 8.5 H13.5 L11 14" stroke="#fdf8f8" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${crack}
  </svg>`;
}

export function renderCh2Icon(color, tier, metrics = {}) {
  const value = Math.max(0, Math.min(100, Number(metrics.value ?? 0)));
  const angle = -70 + (value / 100) * 140;
  const pulse = tier === "breaking"
    ? `<circle cx="12" cy="14" r="9.5" stroke="${color}" stroke-width="1.3" opacity="0.55" fill="none" stroke-dasharray="3 2"/>`
    : "";
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    ${pulse}
    <path d="M3.5 16 A8.5 8.5 0 0 1 20.5 16" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M6 16 A6 6 0 0 1 18 16" fill="none" stroke="${color}" stroke-width="1" opacity="0.4"/>
    <line x1="12" y1="16" x2="12" y2="7.5" stroke="${color}" stroke-width="2.2" stroke-linecap="round" transform="rotate(${angle} 12 16)"/>
    <circle cx="12" cy="16" r="2.4" fill="${color}"/>
  </svg>`;
}

export function renderCh3Icon(color, _tier, metrics = {}) {
  const count = Number(metrics.count ?? 0);
  const mark = count === 0
    ? `<path d="M8 12.5 L11 15.5 L16.5 9" stroke="${color}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="M8.5 8.5 L15.5 15.5 M15.5 8.5 L8.5 15.5" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <polygon points="12,2.5 20.5,7.5 20.5,16.5 12,21.5 3.5,16.5 3.5,7.5" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="1.8"/>
    ${mark}
  </svg>`;
}

export function renderCh4Icon(color, tier) {
  const crack = tier === "breaking" || tier === "critical"
    ? `<path d="M12 4 L10 11 L14 14 L11 20" stroke="#120b0b" stroke-width="1.6" fill="none"/>`
    : "";
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3 C17.5 6 19.5 11.5 16 18.5 C14 20.5 10 20.5 8 18.5 C4.5 11.5 6.5 6 12 3 Z" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-width="1.8"/>
    <circle cx="12" cy="11.5" r="2.6" fill="${color}"/>
    ${crack}
  </svg>`;
}

export function renderHygieneIcon(color, _tier, metrics = {}) {
  const hygiene = Math.max(0, Math.min(100, Number(metrics.hygiene ?? 100)));
  const opacity = ((hygiene / 100) * 0.72 + 0.16).toFixed(2);
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3 C12 3 18.5 10 18.5 14.5 A6.5 6.5 0 0 1 5.5 14.5 C5.5 10 12 3 12 3 Z" fill="${color}" fill-opacity="${opacity}" stroke="${color}" stroke-width="1.8"/>
    <path d="M9.5 14 A3 3 0 0 0 12 17.5" fill="none" stroke="#fdf8f8" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>
  </svg>`;
}

export function renderVehicleIcon(color, tier) {
  const smoke = tier === "breaking" || tier === "critical"
    ? `<circle cx="18.5" cy="5.5" r="2" fill="${color}" opacity="0.8"/><circle cx="21" cy="3.5" r="1.2" fill="${color}" opacity="0.5"/>`
    : "";
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 15 L3 10 L6.5 7 L15 7 L19.5 10.5 L21 15 Z" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="7.5" cy="17.5" r="2.3" fill="${color}"/>
    <circle cx="16.5" cy="17.5" r="2.3" fill="${color}"/>
    ${smoke}
  </svg>`;
}

export function renderStatusIcon(id, color, tier, metrics = {}) {
  switch (id) {
    case "ch1": return renderCh1Icon(color, tier, metrics);
    case "ch2": return renderCh2Icon(color, tier, metrics);
    case "ch3": return renderCh3Icon(color, tier, metrics);
    case "ch4": return renderCh4Icon(color, tier, metrics);
    case "hyg": return renderHygieneIcon(color, tier, metrics);
    case "veh": return renderVehicleIcon(color, tier, metrics);
    default: return renderVehicleIcon(color, tier, metrics);
  }
}

export function renderUnitIcon(unitId, size = 13) {
  const map = {
    time: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7 V12 L15.5 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
    fuel: `<path d="M12 3 C12 3 18 10 18 14.5 A6 6 0 0 1 6 14.5 C6 10 12 3 12 3 Z" fill="currentColor" opacity="0.85"/>`,
    hull: `<path d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9L4 17l3 3 4.8-4.8a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.2-2.2 1.8-3.4z" fill="currentColor"/>`,
    stamina: `<path d="M13 2 L5 13 H12 L11 22 L19 11 H12 Z" fill="currentColor"/>`,
    poise: `<path d="M12 20 C12 20 4 14.5 4 9 A4.5 4.5 0 0 1 12 6.2 A4.5 4.5 0 0 1 20 9 C20 14.5 12 20 12 20 Z" fill="currentColor"/>`,
    attack: `<path d="M5 19 L17 5 L20 8 L8 20 Z" fill="currentColor"/><path d="M4 20 L8 16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>`,
    armor: `<path d="M12 3 L19 6 V12 C19 16.5 15.8 19.8 12 21 C8.2 19.8 5 16.5 5 12 V6 Z" fill="none" stroke="currentColor" stroke-width="2"/>`,
    barter: `<path d="M12 4 V20 M5 8 H19 M5 8 L3 14 H7 Z M19 8 L17 14 H21 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`,
    points: `<polygon points="12,3 14.8,9 21,9.6 16.2,13.8 17.6,20 12,16.8 6.4,20 7.8,13.8 3,9.6 9.2,9" fill="currentColor"/>`
  };
  const body = map[unitId] || map.time;
  return `<svg class="unit-svg" viewBox="0 0 24 24" width="${size}" height="${size}" style="display:inline-block; vertical-align:-2px; flex-shrink:0;" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

export function renderFactionIcon(factionId, size = 18) {
  let body = "";
  if (factionId === "checkpoint_union") {
    body = `<rect x="4" y="4" width="16" height="16" rx="2" fill="#3d6b8c" stroke="#1b232a" stroke-width="1.6"/><path d="M8 16 V8 H16 V16 M12 8 V16" stroke="#eef8fc" stroke-width="1.8" fill="none"/>`;
  } else if (factionId === "iron_marauders") {
    body = `<polygon points="12,2 21,12 12,22 3,12" fill="#c95126" stroke="#1b232a" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#ede6da"/>`;
  } else if (factionId === "ash_cult") {
    body = `<path d="M12 3 L18 18 H6 Z" fill="#4a1e24" stroke="#bfa87a" stroke-width="1.6"/><circle cx="12" cy="13" r="2.2" fill="#bfa87a"/>`;
  } else if (factionId === "alien_enclave") {
    body = `<polygon points="12,2 21,9 17,21 7,21 3,9" fill="#2d5d9f" stroke="#dce8f2" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="#dce8f2"/>`;
  } else if (factionId === "alien_directorate") {
    body = `<rect x="4" y="4" width="16" height="16" fill="#31383d" stroke="#d4942a" stroke-width="1.6"/><path d="M7 7 L17 17 M17 7 L7 17" stroke="#d4942a" stroke-width="2"/>`;
  } else {
    body = `<circle cx="12" cy="12" r="9" fill="#5a6338" stroke="#e6dcc5" stroke-width="1.6"/><path d="M7 12 H17 M12 7 V17" stroke="#e6dcc5" stroke-width="1.6"/>`;
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

export function renderItemIcon(itemId, size = 22) {
  const map = {
    water_bottle: `<rect x="8" y="6" width="8" height="15" rx="2.5" fill="#bfe3f2" stroke="#1f3a52" stroke-width="1.5"/><rect x="9.5" y="3" width="5" height="3" fill="#3d6b8c"/><rect x="8" y="12" width="8" height="4" fill="#7eb2cc"/>`,
    snack_bar: `<rect x="4" y="8" width="16" height="9" rx="2" fill="#c98b4b" stroke="#221c14" stroke-width="1.5"/><line x1="8" y1="8" x2="8" y2="17" stroke="#ede6da" stroke-width="1.5"/><line x1="16" y1="8" x2="16" y2="17" stroke="#ede6da" stroke-width="1.5"/>`,
    adhesive_bandages: `<rect x="4" y="9" width="16" height="6" rx="3" fill="#e6d7bd" stroke="#5c2c22" stroke-width="1.4"/><rect x="9.5" y="9.5" width="5" height="5" fill="#ede6da"/>`,
    pocket_lighter: `<rect x="7" y="9" width="10" height="12" rx="1.5" fill="#c95126" stroke="#121316" stroke-width="1.5"/><rect x="7" y="6" width="10" height="3.5" fill="#c8d6db" stroke="#121316" stroke-width="1.2"/><path d="M12 2 C13.5 3.8 13.5 5.2 12 6 C10.5 5.2 10.5 3.8 12 2 Z" fill="#fef08a"/>`,
    undelivered_parcel: `<rect x="4" y="6" width="16" height="13" rx="1.5" fill="#b8a378" stroke="#2b241d" stroke-width="1.5"/><line x1="12" y1="6" x2="12" y2="19" stroke="#57493a" stroke-width="2"/><line x1="4" y1="12" x2="20" y2="12" stroke="#57493a" stroke-width="1.5"/>`,
    duct_tape: `<circle cx="12" cy="12" r="8" fill="#8ea4ae" stroke="#1b232a" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#1b232a"/>`,
    rag: `<path d="M5 7 L15 5 L19 14 L9 19 Z" fill="#b5b2a8" stroke="#2b2b2b" stroke-width="1.5"/>`,
    wild_mushroom: `<rect x="10" y="12" width="4" height="8" rx="1" fill="#e5dfd5" stroke="#221c14" stroke-width="1.3"/><path d="M4 13 C4 6 20 6 20 13 Z" fill="#a3b856" stroke="#221c14" stroke-width="1.5"/><circle cx="9" cy="10" r="1.2" fill="#e5dfd5"/><circle cx="15" cy="10.5" r="1.2" fill="#e5dfd5"/>`,
    burn_gel: `<rect x="7" y="5" width="10" height="15" rx="2" fill="#3fa396" stroke="#101718" stroke-width="1.5"/><path d="M12 9 V15 M9 12 H15" stroke="#eef8fc" stroke-width="2" stroke-linecap="round"/>`,
    bandage: `<rect x="3" y="6" width="18" height="12" rx="3" fill="#ede6da" stroke="#36454f" stroke-width="1.6"/><path d="M12 9 V15 M9 12 H15" stroke="#af1600" stroke-width="2.2" stroke-linecap="round"/>`,
    splint: `<rect x="5" y="3" width="14" height="18" rx="2" fill="#c8d6db" stroke="#36454f" stroke-width="1.5"/><line x1="5" y1="8" x2="19" y2="8" stroke="#5d737e" stroke-width="2"/><line x1="5" y1="16" x2="19" y2="16" stroke="#5d737e" stroke-width="2"/>`,
    antiseptic: `<rect x="7" y="7" width="10" height="14" rx="2" fill="#8f563b" stroke="#221c14" stroke-width="1.5"/><rect x="9.5" y="3" width="5" height="4" fill="#d9dfe3" stroke="#221c14" stroke-width="1.3"/><rect x="9" y="11" width="6" height="6" fill="#ede6da"/>`,
    painkiller: `<rect x="4" y="5" width="16" height="14" rx="2" fill="#d9dfe3" stroke="#36454f" stroke-width="1.5"/><circle cx="9" cy="10" r="2" fill="#af1600"/><circle cx="15" cy="10" r="2" fill="#af1600"/><circle cx="9" cy="15" r="2" fill="#e6dcc5"/><circle cx="15" cy="15" r="2" fill="#e6dcc5"/>`,
    stim_ampoule: `<path d="M12 3 L15 9 V19 A3 3 0 0 1 9 19 V9 Z" fill="#a3b856" stroke="#1e191c" stroke-width="1.5"/><path d="M10 13 H14" stroke="#fdf8f8" stroke-width="1.6"/>`,
    canteen_full: `<rect x="6" y="7" width="12" height="13" rx="5" fill="#5b7876" stroke="#1a222b" stroke-width="1.6"/><rect x="10" y="3" width="4" height="4" fill="#c4b299" stroke="#1a222b" stroke-width="1.3"/>`,
    ration_pack: `<rect x="4" y="6" width="16" height="13" rx="2" fill="#8c7862" stroke="#2b241d" stroke-width="1.6"/><line x1="4" y1="11" x2="20" y2="11" stroke="#ede6da" stroke-width="1.5"/>`,
    hot_ration: `<rect x="5" y="9" width="14" height="12" rx="2" fill="#c95126" stroke="#2b241d" stroke-width="1.6"/><path d="M9 6 Q10 3 9 2 M12 6 Q13 3 12 2 M15 6 Q16 3 15 2" stroke="#ede6da" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
    jerrycan: `<path d="M6 6 H14 L18 10 V20 H6 Z" fill="#af1600" stroke="#120b0b" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 11 L15 17 M15 11 L9 17" stroke="#f2e1e2" stroke-width="1.4"/><rect x="8" y="3" width="5" height="3" fill="#31383d"/>`,
    spare_parts: `<rect x="4" y="7" width="16" height="13" rx="2" fill="#544943" stroke="#16171a" stroke-width="1.6"/><circle cx="12" cy="13.5" r="3.5" fill="none" stroke="#c97b42" stroke-width="2"/>`,
    dry_cloth: `<path d="M4 8 L14 4 L20 12 L10 19 Z" fill="#e6dcc5" stroke="#57493a" stroke-width="1.5"/><path d="M8 10 L14 8" stroke="#b8a378" stroke-width="1.4"/>`,
    hand_warmer: `<rect x="5" y="6" width="14" height="14" rx="4" fill="#c97b42" stroke="#291916" stroke-width="1.6"/><path d="M12 10 C14 12 14 15 12 16 C10 15 10 12 12 10 Z" fill="#fef08a"/>`,
    salt_pouch: `<path d="M8 6 H16 L19 18 A3 3 0 0 1 16 20 H8 A3 3 0 0 1 5 18 Z" fill="#e9eff1" stroke="#5d737e" stroke-width="1.5"/><line x1="8" y1="8" x2="16" y2="8" stroke="#8f563b" stroke-width="2"/>`,
    flare: `<rect x="9" y="8" width="6" height="13" rx="1.5" fill="#c95126" stroke="#120b0b" stroke-width="1.5"/><polygon points="12,1 14,6 19,5 15,8 9,8 5,5 10,6" fill="#fef08a"/>`,
    machete: `<path d="M5 19 L17 4 L20 7 L10 19 Z" fill="#c8d6db" stroke="#1b232a" stroke-width="1.5"/><path d="M4 20 L8 16" stroke="#544943" stroke-width="3.2" stroke-linecap="round"/>`,
    gun_oil: `<path d="M8 10 H16 L17 20 H7 Z" fill="#c29b40" stroke="#2b241d" stroke-width="1.5"/><path d="M12 10 L12 3 L15 2" stroke="#787d87" stroke-width="1.8" fill="none"/>`,
    tobacco_flask: `<rect x="6" y="7" width="12" height="14" rx="2" fill="#8f7744" stroke="#1d181a" stroke-width="1.6"/><rect x="10" y="3" width="4" height="4" fill="#bfa87a"/>`,
    ammo_box: `<rect x="4" y="7" width="16" height="13" rx="1.5" fill="#4b5748" stroke="#181b1e" stroke-width="1.6"/><rect x="8" y="10" width="2.2" height="7" fill="#d4942a"/><rect x="11.2" y="10" width="2.2" height="7" fill="#d4942a"/><rect x="14.4" y="10" width="2.2" height="7" fill="#d4942a"/>`,
    scrap_metal: `<polygon points="4,16 9,6 19,9 16,19" fill="#787d87" stroke="#181b1e" stroke-width="1.6"/><circle cx="11" cy="12" r="1.5" fill="#181b1e"/>`,
    tarp_tent: `<polygon points="12,4 21,19 3,19" fill="#5a6338" stroke="#221c14" stroke-width="1.6"/><polygon points="12,11 15,19 9,19" fill="#221c14"/>`,
    cloth_mask: `<path d="M4 9 Q12 6 20 9 L18 17 Q12 20 6 17 Z" fill="#4a1e24" stroke="#120b0b" stroke-width="1.5"/><path d="M8 12 H16 M9 15 H15" stroke="#bfa87a" stroke-width="1.2" stroke-dasharray="2 1.5"/>`,
    transit_permit: `<rect x="4" y="4" width="16" height="16" rx="1.5" fill="#ede4d3" stroke="#524d47" stroke-width="1.5"/><circle cx="14" cy="14" r="3" fill="#af1600"/><line x1="7" y1="8" x2="15" y2="8" stroke="#524d47" stroke-width="1.5"/>`,
    xenotech_relay: `<polygon points="12,2 20,8 17,20 7,20 4,8" fill="#2d5d9f" stroke="#dce8f2" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#9abed9"/>`,
    ritual_relic: `<circle cx="12" cy="14" r="6" fill="#bfa87a" stroke="#4a1e24" stroke-width="1.6"/><path d="M12 3 V8 M8 5 H16" stroke="#bfa87a" stroke-width="1.8"/>`,
    scrap_electronics: `<rect x="4" y="5" width="16" height="14" rx="1.5" fill="#2c5f47" stroke="#121316" stroke-width="1.5"/><path d="M7 9 H12 V15 H17" stroke="#d4942a" stroke-width="1.6" fill="none"/><circle cx="16" cy="9" r="1.5" fill="#d4942a"/>`,
    bio_sample: `<rect x="9" y="4" width="6" height="16" rx="3" fill="#bfe3f2" stroke="#1f3a52" stroke-width="1.5"/><rect x="10.5" y="10" width="3" height="8" rx="1.5" fill="#a3b856"/>`,
    battery_cell: `<rect x="6" y="5" width="12" height="16" rx="2" fill="#31383d" stroke="#d4942a" stroke-width="1.6"/><path d="M12.5 8 L10 13 H13.5 L11.5 18" stroke="#d4942a" stroke-width="1.6" fill="none"/>`,
    shield_plate: `<path d="M5 5 H19 V13 L12 20 L5 13 Z" fill="#5e6b73" stroke="#181b1e" stroke-width="1.6"/><path d="M12 6 V18" stroke="#d9dfe3" stroke-width="1.4"/>`,
    moped_helmet: `<path d="M5 14 A7 7 0 0 1 19 14 V17 H5 Z" fill="#31383d" stroke="#101718" stroke-width="1.5"/><rect x="11" y="10" width="8" height="4.5" rx="1.5" fill="#7eb2cc" stroke="#101718" stroke-width="1.2"/>`,
    rain_jacket: `<path d="M7 5 L12 7 L17 5 L20 10 L17 12 V20 H7 V12 L4 10 Z" fill="#3fa396" stroke="#101718" stroke-width="1.5"/>`,
    work_shirt: `<path d="M7 6 H17 L20 10 L17 12 V19 H7 V12 L4 10 Z" fill="#8f563b" stroke="#181410" stroke-width="1.5"/>`,
    canvas_trousers: `<path d="M7 5 H17 L18 20 H13 L12 12 L11 20 H6 Z" fill="#36454f" stroke="#101718" stroke-width="1.5"/>`,
    work_boots: `<path d="M6 6 H12 V15 L18 16 V19 H6 Z" fill="#544943" stroke="#101718" stroke-width="1.5"/>`,
    courier_satchel: `<rect x="4" y="8" width="16" height="12" rx="2" fill="#6b5c49" stroke="#181410" stroke-width="1.5"/><path d="M7 8 V6 A5 5 0 0 1 17 6 V8" fill="none" stroke="#c98b4b" stroke-width="1.5"/>`,
    thigh_pouch: `<rect x="7" y="6" width="10" height="13" rx="2" fill="#8c7862" stroke="#181410" stroke-width="1.5"/><line x1="7" y1="11" x2="17" y2="11" stroke="#c98b4b" stroke-width="1.5"/>`,
    registry_band: `<circle cx="12" cy="12" r="7" fill="none" stroke="#c98b4b" stroke-width="2.4"/><rect x="10" y="9" width="4" height="6" rx="1" fill="#3fa396"/>`
  };
  const body = map[itemId] || `<rect x="5" y="5" width="14" height="14" rx="3" fill="#8c7862" stroke="#1b232a" stroke-width="1.5"/>`;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
