// codex.js — the Codex of 20 Named Slips: every slip kind catalogued with
// a before/after specimen pair, an example slip sentence, the curator
// whose signature it bears, and its subtlety/frequency ratings (subtlety
// from the kind table, frequency from the tier favour weights, so the
// bars read the real generator). The examples are real specimen states
// the painters render, so the codex shows exactly what hunts hide.

import { DIFF_KINDS, DIFF_LABELS, slipRatings, ratingBar } from './kinds.js';
import { DIFF_TO_SUSPECT, SUSPECT_BY_ID } from './verdict.js';

function specimen(kind, over = {}) {
  return {
    id: 'codex', kind, x: 0, y: 0, s: 44, c: 0, flip: false, detail: 5, bloom: 1,
    rot: 0, pattern: 0, seed: 777, z: 0,
    tint: 0, vflip: false, wilt: 0, phase: 1, phaseMark: false, shadow: 0, glow: 0, orbit: null,
    ...over,
  };
}

// One honest example per kind: the same specimen before and after the slip.
const EXAMPLES = {
  vanish: { before: [specimen('tulip', { c: 2 })], after: [], slip: 'tulip vanished from the pane' },
  duplicate: { before: [specimen('bee')], after: [specimen('bee', { x: -16 }), specimen('bee', { x: 18, seed: 778 })], slip: 'a second bee appeared' },
  recolor: { before: [specimen('tulip', { c: 0 })], after: [specimen('tulip', { c: 2 })], slip: 'tulip turned pink' },
  tint: { before: [specimen('orchid')], after: [specimen('orchid', { tint: 1 })], slip: 'orchid took a warm amber tint' },
  resize: { before: [specimen('mushroom', { s: 46 })], after: [specimen('mushroom', { s: 30 })], slip: 'mushroom shrank a size smaller' },
  mirror: { before: [specimen('wateringcan')], after: [specimen('wateringcan', { flip: true })], slip: 'watering can mirrored left-for-right' },
  flip: { before: [specimen('label')], after: [specimen('label', { vflip: true })], slip: 'specimen label flipped upside down' },
  move: { before: [specimen('snail', { x: -14 })], after: [specimen('snail', { x: 16 })], slip: 'snail moved house' },
  swap: { before: [specimen('label', { x: -18, s: 38 }), specimen('pot', { x: 18, s: 38 })], after: [specimen('pot', { x: -18, s: 38 }), specimen('label', { x: 18, s: 38 })], slip: 'specimen label and pot traded places' },
  count: { before: [specimen('sunflower', { detail: 7 })], after: [specimen('sunflower', { detail: 5 })], slip: 'sunflower petals: 7\u21925' },
  detail: { before: [specimen('hygrometer', { detail: 2 })], after: [specimen('hygrometer', { detail: 5 })], slip: 'hygrometer needle swung: 2\u21925' },
  bloom: { before: [specimen('tulip', { bloom: 0, c: 2 })], after: [specimen('tulip', { bloom: 1, c: 2 })], slip: 'tulip bud opened early' },
  wilt: { before: [specimen('lily')], after: [specimen('lily', { wilt: 1 })], slip: 'lily wilted and drooped' },
  rotate: { before: [specimen('label')], after: [specimen('label', { rot: Math.PI / 2 })], slip: 'specimen label turned a quarter-turn' },
  pattern: { before: [specimen('mushroom', { pattern: 0 })], after: [specimen('mushroom', { pattern: 2 })], slip: 'mushroom surface: plain\u2192spotted' },
  phase: { before: [specimen('lantern', { phaseMark: true, phase: 1 })], after: [specimen('lantern', { phaseMark: true, phase: 4 })], slip: 'lantern crescent phase shifted' },
  shadow: { before: [specimen('pot')], after: [specimen('pot', { shadow: 1 })], slip: 'pot\u2019s shadow slid sideways' },
  glow: { before: [specimen('lantern')], after: [specimen('lantern', { glow: 1 })], slip: 'lantern began to glow' },
  'pair-break': { before: [specimen('tulip', { x: -16, c: 2, s: 40 }), specimen('tulip', { x: 16, c: 2, s: 40 })], after: [specimen('tulip', { x: -16, c: 1, s: 40 }), specimen('tulip', { x: 16, c: 2, s: 40 })], slip: 'twin tulips no longer match' },
  orbit: { before: [specimen('bee', { orbit: 0 })], after: [specimen('bee', { orbit: 2 })], slip: 'bee\u2019s orbiting mote crossed over' },
};

export function codexEntries() {
  return DIFF_KINDS.map((k) => {
    const ex = EXAMPLES[k.id];
    const suspect = SUSPECT_BY_ID[DIFF_TO_SUSPECT[k.id]];
    const ratings = slipRatings(k.id);
    return {
      id: k.id,
      name: k.name,
      subtle: k.subtle,
      subtlety: ratings.subtlety,
      frequency: ratings.frequency,
      favourTiers: ratings.favourTiers,
      subtletyBar: ratingBar(ratings.subtlety),
      frequencyBar: ratingBar(ratings.frequency),
      tell: k.tell,
      label: DIFF_LABELS[k.id],
      slipExample: ex.slip,
      before: ex.before,
      after: ex.after,
      suspectId: suspect.id,
      suspectName: suspect.name,
      suspectIcon: suspect.icon,
      suspectColor: suspect.color,
    };
  });
}

export function codexBySuspect(suspectId) {
  return codexEntries().filter((e) => e.suspectId === suspectId);
}
export function subtleCodexEntries() {
  return codexEntries().filter((e) => e.subtle);
}

export function codexExample(kindId) {
  return codexEntries().find((e) => e.id === kindId) || null;
}

/** The subtlest slips first, for keepers studying the Master Keeper tier. */
export function codexBySubtlety() {
  return [...codexEntries()].sort((a, b) => b.subtlety - a.subtlety || b.frequency - a.frequency || a.name.localeCompare(b.name));
}
