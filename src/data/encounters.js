/**
 * Dynamic Story Encounters for Road Travel & Stops.
 * Focused on branching narrative choices, Background Skill Checks, and Item-unlocked paths.
 */
export const ENCOUNTERS = Object.freeze([
  // === PERMAFROST ENCOUNTERS ===
  {
    id: 'enc_frozen_tanker',
    zone: 'permafrost',
    eventCategory: 'convoy',
    title: 'Jackknifed Fuel Tanker',
    tag: 'ROAD HAZARD',
    lead: 'A rusted milk-hauler blocks two lanes of black ice. A faint diesel smell leaks from its auxiliary tank, and two figures huddle behind the cab.',
    choices: [
      {
        id: 'siphon_stealth',
        label: 'Siphon the auxiliary tank quietly',
        hint: 'Mechanics DC 3 — Gain fuel & parts without waking the crew',
        skillCheck: { skill: 'mechanics', dc: 3 },
        onSuccess: {
          text: 'You crack the bleeder valve with zero clatter and fill two jerrycans before slipping back to your rig.',
          rewards: { fuel: 28, items: ['fuel_can'], morale: 6 },
        },
        onFail: {
          text: 'The frozen valve snaps with a gunshot crack. Shouts erupt from the cab as they scramble out with pipes.',
          triggerRaid: {
            title: 'Tanker Scavengers',
            captureType: 'raider_camp',
            defenders: [
              { name: 'Frost Siphoner', hp: 40, atk: 9 },
              { name: 'Cab Lookout', hp: 36, atk: 8 },
            ],
          },
        },
      },
      {
        id: 'parley_trade',
        label: 'Flash headlights and offer a warm ration',
        hint: 'Streetwise DC 2 (or trade 1 Ration/Stew) — Win faction rep & info',
        skillCheck: { skill: 'streetwise', dc: 2 },
        onSuccess: {
          text: 'They lower their crowbars, grateful for company. They mark a sheltered pass ahead and top off your tank.',
          rewards: { fuel: 18, rep: { faction: 'ice_runners', amount: 8 }, morale: 8, clue: true },
        },
        onFail: {
          text: 'They demand a steep toll to clear the ice. You toss them a handful of scrap and edge past.',
          costs: { stamina: 10, morale: 4 },
          rewards: { fuel: 6 },
        },
      },
      {
        id: 'ram_shoulder',
        label: 'Gun it over the snowbank shoulder',
        hint: 'Tactics DC 3 — Fast bypass, risks rough jolt on failure',
        skillCheck: { skill: 'tactics', dc: 3 },
        onSuccess: {
          text: 'You feather the throttle through the drift and clear the wreck cleanly.',
          rewards: { morale: 5 },
        },
        onFail: {
          text: 'Hidden rebar jolts the axle hard as you bounce back onto the asphalt.',
          costs: { stamina: 12, morale: 6 },
        },
      },
    ],
  },
  {
    id: 'enc_ice_signal',
    zone: 'permafrost',
    eventCategory: 'wild',
    title: 'Blinking Beacon on the Ridge',
    tag: 'DISTRESS SIGNAL',
    lead: 'An amber flare sputters beside an overturned snowcat. Someone inside is tapping SOS against the frosted windshield.',
    choices: [
      {
        id: 'pry_hatch',
        label: 'Pry the jammed roof hatch open',
        hint: 'Requires Crowbar / Lug Wrench — Guaranteed rescue & stash',
        requireItem: 'pry_bar',
        onSuccess: {
          text: 'Your steel bar pops the frozen latch cleanly. Inside is a grateful Ice-Runner courier who hands over her emergency kit.',
          rewards: { items: ['hot_stew', 'hand_warmer', 'flare_stick'], rep: { faction: 'ice_runners', amount: 12 }, morale: 12 },
        },
      },
      {
        id: 'dig_door',
        label: 'Dig out the snowed-in side door',
        hint: 'Survival DC 2 — Costs stamina, rescues the trapped driver',
        skillCheck: { skill: 'survival', dc: 2 },
        onSuccess: {
          text: 'Twenty minutes of steady digging frees the door. She shares her thermos and marks a safe cache nearby.',
          costs: { stamina: 12 },
          rewards: { items: ['thermos_flask', 'field_bandage'], rep: { faction: 'ice_runners', amount: 10 }, morale: 10, clue: true },
        },
        onFail: {
          text: 'The wet snow freezes your gloves solid. You pull her out, bruised and shivering, before heading back.',
          costs: { stamina: 18 },
          rewards: { items: ['hand_warmer'], rep: { faction: 'ice_runners', amount: 6 }, morale: 4 },
        },
      },
      {
        id: 'radio_relay',
        label: 'Relay their coordinates on shortwave',
        hint: 'Requires Field Radio — Zero risk, Ice-Runners owe you one',
        requireItem: 'field_radio',
        onSuccess: {
          text: 'A patrol snowplow acknowledges within seconds. You leave a glowstick on the hood and roll on.',
          rewards: { rep: { faction: 'ice_runners', amount: 10 }, morale: 8 },
        },
      },
    ],
  },
  {
    id: 'enc_frost_toll',
    zone: 'permafrost',
    eventCategory: 'roadblock',
    title: 'Militarized Toll Barricade',
    tag: 'FACTION STANDOFF',
    lead: 'Two Ice-Runner outriders have stretched a spiked cable across the bridge. "Bridge tax," the lead rider calls, tapping a shotgun.',
    choices: [
      {
        id: 'bluff_badge',
        label: 'Claim priority Gate Union dispatch',
        hint: 'Streetwise DC 3 — Talk your way through for free',
        skillCheck: { skill: 'streetwise', dc: 3 },
        onSuccess: {
          text: 'They eye your rig, mutter about Union paperwork, and drop the cable with a salute.',
          rewards: { rep: { faction: 'checkpoint_union', amount: 5 }, morale: 7 },
        },
        onFail: {
          text: 'They don’t buy it and demand you fight or pay up.',
          triggerRaid: {
            title: 'Bridge Toll Enforcers',
            captureType: 'city_jail',
            defenders: [
              { name: 'Toll Enforcer', hp: 46, atk: 11 },
              { name: 'Bridge Spotter', hp: 38, atk: 9 },
            ],
          },
        },
      },
      {
        id: 'intimidate_tactics',
        label: 'Line up your headlights and call their bluff',
        hint: 'Tactics DC 3 — Force them to back down',
        skillCheck: { skill: 'tactics', dc: 3 },
        onSuccess: {
          text: 'Your steady nerve and weapon readiness convince them this rig isn’t worth the blood.',
          rewards: { morale: 8, items: ['shotgun_shells'] },
        },
        onFail: {
          text: 'A warning shot whizzes past your mirror before you can clear the cable!',
          costs: { morale: 8, stamina: 10 },
        },
      },
      {
        id: 'pay_fuel',
        label: 'Pour a splash of fuel into their drum',
        hint: 'Costs 10 Fuel — Smooth passage + faction goodwill',
        onSuccess: {
          text: 'They nod, unhook the chain, and toss you a tin of rations for the road.',
          costs: { fuel: 10 },
          rewards: { items: ['ration_pack'], rep: { faction: 'ice_runners', amount: 6 } },
        },
      },
    ],
  },

  // === FUNGAL OVERGROWTH ENCOUNTERS ===
  {
    id: 'enc_spore_bus',
    zone: 'fungal',
    eventCategory: 'scavenge',
    title: 'Moss-Drowned Transit Bus',
    tag: 'SALVAGE STORY',
    lead: 'Pale shelf-fungi burst through the windows of a stranded city bus. Inside, an intact medical locker glints behind creeping vines.',
    choices: [
      {
        id: 'enter_masked',
        label: 'Slip inside wearing a Respirator',
        hint: 'Requires Respirator Mask — Clean, safe medical haul',
        requireItem: 'respirator_mask',
        onSuccess: {
          text: 'Your filter hisses cleanly through the yellow haze. You pop the locker and recover pristine medical stock.',
          rewards: { items: ['first_aid_kit', 'antiseptic_vial', 'stim_ampoule'], morale: 8 },
        },
      },
      {
        id: 'hold_breath',
        label: 'Hold your breath and snatch the locker',
        hint: 'Survival DC 3 — Risk spore cough on failure',
        skillCheck: { skill: 'survival', dc: 3 },
        onSuccess: {
          text: 'In and out in twenty seconds. You clear the door with a bundle of bandages and clean water.',
          rewards: { items: ['field_bandage', 'clean_water'], morale: 5 },
        },
        onFail: {
          text: 'A spore pod ruptures in your face as you yank the latch!',
          costs: { wound: 'spore_cough', morale: 6 },
          rewards: { items: ['field_bandage'] },
        },
      },
      {
        id: 'burn_vines',
        label: 'Torch the doorway vines from outside',
        hint: 'Costs 6 Fuel — Clears spores safely, yields salvage',
        onSuccess: {
          text: 'The dry tendrils curl back in blue flame, leaving a safe path to the front rack.',
          costs: { fuel: 6 },
          rewards: { items: ['scrap_parts', 'canned_soup'], morale: 6 },
        },
      },
    ],
  },
  {
    id: 'enc_canopy_courier',
    zone: 'fungal',
    eventCategory: 'convoy',
    title: 'Ambush Under the Overpass',
    tag: 'FACTION ENCOUNTER',
    lead: 'A Canopy Folk herbalist is cornered on an overturned flatbed by two armed spore-jackers.',
    choices: [
      {
        id: 'flank_attack',
        label: 'Ambush the spore-jackers',
        hint: 'Tactics DC 2 — Rescue the herbalist & loot the raiders',
        skillCheck: { skill: 'tactics', dc: 2 },
        onSuccess: {
          text: 'You catch them cross-footed in the mud. They bolt into the undergrowth, dropping their pack.',
          rewards: { items: ['antiseptic_vial', 'jerky_pack', 'circuit_board'], rep: { faction: 'canopy_folk', amount: 14 }, morale: 12 },
        },
        onFail: {
          text: 'One of them spots you early and turns his blade toward your rig!',
          triggerRaid: {
            title: 'Spore-Jackers',
            captureType: 'raider_camp',
            defenders: [
              { name: 'Spore-Jacker', hp: 48, atk: 12 },
              { name: 'Vine Stalker', hp: 42, atk: 11 },
            ],
          },
        },
      },
      {
        id: 'distract_flare',
        label: 'Pop a decoy & wave the herbalist to your rig',
        hint: 'Streetwise DC 3 — Bloodless extraction',
        skillCheck: { skill: 'streetwise', dc: 3 },
        onSuccess: {
          text: 'She vaults onto your running board as you peel away. At the next bend she gifts you rare salves.',
          rewards: { items: ['painkillers', 'salt_pouch'], rep: { faction: 'canopy_folk', amount: 10 }, morale: 10, clue: true },
        },
        onFail: {
          text: 'You get her out, though a thrown pipe bruises your shoulder.',
          costs: { stamina: 12 },
          rewards: { rep: { faction: 'canopy_folk', amount: 8 }, morale: 6 },
        },
      },
    ],
  },

  // === DUSTBOWL ENCOUNTERS ===
  {
    id: 'enc_solar_relay',
    zone: 'dustbowl',
    eventCategory: 'scavenge',
    title: 'Half-Buried Solar Relay',
    tag: 'PRE-COLLAPSE TECH',
    lead: 'Wind scours a cracked concrete bunker. A dusty solar array still hums beside a chained steel hatch.',
    choices: [
      {
        id: 'rewire_array',
        label: 'Bypass the burnt inverter',
        hint: 'Mechanics DC 3 — Salvage high-value electronics & power',
        skillCheck: { skill: 'mechanics', dc: 3 },
        onSuccess: {
          text: 'You bridge the corroded busbar and pull a working solar bank and intact circuit boards.',
          rewards: { items: ['solar_bank', 'circuit_board', 'batteries_box'], morale: 10 },
        },
        onFail: {
          text: 'A capacitor pops in a shower of sparks, scorching your hands.',
          costs: { stamina: 14, morale: 5 },
          rewards: { items: ['copper_wire'] },
        },
      },
      {
        id: 'pick_hatch',
        label: 'Pick the rusted bunker padlock',
        hint: 'Requires Lockpick / Multi-Tool — Clean entry to the vault',
        requireItem: 'multitool',
        onSuccess: {
          text: 'Three clicks and the padlock drops. Inside sits a sealed convoy crate.',
          rewards: { items: ['transit_permit', 'pistol_ammo', 'canned_beans'], morale: 12 },
        },
      },
      {
        id: 'scout_horizon',
        label: 'Scan the dust line before touching anything',
        hint: 'Survival DC 2 — Spot hidden tripwires or landmark',
        skillCheck: { skill: 'survival', dc: 2 },
        onSuccess: {
          text: 'You spot a buried antenna line pointing straight toward the Radio Array.',
          rewards: { clue: true, items: ['clean_water'], morale: 6 },
        },
        onFail: {
          text: 'Only alkali wind and bleached scrub. You grab a few bolts and move on.',
          rewards: { items: ['nails_box'] },
        },
      },
    ],
  },
  {
    id: 'enc_dust_caravan',
    zone: 'dustbowl',
    eventCategory: 'convoy',
    title: 'Dust-Choked Breakdown',
    tag: 'CARAVAN STORY',
    lead: 'A Frontier Folk water-wagon sits tilted on a sheared axle. Its driver waves a cracked canteen from the shade.',
    choices: [
      {
        id: 'share_water',
        label: 'Give them Clean Water',
        hint: 'Requires Clean Water — Earn deep Frontier Folk trust & parts',
        requireItem: 'clean_water',
        onSuccess: {
          text: 'He drinks slowly, then insists you take his spare fuel can and a hand-drawn shortcut map.',
          rewards: { items: ['fuel_can', 'road_map'], rep: { faction: 'frontier_folk', amount: 14 }, morale: 12, clue: true },
        },
      },
      {
        id: 'weld_axle',
        label: 'Brace the sheared axle with scrap',
        hint: 'Mechanics DC 2 — Fix their wagon for a generous reward',
        skillCheck: { skill: 'mechanics', dc: 2 },
        onSuccess: {
          text: 'A ratchet strap and steel plate get them rolling. They pay in ammo and jerky.',
          costs: { stamina: 10 },
          rewards: { items: ['jerky_pack', 'shotgun_shells', 'steel_plate'], rep: { faction: 'frontier_folk', amount: 12 }, morale: 10 },
        },
        onFail: {
          text: 'The brace holds just barely. They thank you with a handful of nuts and bolts.',
          costs: { stamina: 14 },
          rewards: { items: ['scrap_parts'], rep: { faction: 'frontier_folk', amount: 6 } },
        },
      },
      {
        id: 'move_past',
        label: 'Keep rolling — can’t risk the delay',
        hint: 'No cost, slight morale dip',
        onSuccess: {
          text: 'You check your mirrors as the dust swallows the wagon.',
          costs: { morale: 4 },
        },
      },
    ],
  },

  // === ANY-ZONE ROAD STORIES ===
  {
    id: 'enc_abandoned_checkpoint',
    zone: 'any',
    eventCategory: 'roadblock',
    title: 'Unmanned Weigh Station',
    tag: 'MYSTERY',
    lead: 'A weigh-station booth swings in the wind. A still-warm mug sits beside a ledger with half-burned coordinates.',
    choices: [
      {
        id: 'read_ledger',
        label: 'Piece together the burned ledger',
        hint: 'Streetwise DC 2 — Uncover a zone landmark clue',
        skillCheck: { skill: 'streetwise', dc: 2 },
        onSuccess: {
          text: 'The ash-flecked numbers line up with your odometer. You know exactly where the landmark lies.',
          rewards: { clue: true, morale: 6 },
        },
        onFail: {
          text: 'The ink smudges in your palm, though you pocket a working lighter from the desk.',
          rewards: { items: ['pocket_lighter'] },
        },
      },
      {
        id: 'loot_locker',
        label: 'Sweep the back storage room',
        hint: 'Survival DC 2 — Find useful road gear',
        skillCheck: { skill: 'survival', dc: 2 },
        onSuccess: {
          text: 'Behind fallen drywall you uncover duct tape, rope, and a sealed ration.',
          rewards: { items: ['duct_tape', 'rope_coil', 'ration_pack'] },
        },
        onFail: {
          text: 'Picked mostly clean, save for a cracked flashlight.',
          rewards: { items: ['flashlight'] },
        },
      },
    ],
  },
]);
