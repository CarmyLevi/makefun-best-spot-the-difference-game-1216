// chimeLadder.js — the Chime Ladder: glasshouse chimes that climb.
// Each find rings one note of a five-step pentatonic ladder, higher as
// the combo climbs; the fourth find rings the rewind chime, a little
// descending sweep that tells the keeper a rewind token was banked.
// This module is pure pitch logic (no audio context), so the self-test
// can prove every note; main.js plays the sequence through WebAudio.

import { COMBO_MAX, multiplierFor } from './comboMeter.js';

// Pentatonic ratios above the scene root: C D E G A.
export const CHIME_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const CHIME_NAMES = ['C', 'D', 'E', 'G', 'A'];
export const REWIND_STEP = 4; // the fourth find rings the rewind chime

/** The pitch one find rings at this combo: step, ratio, frequency, rewind flag. */
export function pitchForCombo(combo, root = 262) {
  const step = multiplierFor(combo);
  const ratio = CHIME_RATIOS[step - 1];
  return { step, ratio, freq: root * ratio, rewind: combo >= REWIND_STEP };
}

/**
 * The notes to play for one find: the ladder note plus its glass
 * harmonic, and — from the fourth find on — the rewind sweep that
 * falls back down the ladder. Pure data; main.js schedules it.
 */
export function chimeSequence(combo, root = 262) {
  const p = pitchForCombo(combo, root);
  const notes = [
    { freq: p.freq, delay: 0, dur: 0.5, gain: 0.14, type: 'sine' },
    { freq: p.freq * 2, delay: 0, dur: 0.3, gain: 0.05, type: 'triangle' },
  ];
  if (p.rewind) {
    [3, 2, 1].forEach((step, i) => {
      notes.push({ freq: root * CHIME_RATIOS[step - 1], delay: 0.09 * (i + 1), dur: 0.34, gain: 0.09, type: 'sine' });
    });
  }
  return notes;
}

/** The five ladder rungs for the HUD: which are lit at this combo. */
export function ladderState(combo) {
  const lit = combo > 0 ? multiplierFor(combo) : 0;
  return CHIME_RATIOS.map((ratio, i) => ({
    step: i + 1,
    name: CHIME_NAMES[i],
    ratio,
    lit: i < lit,
    isRewindStep: i + 1 === REWIND_STEP,
  }));
}

/** The rewind sweep alone, for the moment a token is spent. */
export function rewindChimeNotes(root = 262) {
  return [1, 2, 3, 4].map((step, i) => ({
    freq: root * CHIME_RATIOS[step - 1],
    delay: i * 0.07,
    dur: 0.4,
    gain: 0.1,
    type: 'sine',
  }));
}

/** Every ladder frequency at a scene root, low to high (test + tuning aid). */
export function ladderFrequencies(root = 262) {
  return CHIME_RATIOS.map((r) => root * r);
}

export function ladderLabel(combo) {
  if (!combo) return 'CHIME LADDER';
  return combo >= REWIND_STEP ? `CHIME x${multiplierFor(combo)} \u00B7 rewind chime` : `CHIME x${multiplierFor(combo)}`;
}
export { COMBO_MAX };
