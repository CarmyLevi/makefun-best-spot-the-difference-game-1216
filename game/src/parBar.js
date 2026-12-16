// parBar.js — the Par Bar: a keeper's pace, graded live.
// Every hunt carries a par time (nine seconds per hidden slip) and the
// bar projects the finish from the current pace: find half the slips
// in half the par and the grade reads A. S is a keeper ahead of par,
// C is a keeper the lantern is outrunning.

import { TIERS } from './huntState.js';
import { formatCountdown } from './fuseTimer.js';
import { clamp } from './seededRng.js';

export const PAR_SECONDS_PER_DIFF = 9;
export const GRADES = ['S', 'A', 'B', 'C'];

export function parSecondsForDiffs(diffs) {
  return diffs * PAR_SECONDS_PER_DIFF;
}
export function parSecondsForTier(tier) {
  return parSecondsForDiffs(TIERS[clamp(tier, 0, TIERS.length - 1)].diffs);
}
export function parSecondsForLevel(level) {
  return parSecondsForDiffs(level.diffs.length);
}

/** Projected finish time if the current find pace holds; null before any find. */
export function projectedSeconds({ elapsed, found, total }) {
  if (!found || found <= 0 || !total) return null;
  return (elapsed * total) / found;
}

/** Grade a projected finish against par: S ahead, A on par, B behind, C lost. */
export function gradeForProjection(projected, parSec) {
  if (projected === null || projected === undefined) return '\u2014';
  if (projected <= parSec * 0.8) return 'S';
  if (projected <= parSec) return 'A';
  if (projected <= parSec * 1.3) return 'B';
  return 'C';
}

export function gradeColor(grade) {
  return { S: '#f2c14e', A: '#7fb069', B: '#e8a020', C: '#d64545' }[grade] || 'rgba(247,242,226,0.6)';
}

/** Par for every tier, for the Gallery ladder and the self-test. */
export function parTable() {
  return TIERS.map((t, tier) => ({ tier, name: t.name, diffs: t.diffs, parSec: parSecondsForTier(tier), parLabel: formatCountdown(parSecondsForTier(tier)) }));
}

/** Seconds of pace in hand (negative: seconds behind par pace). */
export function paceDelta({ elapsed, found, total, level = null, tier = 0 }) {
  const parSec = level ? parSecondsForLevel(level) : parSecondsForTier(tier);
  const projected = projectedSeconds({ elapsed, found, total });
  return projected === null ? null : Math.round(parSec - projected);
}

/** HUD-ready par state: par label, live grade, bar fraction and the full line. */
export function parState({ level = null, tier = 0, elapsed = 0, found = 0, total = 0 }) {
  const parSec = level ? parSecondsForLevel(level) : parSecondsForTier(tier);
  const projected = projectedSeconds({ elapsed, found, total: total || (level ? level.diffs.length : 0) });
  const grade = gradeForProjection(projected, parSec);
  const parLabel = formatCountdown(parSec);
  return {
    parSec,
    parLabel,
    projected,
    grade,
    fraction: clamp(elapsed / Math.max(1, parSec), 0, 1),
    label: grade === '\u2014' ? `PAR ${parLabel} \u00B7 find one to set pace` : `PAR ${parLabel} \u00B7 GRADE ${grade} pace`,
  };
}
