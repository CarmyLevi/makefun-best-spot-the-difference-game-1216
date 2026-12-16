// kinds.js — the 20 named slip kinds a curator can leave in the panes.
// Every kind is a real generator mutation in huntState.js, never a label:
// vanish, duplicate, recolor, tint, resize, mirror, flip, move, swap,
// count, detail, bloom, wilt, rotate, pattern, phase, shadow, glow,
// pair-break and orbit. Each find is named as a slip sentence here
// ("tulip turned pink", "sunflower petals: 7→5") for the evidence ledger.

import { KINDS, kindName, specimenColorName } from './specimens.js';

export const DIFF_TYPES = [
  'vanish', 'duplicate', 'recolor', 'tint', 'resize',
  'mirror', 'flip', 'move', 'swap', 'count',
  'detail', 'bloom', 'wilt', 'rotate', 'pattern',
  'phase', 'shadow', 'glow', 'pair-break', 'orbit',
];

// The codex catalogue: display name, whether the slip is a subtle one
// (favoured on high tiers), and the one-line tell a keeper learns.
export const DIFF_KINDS = [
  { id: 'vanish', name: 'Vanish', subtle: false, tell: 'a specimen is gone from the shifted pane' },
  { id: 'duplicate', name: 'Duplicate', subtle: false, tell: 'a second copy appears where none stood' },
  { id: 'recolor', name: 'Recolor', subtle: false, tell: 'a specimen wears a different colour entirely' },
  { id: 'tint', name: 'Tint', subtle: true, tell: 'a warm or cool wash settles over one specimen' },
  { id: 'resize', name: 'Resize', subtle: false, tell: 'a specimen shrinks or swells against its twin' },
  { id: 'mirror', name: 'Mirror', subtle: false, tell: 'a specimen faces the other way, left for right' },
  { id: 'flip', name: 'Flip', subtle: false, tell: 'a specimen hangs upside down on its stem' },
  { id: 'move', name: 'Move', subtle: false, tell: 'a specimen has moved house across the pane' },
  { id: 'swap', name: 'Swap', subtle: false, tell: 'two specimens have traded places' },
  { id: 'count', name: 'Count', subtle: true, tell: 'petals, dots or stripes change number: 7\u21925' },
  { id: 'detail', name: 'Detail', subtle: true, tell: 'a needle swings or label lines change count' },
  { id: 'bloom', name: 'Bloom', subtle: false, tell: 'a closed bud opens a day early' },
  { id: 'wilt', name: 'Wilt', subtle: true, tell: 'an open flower droops and dulls' },
  { id: 'rotate', name: 'Rotate', subtle: false, tell: 'a specimen turns a quarter- or half-turn' },
  { id: 'pattern', name: 'Pattern', subtle: true, tell: 'a surface is repainted plain, hatched or spotted' },
  { id: 'phase', name: 'Phase', subtle: true, tell: 'the crescent phase beside a specimen shifts' },
  { id: 'shadow', name: 'Shadow', subtle: true, tell: 'a cast shadow slides sideways' },
  { id: 'glow', name: 'Glow', subtle: true, tell: 'a specimen gains or loses its lantern glow' },
  { id: 'pair-break', name: 'Pair-Break', subtle: true, tell: 'twins that matched no longer match' },
  { id: 'orbit', name: 'Orbit', subtle: true, tell: 'an orbiting mote crosses to the other side' },
];
export const DIFF_KIND_BY_ID = Object.fromEntries(DIFF_KINDS.map((k) => [k.id, k]));
export const SUBTLE_KINDS = DIFF_KINDS.filter((k) => k.subtle).map((k) => k.id);

export const DIFF_LABELS = {
  vanish: 'specimen vanished', duplicate: 'specimen duplicated', recolor: 'colour changed',
  tint: 'tint settled', resize: 'size changed', mirror: 'mirrored', flip: 'flipped upside down',
  move: 'moved house', swap: 'traded places', count: 'count changed', detail: 'detail changed',
  bloom: 'bud opened early', wilt: 'flower wilted', rotate: 'turned on its stem',
  pattern: 'surface repainted', phase: 'phase shifted', shadow: 'shadow slid',
  glow: 'glow changed', 'pair-break': 'pair broken', orbit: 'mote crossed over',
};

// PATTERN repaints a specimen's surface (plain / hatched / spotted).
export const PATTERN_KINDS = ['mushroom', 'bee', 'butterfly', 'monstera', 'cactus', 'pot', 'basket', 'lantern', 'seedjar', 'book', 'label', 'bell', 'koi', 'frog', 'hygrometer'];
export const PATTERN_NAMES = ['plain', 'hatched', 'spotted'];

