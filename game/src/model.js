// Lumen Botanica — The Glasshouse Twins: the pure game model.
//
// Everything here is deterministic and free of DOM/canvas: seeded scene
// generation, the eleven difference mutations, the fairness guarantees the
// dossier promises (exact diff count, hard no-overlap, quadrant spread,
// edge presence, size floor, royal hit radius, two-home moved objects),
// scoring, the seven modes, two-stage hints with pity, the Specimen Journal,
// living-specimen phases, the keyboard finder, and versioned saves.
// v2 adds The Swapped Specimens: a five-suspect mystery layer over the
// campaign. Every difference type is one curator's signature, every find
// files an evidence-ledger entry tagged to that curator, and each level
// ends in a Verdict — accuse the curator the evidence points to.
// tests/game.test.mjs sweeps hundreds of levels against these functions.

export const PANEL_W = 560;
export const PANEL_H = 420;
export const MIN_DIFF_DIST = 72; // hard no-overlap: diff anchors stay this far apart
export const MIN_OBJECT_SIZE = 24; // size floor, even on the hardest tier
export const EDGE_BAND = 72; // at least one diff sits this close to the frame

// ------------------------------------------------------------------ RNG

/** String hash (xmur3-style) -> uint32 seed. */
export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** mulberry32: small, fast, deterministic. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFrom(seedStr) {
  return mulberry32(hashSeed(String(seedStr)));
}

function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const quadrantOf = (x, y) => (x >= PANEL_W / 2 ? 1 : 0) + (y >= PANEL_H / 2 ? 2 : 0);
export const edgeDist = (x, y) => Math.min(x, PANEL_W - x, y, PANEL_H - y);

// ------------------------------------------------------------------ kinds

// 32 specimen/object kinds. `flower` kinds can BLOOM, `detail` kinds carry a
// countable detail (petals, dots, a hygrometer needle, label lines),
// `flip` kinds are asymmetric enough for a mirror difference, `living`
// kinds animate with a shared phase in both panels.
export const KINDS = {
  orchid:      { flower: true,  detail: 'petals', colors: ['#e86aa8', '#f4f0e6', '#b565d8', '#f2a65a'] },
  tulip:       { flower: true,  detail: 'petals', colors: ['#e4572e', '#f2c14e', '#e86aa8', '#f4f0e6'] },
  sunflower:   { flower: true,  detail: 'petals', colors: ['#f2c14e', '#f28c28', '#f7e08b', '#e4572e'] },
  lily:        { flower: true,  detail: 'petals', colors: ['#f4f0e6', '#f2a7c3', '#f2c14e', '#c9a7eb'] },
  lotus:       { flower: true,  detail: 'petals', colors: ['#f2a7c3', '#f4f0e6', '#e86aa8', '#f7c8d8'] },
  fern:        { living: 'sway', flip: true, colors: ['#2e7d4f', '#3f9e63', '#256b42', '#57b06e'] },
  monstera:    { living: 'sway', flip: true, detail: 'stripes', colors: ['#1f6f43', '#2e8b57', '#3f9e63', '#14532d'] },
  cactus:      { detail: 'spines', colors: ['#3f9e63', '#2e7d4f', '#57b06e', '#7fb069'] },
  bonsai:      { flip: true, colors: ['#2e7d4f', '#57b06e', '#1f6f43', '#8a5a3b'] },
  herb:        { living: 'sway', colors: ['#57b06e', '#3f9e63', '#7fb069', '#2e7d4f'] },
  mushroom:    { detail: 'dots', colors: ['#d64545', '#e8b04b', '#f4f0e6', '#b565d8'] },
  vine:        { living: 'sway', flip: true, colors: ['#2e7d4f', '#57b06e', '#3f9e63', '#7fb069'] },
  sprout:      { living: 'sway', flip: true, colors: ['#7fb069', '#57b06e', '#a7c957', '#3f9e63'] },
  pot:         { colors: ['#c96f4a', '#a85b3f', '#d98e6a', '#8a5a3b'] },
  seedjar:     { detail: 'lines', colors: ['#d9e6d0', '#f2e3b3', '#cfe3ea', '#f2d7c4'] },
  label:       { flip: true, detail: 'lines', colors: ['#f4f0e6', '#f2e3b3', '#e8f0e2', '#f7e8d8'] },
  wateringcan: { flip: true, colors: ['#4a7d8c', '#5b8e7d', '#c96f4a', '#7d6a4a'] },
  lantern:     { colors: ['#f2c14e', '#f28c28', '#f7e08b', '#e8b04b'] },
  hygrometer:  { detail: 'needle', colors: ['#f4f0e6', '#e8dcc3', '#dfe8dd', '#f2e3b3'] },
  sprayer:     { flip: true, colors: ['#5b8e7d', '#4a7d8c', '#c9a227', '#a85b3f'] },
  trowel:      { flip: true, colors: ['#9aa5a1', '#b08968', '#7d6a4a', '#6c757d'] },
  basket:      { colors: ['#b08968', '#c9a227', '#a85b3f', '#8a5a3b'] },
  book:        { flip: true, detail: 'lines', colors: ['#7d3c4a', '#2e5a6b', '#5b6b3a', '#8a5a3b'] },
  koi:         { living: 'swim', flip: true, colors: ['#f28c28', '#f4f0e6', '#e4572e', '#f2c14e'] },
  frog:        { living: 'bob', flip: true, colors: ['#57b06e', '#3f9e63', '#7fb069', '#2e7d4f'] },
  butterfly:   { living: 'flutter', flip: true, detail: 'dots', colors: ['#b565d8', '#4a7dd8', '#f28c28', '#e86aa8'] },
  dragonfly:   { living: 'flutter', flip: true, colors: ['#4a9dd8', '#57b06e', '#b565d8', '#f2c14e'] },
  bee:         { living: 'flutter', flip: true, detail: 'stripes', colors: ['#f2c14e', '#f28c28', '#f7e08b', '#e8b04b'] },
  snail:       { flip: true, colors: ['#c9a227', '#b08968', '#a7c957', '#d98e6a'] },
  stone:       { colors: ['#9aa5a1', '#b8beb9', '#8a938e', '#c9cdc9'] },
  bell:        { colors: ['#c9a227', '#e8b04b', '#b08968', '#f2c14e'] },
  droplet:     { living: 'drip', colors: ['#7fc8e8', '#a8d8ea', '#5ba8c9', '#cfeef8'] },
};
export const KIND_IDS = Object.keys(KINDS);
const FLOWER_KINDS = KIND_IDS.filter((k) => KINDS[k].flower);
const DETAIL_KINDS = KIND_IDS.filter((k) => KINDS[k].detail);
const FLIP_KINDS = KIND_IDS.filter((k) => KINDS[k].flip);

