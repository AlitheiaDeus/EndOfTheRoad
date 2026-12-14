/**
 * Core simulation and layout tuning constants for Patchwork Mile.
 * Zero DOM dependencies.
 */
export const CONFIG = Object.freeze({
  SAVE_VERSION: 2,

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

  // CH1 Exertion
  CH1_BASE_MAX: 100,
  CH1_SPRING_THRESHOLD: 40,
  CH1_SPRING_RECOVERY_PER_10M: 5.0,
  CH1_DAMPED_RECOVERY_PER_10M: 1.5,
  CH1_HEAVY_SPEND_CAP_RATIO: 0.25,
  CH1_HEAVY_THRESHOLD: 15,

  // CH2 Acute Stress
  CH2_THRESHOLDS: Object.freeze({
    mild: 25,
    moderate: 50,
    severe: 75,
    critical: 90,
  }),
  CH2_MODERATE_CH1_DRAIN_PER_10M: 1.2,
  CH2_MODERATE_CH4_DRAIN_PER_10M: 0.8,
  CH2_SEVERE_CH1_DRAIN_PER_10M: 2.5,
  CH2_SEVERE_CH4_DRAIN_PER_10M: 2.0,
  CH2_CRITICAL_WOUND_MINUTES: 60,
  CH2_SHOCK_DECAY_PER_10M: 2.8,
  CH2_BLADDER_GAIN_PER_10M: 0.9,

  // CH3 Bodily Toll
  CH3_TREATED_HEAL_MULT: 3,
  CH3_TREATED_PAIN_MULT: 0.5,
  CH3_LETHAL_UNTREATED_SEVERITY: 10,

  // CH4 Mental Fortitude
  CH4_START: 72,
  CH4_COMPOSURE_MIN: 30,

  // Hygiene
  HYGIENE_START: 85,

  // Cargo
  GOBAG_SLOTS: 6,

  // Random hazard
  OOPSIE_RATE: 0.001,

  // Log cap
  MAX_LOG_ENTRIES: 60,
});
