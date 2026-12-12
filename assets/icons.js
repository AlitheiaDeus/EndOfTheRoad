export const TIER_COLORS = {
  clear: "#5fa87b",
  strained: "#d9a441",
  critical: "#d96b38",
  breaking: "#c94040"
};

export function renderCh1Icon(color, tier, metrics = {}) {
  const ratio = Math.max(0, Math.min(1, Number(metrics.ratio ?? 1)));
  const fillH = Math.max(2, Math.round(14 * ratio));
  const crack = tier === "critical" || tier === "breaking"
    ? `<path d="M9 12 L13 15 L10 18" stroke="#121417" stroke-width="1.5" fill="none"/>`
    : "";
  return `<svg viewBox="0 0 24 24">
    <rect x="6" y="4" width="12" height="16" rx="2" fill="none" stroke="${color}" stroke-width="1.8"/>
    <rect x="8" y="${18 - fillH}" width="8" height="${fillH}" fill="${color}" opacity="0.85"/>
    <path d="M12 2 L10 7 H14 L12 12" stroke="#ece7dc" stroke-width="1.4" fill="none"/>
    ${crack}
  </svg>`;
}

export function renderCh2Icon(color, tier, metrics = {}) {
  const value = Math.max(0, Math.min(100, Number(metrics.value ?? 0)));
  const angle = -70 + (value / 100) * 140;
  const pulse = tier === "breaking"
    ? `<circle cx="12" cy="14" r="9" stroke="${color}" stroke-width="1.2" opacity="0.5" fill="none"/>`
    : "";
  return `<svg viewBox="0 0 24 24">
    ${pulse}
    <path d="M4 15 A8 8 0 0 1 20 15" fill="none" stroke="${color}" stroke-width="2"/>
    <line x1="12" y1="15" x2="12" y2="8" stroke="#ece7dc" stroke-width="2" transform="rotate(${angle} 12 15)"/>
    <circle cx="12" cy="15" r="2" fill="${color}"/>
  </svg>`;
}

export function renderCh3Icon(color, _tier, metrics = {}) {
  const count = Number(metrics.count ?? 0);
  const mark = count === 0
    ? `<path d="M8 12 L11 15 L16 9" stroke="${color}" stroke-width="2" fill="none"/>`
    : `<path d="M9 9 L15 15 M15 9 L9 15" stroke="${color}" stroke-width="2.2"/>`;
  return `<svg viewBox="0 0 24 24">
    <polygon points="12,3 20,8 20,16 12,21 4,16 4,8" fill="none" stroke="${color}" stroke-width="1.8"/>
    ${mark}
  </svg>`;
}

export function renderCh4Icon(color, tier) {
  const crack = tier === "breaking" || tier === "critical"
    ? `<path d="M12 4 L10 11 L14 14 L11 20" stroke="#121417" stroke-width="1.6" fill="none"/>`
    : "";
  return `<svg viewBox="0 0 24 24">
    <path d="M12 3 C17 6 19 11 16 18 C14 20 10 20 8 18 C5 11 7 6 12 3 Z" fill="${color}" opacity="0.25" stroke="${color}" stroke-width="1.8"/>
    <circle cx="12" cy="11" r="2.3" fill="${color}"/>
    ${crack}
  </svg>`;
}

export function renderHygieneIcon(color, _tier, metrics = {}) {
  const hygiene = Math.max(0, Math.min(100, Number(metrics.hygiene ?? 100)));
  const opacity = ((hygiene / 100) * 0.75 + 0.15).toFixed(2);
  return `<svg viewBox="0 0 24 24">
    <path d="M12 3 C12 3 18 10 18 14.5 A6 6 0 0 1 6 14.5 C6 10 12 3 12 3 Z" fill="${color}" opacity="${opacity}" stroke="${color}" stroke-width="1.8"/>
  </svg>`;
}

export function renderVehicleIcon(color, tier) {
  const smoke = tier === "breaking" || tier === "critical"
    ? `<circle cx="18" cy="6" r="2" fill="${color}" opacity="0.7"/>`
    : "";
  return `<svg viewBox="0 0 24 24">
    <rect x="4" y="9" width="16" height="7" rx="2" fill="none" stroke="${color}" stroke-width="1.8"/>
    <circle cx="8" cy="17" r="2.2" fill="${color}"/>
    <circle cx="16" cy="17" r="2.2" fill="${color}"/>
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
