// huntState.js — seeded hunt generation and the fairness guarantees.
// makeLevel builds one pair of panes from a seed string: exactly N
// registered differences from the 20 slip kinds, hard no-overlap anchors,
// quadrant spread, an edge difference, a size floor and a royal hit
// radius. Higher tiers shrink specimens, shorten the lantern fuse and
// favour the subtle slips (tint, phase, shadow, count, pattern, orbit).

import { rngFrom, shuffle, pickFrom, r1, clamp, dist } from './seededRng.js';
import { KINDS, FLOWER_KINDS, DETAIL_KINDS, FLIP_KINDS } from './specimens.js';
import { SCENES } from './scenes.js';
import { DIFF_TYPES, SUBTLE_KINDS, PATTERN_KINDS, eligibleFor, detailRange } from './kinds.js';

export const PANEL_W = 560;
export const PANEL_H = 420;
export const MIN_DIFF_DIST = 72; // hard no-overlap: diff anchors stay this far apart
export const MIN_OBJECT_SIZE = 24; // size floor, even on the hardest tier
export const EDGE_BAND = 72; // at least one diff sits this close to the frame

export const quadrantOf = (x, y) => (x >= PANEL_W / 2 ? 1 : 0) + (y >= PANEL_H / 2 ? 2 : 0);
export const edgeDist = (x, y) => Math.min(x, PANEL_W - x, y, PANEL_H - y);

// Six tiers of rising difficulty: more differences, smaller specimens,
// a shorter lantern fuse, and a growing share of subtle slips.
export const TIERS = [
  { name: 'Sprout', diffs: 3, fuseSec: 150, subtle: 0, note: 'bold shifts, roomy specimens' },
  { name: 'Bud', diffs: 4, fuseSec: 135, subtle: 1, note: 'first quiet slips appear' },
  { name: 'Bloom', diffs: 6, fuseSec: 120, subtle: 2, note: 'counts and patterns join in' },
  { name: 'Canopy', diffs: 8, fuseSec: 105, subtle: 3, note: 'tints and shadows hide in plain sight' },
  { name: 'Conservatory', diffs: 9, fuseSec: 90, subtle: 4, note: 'phases and orbits, small specimens' },
  { name: 'Master Keeper', diffs: 10, fuseSec: 75, subtle: 5, note: 'the subtlest slips, the shortest fuse' },
];

export function tierParams(tier) {
  const t = TIERS[clamp(tier, 0, TIERS.length - 1)];
  return {
    ...t,
    minSize: Math.max(27, 34 - tier * 1.4),
    maxSize: Math.max(35, 56 - tier * 2),
    subtleKinds: SUBTLE_KINDS.slice(0, t.subtle),
  };
}

