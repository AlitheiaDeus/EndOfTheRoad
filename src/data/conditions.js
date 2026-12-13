// All durations are strict whole integer minutes (zero fractional units).
export const CH3_CONDITIONS = {
  minor_scrape: {
    id: "minor_scrape", name: "Road Scrape", category: "minor_cut",
    severity: 1, base_minutes: 720, required_treatment: "adhesive_bandages",
    ch1_cap_penalty: 5, pain_leak: 4, skill_penalty: 1
  },
  deep_laceration: {
    id: "deep_laceration", name: "Deep Laceration", category: "trauma",
    severity: 2, base_minutes: 2160, required_treatment: "bandage",
    ch1_cap_penalty: 16, pain_leak: 14, skill_penalty: 6
  },
  sprained_ankle: {
    id: "sprained_ankle", name: "Sprained Ankle", category: "orthopedic",
    severity: 1, base_minutes: 1800, required_treatment: "splint",
    ch1_cap_penalty: 15, pain_leak: 10, skill_penalty: 5
  },
  spore_cough: {
    id: "spore_cough", name: "Spore Cough", category: "infection",
    severity: 2, base_minutes: 2400, required_treatment: "antiseptic",
    ch1_cap_penalty: 18, pain_leak: 11, skill_penalty: 6
  },
  spore_hallucination: {
    id: "spore_hallucination", name: "Spore Hallucination", category: "neuro",
    severity: 2, base_minutes: 960, required_treatment: "painkiller",
    ch1_cap_penalty: 10, pain_leak: 8, skill_penalty: 7
  },
  frostnip: {
    id: "frostnip", name: "Frostnip Fingers", category: "thermal",
    severity: 1, base_minutes: 1440, required_treatment: "hand_warmer",
    ch1_cap_penalty: 12, pain_leak: 12, skill_penalty: 5
  },
  heat_exhaustion: {
    id: "heat_exhaustion", name: "Sunstroke Cramps", category: "thermal",
    severity: 2, base_minutes: 1440, required_treatment: "canteen_full",
    ch1_cap_penalty: 16, pain_leak: 12, skill_penalty: 6
  },
  scorpion_venom: {
    id: "scorpion_venom", name: "Beast Venom", category: "toxin",
    severity: 3, base_minutes: 1920, required_treatment: "antiseptic",
    ch1_cap_penalty: 22, pain_leak: 18, skill_penalty: 8
  },
  soaked_chill_rash: {
    id: "soaked_chill_rash", name: "Soaked Chill Rash", category: "infection",
    severity: 1, base_minutes: 1200, required_treatment: "dry_cloth",
    ch1_cap_penalty: 10, pain_leak: 9, skill_penalty: 4
  },
  renal_spasm: {
    id: "renal_spasm", name: "Bladder Retention Spasm", category: "toxin",
    severity: 2, base_minutes: 1200, required_treatment: "antiseptic",
    ch1_cap_penalty: 14, pain_leak: 16, skill_penalty: 5
  },
  cracked_rib: {
    id: "cracked_rib", name: "Cracked Rib", category: "trauma",
    severity: 2, base_minutes: 2400, required_treatment: "bandage",
    ch1_cap_penalty: 18, pain_leak: 15, skill_penalty: 7
  },
  necrotic_bite: {
    id: "necrotic_bite", name: "Z-Virus Scratch", category: "infection",
    severity: 3, base_minutes: 2400, required_treatment: "antiseptic",
    ch1_cap_penalty: 20, pain_leak: 16, skill_penalty: 7
  },
  smoke_inhalation: {
    id: "smoke_inhalation", name: "Incense & Ash Cough", category: "infection",
    severity: 1, base_minutes: 1440, required_treatment: "canteen_full",
    ch1_cap_penalty: 12, pain_leak: 10, skill_penalty: 5
  },
  anomalous_vertigo: {
    id: "anomalous_vertigo", name: "Gravity Shear Vertigo", category: "neuro",
    severity: 2, base_minutes: 1440, required_treatment: "painkiller",
    ch1_cap_penalty: 14, pain_leak: 12, skill_penalty: 7
  },
  plasma_burn: {
    id: "plasma_burn", name: "Plasma Burn", category: "burn",
    severity: 3, base_minutes: 2400, required_treatment: "burn_gel",
    ch1_cap_penalty: 20, pain_leak: 19, skill_penalty: 8
  }
};

export const OOPSIE_TABLE = [
  {
    id: "pebble_ankle",
    text: "Stepped onto loose gravel and rolled your ankle.",
    apply(state, engine) {
      engine.addCh3Condition(state, "sprained_ankle");
      engine.addCh2Source(state, "shock", 8);
    }
  },
  {
    id: "snapped_hose",
    text: "A brittle fuel line split under vibration (-12 Hull, +10 Shock).",
    apply(state, engine) {
      engine.damageVehicle(state, 12, "hose split");
      engine.addCh2Source(state, "shock", 10);
    }
  },
  {
    id: "spilled_fuel",
    text: "Loose cap sloshed fuel across your cuffs (-10 Fuel, -15 Hygiene).",
    apply(state, engine) {
      state.vehicle_state.fuel = Math.max(0, state.vehicle_state.fuel - 10);
      state.player_state.hygiene = Math.max(0, state.player_state.hygiene - 15);
      engine.addCh4Delta(state, -4);
    }
  },
  {
    id: "pinched_latch",
    text: "Box latch snapped shut on your knuckles (+16 Pain, Road Scrape).",
    apply(state, engine) {
      state.player_state.channels.ch2_acute_stress.acute_pain = Math.min(
        45,
        state.player_state.channels.ch2_acute_stress.acute_pain + 16
      );
      engine.addCh3Condition(state, "minor_scrape");
      engine.recomputeCh2(state);
    }
  },
  {
    id: "frayed_strap",
    text: "Cargo strap parted in the wind; took extra effort securing gear (-6 Morale).",
    apply(state, engine) {
      engine.addCh4Delta(state, -6);
    }
  },
  {
    id: "gravity_hiccup",
    text: "Micro-gravity shear slammed your rig down (-8 Hull, +14 Shock, Gravity Vertigo).",
    apply(state, engine) {
      engine.damageVehicle(state, 8, "anomalous gravity drop");
      engine.addCh2Source(state, "shock", 14);
      engine.addCh3Condition(state, "anomalous_vertigo");
    }
  }
];
