// Layered SVG sprite builders for player, vehicles, enemies, and convoys.
// Zero imports from src/ (strict asset layer isolation).

export function renderPlayerSprite(opts = {}) {
  const {
    pose = "standing", // standing | combat | guard
    equipment = null,
    mask = false,
    weapon = null,
    armor = null,
    shelter = null,
    injured = false,
    fatigued = false,
    facing = "right",
    size = 96
  } = opts;

  const slots = equipment?.slots || {};
  const accs = equipment?.accessories || [];
  const hasHelmet = slots.head === "moped_helmet" || slots.upper_face === "moped_helmet";
  const hasBandana = Boolean(mask || slots.lower_face === "cloth_mask");
  const hasRainJacket = slots.over === "rain_jacket";
  const hasPlate = armor === "shield_plate" || slots.over === "shield_plate";
  const hasSatchel = slots.pack === "courier_satchel";
  const hasMachete = weapon === "machete" || accs.includes("machete");
  const hasThighPouch = accs.includes("thigh_pouch");

  const flip = facing === "left" ? `transform="translate(96,0) scale(-1,1)"` : "";
  const slumpY = fatigued ? 3 : 0;
  const bodyTilt = pose === "combat" ? "rotate(6 48 64)" : pose === "guard" ? "rotate(-5 48 64)" : "";

  const backpack = `
    <g id="layer-pack">
      ${hasSatchel ? `
        <rect x="25" y="${39 + slumpY}" width="14" height="23" rx="3" fill="#4f4335" stroke="#181410" stroke-width="1.8"/>
        <rect x="27" y="${43 + slumpY}" width="10" height="6" rx="1" fill="#8c755d"/>
        <line x1="25" y1="${53 + slumpY}" x2="39" y2="${53 + slumpY}" stroke="#2b241c" stroke-width="1.5"/>
      ` : ""}
      ${shelter === "tarp_tent" ? `
        <rect x="24" y="${31 + slumpY}" width="16" height="8" rx="4" fill="#5a6338" stroke="#181410" stroke-width="1.5"/>
      ` : ""}
    </g>
  `;

  const legs = pose === "combat"
    ? `
      <path d="M41 64 L34 86 L41 88 L46 68 Z" fill="#2c333a" stroke="#141619" stroke-width="1.8"/>
      <path d="M51 64 L61 85 L54 88 L47 68 Z" fill="#374049" stroke="#141619" stroke-width="1.8"/>
      ${hasThighPouch ? `<rect x="52" y="69" width="7" height="8" rx="1.5" fill="#6b5c49" stroke="#141619" stroke-width="1.2"/>` : ""}
      <rect x="31" y="84" width="12" height="6" rx="2" fill="#261c15" stroke="#120d0a" stroke-width="1.5"/>
      <rect x="52" y="84" width="13" height="6" rx="2" fill="#261c15" stroke="#120d0a" stroke-width="1.5"/>
    `
    : `
      <rect x="39" y="64" width="8" height="22" rx="2" fill="#2c333a" stroke="#141619" stroke-width="1.8"/>
      <rect x="49" y="64" width="8" height="22" rx="2" fill="#374049" stroke="#141619" stroke-width="1.8"/>
      ${hasThighPouch ? `<rect x="51" y="68" width="7" height="8" rx="1.5" fill="#6b5c49" stroke="#141619" stroke-width="1.2"/>` : ""}
      <rect x="37" y="83" width="11" height="6" rx="2" fill="#261c15" stroke="#120d0a" stroke-width="1.5"/>
      <rect x="49" y="83" width="12" height="6" rx="2" fill="#261c15" stroke="#120d0a" stroke-width="1.5"/>
    `;

  const coatColor = hasRainJacket ? "#3fa396" : "#6e5a46";
  const coatStroke = hasRainJacket ? "#101718" : "#181410";

  const torso = `
    <g id="layer-torso" transform="${bodyTilt}">
      <path d="M36 ${37 + slumpY} L60 ${37 + slumpY} L58 ${66 + slumpY} L38 ${66 + slumpY} Z" fill="${coatColor}" stroke="${coatStroke}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M47 ${37 + slumpY} L47 ${66 + slumpY}" stroke="rgba(0,0,0,0.32)" stroke-width="1.6"/>
      <rect x="37" y="${59 + slumpY}" width="22" height="5" fill="#2b211a"/>
      <rect x="46" y="${59 + slumpY}" width="5" height="5" fill="#c98b4b"/>
      ${hasPlate ? `
        <g id="layer-armor">
          <path d="M39 ${40 + slumpY} L57 ${40 + slumpY} L55 ${57 + slumpY} L48 ${60 + slumpY} L41 ${57 + slumpY} Z" fill="#5e6b73" stroke="#181b1e" stroke-width="1.8"/>
          <path d="M42 ${43 + slumpY} L54 ${43 + slumpY} L53 ${54 + slumpY} L48 ${56 + slumpY} L43 ${54 + slumpY} Z" fill="#78858e" opacity="0.7"/>
          <circle cx="42" cy="${43 + slumpY}" r="1.2" fill="#d9dfe3"/>
          <circle cx="54" cy="${43 + slumpY}" r="1.2" fill="#d9dfe3"/>
        </g>
      ` : ""}
      ${injured ? `
        <g id="layer-injury">
          <path d="M38 ${46 + slumpY} L58 ${53 + slumpY}" stroke="#ede6da" stroke-width="4" stroke-linecap="round"/>
          <path d="M46 ${49 + slumpY} L51 ${51 + slumpY}" stroke="#c4452d" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      ` : ""}
    </g>
  `;

  const head = `
    <g id="layer-head" transform="${bodyTilt}">
      <rect x="44" y="${32 + slumpY}" width="8" height="7" fill="#c9a282"/>
      <circle cx="48" cy="${24 + slumpY}" r="10.5" fill="#d7b190" stroke="#181410" stroke-width="1.8"/>
      ${hasHelmet ? `
        <g id="layer-helmet">
          <path d="M36 ${25 + slumpY} C36 ${11 + slumpY} 60 ${11 + slumpY} 60 ${25 + slumpY} L57 ${22 + slumpY} L39 ${22 + slumpY} Z" fill="#31383d" stroke="#101718" stroke-width="1.8"/>
          <rect x="41" y="${19 + slumpY}" width="17" height="7" rx="2.5" fill="#7eb2cc" fill-opacity="0.78" stroke="#101718" stroke-width="1.4"/>
        </g>
      ` : `
        <path d="M37 ${23 + slumpY} C37 ${13 + slumpY} 59 ${13 + slumpY} 59 ${23 + slumpY} L57 ${19 + slumpY} L39 ${19 + slumpY} Z" fill="#3a454d" stroke="#14181c" stroke-width="1.6"/>
        <circle cx="45" cy="${24 + slumpY}" r="1.3" fill="#181410"/>
        <circle cx="53" cy="${24 + slumpY}" r="1.3" fill="#181410"/>
      `}
      ${hasBandana ? `
        <g id="layer-mask">
          <path d="M39 ${26 + slumpY} Q48 ${24 + slumpY} 58 ${26 + slumpY} L56 ${35 + slumpY} Q48 ${38 + slumpY} 40 ${35 + slumpY} Z" fill="#c4452d" stroke="#181410" stroke-width="1.6"/>
          <path d="M43 ${29 + slumpY} L54 ${29 + slumpY} M44 ${32 + slumpY} L53 ${32 + slumpY}" stroke="#f0e7d8" stroke-width="1.1" stroke-dasharray="2 2"/>
        </g>
      ` : `
        <path d="M46 ${30 + slumpY} Q49 ${fatigued ? 29 + slumpY : 31.5 + slumpY} 52 ${30 + slumpY}" fill="none" stroke="#5c3d2e" stroke-width="1.3" stroke-linecap="round"/>
      `}
      <path d="M38 ${34 + slumpY} Q48 ${39 + slumpY} 58 ${34 + slumpY} L56 ${40 + slumpY} Q48 ${43 + slumpY} 40 ${40 + slumpY} Z" fill="#c98b4b" stroke="#181410" stroke-width="1.4"/>
    </g>
  `;

  const armAndWeapon = pose === "guard"
    ? `
      <g id="layer-arm-weapon">
        <path d="M55 ${41 + slumpY} L65 ${48 + slumpY} L59 ${56 + slumpY}" fill="none" stroke="${coatColor}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="61" y="${34 + slumpY}" width="7" height="28" rx="2" fill="#5e6b73" stroke="#181b1e" stroke-width="1.8"/>
      </g>
    `
    : pose === "combat"
      ? `
        <g id="layer-arm-weapon">
          <path d="M56 ${42 + slumpY} L69 ${47 + slumpY}" stroke="${coatColor}" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="70" cy="${47 + slumpY}" r="3.5" fill="#d7b190" stroke="#181410" stroke-width="1.4"/>
          ${hasMachete ? `
            <path d="M70 ${46 + slumpY} L88 ${22 + slumpY} L91 ${26 + slumpY} L74 ${49 + slumpY} Z" fill="#c8d6db" stroke="#1b232a" stroke-width="1.6"/>
            <rect x="66" y="${45 + slumpY}" width="7" height="4" rx="1" transform="rotate(-48 70 ${47 + slumpY})" fill="#544943" stroke="#16171a" stroke-width="1.2"/>
          ` : `
            <rect x="68" y="${43 + slumpY}" width="12" height="5" rx="2" fill="#544943" stroke="#16171a" stroke-width="1.4"/>
          `}
        </g>
      `
      : `
        <g id="layer-arm-weapon">
          <path d="M56 ${42 + slumpY} L62 ${58 + slumpY}" stroke="${coatColor}" stroke-width="6" stroke-linecap="round"/>
          <circle cx="62" cy="${59 + slumpY}" r="3.2" fill="#d7b190" stroke="#181410" stroke-width="1.4"/>
          ${hasMachete ? `
            <path d="M62 ${59 + slumpY} L76 ${71 + slumpY} L79 ${68 + slumpY} L65 ${56 + slumpY} Z" fill="#c8d6db" stroke="#1b232a" stroke-width="1.5"/>
          ` : ""}
        </g>
      `;

  return `<svg viewBox="0 0 96 96" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="48" cy="89" rx="20" ry="4.5" fill="rgba(0,0,0,0.32)"/>
    <g ${flip}>
      ${backpack}
      ${legs}
      ${torso}
      ${head}
      ${armAndWeapon}
    </g>
  </svg>`;
}