// ------------------------------------------------------------------ scenes

export const SCENES = [
  { name: 'Dawn Glasshouse', backdrop: 'arches', root: 261.6,
    sky: ['#fdf3d8', '#cfe8c9'], ground: '#8a6a4a', accent: '#c9a227', glass: '#eaf6ee',
    kinds: ['orchid', 'tulip', 'fern', 'pot', 'lantern', 'butterfly', 'label', 'wateringcan', 'sprout', 'hygrometer', 'seedjar', 'vine'],
    journal: { latin: 'Lumen vitrea dawnensis', fact: 'Its panes hum a soft chord when the first sunbeam lands.' } },
  { name: 'Orchid House', backdrop: 'shelves', root: 293.7,
    sky: ['#fbeef5', '#e8d5f0'], ground: '#6b4a5a', accent: '#e86aa8', glass: '#fdf0f6',
    kinds: ['orchid', 'lily', 'mushroom', 'label', 'sprayer', 'butterfly', 'pot', 'book', 'hygrometer', 'vine', 'seedjar', 'bee'],
    journal: { latin: 'Orchidea speculorum', fact: 'Every bloom here opens facing its twin across the aisle.' } },
  { name: 'Fern Grotto', backdrop: 'grotto', root: 246.9,
    sky: ['#dff2e2', '#b9dcc4'], ground: '#4a5d4a', accent: '#2e7d4f', glass: '#e6f4e8',
    kinds: ['fern', 'monstera', 'mushroom', 'stone', 'frog', 'snail', 'droplet', 'vine', 'sprout', 'label', 'basket', 'herb'],
    journal: { latin: 'Filix umbrae', fact: 'The grotto ferns unfurl one frond per keeper visit.' } },
  { name: 'Desert Dome', backdrop: 'dome', root: 329.6,
    sky: ['#fdf0d0', '#f7dcae'], ground: '#c9a06a', accent: '#e4572e', glass: '#fdf6e0',
    kinds: ['cactus', 'stone', 'sunflower', 'pot', 'label', 'hygrometer', 'snail', 'bell', 'seedjar', 'trowel', 'basket', 'bee'],
    journal: { latin: 'Cactus solis gemini', fact: 'Its spines cast two shadows at noon, one per twin pane.' } },
  { name: 'Koi Conservatory', backdrop: 'pond', root: 220.0,
    sky: ['#e2f2f8', '#c9e8dd'], ground: '#5a7d6b', accent: '#f28c28', glass: '#eaf7f2',
    kinds: ['koi', 'lotus', 'lily', 'frog', 'dragonfly', 'stone', 'lantern', 'label', 'droplet', 'fern', 'bell', 'vine'],
    journal: { latin: 'Cyprinus aurorae', fact: 'The oldest koi surfaces only when both panels agree.' } },
  { name: 'Seed Vault', backdrop: 'vault', root: 196.0,
    sky: ['#f5eeda', '#e3d3ae'], ground: '#7a6248', accent: '#8a5a3b', glass: '#f8f1de',
    kinds: ['seedjar', 'label', 'book', 'sprout', 'basket', 'hygrometer', 'trowel', 'pot', 'lantern', 'herb', 'stone', 'bell'],
    journal: { latin: 'Semen archivum', fact: 'Jar 13 holds seeds for a flower no one has named yet.' } },
  { name: 'Butterfly Atrium', backdrop: 'atrium', root: 311.1,
    sky: ['#eaf4fd', '#d8ecf7'], ground: '#6b8a5a', accent: '#b565d8', glass: '#f0f8fe',
    kinds: ['butterfly', 'dragonfly', 'bee', 'sunflower', 'tulip', 'herb', 'vine', 'lantern', 'label', 'droplet', 'fern', 'orchid'],
    journal: { latin: 'Papilio gemina', fact: 'Atrium butterflies trade flowers at every chime of the bell.' } },
  { name: 'Herbarium', backdrop: 'herbarium', root: 277.2,
    sky: ['#f3ecd9', '#e0d5b8'], ground: '#6b5d45', accent: '#5b6b3a', glass: '#f7f2e2',
    kinds: ['book', 'label', 'herb', 'fern', 'seedjar', 'mushroom', 'trowel', 'basket', 'hygrometer', 'stone', 'pot', 'sprout'],
    journal: { latin: 'Herba memorialis', fact: 'Pressed leaves here keep the scent of their first dawn.' } },
  { name: 'Rain Pavilion', backdrop: 'rain', root: 233.1,
    sky: ['#dceef5', '#c2dde8'], ground: '#54707a', accent: '#4a9dd8', glass: '#eaf6fb',
    kinds: ['droplet', 'frog', 'monstera', 'lotus', 'snail', 'wateringcan', 'sprayer', 'stone', 'vine', 'fern', 'label', 'lantern'],
    journal: { latin: 'Pluvia vitrea', fact: 'Rain on the pavilion roof spells the keeper\u2019s name in drops.' } },
  { name: 'Moon Garden', backdrop: 'moon', root: 207.7,
    sky: ['#e8ecf7', '#cdd8ee'], ground: '#4a5570', accent: '#c9d4f2', glass: '#eef1fa',
    kinds: ['lily', 'lotus', 'mushroom', 'lantern', 'bell', 'dragonfly', 'fern', 'stone', 'label', 'vine', 'orchid', 'droplet'],
    journal: { latin: 'Lunaria noctis', fact: 'Moon lilies bloom only in the panel you are not watching.' } },
  { name: 'Night Herbarium', backdrop: 'night', root: 185.0,
    sky: ['#232f52', '#3a4a78'], ground: '#2c3550', accent: '#f2c14e', glass: '#39466e',
    kinds: ['book', 'label', 'lantern', 'mushroom', 'fern', 'seedjar', 'bell', 'stone', 'herb', 'droplet', 'vine', 'hygrometer'],
    journal: { latin: 'Herba nocturna', fact: 'Pressed by lantern light, its leaves keep a silver edge.' } },
  { name: 'Pollinator Vault', backdrop: 'pollinator', root: 349.2,
    sky: ['#fdf6d8', '#f7e3a1'], ground: '#8a6a3a', accent: '#e8a020', glass: '#fdf3cf',
    kinds: ['bee', 'butterfly', 'sunflower', 'tulip', 'orchid', 'herb', 'lantern', 'label', 'seedjar', 'vine', 'droplet', 'basket'],
    journal: { latin: 'Apis archivum', fact: 'The vault bees file pollen by colour, never by flower.' } },
];

