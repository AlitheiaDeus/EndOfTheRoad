/**
 * Faction registry:
 * - 7 Great World Factions (GWFs) shared across zones (named by who founded them).
 * - Local regular factions per zone.
 * - `travellers` folded in as a faction so ephemeral camps share the same economy/hostility system.
 *
 * Hostility is scalar (0 = neutral/amicable, 20+ = hostile on sight). There is no "friendly" tier.
 */
export const HOSTILITY_THRESHOLD = 20;
export const HOSTILITY_MAX = 100;

export const GREAT_WORLD_FACTIONS = Object.freeze([
  'medical_high',
  'order_and_court',
  'reclamation',
  'scav_dominion',
  'hunter_gatherer',
  'farmers_market',
  'warriors',
]);

export const FACTIONS = Object.freeze({
  // === 7 GREAT WORLD FACTIONS ===
  medical_high: Object.freeze({
    id: 'medical_high',
    name: 'Medical High',
    tier: 'gwf',
    register: 'formal',
    desc: 'Pre-collapse hospital boards and clinic networks rationing medicine by protocol.',
    barterFavored: ['med', 'antiseptic', 'water'],
    subFactions: ['triage_corps', 'quarantine_wardens', 'field_pharmacists'],
  }),
  order_and_court: Object.freeze({
    id: 'order_and_court',
    name: 'Order and Court',
    tier: 'gwf',
    register: 'formal',
    desc: 'Civil servants, magistrates, and transit clerks enforcing paperwork and tolls.',
    barterFavored: ['parts', 'fuel', 'dry_goods'],
    subFactions: ['toll_magistrates', 'gate_clerks', 'highway_bailiffs'],
  }),
  reclamation: Object.freeze({
    id: 'reclamation',
    name: 'Reclamation',
    tier: 'gwf',
    register: 'formal',
    desc: 'Engineers and salvage administrators rebuilding grid power, bays, and bunkers.',
    barterFavored: ['parts', 'fuel', 'oil'],
    subFactions: ['grid_engineers', 'bay_stewards', 'scrap_auditors'],
  }),
  scav_dominion: Object.freeze({
    id: 'scav_dominion',
    name: 'Scav-Dominion',
    tier: 'gwf',
    register: 'slang',
    desc: 'Wasteland runners turned cartel brokers controlling wreck corridors and black barter.',
    barterFavored: ['parts', 'booze', 'fuel'],
    subFactions: ['wreck_rats', 'fence_line', 'night_haulers'],
  }),
  hunter_gatherer: Object.freeze({
    id: 'hunter_gatherer',
    name: 'Hunter-Gatherer',
    tier: 'gwf',
    register: 'casual',
    desc: 'Tracker bands and foragers working the wild edges between highways.',
    barterFavored: ['food', 'warmer', 'water'],
    subFactions: ['ridge_trackers', 'spore_pickers', 'trap_lines'],
  }),
  farmers_market: Object.freeze({
    id: 'farmers_market',
    name: "Farmer's Market",
    tier: 'gwf',
    register: 'casual',
    desc: 'Hydro-cellar growers, canners, and water-hauling traders keeping settlements fed.',
    barterFavored: ['food', 'water', 'dry_goods'],
    subFactions: ['cellar_growers', 'can_traders', 'cistern_coops'],
  }),
  warriors: Object.freeze({
    id: 'warriors',
    name: 'Warriors',
    tier: 'gwf',
    register: 'casual',
    desc: 'Militia platoons selling muscle, escort runs, and fortified perimeter walls.',
    barterFavored: ['fuel', 'med', 'food'],
    subFactions: ['wall_guard', 'escort_riders', 'night_watch'],
  }),

  // === LOCAL ZONE FACTIONS ===
  ice_runners: Object.freeze({
    id: 'ice_runners',
    name: 'Ice-Runners',
    tier: 'local',
    zone: 'permafrost',
    desc: 'Permafrost convoy haulers keeping heated stops and boiler lines running.',
    barterFavored: ['fuel', 'warmer', 'food'],
    subFactions: ['boiler_crew'],
  }),
  canopy_folk: Object.freeze({
    id: 'canopy_folk',
    name: 'Canopy Folk',
    tier: 'local',
    zone: 'fungal',
    desc: 'Spore-belt mechanics and airlock tenders holding dry ground above the rot.',
    barterFavored: ['med', 'antiseptic', 'dry_goods'],
    subFactions: ['airlock_crew'],
  }),
  frontier_folk: Object.freeze({
    id: 'frontier_folk',
    name: 'Frontier Folk',
    tier: 'local',
    zone: 'dustbowl',
    desc: 'Dustbowl diner crews, pump hands, and bunker blocks pooling clean water.',
    barterFavored: ['water', 'parts', 'fuel'],
    subFactions: ['well_keepers'],
  }),
  checkpoint_union: Object.freeze({
    id: 'checkpoint_union',
    name: 'Road Militia',
    tier: 'local',
    desc: 'Regional gate garrisons backing fortified checkpoints and City wards.',
    barterFavored: ['fuel', 'parts', 'food'],
    subFactions: ['gate_union'],
  }),

  // === EPHEMERAL TRAVELLER FACTION ===
  travellers: Object.freeze({
    id: 'travellers',
    name: "Traveller's Camp",
    tier: 'ephemeral',
    desc: 'Roving haulers, tinkerers, and road peddlers who pack up before the surge hits.',
    // Distinct barter weights from settled communities
    barterFavored: ['booze', 'parts', 'warmer', 'oil'],
    subFactions: ['pack_caravan', 'armored_convoy'],
  }),
});

export function getFactionStanding(state, factionId) {
  if (!factionId || !FACTIONS[factionId]) {
    return { factionId: null, name: 'Unaffiliated', hostility: 0, isHostile: false };
  }
  const hostility = Math.max(0, Math.min(HOSTILITY_MAX, Number(state?.hostility?.[factionId] || 0)));
  return {
    factionId,
    name: FACTIONS[factionId].name,
    hostility,
    isHostile: hostility >= HOSTILITY_THRESHOLD,
  };
}

export function createInitialHostility() {
  const map = {};
  for (const id of Object.keys(FACTIONS)) {
    map[id] = 0;
  }
  return map;
}
