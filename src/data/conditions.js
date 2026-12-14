/**
 * CH3 bodily conditions, rough-sleep Exposure table, and 1-in-1000 Oopsie table.
 */
export const CONDITIONS = Object.freeze({
  sprained_ankle: Object.freeze({
    id: 'sprained_ankle',
    name: 'Sprained Ankle',
    severity: 2,
    durationMinutes: 480,
    ch1CapPenalty: 12,
    painLeak: 14,
    requiredTreatment: 'splint',
  }),
  deep_laceration: Object.freeze({
    id: 'deep_laceration',
    name: 'Deep Laceration',
    severity: 3,
    durationMinutes: 540,
    ch1CapPenalty: 15,
    painLeak: 22,
    requiredTreatment: 'bandage',
  }),
  spore_cough: Object.freeze({
    id: 'spore_cough',
    name: 'Spore Cough',
    severity: 3,
    durationMinutes: 600,
    ch1CapPenalty: 18,
    painLeak: 16,
    requiredTreatment: 'antiseptic',
  }),
  frostbite_nip: Object.freeze({
    id: 'frostbite_nip',
    name: 'Frostbite Nip',
    severity: 3,
    durationMinutes: 660,
    ch1CapPenalty: 14,
    painLeak: 20,
    requiredTreatment: 'clinic',
  }),
  heat_exhaustion: Object.freeze({
    id: 'heat_exhaustion',
    name: 'Heat Exhaustion',
    severity: 3,
    durationMinutes: 540,
    ch1CapPenalty: 16,
    painLeak: 18,
    requiredTreatment: 'clinic',
  }),
  venom_bite: Object.freeze({
    id: 'venom_bite',
    name: 'Venom Bite',
    severity: 4,
    durationMinutes: 600,
    ch1CapPenalty: 20,
    painLeak: 26,
    requiredTreatment: 'antiseptic',
  }),
});

export const EXPOSURE_TABLE = Object.freeze([
  { id: 'restless_ok', weight: 40, ch4Delta: -4, tempSpike: 8, condition: null, ambush: false, log: 'Shivered through the night, woke stiff.' },
  { id: 'chill_shiver', weight: 25, ch4Delta: -8, tempSpike: 18, condition: null, ambush: false, log: 'Wind cut under the rig before dawn.' },
  { id: 'frost_bite', weight: 12, ch4Delta: -10, tempSpike: 24, condition: 'frostbite_nip', ambush: false, log: 'Numb toes turned chalky in frozen boots.' },
  { id: 'spore_inhale', weight: 10, ch4Delta: -9, tempSpike: 10, condition: 'spore_cough', ambush: false, log: 'Damp mist settled deep in your lungs.' },
  { id: 'heat_cramp', weight: 7, ch4Delta: -8, tempSpike: 22, condition: 'heat_exhaustion', ambush: false, log: 'Woke dry-mouthed under tin baking in sun.' },
  { id: 'night_ambush', weight: 6, ch4Delta: -12, tempSpike: 10, condition: null, ambush: true, log: 'Boots crunched gravel outside your camp.' },
]);

export const OOPSIE_TABLE = Object.freeze([
  { id: 'twisted_ankle', type: 'wound', condition: 'sprained_ankle', log: 'Stepped in a culvert rut. Ankle twisted.' },
  { id: 'snapped_strap', type: 'hull', amount: 8, log: 'Pack strap snapped, rattling the frame.' },
  { id: 'fuel_spill', type: 'fuel', amount: 10, log: 'Loose petcock bled fuel down the road.' },
  { id: 'lucky_cache', type: 'loot', itemId: 'painkillers', log: 'Kicked up a sealed tin by the shoulder.' },
]);
