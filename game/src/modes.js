// modes.js — the eight ways to hunt: Campaign, Mastery, Zen, Daily,
// Timed Blitz, Endless, Dusk Patrol and Fuse Hunt. Seeded variants give
// every scene/tier twelve genuinely different hunts (1,152 in all across
// 16 glasshouses), each solver-verified; the campaign walks variant 0 of
// each cell, and every seeded hunt carries its catalogue number.

import { hashSeed, rngFrom, clamp } from './seededRng.js';
import { SCENES } from './scenes.js';
import { makeLevel, TIERS } from './huntState.js';

export const VARIANTS_PER_CELL = 12;
export const huntSeed = (scene, tier, variant) => `lb-hunt-${scene}-${tier}-v${variant}`;
export function huntLevel(scene, tier, variant) {
  return makeLevel(scene, tier, huntSeed(scene, tier, variant));
}
/** Honest catalogue numbers, computed from the tier table itself. */
export const HUNTS_TOTAL = SCENES.length * TIERS.length * VARIANTS_PER_CELL; // 1152
export const DIFFS_TOTAL = SCENES.length * VARIANTS_PER_CELL * TIERS.reduce((a, t) => a + t.diffs, 0); // 7680
export const HUNTS_PER_SCENE = TIERS.length * VARIANTS_PER_CELL; // 72

/** Catalogue number of a seeded hunt: 1..1152, scene-major, then tier, then variant. */
export function huntNumber(scene, tier, variant) {
  return scene * HUNTS_PER_SCENE + tier * VARIANTS_PER_CELL + variant + 1;
}
export function huntNumberLabel(scene, tier, variant) {
  return `Hunt #${huntNumber(scene, tier, variant).toLocaleString('en-US')} of ${HUNTS_TOTAL.toLocaleString('en-US')}`;
}
/** The seeded variant a mode plays in a cell, or null for run-seeded modes. */
export function variantForMode(mode) {
  if (mode === 'campaign') return 0;
  if (mode === 'mastery') return 1;
  if (mode === 'zen') return 2;
  return null;
}
export function huntLabelForMode(mode, scene, tier) {
  const variant = variantForMode(mode);
  return variant === null ? null : huntNumberLabel(scene, tier, variant);
}
/** The catalogue label with its Mirror Twin named, when the twin is in play. */
export function huntLabelWithTwin(mode, scene, tier, mirrored) {
  const base = huntLabelForMode(mode, scene, tier);
  if (!mirrored) return base;
  return base ? `${base} \u00B7 Mirror Twin` : 'Mirror Twin';
}

export const campaignSeed = (scene, tier) => huntSeed(scene, tier, 0);
export const masterySeed = (scene, tier) => huntSeed(scene, tier, 1);
export const campaignLevel = (scene, tier) => huntLevel(scene, tier, 0);
export const masteryLevel = (scene, tier) => huntLevel(scene, tier, 1);
export const zenLevel = (scene, tier) => huntLevel(scene, tier, 2);

export const MODES = [
  { id: 'campaign', name: 'Campaign: The Case', blurb: '2,304 ways \u00B7 hunts + mirror twins' },
  { id: 'fuse', name: 'Fuse Hunt', blurb: 'lantern oil burns \u00B7 partial verdicts' },
  { id: 'blitz', name: 'Timed Blitz', blurb: '120s \u00B7 leaderboard' },
  { id: 'patrol', name: 'Dusk Patrol', blurb: 'night pairs \u00B7 lantern' },
  { id: 'zen', name: 'Zen', blurb: 'no timer \u00B7 no penalties' },
  { id: 'daily', name: 'Daily', blurb: 'same pair for everyone' },
  { id: 'endless', name: 'Endless', blurb: 'fresh pairs, rising heat' },
  { id: 'mastery', name: 'Mastery', blurb: 'same scenes, new shifts' },
];

export function modeById(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}

export const BLITZ_TIME = 120;
export const BLITZ_MISS_PENALTY = 5;
export function blitzLevel(runSeed, n) {
  const rng = rngFrom(`lb-blitz-${runSeed}-${n}`);
  const scene = Math.floor(rng() * SCENES.length);
  const tier = Math.min(5, 1 + Math.floor(n / 2));
  return makeLevel(scene, tier, `lb-blitz-${runSeed}-${n}`, Math.min(10, 5 + n));
}
export function endlessSpec(n) {
  return { diffs: Math.min(12, 4 + Math.floor(n / 2)), time: Math.max(45, 95 - 5 * n), scene: (n * 7 + 3) % SCENES.length, tier: Math.min(5, Math.floor(n / 2)) };
}
export function endlessLevel(runSeed, n) {
  const s = endlessSpec(n);
  return makeLevel(s.scene, s.tier, `lb-endless-${runSeed}-${n}`, s.diffs);
}

