// model.js — the pure game model of Lumen Botanica, gathered in one place.
// The rules live in one-job modules and are re-exported here so the UI
// and the self-test import a single model: seededRng (deterministic
// seeds), specimens (36 kinds), scenes (16 glasshouses in 4 wings),
// kinds (20 named slips with subtlety/frequency ratings), huntState
// (seeded hunts + fairness), evidenceLedger (named slips filed per find),
// verdict (5 suspects, deducible accusation), fuseTimer (lantern-oil
// countdown + partial verdicts), hintRing, blinkCompare, loupe, scoring,
// modes (8 modes, 1,152 seeded hunts), gallery, codex, almanac (the
// Keeper's Almanac scale panel), living, save (v6), and the six
// Keeper's Instruments: comboMeter, chimeLadder, fuseRewind, mirrorPane
// (2,304 ways to play), parBar, hintCompass, catalogued in instruments.

export * from './seededRng.js';
export * from './specimens.js';
export * from './scenes.js';
export * from './kinds.js';
export * from './huntState.js';
export * from './verdict.js';
export * from './evidenceLedger.js';
export * from './fuseTimer.js';
export * from './hintRing.js';
export * from './blinkCompare.js';
export * from './loupe.js';
export * from './scoring.js';
export * from './modes.js';
export * from './gallery.js';
export * from './codex.js';
export * from './almanac.js';
export * from './living.js';
export * from './save.js';
export * from './comboMeter.js';
export * from './chimeLadder.js';
export * from './fuseRewind.js';
export * from './mirrorPane.js';
export * from './parBar.js';
export * from './hintCompass.js';
export * from './instruments.js';

// The honest catalogue the header, gallery and title all quote.
export const CATALOGUE = {
  scenes: 16,
  wings: 4,
  hunts: 1152,
  ways: 2304,
  differences: 7680,
  slipKinds: 20,
  modes: 8,
  suspects: 5,
  tiers: 6,
  variantsPerCell: 12,
  specimenKinds: 36,
  instruments: 6,
  line: '16 glasshouses \u00B7 2,304 ways to play \u00B7 20 rated slips \u00B7 6 Keeper instruments',
};