// ------------------------------------------------------------------ levels

export const TIERS = [
  { name: 'Sprout', diffs: 3 },
  { name: 'Bud', diffs: 4 },
  { name: 'Bloom', diffs: 6 },
  { name: 'Canopy', diffs: 8 },
  { name: 'Conservatory', diffs: 9 },
  { name: 'Master Keeper', diffs: 10 },
];

export const DIFF_TYPES = ['remove', 'add', 'color', 'resize', 'flip', 'move', 'swap', 'detail', 'bloom', 'rotate', 'pattern'];

// PATTERN repaints a specimen's surface (plain / hatched / spotted), so only
// kinds with a surface that can carry a pattern are eligible. ROTATE turns
// a specimen 90 or 180 degrees; every kind but the near-round stone has a
// clear "up", so a quarter turn is always visible.
export const PATTERN_KINDS = ['mushroom', 'bee', 'butterfly', 'monstera', 'cactus', 'pot', 'basket', 'lantern', 'seedjar', 'book', 'label', 'bell', 'koi', 'frog', 'hygrometer'];
export const PATTERN_NAMES = ['plain', 'hatched', 'spotted'];

function eligibleFor(type, obj) {
  const k = KINDS[obj.kind];
  switch (type) {
    case 'bloom': return !!k.flower;
    case 'detail': return !!k.detail;
    case 'flip': return !!k.flip;
    case 'color': return k.colors.length >= 3;
    case 'rotate': return obj.kind !== 'stone';
    case 'pattern': return PATTERN_KINDS.includes(obj.kind);
    default: return true;
  }
}

function detailRange(kind) {
  const d = KINDS[kind].detail;
  if (d === 'petals') return [4, 9];
  if (d === 'needle') return [0, 7];
  if (d === 'lines') return [2, 5];
  if (d === 'spines') return [3, 8];
  return [2, 6]; // dots, stripes
}