export function renderEnemySprite(opts = {}) {
  const { name = "Raider", ally = false, downed = false, targeted = false, size = 92 } = opts;
  const lower = name.toLowerCase();
  const isDrone = /drone|automaton|skimmer|sentinel|lancer/.test(lower);
  const isCult = /cult|zealot|choir|censer|deacon|cantor|pilgrim|templar|bell/.test(lower);
  const isAuthority = /union|authority|marshal|trooper|warden|pikeman|carbineer|inspector|spotter|orderly|bunker/.test(lower);
  const isShambler = /shambler|crawler|infected/.test(lower);
  const isHeavy = /bruiser|sentry|heavy|captain|champion|enforcer|bouncer|overseer/.test(lower);
  const isMelee = /knife|scav|squatter|looter|hand|pikeman|runner|sledge/.test(lower);

  const primary = ally
    ? "#3d6b8c"
    : isCult ? "#4a1e24"
    : isAuthority ? "#4b5748"
    : isDrone ? "#31383d"
    : isShambler ? "#5a6338"
    : isHeavy ? "#5c2c22"
    : isMelee ? "#544943"
    : "#8f563b";

  const accent = ally
    ? "#7eb2cc"
    : isCult ? "#bfa87a"
    : isAuthority ? "#d4942a"
    : isDrone ? "#c95126"
    : isShambler ? "#a3b856"
    : isHeavy ? "#d4942a"
    : isMelee ? "#c8d6db"
    : "#c97b42";

  const opacity = downed ? 0.35 : 1;
  const downTransform = downed ? `transform="translate(10,36) rotate(72 48 64)"` : "";
  const targetRing = targeted && !downed
    ? `<ellipse cx="48" cy="88" rx="28" ry="6" fill="none" stroke="#af1600" stroke-width="2.4" stroke-dasharray="5 3"/>`
    : "";

  if (isDrone) {
    return `<svg viewBox="0 0 96 96" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" opacity="${opacity}">
      ${targetRing}
      <ellipse cx="48" cy="88" rx="18" ry="4" fill="rgba(0,0,0,0.32)"/>
      <g ${downTransform}>
        <polygon points="48,18 72,34 66,58 30,58 24,34" fill="${primary}" stroke="#121316" stroke-width="2"/>
        <polygon points="48,24 64,36 60,52 36,52 32,36" fill="#434750"/>
        <circle cx="48" cy="40" r="8" fill="#121316" stroke="${accent}" stroke-width="2"/>
        <circle cx="48" cy="40" r="3.5" fill="${accent}"/>
        <path d="M24 38 L12 46 L16 52 L28 46 Z M72 38 L84 46 L80 52 L68 46 Z" fill="#5e6b73" stroke="#121316" stroke-width="1.6"/>
        <path d="M38 58 L34 72 M58 58 L62 72" stroke="#9cb4bf" stroke-width="2.5" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  return `<svg viewBox="0 0 96 96" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" opacity="${opacity}">
    ${targetRing}
    <ellipse cx="48" cy="89" rx="20" ry="4.5" fill="rgba(0,0,0,0.32)"/>
    <g ${downTransform}>
      <!-- Legs -->
      <rect x="38" y="64" width="8" height="22" rx="2" fill="#25272c" stroke="#121316" stroke-width="1.8"/>
      <rect x="50" y="64" width="8" height="22" rx="2" fill="#2f3238" stroke="#121316" stroke-width="1.8"/>
      <!-- Coat / Armor Torso -->
      <path d="M34 36 L62 36 L60 66 L36 66 Z" fill="${primary}" stroke="#121316" stroke-width="2" stroke-linejoin="round"/>
      <path d="M36 42 L60 42" stroke="${accent}" stroke-width="2.2"/>
      <!-- Head / Helmet / Hood -->
      ${isCult ? `
        <polygon points="48,10 61,32 35,32" fill="${primary}" stroke="#121316" stroke-width="1.8"/>
        <rect x="42" y="22" width="12" height="4" rx="1" fill="#121316"/>
        <circle cx="45" cy="24" r="1.2" fill="${accent}"/>
        <circle cx="51" cy="24" r="1.2" fill="${accent}"/>
      ` : isAuthority ? `
        <circle cx="48" cy="24" r="11" fill="#31383d" stroke="#121316" stroke-width="1.8"/>
        <rect x="38" y="20" width="16" height="6" rx="2" fill="${accent}" stroke="#121316" stroke-width="1.3"/>
      ` : `
        <circle cx="48" cy="24" r="10" fill="${isShambler ? "#889456" : "#c79e7d"}" stroke="#121316" stroke-width="1.8"/>
        <path d="M38 22 L58 22 L56 15 L40 15 Z" fill="${accent}" stroke="#121316" stroke-width="1.4"/>
        <circle cx="44" cy="24" r="1.4" fill="#121316"/>
        <circle cx="51" cy="24" r="1.4" fill="#121316"/>
      `}
      <!-- Weapon Silhouette (distinct heavy sledge/shield, melee blade, or rifle) -->
      ${ally ? `
        <rect x="56" y="45" width="26" height="5" rx="1.5" fill="#2c2a29" stroke="#121316" stroke-width="1.4"/>
        <rect x="64" y="43" width="8" height="3" fill="${accent}"/>
      ` : isHeavy ? `
        <rect x="30" y="34" width="36" height="6" rx="2" fill="${accent}" stroke="#121316" stroke-width="1.3"/>
        <line x1="20" y1="22" x2="36" y2="56" stroke="#544943" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="12" y="18" width="14" height="9" rx="1.5" transform="rotate(-24 19 22)" fill="#787d87" stroke="#121316" stroke-width="1.4"/>
      ` : isMelee ? `
        <path d="M35 48 L14 34 L18 30 L37 44 Z" fill="#c8d6db" stroke="#121316" stroke-width="1.4"/>
      ` : `
        <rect x="14" y="45" width="28" height="5" rx="1.5" fill="#2c2a29" stroke="#121316" stroke-width="1.4"/>
        <rect x="20" y="43" width="8" height="3" fill="${accent}"/>
      `}
    </g>
  </svg>`;
}

export function renderVehicleThumbSvg(chassisId, mounts = [], integrityRatio = 1) {
  const damaged = integrityRatio < 0.45;
  const attrs = `width="120" height="62" preserveAspectRatio="xMidYMid meet" style="max-width:100%; max-height:100%; display:block;" xmlns="http://www.w3.org/2000/svg"`;
  if (chassisId === "rusty_tricycle") {
    return `<svg viewBox="0 0 120 70" ${attrs}>
      <circle cx="32" cy="50" r="14" fill="none" stroke="#8f563b" stroke-width="3.5"/>
      <circle cx="88" cy="51" r="12" fill="none" stroke="#8f563b" stroke-width="3.5"/>
      <path d="M32 50 L56 30 L88 51 M56 30 L64 16 L76 18" fill="none" stroke="#c97b42" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="22" y="31" width="24" height="12" rx="2" fill="#544943" stroke="#16171a" stroke-width="1.5"/>
    </svg>`;
  }
  if (chassisId === "delivery_moped") {
    return `<svg viewBox="0 0 120 70" ${attrs}>
      <circle cx="30" cy="52" r="13" fill="#1b232a" stroke="#5d737e" stroke-width="3"/>
      <circle cx="90" cy="52" r="13" fill="#1b232a" stroke="#5d737e" stroke-width="3"/>
      <path d="M26 42 L86 42 L94 28 L76 28 L66 42" fill="#3d6b8c" stroke="#12192c" stroke-width="2"/>
      <rect x="16" y="22" width="28" height="18" rx="3" fill="#b8a378" stroke="#221c14" stroke-width="1.8"/>
      <path d="M74 28 L82 14 L92 18" fill="none" stroke="#d4942a" stroke-width="2.5" stroke-linecap="round"/>
      ${damaged ? `<path d="M48 26 L56 16 M55 24 L62 18" stroke="#c95126" stroke-width="2"/>` : ""}
    </svg>`;
  }
  return `<svg viewBox="0 0 140 74" width="132" height="62" preserveAspectRatio="xMidYMid meet" style="max-width:100%; max-height:100%; display:block;" xmlns="http://www.w3.org/2000/svg">
    ${mounts.includes("roof_solar") ? `<rect x="22" y="10" width="52" height="5" fill="#2d5d9f" stroke="#9abed9" stroke-width="1"/>` : ""}
    ${mounts.includes("fresh_water_tank") ? `<rect x="78" y="9" width="22" height="7" rx="3" fill="#7eb2cc" stroke="#1f3a52" stroke-width="1.2"/>` : ""}
    <path d="M14 54 L14 18 Q14 14 20 14 L102 14 L126 30 L126 54 Z" fill="#5d737e" stroke="#1b232a" stroke-width="2.2"/>
    <rect x="24" y="24" width="24" height="14" rx="2" fill="#ede6da" stroke="#1b232a" stroke-width="1.5"/>
    <rect x="56" y="24" width="22" height="14" rx="2" fill="#ede6da" stroke="#1b232a" stroke-width="1.5"/>
    <polygon points="94,22 114,22 122,34 94,34" fill="#bfe3f2" stroke="#1b232a" stroke-width="1.5"/>
    <circle cx="38" cy="56" r="12" fill="#181b1e" stroke="#8ea4ae" stroke-width="3"/>
    <circle cx="104" cy="56" r="12" fill="#181b1e" stroke="#8ea4ae" stroke-width="3"/>
    ${damaged ? `<path d="M110 20 L120 8 M116 22 L128 12" stroke="#c95126" stroke-width="2.2"/>` : ""}
  </svg>`;
}
