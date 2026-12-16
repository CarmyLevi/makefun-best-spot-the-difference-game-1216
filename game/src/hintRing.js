// hintRing.js — two-stage hints: a glowing quarter, then a ringed specimen.
// Hints never point at the last remaining difference, and a free pity hint
// arrives after 6 misses or 45 stuck seconds. Hint charges refill on a
// 20-second cooldown and cap at the keeper's bank size.

import { quadrantOf } from './huntState.js';

export function remainingDiffs(level, foundSet) {
  return level.diffs.filter((d) => !foundSet.has(d.id));
}
/** Two-stage hint target. Never the last remaining diff: with one left, no hint. */
export function pickHint(level, foundSet) {
  const rem = remainingDiffs(level, foundSet);
  if (rem.length <= 1) return null;
  return rem[0];
}
export function hintQuadrant(diff) {
  return quadrantOf(diff.anchors[0].x, diff.anchors[0].y);
}
export function pityReady({ missesSinceFind, stuckSec }) {
  return missesSinceFind >= 6 || stuckSec >= 45;
}
export function createHintBank(maxCharges) {
  return { charges: maxCharges, max: maxCharges, lastRefillSec: 0 };
}
export function updateHintBank(bank, nowSec) {
  const gained = Math.floor((nowSec - bank.lastRefillSec) / 20);
  if (gained > 0) {
    bank.charges = Math.min(bank.max, bank.charges + gained);
    bank.lastRefillSec += gained * 20;
  }
  return bank;
}
export function hintStageLabel(stage, charges, pity) {
  if (stage === 1) return 'Hint: ring it';
  if (pity) return 'Pity hint (free)';
  return `Hint (${charges})`;
}

export function spendHint(bank, free) {
  if (free) return true;
  if (bank.charges <= 0) return false;
  bank.charges--;
  return true;
}
