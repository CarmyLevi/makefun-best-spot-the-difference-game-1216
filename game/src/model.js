// model.js — the pure game model of Lumen Botanica, gathered in one place.
// The rules live in one-job modules and are re-exported here so the UI
// and the self-test import a single model: seededRng (deterministic
// seeds), specimens (32 kinds), scenes (12 glasshouses), kinds (20 named
// slips), huntState (seeded hunts + fairness), evidenceLedger (named
// slips filed per find), verdict (5 suspects, deducible accusation),
// fuseTimer (lantern-oil countdown + partial verdicts), hintRing,
// blinkCompare, loupe, scoring, modes (8 modes, 864 seeded hunts),
// gallery, codex, living and save.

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
export * from './living.js';
export * from './save.js';

// The honest catalogue the header, gallery and title all quote.
export const CATALOGUE = {
  scenes: 12,
  hunts: 864,
  differences: 5760,
  slipKinds: 20,
  modes: 8,
  suspects: 5,
  tiers: 6,
  variantsPerCell: 12,
  line: '12 glasshouses \u00B7 864 seeded hunts \u00B7 20 named slips \u00B7 8 modes \u00B7 fuse-timer verdicts',
};
