// almanac.js — the Keeper's Almanac: the glasshouse's scale on one panel.
// Every number is computed from the catalogue data itself (scenes, tiers,
// variants, slip kinds, suspects, modes, specimen kinds), so the panel
// can never quote a hunt the generator cannot build. The gallery screen
// renders it beside the tier ladder, where a keeper reads the whole case
// at a glance: 16 glasshouses, 1,152 hunts, 7,680 differences.

import { SCENES, WINGS } from './scenes.js';
import { TIERS } from './huntState.js';
import { DIFF_KINDS, SUBTLE_KINDS } from './kinds.js';
import { SUSPECTS } from './verdict.js';
import { HUNTS_TOTAL, DIFFS_TOTAL, HUNTS_PER_SCENE, VARIANTS_PER_CELL, MODES } from './modes.js';
import { specimenCatalogue } from './specimens.js';
import { WAYS_TOTAL } from './mirrorPane.js';
import { INSTRUMENTS } from './instruments.js';

export function almanacData() {
  const specimens = specimenCatalogue();
  return {
    glasshouses: SCENES.length,
    wings: WINGS.length,
    hunts: HUNTS_TOTAL,
    ways: WAYS_TOTAL,
    instruments: INSTRUMENTS.length,
    differences: DIFFS_TOTAL,
    huntsPerGlasshouse: HUNTS_PER_SCENE,
    tiers: TIERS.length,
    variantsPerCell: VARIANTS_PER_CELL,
    slipKinds: DIFF_KINDS.length,
    subtleKinds: SUBTLE_KINDS.length,
    suspects: SUSPECTS.length,
    modes: MODES.length,
    specimenKinds: specimens.kinds,
    twilightSpecimens: specimens.twilight,
    chapters: SCENES.length,
    starsTotal: SCENES.length * TIERS.length * 3,
    equation: `${SCENES.length} glasshouses \u00D7 ${TIERS.length} tiers \u00D7 ${VARIANTS_PER_CELL} seeded variants = ${HUNTS_TOTAL.toLocaleString('en-US')} hunts`,
  };
}

/** The Almanac as label/value rows for the gallery panel, in reading order. */
export function almanacRows() {
  const a = almanacData();
  return [
    ['Seeded hunts', a.hunts.toLocaleString('en-US')],
    ['Ways to play', a.ways.toLocaleString('en-US')],
    ['Differences hidden', a.differences.toLocaleString('en-US')],
    ['Glasshouses', `${a.glasshouses} in ${a.wings} wings`],
    ['Named slip kinds', `${a.slipKinds} (${a.subtleKinds} subtle)`],
    ['Curator suspects', String(a.suspects)],
    ['Ways to hunt', `${a.modes} modes`],
    ['Keeper instruments', String(a.instruments)],
    ['Specimen kinds', `${a.specimenKinds} painted`],
    ['Stars to earn', String(a.starsTotal)],
  ];
}

/** Per-wing scale for the Almanac footer: hunts and differences per wing. */
export function wingAlmanac() {
  const diffsPerScene = VARIANTS_PER_CELL * TIERS.reduce((sum, t) => sum + t.diffs, 0);
  return WINGS.map((w) => ({
    name: w.name,
    glasshouses: w.scenes.length,
    hunts: w.scenes.length * HUNTS_PER_SCENE,
    differences: w.scenes.length * diffsPerScene,
    note: w.note,
  }));
}

export function almanacLine() {
  const a = almanacData();
  return `${a.hunts.toLocaleString('en-US')} hunts \u00B7 ${a.ways.toLocaleString('en-US')} ways to play \u00B7 ${a.differences.toLocaleString('en-US')} differences \u00B7 ${a.slipKinds} named slips \u00B7 ${a.suspects} suspects \u00B7 ${a.modes} modes \u00B7 ${a.instruments} instruments`;
}
