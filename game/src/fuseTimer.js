// fuseTimer.js — the lantern-oil fuse that puts time pressure in the frame.
// Every timed hunt burns a visible fuse: a shrinking oil bar and a
// countdown the keeper can feel. When the oil runs out the hunt ends and
// the keeper delivers a partial verdict on the slips already filed.

import { clamp } from './seededRng.js';
import { TIERS } from './huntState.js';

/** Fuse length for a hunt: tier oil for campaign hunts, mode oil otherwise. */
export function fuseSecondsFor({ mode, tier = 0, levelIndex = 0 }) {
  switch (mode) {
    case 'campaign': case 'mastery': return TIERS[clamp(tier, 0, 5)].fuseSec;
    case 'daily': return 120;
    case 'fuse': return Math.max(35, 60 - levelIndex * 3);
    case 'blitz': return 120;
    case 'patrol': return 90;
    case 'endless': return Math.max(45, 95 - 5 * levelIndex);
    default: return null; // zen: no fuse, no pressure
  }
}

export function createFuse(totalSec) {
  if (!totalSec || totalSec <= 0) return null;
  return { total: totalSec, left: totalSec, expired: false };
}

/** Burn dt seconds of oil. Returns the fuse state for the HUD. */
export function tickFuse(fuse, dt) {
  if (!fuse) return null;
  if (!fuse.expired) {
    fuse.left = Math.max(0, fuse.left - Math.max(0, dt));
    if (fuse.left <= 0) fuse.expired = true;
  }
  return fuseState(fuse);
}

export function fuseState(fuse) {
  if (!fuse) return null;
  const fraction = clamp(fuse.left / Math.max(1, fuse.total), 0, 1);
  return {
    left: fuse.left,
    total: fuse.total,
    fraction,
    expired: fuse.expired,
    urgent: !fuse.expired && fuse.left <= 15,
    label: formatCountdown(fuse.left),
  };
}

export function formatCountdown(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Clearing a pair before the oil dies pays for the oil left in the lantern. */
export function fuseBonusFor(fuse) {
  if (!fuse || fuse.expired) return 0;
  return Math.floor(fuse.left) * 2;
}

/** Fuse bar colour: green oil, amber warning, red last seconds. */
export function fuseColor(fraction) {
  if (fraction > 0.45) return '#7fb069';
  if (fraction > 0.2) return '#e8a020';
  return '#d64545';
}

/** A miss in a fuse hunt sputters the lantern: five seconds of oil gone. */
export const FUSE_MISS_PENALTY = 5;
export function sputterFuse(fuse) {
  if (!fuse || fuse.expired) return fuse;
  fuse.left = Math.max(0, fuse.left - FUSE_MISS_PENALTY);
  if (fuse.left <= 0) fuse.expired = true;
  return fuse;
}