// COUNT changes a countable detail; DETAIL changes a readable one.
export const COUNT_DETAILS = ['petals', 'dots', 'spines', 'stripes'];
export const READ_DETAILS = ['needle', 'lines'];
export const PHASE_KINDS = ['hygrometer', 'lantern', 'droplet', 'bell', 'mushroom'];
export const GLOW_KINDS = ['lantern', 'droplet', 'mushroom', 'bell', 'orchid', 'lily', 'lotus', 'butterfly'];

export function detailRange(kind) {
  const d = KINDS[kind].detail;
  if (d === 'petals') return [4, 9];
  if (d === 'needle') return [0, 7];
  if (d === 'lines') return [2, 5];
  if (d === 'spines') return [3, 8];
  return [2, 6]; // dots, stripes
}

export function eligibleFor(type, obj) {
  const k = KINDS[obj.kind];
  if (!k) return false;
  switch (type) {
    case 'bloom': case 'wilt': return !!k.flower;
    case 'count': return COUNT_DETAILS.includes(k.detail);
    case 'detail': return READ_DETAILS.includes(k.detail);
    case 'mirror': return !!k.flip;
    case 'flip': return !!k.flip || !!k.flower;
    case 'recolor': return k.colors.length >= 3;
    case 'tint': return k.colors.length >= 2;
    case 'rotate': return obj.kind !== 'stone';
    case 'pattern': return PATTERN_KINDS.includes(obj.kind);
    case 'phase': return PHASE_KINDS.includes(obj.kind);
    case 'glow': return GLOW_KINDS.includes(obj.kind);
    case 'pair-break': return true; // huntState also requires a same-kind twin
    default: return true; // vanish, duplicate, resize, move, swap, shadow, orbit
  }
}

const DETAIL_WORDS = { petals: 'petals', dots: 'dots', spines: 'spines', stripes: 'stripes', needle: 'needle', lines: 'label lines' };

/**
 * Name a slip the way the ledger files it: a short sentence about the
 * specimen itself, read off the two panes ("tulip turned pink",
 * "sunflower petals: 7→5", "twin bees no longer match").
 */
export function slipTextFor(level, diff) {
  const left = new Map(level.left.map((o) => [o.id, o]));
  const right = new Map(level.right.map((o) => [o.id, o]));
  const L = left.get(diff.objId);
  const R = right.get(diff.objId);
  const base = L || R;
  if (!base) return DIFF_LABELS[diff.type] || diff.type;
  const name = kindName(base.kind);
  switch (diff.type) {
    case 'vanish': return `${name} vanished from the pane`;
    case 'duplicate': return `a second ${name} appeared`;
    case 'recolor': return `${name} turned ${R ? specimenColorName(R) : 'another colour'}`;
    case 'tint': return `${name} took a ${R && R.tint === 2 ? 'cool blue' : 'warm amber'} tint`;
    case 'resize': return R && L && R.s < L.s ? `${name} shrank a size smaller` : `${name} grew a size larger`;
    case 'mirror': return `${name} mirrored left-for-right`;
    case 'flip': return `${name} flipped upside down`;
    case 'move': return `${name} moved house`;
    case 'swap': {
      const P = left.get(diff.partnerId);
      return P ? `${name} and ${kindName(P.kind)} traded places` : `${name} traded places`;
    }
    case 'count': return `${name} ${DETAIL_WORDS[KINDS[base.kind].detail] || 'marks'}: ${L.detail}\u2192${R.detail}`;
    case 'detail': return KINDS[base.kind].detail === 'needle'
      ? `${name} needle swung: ${L.detail}\u2192${R.detail}`
      : `${name.replace(/ label$/, '')} label lines: ${L.detail}\u2192${R.detail}`;
    case 'bloom': return `${name} bud opened early`;
    case 'wilt': return `${name} wilted and drooped`;
    case 'rotate': {
      const turned = Math.abs(((R && R.rot) || 0) - ((L && L.rot) || 0));
      return turned > Math.PI * 0.75 ? `${name} turned half-round` : `${name} turned a quarter-turn`;
    }
    case 'pattern': return `${name} surface: ${PATTERN_NAMES[L.pattern || 0]}\u2192${PATTERN_NAMES[R.pattern || 0]}`;
    case 'phase': return `${name} crescent phase shifted`;
    case 'shadow': return `${name}\u2019s shadow slid sideways`;
    case 'glow': return R && R.glow ? `${name} began to glow` : `${name} stopped glowing`;
    case 'pair-break': return `twin ${name}s no longer match`;
    case 'orbit': return `${name}\u2019s orbiting mote crossed over`;
    default: return `${name}: ${DIFF_LABELS[diff.type] || diff.type}`;
  }
}
