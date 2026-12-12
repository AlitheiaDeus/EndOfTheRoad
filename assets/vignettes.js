const VIGNETTE_ART = {
  checkpoint: () => `
    <rect x="0" y="95" width="800" height="165" fill="#2c3036"/>
    <rect x="90" y="45" width="620" height="175" fill="#3a4048" stroke="#535c68" stroke-width="3"/>
    <rect x="330" y="105" width="140" height="115" fill="#181b20" stroke="#c79d4b" stroke-width="3"/>
    <line x1="330" y1="145" x2="470" y2="145" stroke="#c79d4b" stroke-width="4"/>
    <rect x="130" y="72" width="65" height="40" fill="#e0b25a" opacity="0.65"/>
    <rect x="605" y="72" width="65" height="40" fill="#e0b25a" opacity="0.65"/>
    <text x="400" y="82" text-anchor="middle" fill="#ece7dc" font-size="16" font-weight="bold" letter-spacing="3">KILNWALL GATE</text>
  `,

  landmark_ostrov: () => `
    <polygon points="80,210 220,75 560,75 690,210" fill="#2a3a47" stroke="#62849b" stroke-width="3"/>
    <rect x="350" y="35" width="65" height="65" fill="#3d5466" stroke="#85abc2" stroke-width="2"/>
    <rect x="260" y="120" width="90" height="42" fill="#d9a441" opacity="0.45"/>
    <path d="M0 215 Q200 198 400 215 T800 210 L800 260 L0 260 Z" fill="#5e7c8c"/>
  `,

  landmark_conservatory: () => `
    <path d="M160 210 A240 165 0 0 1 640 210 Z" fill="#27463c" stroke="#79a88e" stroke-width="3"/>
    <line x1="400" y1="45" x2="400" y2="210" stroke="#79a88e" stroke-width="2"/>
    <line x1="250" y1="90" x2="550" y2="90" stroke="#79a88e" stroke-width="2"/>
    <circle cx="310" cy="165" r="24" fill="#a2c979" opacity="0.45"/>
    <circle cx="490" cy="155" r="30" fill="#89b86c" opacity="0.45"/>
  `,

  landmark_hospital: () => `
    <rect x="130" y="65" width="540" height="145" fill="#343835" stroke="#676d66" stroke-width="3"/>
    <rect x="360" y="40" width="80" height="32" fill="#262927" stroke="#676d66" stroke-width="2"/>
    <path d="M393 47 H407 V54 H414 V62 H407 V69 H393 V62 H386 V54 H393 Z" fill="#c94040"/>
    <rect x="175" y="105" width="60" height="38" fill="#5fa87b" opacity="0.32"/>
    <rect x="275" y="105" width="60" height="38" fill="#181b1a"/>
    <rect x="465" y="105" width="60" height="38" fill="#5fa87b" opacity="0.32"/>
    <rect x="565" y="105" width="60" height="38" fill="#181b1a"/>
    <rect x="360" y="140" width="80" height="70" fill="#1a1d1c" stroke="#858c82" stroke-width="3"/>
  `,

  landmark_cathedral: () => `
    <polygon points="180,210 210,70 250,210" fill="#3c222a" stroke="#8c545b" stroke-width="2"/>
    <polygon points="550,210 590,70 620,210" fill="#3c222a" stroke="#8c545b" stroke-width="2"/>
    <rect x="240" y="95" width="320" height="115" fill="#2e181f" stroke="#8c545b" stroke-width="3"/>
    <circle cx="400" cy="138" r="24" fill="#d96b38" opacity="0.45" stroke="#c79d4b" stroke-width="2"/>
    <rect x="372" y="168" width="56" height="42" rx="18" fill="#160c10"/>
  `,

  landmark_monolith: () => `
    <polygon points="365,30 435,30 455,195 345,195" fill="#1f4952" stroke="#72d1c8" stroke-width="3"/>
    <line x1="400" y1="45" x2="400" y2="180" stroke="#9cf5ec" stroke-width="2" opacity="0.7"/>
    <ellipse cx="400" cy="204" rx="170" ry="12" fill="none" stroke="#68b0ab" stroke-width="2" opacity="0.6"/>
    <rect x="190" y="145" width="75" height="60" fill="#263238" stroke="#536872" stroke-width="2"/>
    <rect x="545" y="152" width="80" height="53" fill="#263238" stroke="#536872" stroke-width="2"/>
  `,

  landmark_spire: () => `
    <polygon points="370,18 430,18 470,210 330,210" fill="#251d33" stroke="#c95b7a" stroke-width="3"/>
    <line x1="250" y1="120" x2="550" y2="120" stroke="#c95b7a" stroke-width="2" opacity="0.7"/>
    <circle cx="400" cy="82" r="20" fill="#ff7694" opacity="0.45"/>
    <polygon points="150,210 210,145 270,210" fill="#1b1524" stroke="#6e3d56" stroke-width="2"/>
    <polygon points="530,210 595,140 660,210" fill="#1b1524" stroke="#6e3d56" stroke-width="2"/>
  `,

  landmark_colosseum: () => `
    <path d="M110 215 L140 85 L660 110 L690 215 Z" fill="#5c3e2e" stroke="#a67c5b" stroke-width="3"/>
    <rect x="200" y="130" width="55" height="65" rx="22" fill="#211612"/>
    <rect x="295" y="132" width="55" height="63" rx="22" fill="#211612"/>
    <rect x="390" y="134" width="55" height="61" rx="22" fill="#211612"/>
    <rect x="485" y="136" width="55" height="59" rx="22" fill="#211612"/>
  `,

  geothermal: () => `
    <rect x="140" y="105" width="380" height="110" fill="#2d333b" stroke="#596370" stroke-width="2"/>
    <polygon points="120,105 330,68 540,105" fill="#464d57"/>
    <rect x="550" y="50" width="24" height="165" fill="#515862"/>
    <circle cx="562" cy="36" r="18" fill="#d8e0e6" opacity="0.35"/>
    <rect x="200" y="135" width="90" height="80" fill="#1b1f24" stroke="#d9a441" stroke-width="2"/>
  `,

  garage: () => `
    <rect x="140" y="105" width="380" height="110" fill="#2d333b" stroke="#596370" stroke-width="2"/>
    <polygon points="120,105 330,68 540,105" fill="#464d57"/>
    <rect x="550" y="50" width="24" height="165" fill="#515862"/>
    <circle cx="562" cy="36" r="18" fill="#d8e0e6" opacity="0.35"/>
    <rect x="200" y="135" width="90" height="80" fill="#1b1f24" stroke="#d9a441" stroke-width="2"/>
  `,

  saloon: () => `
    <rect x="150" y="88" width="460" height="128" fill="#423127" stroke="#755946" stroke-width="2"/>
    <rect x="130" y="72" width="500" height="24" fill="#5a4232"/>
    <rect x="220" y="132" width="75" height="45" fill="#eab863" opacity="0.72"/>
    <rect x="480" y="132" width="75" height="45" fill="#eab863" opacity="0.72"/>
    <rect x="355" y="132" width="60" height="84" fill="#211712"/>
  `,

  lodge: () => VIGNETTE_ART.saloon(),
  ranch: () => VIGNETTE_ART.saloon(),

  canopy: () => `
    <line x1="180" y1="220" x2="180" y2="95" stroke="#4f4030" stroke-width="10"/>
    <line x1="600" y1="220" x2="600" y2="95" stroke="#4f4030" stroke-width="10"/>
    <rect x="150" y="92" width="480" height="70" fill="#32463a" stroke="#6f9679" stroke-width="2"/>
    <ellipse cx="140" cy="185" rx="60" ry="22" fill="#4a6e54" opacity="0.7"/>
    <ellipse cx="640" cy="175" rx="75" ry="26" fill="#4a6e54" opacity="0.7"/>
  `,

  greenhouse: () => VIGNETTE_ART.canopy(),

  ruins_station: () => `
    <rect x="150" y="82" width="440" height="16" fill="#484b44" stroke="#72766b" stroke-width="2"/>
    <rect x="210" y="98" width="18" height="112" fill="#383a35"/>
    <rect x="510" y="98" width="18" height="112" fill="#383a35"/>
    <rect x="260" y="116" width="210" height="94" fill="#292b27" stroke="#5b5f56" stroke-width="2"/>
    <rect x="290" y="138" width="65" height="36" fill="#d9a441" opacity="0.35"/>
    <rect x="385" y="148" width="44" height="62" fill="#181a17"/>
  `,

  barricade: () => `
    <rect x="90" y="150" width="620" height="60" fill="#38352f" stroke="#666055" stroke-width="2"/>
    <line x1="120" y1="138" x2="680" y2="138" stroke="#c79d4b" stroke-width="3" stroke-dasharray="18 10"/>
    <rect x="250" y="95" width="90" height="115" fill="#2c3036" stroke="#5a626e" stroke-width="2"/>
    <rect x="460" y="95" width="90" height="115" fill="#2c3036" stroke="#5a626e" stroke-width="2"/>
    <rect x="275" y="115" width="40" height="22" fill="#eab863" opacity="0.55"/>
  `,

  basement: () => `
    <polygon points="120,210 210,125 590,125 680,210" fill="#2d2f2c" stroke="#5b5f58" stroke-width="2"/>
    <rect x="315" y="145" width="170" height="65" fill="#1a1c1a" stroke="#7d8278" stroke-width="3"/>
    <line x1="400" y1="145" x2="400" y2="210" stroke="#5b5f58" stroke-width="3"/>
    <circle cx="265" cy="175" r="10" fill="#eab863" opacity="0.7"/>
    <circle cx="535" cy="175" r="10" fill="#eab863" opacity="0.7"/>
  `,

  cult_compound: () => `
    <rect x="130" y="96" width="540" height="114" fill="#3a2329" stroke="#8c545b" stroke-width="2"/>
    <polygon points="190,96 225,52 260,96" fill="#4f2d36"/>
    <polygon points="540,96 575,52 610,96" fill="#4f2d36"/>
    <rect x="355" y="130" width="90" height="80" rx="22" fill="#190e12" stroke="#c79d4b" stroke-width="2"/>
    <circle cx="290" cy="150" r="11" fill="#d96b38" opacity="0.8"/>
    <circle cx="510" cy="150" r="11" fill="#d96b38" opacity="0.8"/>
  `,

  shrine: () => `
    <polygon points="320,210 400,82 480,210" fill="#4a2b32" stroke="#a66d5e" stroke-width="2"/>
    <polygon points="210,210 250,145 290,210" fill="#3a2228"/>
    <polygon points="510,210 550,145 590,210" fill="#3a2228"/>
    <circle cx="400" cy="145" r="15" fill="#eab863" opacity="0.65"/>
  `,

  crater: () => `
    <path d="M90 205 Q260 135 400 170 Q540 135 710 205 Z" fill="#1d363d" stroke="#68b0ab" stroke-width="2"/>
    <polygon points="360,175 410,120 455,175" fill="#2c535c" stroke="#82f5e0" stroke-width="2"/>
    <circle cx="408" cy="145" r="9" fill="#82f5e0" opacity="0.75"/>
  `,

  obelisk: () => `
    <polygon points="372,42 428,42 442,195 358,195" fill="#1c3d45" stroke="#70c7be" stroke-width="2"/>
    <rect x="200" y="155" width="95" height="50" fill="#2a353b" stroke="#68b0ab" stroke-width="2"/>
    <circle cx="400" cy="95" r="12" fill="#82f5e0" opacity="0.65"/>
  `,

  alien_skiff: () => `
    <polygon points="210,152 340,115 570,128 620,162 245,168" fill="#4c646b" stroke="#82f5e0" stroke-width="2"/>
    <ellipse cx="415" cy="176" rx="140" ry="8" fill="#82f5e0" opacity="0.28"/>
    <rect x="355" y="132" width="85" height="14" rx="6" fill="#82f5e0" opacity="0.65"/>
  `,

  pylon: () => `
    <polygon points="355,210 385,35 415,35 445,210" fill="#23192d" stroke="#c95b7a" stroke-width="2"/>
    <line x1="365" y1="95" x2="435" y2="95" stroke="#ff7694" stroke-width="3"/>
    <line x1="350" y1="145" x2="450" y2="145" stroke="#ff7694" stroke-width="3"/>
    <circle cx="400" cy="48" r="14" fill="#ff7694" opacity="0.6"/>
  `,

  default_camp: () => `
    <rect x="145" y="128" width="220" height="72" rx="8" fill="#3a3f46" stroke="#68727d" stroke-width="2"/>
    <circle cx="190" cy="202" r="20" fill="#17191d" stroke="#5d646e" stroke-width="4"/>
    <circle cx="320" cy="202" r="20" fill="#17191d" stroke="#5d646e" stroke-width="4"/>
    <polygon points="460,205 535,120 620,205" fill="#584736" stroke="#8c7258" stroke-width="2"/>
    <circle cx="420" cy="198" r="14" fill="#d96b38" opacity="0.75"/>
  `
};

export function buildVignetteSvg({ vignetteType, skyTop, skyBot, roadColor }) {
  const artFn = VIGNETTE_ART[vignetteType] || VIGNETTE_ART.default_camp;
  return `
    <svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="vigSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}"/>
          <stop offset="100%" stop-color="${skyBot}"/>
        </linearGradient>
      </defs>
      <rect width="800" height="260" fill="url(#vigSky)"/>
      <rect x="0" y="205" width="800" height="55" fill="${roadColor}"/>
      ${artFn()}
    </svg>
  `;
}
