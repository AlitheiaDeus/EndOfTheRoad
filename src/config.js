/**
 * Core simulation and layout tuning constants for End of the Road.
 * Zero DOM dependencies.
 */
export const CONFIG = Object.freeze({
  SAVE_VERSION: 3,

  // Integer-minute clock
  START_MINUTES: 480, // Day 1, 08:00
  MINS_PER_TRAVEL: 45,
  MINS_PER_STOP_ACTION: 20,
  MINS_PER_RAID: 90,
  MINS_PER_SLEEP: 420,
  MINS_PER_PRY: 30,

  // World & route structure
  AREAS_PER_ZONE: 7,
  MILES_PER_AREA: 7,
  CAMPAIGN_ZONES: 3,
  EVOLUTION_ENCOUNTER_THRESHOLD: 4,

  // CH1 Stamina / Exertion
  CH1_BASE_MAX: 100,
  CH1_SPRING_THRESHOLD: 35,
  CH1_SPRING_RECOVERY_PER_10M: 6.5,
  CH1_DAMPED_RECOVERY_PER_10M: 2.5,
  CH1_HEAVY_SPEND_CAP_RATIO: 0.15,
  CH1_HEAVY_THRESHOLD: 18,

  // CH2 Acute Stress (streamlined: pain + weather + shock)
  CH2_THRESHOLDS: Object.freeze({
    mild: 30,
    moderate: 55,
    severe: 78,
    critical: 92,
  }),
  CH2_MODERATE_CH1_DRAIN_PER_10M: 0.7,
  CH2_MODERATE_CH4_DRAIN_PER_10M: 0.5,
  CH2_SEVERE_CH1_DRAIN_PER_10M: 1.5,
  CH2_SEVERE_CH4_DRAIN_PER_10M: 1.2,
  CH2_CRITICAL_WOUND_MINUTES: 90,
  CH2_SHOCK_DECAY_PER_10M: 4.0,

  // CH3 Bodily Toll (Wounds)
  CH3_TREATED_HEAL_MULT: 3,
  CH3_TREATED_PAIN_MULT: 0.4,
  CH3_LETHAL_UNTREATED_SEVERITY: 10,

  // CH4 Mental Fortitude (Morale)
  CH4_START: 78,
  CH4_COMPOSURE_MIN: 30,

  // Hygiene (legacy/optional bar, minimal drain)
  HYGIENE_START: 90,

  // Cargo
  GOBAG_COLS: 4,
  GOBAG_ROWS: 2,

  // Random oopsie chore disabled in favor of dynamic story encounters
  OOPSIE_RATE: 0,

  // Log cap
  MAX_LOG_ENTRIES: 60,
});
