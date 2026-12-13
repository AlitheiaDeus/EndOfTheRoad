export const CONFIG = {
  // All durations are strict whole integer minutes (zero fractional half-units)
  MIN_PULL_OVER: 5,
  MIN_ROLL_OUT: 5,
  MIN_PULL_IN: 10,
  MIN_LEAVE_STOP: 10,
  MIN_AREA_TRAVEL: 35,
  MIN_TRUNK_ACTION: 5,
  MIN_CAMP_SETUP: 25,
  MIN_CAMP_BREAK: 15,
  MIN_CAMP_COOK_CRAFT: 20,
  MIN_RAID: 45,
  MIN_SLEEP_CYCLE: 480,
  MIN_SERVICE_SHORT: 20,
  MIN_LABOR_SHIFT: 90,
  CH2_THRESHOLDS: { mild: 25, moderate: 50, severe: 75, critical: 90 },
  RAID_MANUAL_ROUNDS: (enemiesCount, alliesCount) =>
    Math.max(1, Math.ceil(enemiesCount / (1 + alliesCount))),
  OOPSIE_ROLL_CHANCE: 0.001,
  LANDMARK_CLUE_DISTANCE: 3
};