function generateObjects(sceneIdx, rng, tier) {
  const scene = SCENES[sceneIdx];
  const cols = 10, rows = 7;
  const cellW = PANEL_W / cols, cellH = PANEL_H / rows;
  const positions = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rng() < 0.1) continue;
      positions.push({
        x: r1(clamp(cellW * (c + 0.5) + (rng() * 28 - 14), 36, PANEL_W - 36)),
        y: r1(clamp(cellH * (r + 0.5) + (rng() * 24 - 12), 36, PANEL_H - 36)),
      });
    }
  }
  // Guarantee enough eligible specimens for every diff type: quota first,
  // then the scene's weighted kinds fill the rest.
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const kindPlan = [];
  for (let i = 0; i < 8; i++) kindPlan.push(pick(FLOWER_KINDS.filter((k) => scene.kinds.includes(k)).length ? FLOWER_KINDS.filter((k) => scene.kinds.includes(k)) : FLOWER_KINDS));
  for (let i = 0; i < 5; i++) kindPlan.push(pick(DETAIL_KINDS));
  for (let i = 0; i < 6; i++) kindPlan.push(pick(FLIP_KINDS));
  for (let i = 0; i < 6; i++) kindPlan.push(pick(PATTERN_KINDS));
  while (kindPlan.length < positions.length) kindPlan.push(pick(scene.kinds));
  const kinds = shuffle(rng, kindPlan).slice(0, positions.length);

  const minS = Math.max(27, 34 - tier * 1.4);
  const maxS = Math.max(minS + 8, 56 - tier * 2);
  return positions.map((p, i) => {
    const kind = kinds[i];
    const [dLo, dHi] = KINDS[kind].detail ? detailRange(kind) : [0, 0];
    return {
      id: `o${i}`,
      kind,
      x: p.x,
      y: p.y,
      s: r1(minS + rng() * (maxS - minS)),
      c: Math.floor(rng() * KINDS[kind].colors.length),
      flip: rng() < 0.5,
      detail: KINDS[kind].detail ? dLo + Math.floor(rng() * (dHi - dLo + 1)) : 0,
      bloom: KINDS[kind].flower ? (rng() < 0.55 ? 1 : 0) : 0,
      rot: 0,
      pattern: PATTERN_KINDS.includes(kind) ? Math.floor(rng() * 3) : 0,
      seed: Math.floor(rng() * 100000),
      z: i,
    };
  });
}

function hitRadiusFor(obj) {
  return r1(clamp(Math.max(26, 0.55 * obj.s), 26, 34));
}

function anchorsClear(anchors, x, y) {
  return anchors.every((a) => dist(a.x, a.y, x, y) >= MIN_DIFF_DIST);
}

/**
 * Build one level. Deterministic: the same seed string always produces a
 * byte-identical level. Fairness is structural, not hoped for: candidates
 * are only accepted when every anchor they add is >= MIN_DIFF_DIST from all
 * previous anchors, quadrant coverage and an edge diff are picked first,
 * and the whole layout retries (deterministically) if a pick fails.
 */
