import { VEHICLES } from "../data/vehicles.js";
import { ZONES, ZONE_ORDER } from "../data/zones.js";
import { generateArea } from "./world.js";

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

export function pushLog(state, text, tone = "normal") {
  state.log.unshift({
    tick: state.world_state.time_ticks,
    text,
    tone
  });
  if (state.log.length > 60) state.log.length = 60;
}

export function createInitialState(opts = {}) {
  const preset = opts.preset === "tricycle" ? "rusty_tricycle" : "delivery_moped";
  const zoneId = opts.zone && ZONES[opts.zone] ? opts.zone : "frosted_over";
  const z = ZONES[zoneId];
  const veh = VEHICLES[preset];
  const zoneLen = opts.zoneLength || 7;

  const state = {
    version: "0.2.0",
    player_state: {
      channels: {
        ch1_exertion: {
          current: 86,
          current_max: 96,
          base_max: 100,
          curve_mode: "spring",
          recent_heavy_spend: 0,
          decay_accum: 0,
          stim_buffer_ticks: 0
        },
        ch2_acute_stress: {
          value: 14,
          sources: { pain: 0, temperature: 6, bladder: 8, breath: 0, shock: 0 },
          acute_pain: 0,
          suppression: 0,
          suppression_ticks: 0,
          overflow_ticks: 0
        },
        ch3_bodily_toll: [],
        ch4_mental_fortitude: {
          current: 74,
          max: 100,
          consecutive_bad_rolls: 0
        }
      },
      hygiene: 76,
      equipped_mask: false,
      equipped_gear: {
        mask: false,
        weapon: null,
        armor: null,
        shelter: null
      },
      reputation: {
        checkpoint_union: 10,
        iron_marauders: -5,
        frontier_folk: 5,
        ash_cult: 0
      },
      inventory: {
        passenger_go_bag: preset === "rusty_tricycle"
          ? ["bandage", "canteen_full", "flare"]
          : ["bandage", "canteen_full", "flare", "painkiller"],
        vehicle_trunk: preset === "rusty_tricycle"
          ? ["ration_pack", "hand_warmer"]
          : ["jerrycan", "spare_parts", "ration_pack", "cloth_mask", "hand_warmer"]
      }
    },
    vehicle_state: {
      chassis_id: preset,
      integrity: veh.max_integrity,
      fuel: preset === "rusty_tricycle" ? 0 : 60,
      is_live_in_shelter: veh.is_live_in_shelter,
      mounts: []
    },
    world_state: {
      time_ticks: 8,
      current_zone: zoneId,
      zone_area_index: 1,
      zone_length: zoneLen,
      area_counter: 1,
      weather: z.weathers[0],
      active_landmark_target: null,
      discovered_landmarks: [],
      zone_cycle_index: ZONE_ORDER.indexOf(zoneId),
      checkpoint_unlocked: false
    },
    currencies: {
      kiln_marks: 25,
      union_scrip: 0
    },
    current_area: null,
    active_stop: null,
    active_raid: null,
    pending_capture: null,
    log: []
  };

  state.current_area = generateArea(state, false);
  pushLog(state, `Rolled onto the ${z.name} road in a ${veh.name}.`, "atlas");
  return state;
}

export function exportSaveString(state) {
  return JSON.stringify(state, null, 2);
}

export function importSaveString(jsonStr) {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || !parsed.player_state || !parsed.vehicle_state || !parsed.world_state) {
    throw new Error("Invalid Sledline save JSON schema.");
  }
  if (parsed.player_state.reputation && parsed.player_state.reputation.ash_cult === undefined) {
    parsed.player_state.reputation.ash_cult = 0;
  }
  if (!parsed.player_state.equipped_gear) {
    parsed.player_state.equipped_gear = {
      mask: Boolean(parsed.player_state.equipped_mask),
      weapon: null,
      armor: null,
      shelter: null
    };
  }
  return parsed;
}
