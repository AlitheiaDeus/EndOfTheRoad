/**
 * Clean headless simulation facade exporting ENGINE.
 */
import * as cargo from './cargo.js';
import * as channels from './channels.js';
import * as devScene from './dev_scene.js';
import * as raid from './raid.js';
import * as rng from './rng.js';
import * as state from './state.js';
import * as world from './world.js';

export const ENGINE = Object.freeze({
  // State & Clock
  createInitialState: state.createInitialState,
  validateAndMigrateState: state.validateAndMigrateState,
  exportSaveString: state.exportSaveString,
  importSaveString: state.importSaveString,
  formatClock: state.formatClock,
  addLog: state.addLog,

  // RNG
  nextFloat: rng.nextFloat,
  nextInt: rng.nextInt,

  // 4-Channel Physiology
  getCh3CapPenalty: channels.getCh3CapPenalty,
  getEffectiveCh1Max: channels.getEffectiveCh1Max,
  getCh2Band: channels.getCh2Band,
  recomputeCh2Total: channels.recomputeCh2Total,
  getProtectionStats: channels.getProtectionStats,
  spendCh1: channels.spendCh1,
  addCondition: channels.addCondition,
  treatCondition: channels.treatCondition,
  relieveCh2: channels.relieveCh2,
  applyTimeTick: channels.applyTimeTick,
  sleepRest: channels.sleepRest,

  // Cargo & Barter
  getItemSize: cargo.getItemSize,
  getPocketCols: cargo.getPocketCols,
  resolveGrid: cargo.resolveGrid,
  canPlaceInGrid: cargo.canPlaceInGrid,
  getGoBagCapacity: cargo.getGoBagCapacity,
  getTrunkCapacity: cargo.getTrunkCapacity,
  getGridDims: cargo.getGridDims,
  addItem: cargo.addItem,
  removeItem: cargo.removeItem,
  dropItem: cargo.dropItem,
  rotateItem: cargo.rotateItem,
  moveItem: cargo.moveItem,
  placeItemAt: cargo.placeItemAt,
  toggleFoldItem: cargo.toggleFoldItem,
  equipItem: cargo.equipItem,
  unequipSlot: cargo.unequipSlot,
  openLootBox: cargo.openLootBox,
  closeLootBox: cargo.closeLootBox,
  useItem: cargo.useItem,
  destroyVehicle: cargo.destroyVehicle,
  pryJammedTrunk: cargo.pryJammedTrunk,
  repairHindrance: cargo.repairHindrance,
  getBarterValue: cargo.getBarterValue,
  isItemFavored: cargo.isItemFavored,
  executeBarter: cargo.executeBarter,

  // World, Routes, Shelters & Story Encounters
  advanceSurgeClock: world.advanceSurgeClock,
  rigFitsStop: world.rigFitsStop,
  adjustHostility: world.adjustHostility,
  expireEphemeralStops: world.expireEphemeralStops,
  outpostJob: world.outpostJob,
  canDriveForward: world.canDriveForward,
  driveForward: world.driveForward,
  pullOver: world.pullOver,
  leaveStop: world.leaveStop,
  shelterAction: world.shelterAction,
  getRigTradeInValue: world.getRigTradeInValue,
  getRigBarterPrice: world.getRigBarterPrice,
  scavengeStop: world.scavengeStop,
  useStopService: world.useStopService,
  restAtStop: world.restAtStop,
  scavengeArea: world.scavengeArea,
  enterCheckpoint: world.enterCheckpoint,
  checkpointAction: world.checkpointAction,
  triggerRoadEncounter: world.triggerRoadEncounter,
  resolveEncounterChoice: world.resolveEncounterChoice,
  closeEncounter: world.closeEncounter,
  hasItemInCargo: world.hasItemInCargo,
  resolveCampaignFinale: world.resolveCampaignFinale,
  enableEndlessMode: world.enableEndlessMode,

  // Combat & Capture
  computeRaidRoundCount: raid.computeRaidRoundCount,
  startRaid: raid.startRaid,
  selectDuelTarget: raid.selectDuelTarget,
  raidTurn: raid.raidTurn,
  resolveCapture: raid.resolveCapture,

  // Dev Scene Injector (zero-DOM)
  buildDevScene: devScene.buildDevScene,
});
