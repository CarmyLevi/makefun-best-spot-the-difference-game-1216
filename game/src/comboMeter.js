// comboMeter.js — the Combo Meter: finds in a row climb a multiplier.
// Every find without a miss in between raises the combo x1 to x5; a miss
// breaks the chain back to nothing. Higher combos pay a small bonus per
// find and feed the Chime Ladder and the Fuse Rewind, so the meter is
// the heartbeat the other Keeper's Instruments read.

export const COMBO_MAX = 5;
export const COMBO_BONUS_PER_STEP = 10;

/** Multiplier for a chain of consecutive finds: x1, x2, ... capped at x5. */
export function multiplierFor(chain) {
  return Math.min(COMBO_MAX, Math.max(1, Math.floor(chain) || 1));
}
/** Bonus points one find pays at this chain length. */
export function comboBonusFor(chain) {
  return (multiplierFor(chain) - 1) * COMBO_BONUS_PER_STEP;
}

export function createCombo() {
  return { chain: 0, best: 0, bonusPts: 0 };
}

/**
 * Register a find. Returns what the HUD and the other instruments need:
 * the new chain, its multiplier, the bonus this find paid, and whether
 * this find is the one that first reaches x4 (the rewind threshold).
 */
export function applyComboFind(combo) {
  combo.chain++;
  combo.best = Math.max(combo.best, combo.chain);
  const multiplier = multiplierFor(combo.chain);
  const bonus = comboBonusFor(combo.chain);
  combo.bonusPts += bonus;
  return { chain: combo.chain, multiplier, bonus, reachedFour: combo.chain === 4 };
}

/** A miss breaks the chain; the best chain of the hunt is kept. */
export function applyComboMiss(combo) {
  combo.chain = 0;
  return { chain: 0, multiplier: multiplierFor(0), bonus: 0, reachedFour: false };
}

/** The meter's five segments as fill fractions, for a bar that breathes. */
export function comboSegments(combo) {
  const st = comboState(combo);
  return st.segments.map((lit, i) => ({
    step: i + 1,
    lit,
    fill: lit ? 1 : 0,
    isRewindStep: i + 1 === 4,
  }));
}

/** Finds still needed to bank the rewind token (0 once x4 is reached). */
export function findsToRewind(combo) {
  return Math.max(0, 4 - combo.chain);
}

/** HUD-ready combo state: label, lit segments and the running bonus. */
export function comboState(combo) {
  const multiplier = multiplierFor(combo.chain);
  return {
    chain: combo.chain,
    multiplier,
    best: combo.best,
    bonusPts: combo.bonusPts,
    label: `COMBO x${multiplier}`,
    segments: Array.from({ length: COMBO_MAX }, (_, i) => combo.chain > 0 && i < multiplier),
  };
}
