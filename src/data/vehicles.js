/**
 * Playable vehicle chassis tiers.
 */
export const VEHICLE_ORDER = ['rusty_trike', 'delivery_moped', 'camper_van'];

export const VEHICLES = Object.freeze({
  rusty_trike: Object.freeze({
    id: 'rusty_trike',
    name: 'Rusty Trike',
    maxFuel: 0,
    fuelPerArea: 0,
    pedalCh1PerArea: 18,
    maxHull: 60,
    hullWearPerArea: 3,
    trunkSlots: 4,
    shelter: false,
    weatherMitigation: 0.0,
    costCredits: 0,
    desc: 'Chain-driven salvage trike. No roof, no tank, runs on legwork.',
  }),
  delivery_moped: Object.freeze({
    id: 'delivery_moped',
    name: 'Delivery Moped',
    maxFuel: 100,
    fuelPerArea: 11,
    pedalCh1PerArea: 4,
    maxHull: 100,
    hullWearPerArea: 3,
    trunkSlots: 10,
    shelter: false,
    weatherMitigation: 0.35,
    costCredits: 120,
    desc: 'Two-stroke courier moped with a cracked rain canopy.',
  }),
  camper_van: Object.freeze({
    id: 'camper_van',
    name: 'Camper Van',
    maxFuel: 160,
    fuelPerArea: 22,
    pedalCh1PerArea: 2,
    maxHull: 180,
    hullWearPerArea: 2,
    trunkSlots: 24,
    shelter: true,
    weatherMitigation: 0.9,
    costCredits: 320,
    desc: 'Insulated panel van with bunk, stove, and chemical toilet.',
  }),
});