function blankSlipFields() {
  return { tint: 0, vflip: false, wilt: 0, phase: 0, phaseMark: false, shadow: 0, glow: 0, orbit: null };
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
  // Guarantee enough eligible specimens for every slip kind: quota first,
  // then the scene's weighted kinds fill the rest.
  const pick = (arr) => pickFrom(rng, arr);
  const sceneFlowers = FLOWER_KINDS.filter((k) => scene.kinds.includes(k));
  const kindPlan = [];
  for (let i = 0; i < 8; i++) kindPlan.push(pick(sceneFlowers.length ? sceneFlowers : FLOWER_KINDS));
  for (let i = 0; i < 6; i++) kindPlan.push(pick(DETAIL_KINDS));
  for (let i = 0; i < 6; i++) kindPlan.push(pick(FLIP_KINDS));
  for (let i = 0; i < 6; i++) kindPlan.push(pick(PATTERN_KINDS));
  for (let i = 0; i < 3; i++) kindPlan.push(pick(['hygrometer', 'lantern', 'droplet', 'bell', 'crystal', 'hourglass']));
  // Twilight scenes guarantee their own specimens a place in every pane,
  // so the new painters are exercised hunt after hunt, not by luck.
  if (sceneIdx >= 12) {
    for (const k of scene.kinds.filter((kind) => ['starflower', 'crystal', 'anemone', 'hourglass'].includes(kind))) {
      kindPlan.push(k, k);
    }
  }
  // A guaranteed twin pair per pane, so pair-break always has a home.
  kindPlan.push('tulip', 'tulip', 'bee', 'bee');
  while (kindPlan.length < positions.length) kindPlan.push(pick(scene.kinds));
  const kinds = shuffle(rng, kindPlan).slice(0, positions.length);

  const { minSize, maxSize } = tierParams(tier);
  return positions.map((p, i) => {
    const kind = kinds[i];
    const [dLo, dHi] = KINDS[kind].detail ? detailRange(kind) : [0, 0];
    return {
      id: `o${i}`,
      kind,
      x: p.x,
      y: p.y,
      s: r1(minSize + rng() * (maxSize - minSize)),
      c: Math.floor(rng() * KINDS[kind].colors.length),
      flip: rng() < 0.5,
      detail: KINDS[kind].detail ? dLo + Math.floor(rng() * (dHi - dLo + 1)) : 0,
      bloom: KINDS[kind].flower ? (rng() < 0.55 ? 1 : 0) : 0,
      rot: 0,
      pattern: PATTERN_KINDS.includes(kind) ? Math.floor(rng() * 3) : 0,
      seed: Math.floor(rng() * 100000),
      z: i,
      ...blankSlipFields(),
      phase: Math.floor(rng() * 8),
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
 * Build one hunt. Deterministic: the same seed string always produces a
 * byte-identical pair. Fairness is structural: candidates are only
 * accepted when every anchor they add is >= MIN_DIFF_DIST from all
 * previous anchors, quadrant coverage and an edge diff are picked first,
 * and the whole layout retries (deterministically) if a pick fails.
 */
export function makeLevel(sceneIdx, tier, seedStr, diffCountOverride = null) {
  const diffCount = diffCountOverride ?? TIERS[tier].diffs;
  const rng = rngFrom(seedStr);

  for (let attempt = 0; attempt < 80; attempt++) {
    const objects = generateObjects(sceneIdx, rng, tier);
    const byId = new Map(objects.map((o) => [o.id, o]));
    const used = new Set();
    const anchors = [];
    const diffs = [];
    // Subtle slips join the cycle with extra copies as tiers rise.
    const typeCycle = shuffle(rng, [...DIFF_TYPES, ...tierParams(tier).subtleKinds]);
    let typePtr = 0;

    const tryPick = (filterFn) => {
      for (let t = 0; t < typeCycle.length; t++) {
        const type = typeCycle[(typePtr + t) % typeCycle.length];
        const candidates = shuffle(rng, objects.filter((o) => !used.has(o.id) && eligibleFor(type, o) && filterFn(o)));
        for (const obj of candidates) {
          if (type === 'duplicate') {
            // A duplicate needs a free home, not an existing object.
            for (let k = 0; k < 60; k++) {
              const x = r1(40 + rng() * (PANEL_W - 80));
              const y = r1(40 + rng() * (PANEL_H - 80));
              if (!filterFn({ x, y, kind: obj.kind })) continue;
              if (!anchorsClear(anchors, x, y)) continue;
              if (objects.some((o) => dist(o.x, o.y, x, y) < 38)) continue;
              const added = { id: `add${diffs.length}`, kind: obj.kind, x, y, s: r1(30 + rng() * 16), c: obj.c, flip: rng() < 0.5, detail: obj.detail || 3, bloom: obj.bloom, rot: 0, pattern: obj.pattern || 0, seed: Math.floor(rng() * 100000), z: 900 + diffs.length, ...blankSlipFields() };
              anchors.push({ x, y });
              diffs.push({ id: `d${diffs.length}`, type, objId: added.id, added, anchors: [{ x, y }], radius: hitRadiusFor(added) });
              typePtr = (typePtr + t + 1) % typeCycle.length;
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
            typePtr = (typePtr + t + 1) % typeCycle.length;
            return true;
          }
          if (type === 'pair-break') {
            const twin = objects.find((o) => o.id !== obj.id && !used.has(o.id) && o.kind === obj.kind && dist(o.x, o.y, obj.x, obj.y) >= MIN_DIFF_DIST);
            if (!twin) continue;
            used.add(obj.id); used.add(twin.id);
            anchors.push({ x: obj.x, y: obj.y });
            diffs.push({ id: `d${diffs.length}`, type, objId: obj.id, partnerId: twin.id, anchors: [{ x: obj.x, y: obj.y }], radius: hitRadiusFor(obj) });
            typePtr = (typePtr + t + 1) % typeCycle.length;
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
            typePtr = (typePtr + t + 1) % typeCycle.length;
            return true;
          }
          used.add(obj.id);
          anchors.push({ x: obj.x, y: obj.y });
          diffs.push({ id: `d${diffs.length}`, type, objId: obj.id, anchors: [{ x: obj.x, y: obj.y }], radius: hitRadiusFor(obj) });
          typePtr = (typePtr + t + 1) % typeCycle.length;
          return true;
        }
      }
      return false;
    };

    // 1) Quadrant spread first (all four when the hunt has >= 4 diffs).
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
    if (diffs.length < diffCount) continue;
    if (diffCount >= 4 && new Set(anchors.map((a) => quadrantOf(a.x, a.y))).size < 4) continue;
    if (!anchors.some((a) => edgeDist(a.x, a.y) <= EDGE_BAND)) continue;

    // Apply the mutations to build the right-hand panel. A few slips also
    // set their "before" state on the left pane (a closed bud for bloom,
    // an open flower for wilt, a matched pair for pair-break).
    const right = objects.map((o) => ({ ...o }));
    const rightById = new Map(right.map((o) => [o.id, o]));
    const removed = new Set();
    for (const d of diffs) {
      if (d.type === 'duplicate') { right.push({ ...d.added }); continue; }
      const o = rightById.get(d.objId);
      const orig = byId.get(d.objId);
      switch (d.type) {
        case 'vanish': removed.add(d.objId); break;
        case 'recolor': o.c = (orig.c + 1 + Math.floor(rng() * (KINDS[o.kind].colors.length - 1))) % KINDS[o.kind].colors.length; break;
        case 'tint': o.tint = rng() < 0.5 ? 1 : 2; break;
        case 'resize': {
          const shrink = rng() < 0.5 && orig.s - 9 >= MIN_OBJECT_SIZE;
          o.s = shrink
            ? r1(Math.max(MIN_OBJECT_SIZE, orig.s * 0.66))
            : r1(Math.min(66, orig.s * 1.42));
          if (Math.abs(o.s - orig.s) < 7) o.s = r1(clamp(orig.s + (shrink ? -9 : 9), MIN_OBJECT_SIZE, 66));
          break;
        }
        case 'mirror': o.flip = !orig.flip; break;
        case 'flip': o.vflip = true; break;
        case 'move': o.x = d.to.x; o.y = d.to.y; break;
        case 'swap': {
          const p = rightById.get(d.partnerId);
          const po = byId.get(d.partnerId);
          o.x = po.x; o.y = po.y; p.x = orig.x; p.y = orig.y;
          break;
        }
        case 'count': case 'detail': {
          const [lo, hi] = detailRange(o.kind);
          let v = orig.detail;
          while (v === orig.detail) v = lo + Math.floor(rng() * (hi - lo + 1));
          o.detail = v;
          break;
        }
        case 'bloom': orig.bloom = 0; o.bloom = 1; o.wilt = 0; break;
        case 'wilt': orig.bloom = 1; orig.wilt = 0; o.bloom = 1; o.wilt = 1; break;
        case 'rotate': o.rot = (orig.rot || 0) + (rng() < 0.5 ? Math.PI / 2 : Math.PI); break;
        case 'pattern': o.pattern = ((orig.pattern || 0) + 1 + Math.floor(rng() * 2)) % 3; break;
        case 'phase': orig.phaseMark = true; o.phaseMark = true; o.phase = (orig.phase + 3) % 8; break;
        case 'shadow': o.shadow = 1; break;
        case 'glow': o.glow = orig.glow ? 0 : 1; break;
        case 'pair-break': {
          const po = byId.get(d.partnerId);
          orig.c = po.c; orig.detail = po.detail;
          o.c = (po.c + 1 + Math.floor(rng() * (KINDS[o.kind].colors.length - 1))) % KINDS[o.kind].colors.length;
          break;
        }
        case 'orbit': orig.orbit = 0; o.orbit = 2; break;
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

/** How many of a hunt's slips are the subtle kinds high tiers favour. */
export function subtleShareOf(level) {
  if (!level.diffs.length) return 0;
  return level.diffs.filter((d) => SUBTLE_KINDS.includes(d.type)).length / level.diffs.length;
}
export function diffKindCounts(level) {
  const counts = {};
  for (const d of level.diffs) counts[d.type] = (counts[d.type] || 0) + 1;
  return counts;
}

/** Distinct specimen kinds present in a hunt's panes, for roster checks. */
export function kindsInLevel(level) {
  return [...new Set(level.left.map((o) => o.kind))];
}
export function twilightKindsInLevel(level) {
  return kindsInLevel(level).filter((k) => ['starflower', 'crystal', 'anemone', 'hourglass'].includes(k));
}

export function levelSignature(level) {
  return level.diffs.map((d) => `${d.type}:${d.objId}:${d.anchors.map((a) => `${a.x},${a.y}`).join('|')}`).join(';');
}
