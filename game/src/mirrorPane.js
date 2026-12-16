// mirrorPane.js — Mirror Hunts: every hunt has a mirror twin.
// The shifted pane is reflected left-to-right (x -> width - x, flips
// toggled, rotations mirrored) and every difference anchor moves with
// it, so the twin is the same fair hunt seen in the glasshouse mirror:
// same slips, same royal radius, same no-overlap spacing, new eyes.
// 1,152 hunts + 1,152 mirror twins = 2,304 ways to play, each twin
// solver-verified through the same hit test the player uses.

import { PANEL_W, solve } from './huntState.js';
import { r1 } from './seededRng.js';
import { HUNTS_TOTAL } from './modes.js';

export const WAYS_TOTAL = HUNTS_TOTAL * 2; // 2304

/** Reflect one x coordinate across the pane's vertical centre line. */
export function mirrorX(x) {
  return r1(PANEL_W - x);
}

/** Reflect one specimen: position mirrored, flip toggled, rotation mirrored. */
export function mirrorObject(o) {
  return {
    ...o,
    x: mirrorX(o.x),
    flip: !o.flip,
    rot: o.rot ? (Math.PI * 2 - o.rot) % (Math.PI * 2) : 0,
  };
}

/** Reflect one difference: every anchor (and a move's destination) mirrored. */
export function mirrorDiff(d) {
  const out = { ...d, anchors: d.anchors.map((a) => ({ x: mirrorX(a.x), y: a.y })) };
  if (d.to) out.to = { x: mirrorX(d.to.x), y: d.to.y };
  return out;
}

/**
 * The mirror twin of a hunt: the original pane untouched, the shifted
 * pane reflected. Diff ids and radii are unchanged, so found state,
 * the ledger and the verdict carry straight across the toggle.
 */
export function mirrorLevel(level) {
  return {
    sceneIdx: level.sceneIdx,
    tier: level.tier,
    seed: level.seed,
    left: level.left.map((o) => ({ ...o })),
    right: level.right.map(mirrorObject),
    diffs: level.diffs.map(mirrorDiff),
    mirrored: true,
  };
}

export function isMirrored(level) {
  return !!level.mirrored;
}

/** A twin is honest only if the solver still finds every slip in it. */
export function mirrorSolvable(level) {
  const twin = mirrorLevel(level);
  return solve(twin).length === level.diffs.length;
}

/** Signature of a twin's shifted pane, for tests that prove the reflection. */
export function mirrorSignature(level) {
  return level.right.map((o) => `${o.id}:${o.x},${o.y}:${o.flip ? 1 : 0}`).join(';');
}

/** Mirroring twice returns the original pane, coordinate for coordinate. */
export function mirrorRoundTrips(level) {
  const twice = mirrorLevel(mirrorLevel(level));
  return mirrorSignature(twice) === mirrorSignature(level)
    && twice.diffs.every((d, i) => d.anchors.every((a, j) => a.x === level.diffs[i].anchors[j].x && a.y === level.diffs[i].anchors[j].y));
}

export function mirrorTwinLabel() {
  return 'MIRROR TWIN';
}
export function waysLine() {
  return `${WAYS_TOTAL.toLocaleString('en-US')} ways to play (${HUNTS_TOTAL.toLocaleString('en-US')} hunts + mirror twins)`;
}