// Fuse Hunt: pairs against a short lantern fuse that shrinks each pair;
// clearing a pair banks the oil left, running dry still earns a partial
// verdict on the slips filed.
export function fuseSpec(n) {
  return { diffs: Math.min(10, 5 + Math.floor(n / 2)), time: Math.max(35, 60 - n * 3), scene: (n * 5 + 1) % SCENES.length, tier: Math.min(5, 1 + Math.floor(n / 2)) };
}
export function fuseLevel(runSeed, n) {
  const s = fuseSpec(n);
  return makeLevel(s.scene, s.tier, `lb-fuse-${runSeed}-${n}`, s.diffs);
}

// Dusk Patrol: night pairs under a lantern whose light slowly shrinks.
// Fairness is untouched — the lantern only dims the view, the hit test,
// hints and royal radius are the same as daylight. The radius never drops
// below PATROL_MIN_RADIUS, so every diff stays findable to the last second.
export const PATROL_TIME = 90;
export const PATROL_MAX_RADIUS = 270;
export const PATROL_MIN_RADIUS = 115;
export const PATROL_SCENES = [10, 9, 15, 12]; // Night Herbarium, Moon Garden, Dusk Observatory, Aurora Canopy
export function patrolRadius(elapsedSec, totalSec = PATROL_TIME) {
  const t = clamp(elapsedSec / Math.max(1, totalSec), 0, 1);
  return Math.round(PATROL_MAX_RADIUS - (PATROL_MAX_RADIUS - PATROL_MIN_RADIUS) * t);
}
export function patrolSpec(n) {
  return { diffs: Math.min(10, 5 + Math.floor(n / 2)), time: PATROL_TIME, scene: PATROL_SCENES[n % PATROL_SCENES.length], tier: Math.min(5, 1 + Math.floor(n / 2)) };
}
export function patrolLevel(runSeed, n) {
  const s = patrolSpec(n);
  return makeLevel(s.scene, s.tier, `lb-patrol-${runSeed}-${n}`, s.diffs);
}
/** Patrol bonus for clearing a pair: leftover lantern time pays. */
export function patrolBonusFor({ timeLeft, finds }) {
  return Math.max(0, Math.floor(timeLeft)) * 3 + Math.max(0, finds) * 10;
}

// Daily: the seed comes only from the UTC date, so everyone plays the same pair.
export function dailySeed(dateStr) { return `lb-daily-${dateStr}`; }
export function dailyLevel(dateStr) {
  const h = hashSeed(dailySeed(dateStr));
  return makeLevel(h % SCENES.length, 3, dailySeed(dateStr), 7);
}
export function dateStrUTC(d) {
  return d.toISOString().slice(0, 10);
}
function shiftDate(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return dateStrUTC(d);
}
export function streakInfo(doneDates, todayStr) {
  const done = new Set(doneDates);
  let current = 0;
  let cursor = done.has(todayStr) ? todayStr : shiftDate(todayStr, -1);
  while (done.has(cursor)) { current++; cursor = shiftDate(cursor, -1); }
  let longest = 0, run = 0;
  const sorted = [...done].sort();
  let prev = null;
  for (const d of sorted) {
    run = prev && shiftDate(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest, total: done.size };
}
export function monthGrid(year, month, doneDates) {
  const done = new Set(doneDates);
  const first = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday-first
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ date: ds, day: d, done: done.has(ds) });
  }
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
export function shareText({ date, events, finds, total, misses, hints }) {
  const glyph = { F: '\u{1F7E9}', M: '\u{1F7E7}', H: '\u{1F7E8}' };
  const rows = [];
  for (let i = 0; i < events.length; i += 5) rows.push(events.slice(i, i + 5).map((e) => glyph[e] || '\u2B1B').join(''));
  return `Lumen Botanica Daily ${date}\n${finds}/${total} found \u00B7 ${misses} misses \u00B7 ${hints} hints\n${rows.join('\n')}`;
}
