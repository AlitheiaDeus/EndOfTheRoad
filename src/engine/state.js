import { VEHICLES } from "../data/vehicles.js";
import { ZONES, ZONE_ORDER } from "../data/zones.js";
import { generateArea } from "./world.js";

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

export function formatClock(totalMinutes) {
  const mins = Math.max(0, Math.floor(totalMinutes));
  const day = Math.floor(mins / 1440) + 1;
  const rem = mins % 1440;
  const hh = String(Math.floor(rem / 60)).padStart(2, "0");
  const mm = String(rem % 60).padStart(2, "0");
  return `Day ${day} · ${hh}:${mm}`;
}

export function pushLog(state, text, tone = "normal") {
  state.log.unshift({
    minutes: state.world_state.time_minutes,
    text,
    tone
  });
  if (state.log.length > 60) state.log.length = 60;
}

export function createDefaultEquipment() {
  return {
    slots: {
      head: "moped_helmet",
      upper_face: "moped_helmet",
      lower_face: "cloth_mask",
      over: "rain_jacket",
      torso: "work_shirt",
      legs: "canvas_trousers",
      feet: "work_boots",
      pack: "courier_satchel"
    },
    accessories: []
  };
}

export function createInitialState(opts = {}) {
  // Always start on the Delivery Moped (Tricycle is strictly a mid-run wreck fallback!)
  const preset = "delivery_moped";
  const zoneId =
    opts.zone && ZONES[opts.zone]
      ? opts.zone
      : ZONE_ORDER[Math.floor(Math.random() * ZONE_ORDER.length)];
  const z = ZONES[zoneId];
  const veh = VEHICLES[preset];
  const equipment = createDefaultEquipment();

  const state = {
    version: "0.4.0",
    theme_mode: "dark",
    player_state: {
      channels: {
        ch1_exertion: {
          current: 88,
          current_max: 96,
          base_max: 100,
          curve_mode: "spring",
          recent_heavy_spend: 0,
          decay_accum: 0,
          stim_buffer_minutes: 0
        },
        ch2_acute_stress: {
          value: 10,
          sources: { pain: 0, temperature: 4, bladder: 6, breath: 0, shock: 0 },
          acute_pain: 0,
          suppression: 0,
          suppression_minutes: 0,
          overflow_blocks: 0
        },
        ch3_bodily_toll: [],
        ch4_mental_fortitude: {
          current: 76,
          max: 100,
          consecutive_bad_rolls: 0
        }
      },
      hygiene: 82,
      equipped_mask: true,
      equipment,
      alien_allegiance: null,
      locked_hostile_factions: [],
      reputation: {
        checkpoint_union: 5,
        iron_marauders: -5,
        frontier_folk: 5,
        ash_cult: 0,
        alien_enclave: 0,
        alien_directorate: 0
      },
      // Grounded courier starter loadout (no spare 5L jerrycan, no magic plasma-burn bandage!)
      inventory: {
        passenger_go_bag: ["water_bottle", "snack_bar", "adhesive_bandages", "pocket_lighter"],
        vehicle_trunk: ["undelivered_parcel", "duct_tape", "rag"]
      }
    },
    vehicle_state: {
      chassis_id: preset,
      integrity: veh.max_integrity,
      fuel: 48,
      is_live_in_shelter: veh.is_live_in_shelter,
      mounts: []
    },
    world_state: {
      time_minutes: 480, // Day 1 · 08:00 (strict integer minutes)
      minute_accum: 0,
      travel_state: "cruising", // cruising | pulled_over | camped | at_stop
      camp_sheltered: false,
      current_zone: zoneId,
      hostility: "calm",
      zone_area_index: 1,
      area_counter: 1,
      weather: z.weathers[0],
      settlement: null,
      active_landmark_target: null,
      discovered_landmarks: [],
      zone_cycle_index: ZONE_ORDER.indexOf(zoneId)
    },
    faction_points: {
      checkpoint_union: 15,
      iron_marauders: 0,
      ash_cult: 0,
      alien_enclave: 0,
      alien_directorate: 0
    },
    current_area: null,
    active_stop: null,
    active_raid: null,
    pending_capture: null,
    log: []
  };

  state.current_area = generateArea(state);
  pushLog(state, `Shift cut short. Rolled out into ${z.name} on your ${veh.name}.`, "atlas");
  return state;
}

export function exportSaveString(state) {
  return JSON.stringify(state, null, 2);
}

export function importSaveString(jsonStr) {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || !parsed.player_state || !parsed.vehicle_state || !parsed.world_state) {
    throw new Error("Invalid MyLongDrive save JSON schema.");
  }
  if (!parsed.player_state.equipment) parsed.player_state.equipment = createDefaultEquipment();
  if (!Array.isArray(parsed.player_state.locked_hostile_factions)) {
    parsed.player_state.locked_hostile_factions = [];
  }
  if (typeof parsed.world_state.time_minutes !== "number") {
    parsed.world_state.time_minutes = (parsed.world_state.time_ticks || 8) * 60;
  }
  if (!parsed.world_state.travel_state) {
    parsed.world_state.travel_state = parsed.active_stop ? "at_stop" : "cruising";
  }
  if (!parsed.world_state.hostility) parsed.world_state.hostility = "calm";
  if (!ZONES[parsed.world_state.current_zone]) parsed.world_state.current_zone = ZONE_ORDER[0];
  if (!parsed.faction_points) {
    parsed.faction_points = { checkpoint_union: 15, iron_marauders: 0, ash_cult: 0, alien_enclave: 0, alien_directorate: 0 };
  }
  if (!parsed.theme_mode) parsed.theme_mode = "dark";
  return parsed;
}
