// save.js — versioned saves, the Specimen Journal and result recording.
// Saves are v6 (16 glasshouses, 96 campaign cells, Keeper's Instruments
// records: best combo, rewinds spent, mirror twins cleared); a v5, v4,
// v3 or v2 save migrates through sanitizeSave with every star, streak
// and setting intact, and the instrument records simply start at zero.
// Junk data degrades safely to defaults and every value clamps, so a
// corrupted save can never break a hunt.

import { SCENES } from './scenes.js';
import { TIERS } from './huntState.js';
import { SUSPECT_BY_ID } from './verdict.js';
import { clamp } from './seededRng.js';

export const SAVE_VERSION = 6;
export const MAX_STARS = SCENES.length * TIERS.length * 3; // 288
export const CAMPAIGN_CELLS = SCENES.length * TIERS.length; // 96
export function defaultSave() {
  return {
    version: SAVE_VERSION,
    stars: {},
    blitzBoard: [],
    dailyDone: {},
    dailyEvents: {},
    stats: {}, // per scene: {plays, finds, misses}
    album: [],
    mystery: {}, // per campaign level 's-t': {accused, correct} — the case file
    patrolBest: 0,
    fuseBest: 0,
    bestCombo: 0, // highest Combo Meter multiplier ever reached (1-5 chain best)
    rewindsUsed: 0, // Fuse Rewind tokens spent, all hunts
    mirrorClears: 0, // hunts cleared with the Mirror Twin in play
    settings: { muted: false, chimes: true, reducedMotion: false, highContrast: false, plainMarkers: false, livingOn: true, onboarded: false },
  };
}
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const cleanInt = (v, lo, hi) => (Number.isFinite(v) ? clamp(Math.floor(v), lo, hi) : null);

/** Junk in, safe save out: unknown shapes degrade to defaults, values clamp. */
export function sanitizeSave(raw) {
  const save = defaultSave();
  if (!isObj(raw)) return save;
  if (isObj(raw.stars)) {
    for (const [k, v] of Object.entries(raw.stars)) {
      if (!/^\d{1,2}-\d$/.test(k)) continue;
      const n = cleanInt(v, 0, 3);
      if (n !== null && n > 0) save.stars[k] = n;
    }
  }
  if (Array.isArray(raw.blitzBoard)) {
    save.blitzBoard = raw.blitzBoard
      .filter((e) => isObj(e) && /^[A-Z0-9]{3}$/.test(String(e.name)) && Number.isFinite(e.score))
      .map((e) => ({ name: String(e.name), score: clamp(Math.floor(e.score), 0, 1000000) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }
  if (isObj(raw.dailyDone)) {
    for (const k of Object.keys(raw.dailyDone)) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) save.dailyDone[k] = true;
  }
  if (isObj(raw.dailyEvents)) {
    for (const [k, v] of Object.entries(raw.dailyEvents)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)) save.dailyEvents[k] = v.filter((e) => 'FMH'.includes(e)).slice(0, 60);
    }
  }
  if (isObj(raw.stats)) {
    for (const [k, v] of Object.entries(raw.stats)) {
      if (!/^\d{1,2}$/.test(k) || !isObj(v)) continue;
      save.stats[k] = {
        plays: cleanInt(v.plays, 0, 100000) ?? 0,
        finds: cleanInt(v.finds, 0, 1000000) ?? 0,
        misses: cleanInt(v.misses, 0, 1000000) ?? 0,
      };
    }
  }
  if (Array.isArray(raw.album)) {
    save.album = [...new Set(raw.album.filter((k) => typeof k === 'string' && /^\d{1,2}-\d$/.test(k)))].slice(0, CAMPAIGN_CELLS);
  }
  if (isObj(raw.mystery)) {
    for (const [k, v] of Object.entries(raw.mystery)) {
      if (!/^\d{1,2}-\d$/.test(k) || !isObj(v)) continue;
      if (SUSPECT_BY_ID[v.accused] && typeof v.correct === 'boolean') save.mystery[k] = { accused: v.accused, correct: v.correct };
    }
  }
  save.patrolBest = cleanInt(raw.patrolBest, 0, 1000000) ?? 0;
  save.fuseBest = cleanInt(raw.fuseBest, 0, 1000000) ?? 0;
  save.bestCombo = cleanInt(raw.bestCombo, 0, 100000) ?? 0;
  save.rewindsUsed = cleanInt(raw.rewindsUsed, 0, 100000) ?? 0;
  save.mirrorClears = cleanInt(raw.mirrorClears, 0, 100000) ?? 0;
  if (isObj(raw.settings)) {
    for (const k of Object.keys(save.settings)) {
      if (typeof raw.settings[k] === 'boolean') save.settings[k] = raw.settings[k];
    }
  }
  return save;
}