export function makeLevel(sceneIdx, tier, seedStr, diffCountOverride = null) {
  const diffCount = diffCountOverride ?? TIERS[tier].diffs;
  const rng = rngFrom(seedStr);

  for (let attempt = 0; attempt < 60; attempt++) {
    const objects = generateObjects(sceneIdx, rng, tier);
    const byId = new Map(objects.map((o) => [o.id, o]));
    const used = new Set();
    const anchors = [];
    const diffs = [];
    const typeCycle = shuffle(rng, DIFF_TYPES);
    let typePtr = 0;

    const tryPick = (filterFn) => {
      for (let t = 0; t < DIFF_TYPES.length; t++) {
        const type = typeCycle[(typePtr + t) % DIFF_TYPES.length];
        const candidates = shuffle(rng, objects.filter((o) => !used.has(o.id) && eligibleFor(type, o) && filterFn(o)));
        for (const obj of candidates) {
          if (type === 'add') {
            // An added specimen needs a free home, not an existing object.
            for (let k = 0; k < 60; k++) {
              const x = r1(40 + rng() * (PANEL_W - 80));
              const y = r1(40 + rng() * (PANEL_H - 80));
              if (!filterFn({ x, y, kind: 'tulip' })) continue;
              if (!anchorsClear(anchors, x, y)) continue;
              if (objects.some((o) => dist(o.x, o.y, x, y) < 38)) continue;
              const kind = SCENES[sceneIdx].kinds[Math.floor(rng() * SCENES[sceneIdx].kinds.length)];
              const added = { id: `add${diffs.length}`, kind, x, y, s: r1(30 + rng() * 16), c: Math.floor(rng() * KINDS[kind].colors.length), flip: rng() < 0.5, detail: 3, bloom: KINDS[kind].flower ? 1 : 0, rot: 0, pattern: PATTERN_KINDS.includes(kind) ? Math.floor(rng() * 3) : 0, seed: Math.floor(rng() * 100000), z: 900 + diffs.length };
              anchors.push({ x, y });
              diffs.push({ id: `d${diffs.length}`, type, objId: added.id, added, anchors: [{ x, y }], radius: hitRadiusFor(added) });
              typePtr = (typePtr + t + 1) % DIFF_TYPES.length;
              return true;
            }
            continue;
          }
          if (!anchorsClear(anchors, obj.x, obj.y)) continue;
          if (type === 'swap') {
            const partner = objects.find((o) => o.id !== obj.id && !used.has(o.id) && dist(o.x, o.y, obj.x, obj.y) >= MIN_DIFF_DIST && anchorsClear(anchors, o.x, o.y));
            if (!partner) continue;
            used.add(obj.id); used.add(partner.id);
            anchors.push({ x: obj.x, y: obj.y }, { x: partner.x, y: partner.y });
            diffs.push({ id: `d${diffs.length}`, type, objId: obj.id, partnerId: partner.id, anchors: [{ x: obj.x, y: obj.y }, { x: partner.x, y: partner.y }], radius: Math.max(hitRadiusFor(obj), hitRadiusFor(partner)) });
            typePtr = (typePtr + t + 1) % DIFF_TYPES.length;
            return true;
          }
          if (type === 'move') {
            let moved = null;
            for (let k = 0; k < 60 && !moved; k++) {
              const ang = rng() * Math.PI * 2;
              const d = 100 + rng() * 70;
              const x = r1(obj.x + Math.cos(ang) * d);
              const y = r1(obj.y + Math.sin(ang) * d);
              if (x < 36 || x > PANEL_W - 36 || y < 36 || y > PANEL_H - 36) continue;
              if (!anchorsClear(anchors, x, y)) continue;
              if (objects.some((o) => o.id !== obj.id && dist(o.x, o.y, x, y) < 36)) continue;
              moved = { x, y };
            }
            if (!moved) continue;
            used.add(obj.id);
            anchors.push({ x: obj.x, y: obj.y }, moved);
            diffs.push({ id: `d${diffs.length}`, type, objId: obj.id, to: moved, anchors: [{ x: obj.x, y: obj.y }, moved], radius: hitRadiusFor(obj) });
            typePtr = (typePtr + t + 1) % DIFF_TYPES.length;
            return true;
          }
          used.add(obj.id);
          anchors.push({ x: obj.x, y: obj.y });
          diffs.push({ id: `d${diffs.length}`, type, objId: obj.id, anchors: [{ x: obj.x, y: obj.y }], radius: hitRadiusFor(obj) });
          typePtr = (typePtr + t + 1) % DIFF_TYPES.length;
          return true;
        }
      }
      return false;
    };

    // 1) Quadrant spread first (all four when the level has >= 4 diffs).
    const quads = shuffle(rng, [0, 1, 2, 3]);
    for (const q of quads) {
      if (diffs.length >= diffCount) break;
      tryPick((o) => quadrantOf(o.x, o.y) === q);
    }
    // 2) One diff near the frame edge.
    if (diffs.length < diffCount && !anchors.some((a) => edgeDist(a.x, a.y) <= EDGE_BAND)) {
      tryPick((o) => edgeDist(o.x, o.y) <= EDGE_BAND);
    }
    // 3) Fill the rest anywhere fair.
    while (diffs.length < diffCount) {
      if (!tryPick(() => true)) break;
    }
    if (diffs.length < diffCount) continue; // deterministic retry with a fresh layout
    if (diffCount >= 4 && new Set(anchors.map((a) => quadrantOf(a.x, a.y))).size < 4) continue;
    if (!anchors.some((a) => edgeDist(a.x, a.y) <= EDGE_BAND)) continue;

    // Apply the mutations to build the right-hand panel.
    const right = objects.map((o) => ({ ...o }));
    const rightById = new Map(right.map((o) => [o.id, o]));
    const removed = new Set();
    for (const d of diffs) {
      if (d.type === 'add') { right.push({ ...d.added }); continue; }
      const o = rightById.get(d.objId);
      const orig = byId.get(d.objId);
      switch (d.type) {
        case 'remove': removed.add(d.objId); break;
        case 'color': o.c = (orig.c + 1 + Math.floor(rng() * (KINDS[o.kind].colors.length - 1))) % KINDS[o.kind].colors.length; break;
        case 'resize': {
          // Shrink or grow, but never so little that the change hides, and
          // never below the size floor: if shrinking would clamp, grow.
          const shrink = rng() < 0.5 && orig.s - 9 >= MIN_OBJECT_SIZE;
          o.s = shrink
            ? r1(Math.max(MIN_OBJECT_SIZE, orig.s * 0.66))
            : r1(Math.min(66, orig.s * 1.42));
          if (Math.abs(o.s - orig.s) < 7) o.s = r1(clamp(orig.s + (shrink ? -9 : 9), MIN_OBJECT_SIZE, 66));
          break;
        }
        case 'flip': o.flip = !orig.flip; break;
        case 'move': o.x = d.to.x; o.y = d.to.y; break;
        case 'swap': {
          const p = rightById.get(d.partnerId);
          const po = byId.get(d.partnerId);
          o.x = po.x; o.y = po.y; p.x = orig.x; p.y = orig.y;
          break;
        }
        case 'detail': {
          const [lo, hi] = detailRange(o.kind);
          let v = orig.detail;
          while (v === orig.detail) v = lo + Math.floor(rng() * (hi - lo + 1));
          o.detail = v;
          break;
        }
        case 'bloom': o.bloom = orig.bloom ? 0 : 1; break;
        case 'rotate': o.rot = (orig.rot || 0) + (rng() < 0.5 ? Math.PI / 2 : Math.PI); break;
        case 'pattern': o.pattern = ((orig.pattern || 0) + 1 + Math.floor(rng() * 2)) % 3; break;
      }
    }
    const rightFinal = right.filter((o) => !removed.has(o.id));
    // Royal radius, recomputed after mutation: 55% of the larger of the two
    // versions of the specimen (a grown specimen keeps its generous radius).
    const rightFinalById = new Map(rightFinal.map((o) => [o.id, o]));
    for (const d of diffs) {
      const sizes = [];
      for (const id of [d.objId, d.partnerId].filter(Boolean)) {
        if (byId.has(id)) sizes.push(byId.get(id).s);
        if (rightFinalById.has(id)) sizes.push(rightFinalById.get(id).s);
        if (d.added && d.added.id === id) sizes.push(d.added.s);
      }
      d.radius = hitRadiusFor({ s: Math.max(...sizes) });
    }
    const cleanDiffs = diffs.map(({ added, ...d }) => d);
    return {
      sceneIdx, tier, seed: String(seedStr),
      left: objects, right: rightFinal, diffs: cleanDiffs,
    };
  }
  throw new Error(`makeLevel: could not place ${diffCount} fair diffs for ${seedStr}`);
}

