export const CONFIG = {
  TICKS_PER_AREA_TRAVEL: 2,
  TICKS_PER_RAID: 4,
  TICKS_PER_SLEEP_CYCLE: 8,
  CH2_THRESHOLDS: { mild: 25, moderate: 50, severe: 75, critical: 90 },
  RAID_MANUAL_ROUNDS: (enemiesCount, alliesCount) =>
    Math.max(1, Math.ceil(enemiesCount / (1 + alliesCount))),
  OOPSIE_ROLL_CHANCE: 0.001,
  ZONE_AREA_RANGE: [6, 9],
  LANDMARK_CLUE_DISTANCE: 3
};
