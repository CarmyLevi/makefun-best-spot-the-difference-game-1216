// blinkCompare.js — Blink Compare: flicker the shifted pane back to the
// original so changed specimens jump. Holding B peeks at the original;
// the toggle blinks it. Reduced motion never flickers — it holds steady.

export const BLINK_PERIOD_MS = 600;

export function createBlinkState() {
  return { blink: false, holdOriginal: false };
}

/** Should the right pane show the original right now? */
export function blinkShowsOriginal(state, tMs, reducedMotion) {
  if (!state) return false;
  if (state.holdOriginal) return true;
  if (!state.blink || reducedMotion) return false;
  return Math.floor(tMs / BLINK_PERIOD_MS) % 2 === 0;
}

export function toggleBlink(state) {
  state.blink = !state.blink;
  return state;
}

export function blinkPeriodFor(reducedMotion) {
  return reducedMotion ? Infinity : BLINK_PERIOD_MS;
}

export function blinkLabel(state) {
  return state && state.blink ? 'Blink: on' : 'Blink compare';
}