/** Nearest unfound diff whose royal hit radius covers the point, or null. */
export function hitTest(level, x, y, foundSet = new Set()) {
  let best = null;
  let bestD = Infinity;
  for (const d of level.diffs) {
    if (foundSet.has(d.id)) continue;
    for (const a of d.anchors) {
      const dd = dist(a.x, a.y, x, y);
      if (dd <= d.radius && dd < bestD) { best = d.id; bestD = dd; }
    }
  }
  return best;
}

/** The solver: click every anchor centre; returns the diff ids it finds. */
export function solve(level) {
  const found = new Set();
  for (const d of level.diffs) {
    const hit = hitTest(level, d.anchors[0].x, d.anchors[0].y, found);
    if (hit) found.add(hit);
  }
  return [...found];
}

export function levelSignature(level) {
  return level.diffs.map((d) => `${d.type}:${d.objId}:${d.anchors.map((a) => `${a.x},${a.y}`).join('|')}`).join(';');
}

// ------------------------------------------------------------------ scoring

export function createScore() {
  return { finds: 0, misses: 0, hints: 0, streak: 0, bestStreak: 0, streakBonus: 0, verdictPts: 0, verdictCorrect: null, patrolPts: 0 };
}
export function applyFind(s) {
  s.finds++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
  s.streakBonus += (s.streak - 1) * 15;
  return s;
}
export function applyMiss(s) { s.misses++; s.streak = 0; return s; }
export function applyHintUse(s) { s.hints++; return s; }
export const VERDICT_RIGHT_PTS = 300;
export const VERDICT_WRONG_PTS = -100;
export function applyVerdict(s, correct) {
  s.verdictCorrect = !!correct;
  s.verdictPts = correct ? VERDICT_RIGHT_PTS : VERDICT_WRONG_PTS;
  return s;
}
export function applyPatrolBonus(s, pts) { s.patrolPts += Math.max(0, Math.floor(pts)); return s; }
export function breakdown(s) {
  const findsPts = s.finds * 100;
  const missPts = -25 * s.misses;
  const hintPts = -40 * s.hints;
  const verdictPts = s.verdictPts || 0;
  const patrolPts = s.patrolPts || 0;
  return { findsPts, streakBonus: s.streakBonus, missPts, hintPts, verdictPts, patrolPts, total: findsPts + s.streakBonus + missPts + hintPts + verdictPts + patrolPts };
}
export function starsFor({ misses, hints }) {
  if (misses <= 1 && hints === 0) return 3;
  if (misses <= 3 && hints <= 1) return 2;
  return 1;
}

// ------------------------------------------------------------------ hints

export function remainingDiffs(level, foundSet) {
  return level.diffs.filter((d) => !foundSet.has(d.id));
}
/** Two-stage hint target. Never the last remaining diff: with one left, no hint. */
export function pickHint(level, foundSet) {
  const rem = remainingDiffs(level, foundSet);
  if (rem.length <= 1) return null;
  return rem[0];
}
export function hintQuadrant(diff) {
  return quadrantOf(diff.anchors[0].x, diff.anchors[0].y);
}
export function pityReady({ missesSinceFind, stuckSec }) {
  return missesSinceFind >= 6 || stuckSec >= 45;
}
export function createHintBank(maxCharges) {
  return { charges: maxCharges, max: maxCharges, lastRefillSec: 0 };
}
export function updateHintBank(bank, nowSec) {
  const gained = Math.floor((nowSec - bank.lastRefillSec) / 20);
  if (gained > 0) {
    bank.charges = Math.min(bank.max, bank.charges + gained);
    bank.lastRefillSec += gained * 20;
  }
  return bank;
}
export function spendHint(bank, free) {
  if (free) return true;
  if (bank.charges <= 0) return false;
  bank.charges--;
  return true;
}

// ------------------------------------------------------------------ modes

export const campaignSeed = (scene, tier) => `lb-campaign-${scene}-${tier}`;
export const masterySeed = (scene, tier) => `lb-mastery-${scene}-${tier}`;
export const campaignLevel = (scene, tier) => makeLevel(scene, tier, campaignSeed(scene, tier));
export const masteryLevel = (scene, tier) => makeLevel(scene, tier, masterySeed(scene, tier));
export const zenLevel = (scene, tier) => makeLevel(scene, tier, `lb-zen-${scene}-${tier}`);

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

// Dusk Patrol: night pairs under a lantern whose light slowly shrinks.
// Fairness is untouched — the lantern only dims the view, the hit test,
// hints and royal radius are the same as daylight. The radius never drops
// below PATROL_MIN_RADIUS, so every diff stays findable to the last second.
export const PATROL_TIME = 90;
export const PATROL_MAX_RADIUS = 270;
export const PATROL_MIN_RADIUS = 115;
export const PATROL_SCENES = [10, 9]; // Night Herbarium, Moon Garden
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

