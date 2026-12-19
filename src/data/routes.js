/**
 * Route choices rolled on the right side of the Cruise Deck.
 */
export const OFFROAD_VEHICLES = new Set([
  'on_foot',
  'crimson_tourer',
  'trail_runner',
  'sandstorm_hauler',
  'patchwork_freighter',
]);

export const ROUTES = Object.freeze({
  main_highway: Object.freeze({
    id: 'main_highway',
    name: 'Main Highway',
    timeMult: 0.85,
    fuelMult: 0.85,
    eventChance: 0.72,
    eventPool: ['convoy', 'raider', 'any'],
    desc: 'Low time & fuel. Higher chance of meeting a convoy (bandits or traders).',
  }),
  backroad_detour: Object.freeze({
    id: 'backroad_detour',
    name: 'Backroad Detour',
    timeMult: 1.35,
    fuelMult: 1.3,
    eventChance: 0.22,
    eventPool: ['any'],
    desc: 'High time & fuel. Quiet bypass with low chance of road events.',
  }),
  abandoned_tunnel: Object.freeze({
    id: 'abandoned_tunnel',
    name: 'Abandoned Tunnel',
    timeMult: 1.0,
    fuelMult: 1.0,
    eventChance: 0.78,
    eventPool: ['roadblock', 'ambush'],
    desc: 'Moderate time & fuel. High risk of militarized roadblocks, ambushes, or cave-ins.',
  }),
  off_road: Object.freeze({
    id: 'off_road',
    name: 'Off-Road Cut',
    timeMult: 1.05,
    fuelMult: 1.15,
    requiresOffroad: true,
    eventChance: 0.88,
    eventPool: ['wild', 'any'],
    desc: 'Moderate time & fuel. Requires off-road capable rig; high chance of wild events.',
  }),
  city_streets: Object.freeze({
    id: 'city_streets',
    name: 'City Streets',
    timeMult: 1.1,
    fuelMult: 1.05,
    scavengeBias: true,
    eventChance: 0.5,
    eventPool: ['scavenge', 'roadblock', 'any'],
    desc: 'Boosts chance of scavenge landmarks & urban shelters in the next area.',
  }),
  city_ward: Object.freeze({
    id: 'city_ward',
    name: 'City Approach',
    timeMult: 1.2,
    fuelMult: 1.15,
    isCityRoute: true,
    scavengeBias: false,
    eventChance: 0.45,
    eventPool: ['roadblock', 'convoy', 'any'],
    desc: 'Rare spur road into a walled City area with extra facilities and sheltered blocks.',
  }),
  landmark: Object.freeze({
    id: 'landmark',
    name: 'Landmark Route',
    timeMult: 1.0,
    fuelMult: 1.0,
    eventChance: 0.35,
    eventPool: ['any'],
    desc: 'Direct heading toward your discovered landmark or affiliated faction outpost.',
  }),
});

export const ROUTE_POOL = [
  'main_highway',
  'backroad_detour',
  'abandoned_tunnel',
  'off_road',
  'city_streets',
];

export const RARE_ROUTE_POOL = ['city_ward'];
