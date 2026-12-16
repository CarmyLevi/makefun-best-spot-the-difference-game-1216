// scoring.js — itemised scoring that always sums exactly to the HUD.
// Finds pay 100, streaks climb +15 a step, the Combo Meter adds its own
// per-find bonus (x2 pays +10, x5 pays +40), misses cost 25, hints 40,
// verdicts +300/-100 (partial +150/-50), patrol and fuse bonuses join
// the same breakdown. Three stars means at most one miss and no hints.

import { VERDICT_RIGHT_PTS, VERDICT_WRONG_PTS, PARTIAL_RIGHT_PTS, PARTIAL_WRONG_PTS } from './verdict.js';

export function createScore() {
  return { finds: 0, misses: 0, hints: 0, streak: 0, bestStreak: 0, streakBonus: 0, comboPts: 0, verdictPts: 0, verdictCorrect: null, patrolPts: 0, fusePts: 0 };
}
/** Bank one find's Combo Meter bonus (from comboMeter.applyComboFind). */
export function applyComboBonus(s, pts) { s.comboPts = (s.comboPts || 0) + Math.max(0, Math.floor(pts)); return s; }
export function applyFind(s) {
  s.finds++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
  s.streakBonus += (s.streak - 1) * 15;
  return s;
}
export function applyMiss(s) { s.misses++; s.streak = 0; return s; }
export function applyHintUse(s) { s.hints++; return s; }
export function applyVerdict(s, correct) {
  s.verdictCorrect = !!correct;
  s.verdictPts = correct ? VERDICT_RIGHT_PTS : VERDICT_WRONG_PTS;
  return s;
}
export function applyPartialVerdict(s, correct) {
  s.verdictCorrect = !!correct;
  s.verdictPts = correct ? PARTIAL_RIGHT_PTS : PARTIAL_WRONG_PTS;
  return s;
}
export function applyPatrolBonus(s, pts) { s.patrolPts += Math.max(0, Math.floor(pts)); return s; }
export function applyFuseBonus(s, pts) { s.fusePts += Math.max(0, Math.floor(pts)); return s; }
export function breakdown(s) {
  const findsPts = s.finds * 100;
  const missPts = -25 * s.misses;
  const hintPts = -40 * s.hints;
  const comboPts = s.comboPts || 0;
  const verdictPts = s.verdictPts || 0;
  const patrolPts = s.patrolPts || 0;
  const fusePts = s.fusePts || 0;
  return {
    findsPts, streakBonus: s.streakBonus, comboPts, missPts, hintPts, verdictPts, patrolPts, fusePts,
    total: findsPts + s.streakBonus + comboPts + missPts + hintPts + verdictPts + patrolPts + fusePts,
  };
}
export function scoreSummaryLine(s) {
  const bd = breakdown(s);
  return `Finds ${s.finds}\u00D7100=${bd.findsPts} \u00B7 Streak +${bd.streakBonus} \u00B7 Combo +${bd.comboPts} \u00B7 Misses ${bd.missPts} \u00B7 Hints ${bd.hintPts} \u00B7 Total ${bd.total}`;
}

export function starsFor({ misses, hints }) {
  if (misses <= 1 && hints === 0) return 3;
  if (misses <= 3 && hints <= 1) return 2;
  return 1;
}
export function leaderboardInsert(board, entry) {
  const next = [...board, entry].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return next.slice(0, 10);
}