// ------------------------------------------------------------------ mystery
//
// The Swapped Specimens. Someone on the curator staff has been swapping
// specimens between the twin panes, and each curator leaves a signature:
// the kinds of shifts they always make. Every diff type belongs to exactly
// one curator, so every find files evidence against one suspect. The
// culprit of a level is the curator the evidence points to most — count
// the ledger and the verdict is deducible, never a guess. A tie at the top
// accuses fairly: any curator tied for the most evidence is a right call.

export const SUSPECTS = [
  { id: 'vera', name: 'Vera Vane', role: 'Head of Colour', signature: 'color', color: '#e86aa8', icon: '\u25CF', motto: 'A petal out of place is a petal improved.' },
  { id: 'tomas', name: 'Tomas Turn', role: 'Keeper of Angles', signature: 'rotate', color: '#4a9dd8', icon: '\u25B2', motto: 'Everything reads better a quarter-turn on.' },
  { id: 'mira', name: 'Mira Mott', role: 'Pattern Archivist', signature: 'pattern', color: '#f28c28', icon: '\u25A0', motto: 'Plain surfaces are just patterns that gave up.' },
  { id: 'otto', name: 'Otto Omen', role: 'Night Registrar', signature: 'swap', color: '#57b06e', icon: '\u25C6', motto: 'Two specimens, two homes — who is counting?' },
  { id: 'ines', name: 'Ines Idle', role: 'Bud Tender', signature: 'bloom', color: '#b565d8', icon: '\u273F', motto: 'I only ever open what was about to open.' },
];
export const SUSPECT_BY_ID = Object.fromEntries(SUSPECTS.map((s) => [s.id, s]));
// Each of the eleven diff types is one curator's signature hand.
export const DIFF_TO_SUSPECT = {
  color: 'vera', resize: 'vera',
  rotate: 'tomas', flip: 'tomas',
  pattern: 'mira', detail: 'mira',
  swap: 'otto', move: 'otto', remove: 'otto',
  bloom: 'ines', add: 'ines',
};
export const DIFF_LABELS = {
  remove: 'specimen vanished', add: 'specimen appeared', color: 'colour changed',
  resize: 'size changed', flip: 'mirrored', move: 'moved house', swap: 'traded places',
  detail: 'detail changed', bloom: 'bud opened early', rotate: 'turned on its stem',
  pattern: 'surface repainted',
};

export function suspectForDiff(diff) { return SUSPECT_BY_ID[DIFF_TO_SUSPECT[diff.type]]; }
/** One ledger entry per found diff, in the order the diffs were found. */
export function ledgerEntries(level, foundIds) {
  const byId = new Map(level.diffs.map((d) => [d.id, d]));
  return foundIds.filter((id) => byId.has(id)).map((id, i) => {
    const d = byId.get(id);
    const s = suspectForDiff(d);
    return { n: i + 1, diffId: d.id, type: d.type, label: DIFF_LABELS[d.type], suspectId: s.id, suspectName: s.name, icon: s.icon, color: s.color };
  });
}
/** Evidence tally per suspect over the whole level (the full case file). */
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
  return { correct, culprits, tallies, points: correct ? VERDICT_RIGHT_PTS : VERDICT_WRONG_PTS, accusedId };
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

// One chapter per scene: the case opens a new wing of the glasshouse.
export const CHAPTERS = [
  { title: 'The First Swap', story: 'At dawn the Dawn Glasshouse panes no longer agree, and the night log is missing a page. Someone on staff is swapping specimens between the twins. Find every shift, file the evidence, and name them.' },
  { title: 'Pink Is a Confession', story: 'The Orchid House blooms are the wrong pink — or the right pink in the wrong pots. Vera Vane swears she never touches colour after hours. The ledger will decide.' },
  { title: 'Stones Out of Place', story: 'In the Fern Grotto even the stones have moved, and Otto Omen was seen carrying a basket at midnight. Baskets are innocent. Registrars, less so.' },
  { title: 'Quarter-Turns at Noon', story: 'Every cactus in the Desert Dome leans a quarter-turn from yesterday. Tomas Turn calls it light-chasing. The shadows disagree.' },
  { title: 'The Koi Saw Something', story: 'The oldest koi surfaces only when both panes agree, and today it refuses. Whatever shifted in the Conservatory, the fish witnessed it.' },
  { title: 'Jar Thirteen', story: 'Seed Vault jar 13 holds seeds for a flower no one has named, and its label has been repainted. Mira Mott archives patterns. She also, perhaps, forges them.' },
  { title: 'Wings Over the Atrium', story: 'Butterflies trade flowers at every chime, so a shifted wing proves nothing — unless the pattern on the wing is new. Check the ledger twice.' },
  { title: 'Pressed and Swapped', story: 'Herbarium leaves keep the scent of their first dawn, but two pressed specimens have traded pages. Someone with archive keys is tidying history.' },
  { title: 'Rain Writes Names', story: 'Rain on the pavilion roof spells the keeper\u2019s name in drops, and this morning it spelled a different one. Ines Idle tends the buds here. Buds, and perhaps more.' },
  { title: 'Moonlight Alibis', story: 'Moon lilies bloom only in the pane you are not watching, which makes the Moon Garden the perfect room for a quiet swap. Five curators. One moon. No alibis.' },
  { title: 'Lanterns in the Stacks', story: 'The Night Herbarium is read by lantern light, and last night one lantern burned past closing. Whoever read there left the specimens turned.' },
  { title: 'The Vault of Bees', story: 'Vault bees file pollen by colour, never by flower — and the filing is wrong. The final chapter: close the case where the evidence is sweetest.' },
];
export function chapterFor(sceneIdx) {
  const c = CHAPTERS[sceneIdx] || CHAPTERS[0];
  return { n: sceneIdx + 1, scene: SCENES[sceneIdx]?.name || '', title: c.title, story: c.story };
}

