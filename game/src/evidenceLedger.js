// evidenceLedger.js — the Evidence Ledger that files every find.
// Each found difference becomes a ledger entry carrying its slip sentence
// ("tulip turned pink", "sunflower petals: 7→5") and the curator whose
// signature it bears. The ledger leader is who the found evidence points
// to so far; the full ledger always deduces the verdict.

import { DIFF_LABELS, slipTextFor } from './kinds.js';
import { SUSPECTS, suspectForDiff } from './verdict.js';

/** One ledger entry per found diff, in the order the diffs were found. */
export function ledgerEntries(level, foundIds) {
  const byId = new Map(level.diffs.map((d) => [d.id, d]));
  return foundIds.filter((id) => byId.has(id)).map((id, i) => {
    const d = byId.get(id);
    const s = suspectForDiff(d);
    return {
      n: i + 1,
      diffId: d.id,
      type: d.type,
      label: DIFF_LABELS[d.type],
      slip: slipTextFor(level, d),
      suspectId: s.id,
      suspectName: s.name,
      icon: s.icon,
      color: s.color,
    };
  });
}

/** Evidence counts over a found set only (what the keeper can deduce mid-hunt). */
export function foundTallies(level, foundIds) {
  const counts = {};
  for (const e of ledgerEntries(level, foundIds)) counts[e.suspectId] = (counts[e.suspectId] || 0) + 1;
  return counts;
}

/** The suspect the found evidence so far points to most (ledger leader). */
export function ledgerLeader(level, foundIds) {
  const entries = ledgerEntries(level, foundIds);
  if (!entries.length) return null;
  const counts = {};
  for (const e of entries) counts[e.suspectId] = (counts[e.suspectId] || 0) + 1;
  let best = null, bestN = -1;
  for (const s of SUSPECTS) if ((counts[s.id] || 0) > bestN) { best = s; bestN = counts[s.id] || 0; }
  return { suspect: best, count: bestN, of: entries.length };
}

/** The journal's slip log: one named sentence per filed slip, in find order. */
export function journalSlips(level, foundIds) {
  return ledgerEntries(level, foundIds).map((e) => `#${e.n} \u201C${e.slip}\u201D \u2192 ${e.suspectName}`);
}

/**
 * Partial verdict for a hunt the lantern fuse cut short: judged against
 * the evidence actually found, so it stays deducible from the slips the
 * keeper filed. Ties at the top of the found evidence accuse fairly.
 */
export function partialVerdictFor(level, foundIds, accusedId) {
  const counts = foundTallies(level, foundIds);
  const max = Math.max(0, ...Object.values(counts));
  const leaders = SUSPECTS.filter((s) => (counts[s.id] || 0) === max && max > 0).map((s) => s.id);
  const correct = leaders.includes(accusedId);
  return {
    correct,
    culprits: leaders,
    tallies: counts,
    points: correct ? 150 : -50,
    accusedId,
    partial: true,
    slipsFiled: foundIds.length,
    slipsTotal: level.diffs.length,
  };
}
