// verdict.js — the five curator suspects and the deducible verdict.
// Each of the 20 slip kinds is one curator's signature hand (four kinds
// per curator), so every find files evidence against one suspect. The
// culprit is whoever the full ledger points to most; counting the ledger
// always deduces the verdict, and a tie at the top accuses fairly.

import { SCENES, CHAPTERS } from './scenes.js';
import { TIERS } from './huntState.js';

export const SUSPECTS = [
  { id: 'vera', name: 'Vera Vane', role: 'Head of Colour', signature: 'recolor', color: '#e86aa8', icon: '\u25CF', motto: 'A petal out of place is a petal improved.' },
  { id: 'tomas', name: 'Tomas Turn', role: 'Keeper of Angles', signature: 'rotate', color: '#4a9dd8', icon: '\u25B2', motto: 'Everything reads better a quarter-turn on.' },
  { id: 'mira', name: 'Mira Mott', role: 'Pattern Archivist', signature: 'pattern', color: '#f28c28', icon: '\u25A0', motto: 'Plain surfaces are just patterns that gave up.' },
  { id: 'otto', name: 'Otto Omen', role: 'Night Registrar', signature: 'swap', color: '#57b06e', icon: '\u25C6', motto: 'Two specimens, two homes — who is counting?' },
  { id: 'ines', name: 'Ines Idle', role: 'Bud Tender', signature: 'bloom', color: '#b565d8', icon: '\u273F', motto: 'I only ever open what was about to open.' },
];
export const SUSPECT_BY_ID = Object.fromEntries(SUSPECTS.map((s) => [s.id, s]));

// Each of the 20 slip kinds is one curator's signature hand.
export const DIFF_TO_SUSPECT = {
  recolor: 'vera', tint: 'vera', resize: 'vera', glow: 'vera',
  rotate: 'tomas', mirror: 'tomas', flip: 'tomas', orbit: 'tomas',
  pattern: 'mira', count: 'mira', detail: 'mira', phase: 'mira',
  swap: 'otto', move: 'otto', vanish: 'otto', 'pair-break': 'otto',
  bloom: 'ines', wilt: 'ines', duplicate: 'ines', shadow: 'ines',
};
/** One-line case progress for headers: right calls out of all 96 cells. */
export function caseFileLine(save) {
  const ms = mysteryState(save);
  return `${ms.closed}/${ms.total} verdicts right`;
}

export function signatureLine(suspectId) {
  const s = SUSPECT_BY_ID[suspectId];
  return s ? `${s.icon} ${s.name} signs: ${suspectKinds(suspectId).join(', ')}` : '';
}

export function suspectKinds(suspectId) {
  return Object.keys(DIFF_TO_SUSPECT).filter((t) => DIFF_TO_SUSPECT[t] === suspectId);
}

export const VERDICT_RIGHT_PTS = 300;
export const VERDICT_WRONG_PTS = -100;
export const PARTIAL_RIGHT_PTS = 150;
export const PARTIAL_WRONG_PTS = -50;

export function suspectForDiff(diff) { return SUSPECT_BY_ID[DIFF_TO_SUSPECT[diff.type]]; }

/** Evidence tally per suspect over the whole hunt (the full case file). */
export function suspectTallies(level) {
  const tallies = Object.fromEntries(SUSPECTS.map((s) => [s.id, 0]));
  for (const d of level.diffs) tallies[DIFF_TO_SUSPECT[d.type]]++;
  return tallies;
}
/** The culprit(s): whoever the evidence points to most. Ties accuse fairly. */
export function culpritsFor(level) {
  const tallies = suspectTallies(level);
  const max = Math.max(...Object.values(tallies));
  return SUSPECTS.filter((s) => tallies[s.id] === max).map((s) => s.id);
}
export function verdictFor(level, accusedId) {
  const tallies = suspectTallies(level);
  const culprits = culpritsFor(level);
  const correct = culprits.includes(accusedId);
  return { correct, culprits, tallies, points: correct ? VERDICT_RIGHT_PTS : VERDICT_WRONG_PTS, accusedId, partial: false };
}

/** File a verdict in the case book; a right call is never overwritten by a wrong replay. */
export function recordVerdict(save, sceneIdx, tier, verdict) {
  const key = `${sceneIdx}-${tier}`;
  const prev = save.mystery[key];
  if (!prev || verdict.correct || !prev.correct) save.mystery[key] = { accused: verdict.accusedId, correct: verdict.correct };
  return save;
}
/** Case progress: verdicts filed, cases closed (right calls), per-chapter state. */
export function mysteryState(save) {
  const entries = Object.entries(save.mystery || {});
  const closed = entries.filter(([, v]) => v.correct).length;
  const chapters = SCENES.map((s, i) => {
    let filed = 0, right = 0;
    for (let t = 0; t < TIERS.length; t++) {
      const v = (save.mystery || {})[`${i}-${t}`];
      if (v) { filed++; if (v.correct) right++; }
    }
    return { scene: i, name: s.name, title: CHAPTERS[i].title, filed, right, solved: right >= 4 };
  });
  const total = SCENES.length * TIERS.length;
  return { filed: entries.length, closed, total, chapters, caseClosed: closed >= Math.ceil(total * 5 / 6) };
}
