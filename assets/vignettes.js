// Intricate animated SVG vignettes for all stop archetypes, 7 landmarks, and Skardgrind Gate.
// Embeds the player's parked rig and live layered player sprite right into the scene.
// Zero imports from src/ (strict asset layer isolation).

import { renderPlayerSprite, renderVehicleThumbSvg } from "./sprites.js";

export function buildVignetteSvg({
  vignetteType = "default_camp",
  skyTop = "#36454f",
  skyBot = "#c8d6db",
  roadColor = "#262420",
  accentColor = "#c97b42",
  chassisId = "delivery_moped",
  integrityRatio = 1,
  mounts = [],
  gear = {},
  injured = false,
  fatigued = false
}) {
  let art = "";
  switch (vignetteType) {
    case "checkpoint":
      art = `
        <rect x="60" y="34" width="440" height="114" fill="#31383d" stroke="#181b1e" stroke-width="2"/>
        <rect x="195" y="72" width="170" height="76" fill="#121316"/>
        <line x1="195" y1="88" x2="365" y2="88" stroke="#d4942a" stroke-width="5" stroke-dasharray="16 10"/>
        <rect x="85" y="18" width="52" height="32" fill="#434750" stroke="#181b1e" stroke-width="1.5"/>
        <rect x="423" y="18" width="52" height="32" fill="#434750" stroke="#181b1e" stroke-width="1.5"/>
        <circle cx="111" cy="34" r="5" fill="#d4942a" class="vig-pulse"/>
        <circle cx="449" cy="34" r="5" fill="#d4942a" class="vig-pulse"/>
        <rect x="200" y="44" width="160" height="22" rx="2" fill="#181b1e" stroke="#d4942a" stroke-width="1.2"/>
        <text x="280" y="59" text-anchor="middle" fill="#e6e7e8" font-size="11.5" font-weight="800" font-family="monospace" letter-spacing="1.5">SKARDGRIND GATE</text>
      `;
      break;
    case "geothermal":
      art = `
        <rect x="220" y="66" width="160" height="76" fill="#36454f" stroke="#1b232a" stroke-width="2"/>
        <polygon points="210,66 300,34 390,66" fill="#5d737e" stroke="#1b232a" stroke-width="2"/>
        <rect x="330" y="20" width="20" height="46" fill="#787d87"/>
        <circle cx="342" cy="14" r="14" fill="rgba(238,248,252,0.5)" class="vig-float"/>
        <circle cx="358" cy="8" r="10" fill="rgba(238,248,252,0.35)" class="vig-float"/>
        <rect x="252" y="92" width="38" height="26" fill="#c97b42" opacity="0.88"/>
      `;
      break;
    case "convoy":
      art = `
        <rect x="240" y="80" width="136" height="54" rx="4" fill="#4b5748" stroke="#181b1e" stroke-width="2"/>
        <rect x="376" y="94" width="46" height="40" rx="3" fill="#31383d" stroke="#181b1e" stroke-width="2"/>
        <rect x="392" y="100" width="20" height="14" fill="#9cb4bf"/>
        <rect x="244" y="104" width="128" height="6" fill="#d4942a"/>
        <circle cx="272" cy="136" r="14" fill="#121316" stroke="#8ea4ae" stroke-width="3"/>
        <circle cx="348" cy="136" r="14" fill="#121316" stroke="#8ea4ae" stroke-width="3"/>
        <circle cx="404" cy="136" r="13" fill="#121316" stroke="#8ea4ae" stroke-width="3"/>
      `;
      break;
    case "canopy":
    case "greenhouse":
      art = `
        <path d="M210 144 Q320 18 430 144 Z" fill="rgba(163,184,86,0.22)" stroke="#889456" stroke-width="3"/>
        <line x1="265" y1="74" x2="265" y2="144" stroke="#5a6338" stroke-width="2.5"/>
        <line x1="320" y1="54" x2="320" y2="144" stroke="#5a6338" stroke-width="2.5"/>
        <line x1="375" y1="74" x2="375" y2="144" stroke="#5a6338" stroke-width="2.5"/>
        <circle cx="290" cy="112" r="22" fill="#5a6338" opacity="0.8"/>
        <circle cx="350" cy="118" r="24" fill="#3d3322" opacity="0.8"/>
      `;
      break;
    case "saloon":
    case "garage":
    case "ranch":
    case "ruins_station":
      art = `
        <rect x="210" y="54" width="210" height="90" fill="#57493a" stroke="#2b241d" stroke-width="2"/>
        <rect x="200" y="42" width="230" height="15" fill="#8c7862" stroke="#2b241d" stroke-width="1.5"/>
        <rect x="234" y="80" width="38" height="32" fill="#ede6da" opacity="0.82"/>
        <rect x="352" y="80" width="38" height="32" fill="#ede6da" opacity="0.82"/>
        <rect x="292" y="86" width="40" height="58" fill="#2b241d"/>
        <circle cx="312" cy="70" r="6" fill="#c95126" class="vig-pulse"/>
      `;
      break;
    case "cult_compound":
    case "shrine":
    case "landmark_cathedral":
      art = `
        <rect x="235" y="42" width="44" height="102" fill="#524d47" stroke="#1d181a" stroke-width="2"/>
        <polygon points="231,42 257,12 283,42" fill="#4a1e24" stroke="#1d181a" stroke-width="1.8"/>
        <rect x="355" y="42" width="44" height="102" fill="#524d47" stroke="#1d181a" stroke-width="2"/>
        <polygon points="351,42 377,12 403,42" fill="#4a1e24" stroke="#1d181a" stroke-width="1.8"/>
        <rect x="279" y="72" width="76" height="72" fill="#2b2b2b"/>
        <path d="M300 144 V104 A17 17 0 0 1 334 104 V144 Z" fill="#1d181a" stroke="#bfa87a" stroke-width="2"/>
        <circle cx="317" cy="92" r="5" fill="#bfa87a" class="vig-pulse"/>
      `;
      break;
    case "landmark_ostrov":
    case "landmark_conservatory":
    case "landmark_hospital":
    case "landmark_monolith":
    case "landmark_spire":
    case "landmark_colosseum":
    case "obelisk":
    case "pylon":
    case "alien_skiff":
      art = `
        <polygon points="315,14 352,64 338,144 292,144 278,64" fill="#2d5d9f" stroke="#12192c" stroke-width="2"/>
        <polygon points="315,24 336,64 326,138 304,138 294,64" fill="#588ec9" opacity="0.65"/>
        <circle cx="315" cy="54" r="10" fill="#dce8f2" class="vig-pulse"/>
        <ellipse cx="315" cy="142" rx="85" ry="9" fill="rgba(154,190,217,0.28)"/>
      `;
      break;
    default:
      art = `
        <polygon points="230,144 290,74 350,144" fill="#5a6338" stroke="#221c14" stroke-width="2"/>
        <polygon points="290,74 350,144 378,144 316,74" fill="#3d3322"/>
        <circle cx="395" cy="136" r="10" fill="#c95126" class="vig-pulse"/>
        <circle cx="395" cy="131" r="6" fill="#fef08a" class="vig-float"/>
      `;
      break;
  }

  // Embed player's parked rig + standing layered player sprite on the left foreground!
  const rigInner = renderVehicleThumbSvg(chassisId, mounts, integrityRatio)
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  const playerInner = renderPlayerSprite({
    pose: "standing",
    equipment: gear?.slots ? gear : null,
    mask: Boolean(gear?.mask || gear?.slots?.lower_face === "cloth_mask"),
    weapon: gear?.weapon || null,
    armor: gear?.armor || null,
    shelter: gear?.shelter || null,
    injured,
    fatigued,
    facing: "right",
    size: 72
  })
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");

  return `<svg viewBox="0 0 560 185" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <style>
      .vig-pulse { animation: vigPulse 2.4s ease-in-out infinite; transform-origin: center; }
      .vig-float { animation: vigFloat 3.4s ease-in-out infinite; }
      .vig-breathe { animation: vigBreathe 2.8s ease-in-out infinite; }
      @keyframes vigPulse { 0%,100% { opacity: 0.72; } 50% { opacity: 1; } }
      @keyframes vigFloat { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
      @keyframes vigBreathe { 0%,100% { transform: translate(136px, 90px) scale(0.76); } 50% { transform: translate(136px, 88.5px) scale(0.76); } }
    </style>
    <defs>
      <linearGradient id="vigSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="100%" stop-color="${skyBot}"/>
      </linearGradient>
    </defs>
    <rect width="560" height="185" fill="url(#vigSky)"/>
    <rect x="0" y="140" width="560" height="45" fill="${roadColor}"/>
    <line x1="0" y1="140" x2="560" y2="140" stroke="${accentColor}" stroke-width="2" opacity="0.6"/>
    ${art}
    <!-- Player's parked rig -->
    <g transform="translate(24, 96) scale(0.92)">${rigInner}</g>
    <!-- Standing layered player sprite -->
    <g class="vig-breathe" transform="translate(136, 90) scale(0.76)">${playerInner}</g>
  </svg>`;
}