export function leaderboardInsert(board, entry) {
  const next = [...board, entry].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return next.slice(0, 10);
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

// ------------------------------------------------------------------ journal & meta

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
      wideMagnifier: total >= 60,   // wider lens
      compass: total >= 90,         // quadrant compass on the HUD
    },
  };
}
export function maxHintCharges(save) {
  return 2 + (journalState(save).tools.hintSlot ? 1 : 0);
}

// ------------------------------------------------------------------ living specimens

const LIVING_PERIOD = { flutter: 900, swim: 2600, sway: 3200, bob: 1800, drip: 1400 };
/**
 * Shared phase: a pure function of (kind, object seed, time), so both panels
 * animate identically and motion can never fake a difference. Reduced
 * motion freezes every specimen at its t=0 pose.
 */
export function livingPhase(kind, seed, tMs, reducedMotion) {
  const mode = KINDS[kind]?.living;
  if (!mode) return { dx: 0, dy: 0, rot: 0, wing: 0, phase: 0 };
  const period = LIVING_PERIOD[mode];
  const phase = reducedMotion ? (seed * 0.371) % 1 : ((tMs / period) + seed * 0.371) % 1;
  const w = Math.sin(phase * Math.PI * 2);
  const w2 = Math.sin(phase * Math.PI * 4);
  switch (mode) {
    case 'flutter': return { dx: r1(w * 5), dy: r1(w2 * 3 - 2), rot: r1(w * 0.18), wing: r1(Math.abs(w2)), phase };
    case 'swim': return { dx: r1(w * 9), dy: r1(w2 * 2), rot: r1(w * 0.1), wing: 0, phase };
    case 'sway': return { dx: r1(w * 2), dy: 0, rot: r1(w * 0.07), wing: 0, phase };
    case 'bob': return { dx: 0, dy: r1(w * 3), rot: r1(w * 0.05), wing: 0, phase };
    case 'drip': return { dx: 0, dy: r1(phase * 14), rot: 0, wing: r1(phase), phase };
    default: return { dx: 0, dy: 0, rot: 0, wing: 0, phase };
  }
}

// ------------------------------------------------------------------ keyboard finder

export function createFinder() { return { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2 }; }
export function moveFinder(f, dx, dy, fast) {
  const step = fast ? 36 : 12;
  f.x = clamp(f.x + dx * step, 8, PANEL_W - 8);
  f.y = clamp(f.y + dy * step, 8, PANEL_H - 8);
  return f;
}
export function finderMark(level, f, foundSet) {
  return hitTest(level, f.x, f.y, foundSet);
}

// ------------------------------------------------------------------ saves

export const SAVE_VERSION = 3;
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
    settings: { muted: false, reducedMotion: false, highContrast: false, plainMarkers: false, livingOn: true, onboarded: false },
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
    save.album = [...new Set(raw.album.filter((k) => typeof k === 'string' && /^\d{1,2}-\d$/.test(k)))].slice(0, 72);
  }
  // v3 fields. A v2 save simply has none of these: migration is the
  // defaults above, and every v2 star, streak and setting survives.
  if (isObj(raw.mystery)) {
    for (const [k, v] of Object.entries(raw.mystery)) {
      if (!/^\d{1,2}-\d$/.test(k) || !isObj(v)) continue;
      if (SUSPECT_BY_ID[v.accused] && typeof v.correct === 'boolean') save.mystery[k] = { accused: v.accused, correct: v.correct };
    }
  }
  save.patrolBest = cleanInt(raw.patrolBest, 0, 1000000) ?? 0;
  if (isObj(raw.settings)) {
    for (const k of Object.keys(save.settings)) {
      if (typeof raw.settings[k] === 'boolean') save.settings[k] = raw.settings[k];
    }
  }
  return save;
}

export function recordResult(save, sceneIdx, score, levelKey) {
  const st = save.stats[sceneIdx] || { plays: 0, finds: 0, misses: 0 };
  st.plays++; st.finds += score.finds; st.misses += score.misses;
  save.stats[sceneIdx] = st;
  if (levelKey && !save.album.includes(levelKey)) save.album.push(levelKey);
  return save;
}
export function accuracyOf(save, sceneIdx) {
  const st = save.stats[sceneIdx];
  if (!st || st.finds + st.misses === 0) return null;
  return st.finds / (st.finds + st.misses);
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
  return { filed: entries.length, closed, total: SCENES.length * TIERS.length, chapters, caseClosed: closed >= 60 };
}
