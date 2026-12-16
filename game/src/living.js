// living.js — living specimens and the keyboard finder.
// Living phase is a pure function of (kind, object seed, time), identical
// in both panels, so motion can never fake a difference; reduced motion
// freezes every specimen at its t=0 pose.

import { KINDS } from './specimens.js';
import { PANEL_W, PANEL_H, hitTest } from './huntState.js';
import { r1, clamp } from './seededRng.js';

const LIVING_PERIOD = { flutter: 900, swim: 2600, sway: 3200, bob: 1800, drip: 1400 };
export function livingPhase(kind, seed, tMs, reducedMotion) {
  const mode = KINDS[kind]?.living;
  if (!mode) return { dx: 0, dy: 0, rot: 0, wing: 0, phase: 0 };
  const period = LIVING_PERIOD[mode];
  const phase = reducedMotion ? (seed * 0.371) % 1 : ((tMs / period) + seed * 0.371) % 1;
  const w = Math.sin(phase * Math.PI * 2);
  const w2 = Math.sin(phase * Math.PI * 4);
  switch (mode) {
    case 'flutter': return { dx: r1(w * 5), dy: r1(w2 * 3 - 2), rot: r1(w * 0.18), wing: r1(Math.abs(w2)), phase };
    case 'swim': return { dx: r1(w * 9), dy: r1(w2 * 2), rot: r1(w * 0.1), wing: 0, phase };
    case 'sway': return { dx: r1(w * 2), dy: 0, rot: r1(w * 0.07), wing: 0, phase };
    case 'bob': return { dx: 0, dy: r1(w * 3), rot: r1(w * 0.05), wing: 0, phase };
    case 'drip': return { dx: 0, dy: r1(phase * 14), rot: 0, wing: r1(phase), phase };
    default: return { dx: 0, dy: 0, rot: 0, wing: 0, phase };
  }
}

export function livingPeriodOf(kind) {
  const mode = KINDS[kind]?.living;
  return mode ? LIVING_PERIOD[mode] : 0;
}

export function createFinder() { return { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2 }; }
export function moveFinder(f, dx, dy, fast) {
  const step = fast ? 36 : 12;
  f.x = clamp(f.x + dx * step, 8, PANEL_W - 8);
  f.y = clamp(f.y + dy * step, 8, PANEL_H - 8);
  return f;
}
export function finderMark(level, f, foundSet) {
  return hitTest(level, f.x, f.y, foundSet);
}