export function sceneStars(save, sceneIdx) {
  let n = 0;
  for (let t = 0; t < TIERS.length; t++) n += save.stars[`${sceneIdx}-${t}`] || 0;
  return n;
}
export function totalStars(save) {
  return Object.values(save.stars).reduce((a, b) => a + b, 0);
}
/** Journal unlocks and glasshouse restoration are pure functions of stars. */
export function journalState(save) {
  const total = totalStars(save);
  const entries = SCENES.map((s, i) => ({
    scene: i, name: s.name, latin: s.journal.latin, fact: s.journal.fact,
    stars: sceneStars(save, i), unlocked: sceneStars(save, i) >= 6,
  }));
  return {
    total,
    entries,
    restorationStage: Math.min(6, Math.floor(total / 30)),
    tools: {
      hintSlot: total >= 30,        // +1 hint charge
      wideMagnifier: total >= 60,   // wider loupe
      compass: total >= 90,         // quadrant compass on the HUD
    },
  };
}
export function maxHintCharges(save) {
  return 2 + (journalState(save).tools.hintSlot ? 1 : 0);
}

export function recordResult(save, sceneIdx, score, levelKey) {
  const st = save.stats[sceneIdx] || { plays: 0, finds: 0, misses: 0 };
  st.plays++; st.finds += score.finds; st.misses += score.misses;
  save.stats[sceneIdx] = st;
  if (levelKey && !save.album.includes(levelKey)) save.album.push(levelKey);
  return save;
}
export function recordFuseBest(save, total) {
  save.fuseBest = Math.max(save.fuseBest || 0, Math.max(0, Math.floor(total)));
  return save.fuseBest;
}

/** File one hunt's Keeper's Instruments records into the save. */
export function recordInstruments(save, { bestChain = 0, rewindUsed = false, mirrorClear = false } = {}) {
  save.bestCombo = Math.max(save.bestCombo || 0, Math.max(0, Math.floor(bestChain)));
  if (rewindUsed) save.rewindsUsed = (save.rewindsUsed || 0) + 1;
  if (mirrorClear) save.mirrorClears = (save.mirrorClears || 0) + 1;
  return save;
}

/** One line of instrument records for the Gallery panel footer. */
export function instrumentRecordsLine(save) {
  const parts = [];
  if (save.bestCombo) parts.push(`best combo x${Math.min(5, save.bestCombo)}`);
  if (save.rewindsUsed) parts.push(`${save.rewindsUsed} rewind${save.rewindsUsed === 1 ? '' : 's'} spent`);
  if (save.mirrorClears) parts.push(`${save.mirrorClears} mirror twin${save.mirrorClears === 1 ? '' : 's'} cleared`);
  return parts.length ? parts.join(' \u00B7 ') : 'no instrument records yet — hunt to set them';
}

/** True when a raw save predates the current version and will migrate. */
export function needsMigration(raw) {
  return isObj(raw) && Number.isFinite(raw.version) && raw.version < SAVE_VERSION;
}
/** Stars still to earn across all 16 glasshouses. */
export function starsRemaining(save) {
  return Math.max(0, MAX_STARS - totalStars(save));
}

export function accuracyOf(save, sceneIdx) {
  const st = save.stats[sceneIdx];
  if (!st || st.finds + st.misses === 0) return null;
  return st.finds / (st.finds + st.misses);
}
