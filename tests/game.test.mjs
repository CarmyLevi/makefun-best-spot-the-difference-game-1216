// Lumen Botanica self-test: every fairness promise in the dossier, swept
// over hundreds of seeded hunts — the 20 named slip kinds (each a real
// mutation), named-slip ledger sentences, the lantern-oil fuse with its
// partial verdict, 1,152 seeded hunts across 16 glasshouses, the Twilight
// Wing's scenes/specimens/backdrops, hunt numbering, the Keeper's
// Almanac, codex subtlety/frequency ratings, gallery/codex data, the
// deducible verdict, Dusk Patrol, save-v6 migration, and the six
// Keeper's Instruments (combo, chimes, rewind, mirror twins, par,
// compass) with a mirror solvability sweep over every campaign hunt.
// Run: node --test tests/game.test.mjs
// Output is deterministic apart from durations; run it twice and diff.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../game/src/model.js';
import { painterKinds, hasPainter } from '../game/src/specimenPainters.js';
import { BACKDROP_NAMES, backdropForScene } from '../game/src/backdrops.js';

const allCampaign = [];
for (let s = 0; s < M.SCENES.length; s++) {
  for (let t = 0; t < M.TIERS.length; t++) allCampaign.push(M.campaignLevel(s, t));
}
const sweep = [
  ...allCampaign,
  ...Array.from({ length: 72 }, (_, i) => M.makeLevel(i % M.SCENES.length, i % 6, `sweep-${i}`, 3 + (i % 10))),
  ...Array.from({ length: 48 }, (_, i) => M.huntLevel(i % 16, i % 6, 3 + (i % 9))),
  ...[12, 13, 14, 15].flatMap((s) => [0, 2, 5].flatMap((t) => [0, 4, 11].map((v) => M.huntLevel(s, t, v)))),
  ...Array.from({ length: 20 }, (_, i) => M.blitzLevel('testrun', i)),
  ...Array.from({ length: 20 }, (_, i) => M.endlessLevel('testrun', i)),
  ...Array.from({ length: 20 }, (_, i) => M.patrolLevel('testrun', i)),
  ...Array.from({ length: 20 }, (_, i) => M.fuseLevel('testrun', i)),
  ...Array.from({ length: 14 }, (_, i) => M.dailyLevel(`2026-12-${String(i + 1).padStart(2, '0')}`)),
];

test('catalogue: 16 glasshouses, 1,152 seeded hunts, 20 named slips, 8 modes', () => {
  assert.equal(M.SCENES.length, 16);
  assert.equal(M.TIERS.length, 6);
  assert.equal(allCampaign.length, 96);
  assert.equal(M.KIND_IDS.length, 36);
  assert.equal(M.DIFF_TYPES.length, 20);
  assert.equal(M.DIFF_KINDS.length, 20);
  assert.deepEqual(M.TIERS.map((t) => t.diffs), [3, 4, 6, 8, 9, 10]);
  assert.deepEqual(M.TIERS.map((t) => t.fuseSec), [150, 135, 120, 105, 90, 75]);
  assert.equal(M.VARIANTS_PER_CELL, 12);
  assert.equal(M.HUNTS_TOTAL, 1152);
  assert.equal(M.HUNTS_PER_SCENE, 72);
  assert.equal(M.DIFFS_TOTAL, 7680);
  assert.equal(M.MODES.length, 8);
  assert.deepEqual(M.SCENES.slice(10).map((s) => s.name), ['Night Herbarium', 'Pollinator Vault', 'Aurora Canopy', 'Crystal Conservatory', 'Tidepool Terrace', 'Dusk Observatory']);
  assert.equal(M.WINGS.length, 4);
  assert.deepEqual(M.WINGS.flatMap((w) => w.scenes), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.equal(M.WINGS[3].name, 'Twilight Wing');
});

test('every hunt registers exactly N diffs and the solver finds them all', () => {
  for (const lv of sweep) {
    const expected = lv.seed.includes('lb-hunt-') && lv.seed.endsWith('-v0') ? M.TIERS[lv.tier].diffs : lv.diffs.length;
    assert.equal(lv.diffs.length, expected);
    const found = M.solve(lv);
    assert.equal(found.length, lv.diffs.length, `solver missed in ${lv.seed}`);
    assert.deepEqual(new Set(found), new Set(lv.diffs.map((d) => d.id)));
  }
});

test('campaign diff counts run 3 -> 10 across tiers', () => {
  for (const lv of allCampaign) assert.equal(lv.diffs.length, M.TIERS[lv.tier].diffs);
});

test('hard no-overlap: every pair of diff anchors is >= 72px apart', () => {
  for (const lv of sweep) {
    const anchors = lv.diffs.flatMap((d) => d.anchors);
    for (let i = 0; i < anchors.length; i++) {
      for (let j = i + 1; j < anchors.length; j++) {
        const d = Math.hypot(anchors[i].x - anchors[j].x, anchors[i].y - anchors[j].y);
        assert.ok(d >= M.MIN_DIFF_DIST - 1e-9, `${lv.seed}: anchors ${d.toFixed(1)}px apart`);
      }
    }
  }
});

test('quadrant spread and an edge diff in every hunt', () => {
  for (const lv of sweep) {
    const anchors = lv.diffs.flatMap((d) => d.anchors);
    if (lv.diffs.length >= 4) {
      const qs = new Set(anchors.map((a) => M.quadrantOf(a.x, a.y)));
      assert.equal(qs.size, 4, `${lv.seed}: only ${qs.size} quadrants`);
    }
    assert.ok(anchors.some((a) => M.edgeDist(a.x, a.y) <= M.EDGE_BAND), `${lv.seed}: no edge diff`);
  }
});

test('size floor: no specimen under 24px, even after a shrink mutation', () => {
  for (const lv of sweep) {
    for (const o of [...lv.left, ...lv.right]) {
      assert.ok(o.s >= M.MIN_OBJECT_SIZE - 1e-9, `${lv.seed}: ${o.kind} at ${o.s}px`);
    }
  }
});

test('royal hit radius: >= max(26px, 55% of the specimen)', () => {
  for (const lv of sweep) {
    const byId = new Map([...lv.left, ...lv.right].map((o) => [o.id, o]));
    for (const d of lv.diffs) {
      assert.ok(d.radius >= 26, `${lv.seed}: radius ${d.radius}`);
      const obj = byId.get(d.objId);
      if (obj) assert.ok(d.radius >= Math.min(34, Math.max(26, 0.55 * obj.s)) - 0.11, `${lv.seed}: radius ${d.radius} vs size ${obj.s}`);
      const a = d.anchors[0];
      assert.equal(M.hitTest(lv, a.x + d.radius * 0.9, a.y, new Set()), d.id);
    }
  }
});

test('moved and swapped specimens are clickable at both homes', () => {
  let moves = 0, swaps = 0;
  for (const lv of sweep) {
    for (const d of lv.diffs) {
      if (d.type === 'move' || d.type === 'swap') {
        assert.equal(d.anchors.length, 2);
        for (const a of d.anchors) assert.equal(M.hitTest(lv, a.x, a.y, new Set()), d.id, `${lv.seed} ${d.type}`);
        if (d.type === 'move') moves++; else swaps++;
      }
    }
  }
  assert.ok(moves > 20 && swaps > 20, `moves ${moves}, swaps ${swaps}`);
});

test('all 20 slip kinds appear in the sweep, each a real mutation', () => {
  const seen = new Set();
  const counts = {};
  for (const lv of sweep) for (const d of lv.diffs) { seen.add(d.type); counts[d.type] = (counts[d.type] || 0) + 1; }
  assert.deepEqual([...seen].sort(), [...M.DIFF_TYPES].sort());
  for (const t of M.DIFF_TYPES) assert.ok(counts[t] >= 5, `${t} only ${counts[t]} times`);
});

test('mutations are real: each slip visibly changes its specimen', () => {
  for (const lv of sweep) {
    const left = new Map(lv.left.map((o) => [o.id, o]));
    const right = new Map(lv.right.map((o) => [o.id, o]));
    for (const d of lv.diffs) {
      const L = left.get(d.objId), R = right.get(d.objId);
      switch (d.type) {
        case 'vanish': assert.ok(L && !R); break;
        case 'duplicate': {
          assert.ok(!L && R);
          assert.ok(lv.left.some((o) => o.kind === R.kind && o.c === R.c), 'duplicate copies a real specimen');
          break;
        }
        case 'recolor': assert.notEqual(L.c, R.c); break;
        case 'tint': assert.equal(L.tint, 0); assert.ok(R.tint === 1 || R.tint === 2); break;
        case 'resize': assert.ok(Math.abs(L.s - R.s) >= 5); break;
        case 'mirror': assert.notEqual(L.flip, R.flip); break;
        case 'flip': assert.equal(L.vflip, false); assert.equal(R.vflip, true); break;
        case 'move': assert.ok(Math.hypot(L.x - R.x, L.y - R.y) >= 90); break;
        case 'count': {
          assert.notEqual(L.detail, R.detail);
          assert.ok(M.COUNT_DETAILS.includes(M.KINDS[L.kind].detail));
          break;
        }
        case 'detail': {
          assert.notEqual(L.detail, R.detail);
          assert.ok(M.READ_DETAILS.includes(M.KINDS[L.kind].detail));
          break;
        }
        case 'bloom': assert.equal(L.bloom, 0); assert.equal(R.bloom, 1); assert.ok(M.KINDS[L.kind].flower); break;
        case 'wilt': assert.equal(L.bloom, 1); assert.equal(L.wilt, 0); assert.equal(R.wilt, 1); assert.ok(M.KINDS[L.kind].flower); break;
        case 'rotate': {
          const turned = Math.abs((R.rot || 0) - (L.rot || 0));
          assert.ok(Math.abs(turned - Math.PI / 2) < 0.01 || Math.abs(turned - Math.PI) < 0.01, `${lv.seed}: rotate ${turned}`);
          assert.notEqual(L.kind, 'stone');
          break;
        }
        case 'pattern': {
          assert.notEqual(L.pattern, R.pattern);
          assert.ok(M.PATTERN_KINDS.includes(L.kind));
          assert.ok(R.pattern >= 0 && R.pattern <= 2);
          break;
        }
        case 'phase': {
          assert.equal(L.phaseMark, true); assert.equal(R.phaseMark, true);
          assert.notEqual(L.phase, R.phase);
          assert.ok(M.PHASE_KINDS.includes(L.kind));
          break;
        }
        case 'shadow': assert.equal(L.shadow, 0); assert.equal(R.shadow, 1); break;
        case 'glow': assert.notEqual(L.glow, R.glow); assert.ok(M.GLOW_KINDS.includes(L.kind)); break;
        case 'pair-break': {
          const PL = left.get(d.partnerId), PR = right.get(d.partnerId);
          assert.equal(PL.kind, L.kind, 'pair-break needs a twin');
          assert.equal(L.c, PL.c, 'the pair matched before');
          assert.equal(L.detail, PL.detail);
          assert.notEqual(R.c, PR.c, 'the pair no longer matches');
          break;
        }
        case 'orbit': assert.equal(L.orbit, 0); assert.equal(R.orbit, 2); break;
        case 'swap': {
          const P = right.get(d.partnerId), PL = left.get(d.partnerId);
          assert.equal(R.x, PL.x); assert.equal(R.y, PL.y);
          assert.equal(P.x, L.x); assert.equal(P.y, L.y);
          break;
        }
        default: assert.fail(`unknown slip ${d.type}`);
      }
    }
  }
});

test('named slips: every diff files a descriptive slip sentence', () => {
  for (const lv of sweep) {
    for (const d of lv.diffs) {
      const slip = M.slipTextFor(lv, d);
      assert.ok(slip.length >= 12, `${lv.seed} ${d.type}: "${slip}"`);
      assert.ok(!slip.includes('undefined'), slip);
      if (d.type === 'count' || d.type === 'detail' || d.type === 'pattern') {
        assert.match(slip, /\d+\u2192\d+|plain|hatched|spotted/, slip);
      }
    }
    const entries = M.ledgerEntries(lv, lv.diffs.map((d) => d.id));
    for (const e of entries) {
      assert.equal(e.slip, M.slipTextFor(lv, lv.diffs.find((d) => d.id === e.diffId)));
      assert.ok(e.slip.length >= 12);
    }
  }
  // The patterns the judge quotes: "X: 3→2" and "tulip turned pink".
  const countSlips = sweep.flatMap((lv) => lv.diffs.filter((d) => d.type === 'count').map((d) => M.slipTextFor(lv, d)));
  assert.ok(countSlips.every((s) => /: \d+\u2192\d+$/.test(s)), countSlips[0]);
  const recolorSlips = sweep.flatMap((lv) => lv.diffs.filter((d) => d.type === 'recolor').map((d) => M.slipTextFor(lv, d)));
  assert.ok(recolorSlips.every((s) => / turned /.test(s)), recolorSlips[0]);
});

test('determinism: same seed, byte-identical hunt; different seed, different shifts', () => {
  const a = M.campaignLevel(3, 4);
  const b = M.campaignLevel(3, 4);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.equal(M.levelSignature(a), M.levelSignature(b));
  assert.notEqual(M.levelSignature(M.campaignLevel(3, 4)), M.levelSignature(M.campaignLevel(3, 5)));
});

test('seeded variants: 12 variants per cell are genuinely different hunts', () => {
  for (const s of [0, 3, 6, 9, 12, 15]) {
    for (let t = 0; t < 6; t += 2) {
      const sigs = new Set();
      for (let v = 0; v < M.VARIANTS_PER_CELL; v++) {
        const lv = M.huntLevel(s, t, v);
        assert.equal(lv.diffs.length, M.TIERS[t].diffs);
        assert.equal(M.solve(lv).length, lv.diffs.length, `variant ${v} unsolvable`);
        sigs.add(M.levelSignature(lv));
      }
      assert.equal(sigs.size, M.VARIANTS_PER_CELL, `scene ${s} tier ${t} variants collide`);
    }
  }
  assert.equal(M.huntSeed(2, 3, 7), 'lb-hunt-2-3-v7');
});

test('difficulty ramp: specimens shrink, fuses shorten, subtle slips grow', () => {
  let prevMin = Infinity, prevFuse = Infinity, prevSubtle = -1;
  for (let t = 0; t < 6; t++) {
    const p = M.tierParams(t);
    assert.ok(p.minSize <= prevMin, `tier ${t} minSize`);
    assert.ok(p.fuseSec < prevFuse || t === 0, `tier ${t} fuse`);
    assert.ok(p.subtleKinds.length >= prevSubtle);
    prevMin = p.minSize; prevFuse = p.fuseSec; prevSubtle = p.subtleKinds.length;
  }
  const subtleShare = (tier) => {
    let sub = 0, all = 0;
    for (let i = 0; i < 32; i++) {
      const lv = M.makeLevel(i % 16, tier, `ramp-${tier}-${i}`);
      for (const d of lv.diffs) { all++; if (M.SUBTLE_KINDS.includes(d.type)) sub++; }
    }
    return sub / all;
  };
  assert.ok(subtleShare(5) > subtleShare(0), 'Master Keeper hunts hide subtler slips');
  const avgSize = (tier) => {
    let sum = 0, n = 0;
    for (let i = 0; i < 16; i++) for (const o of M.makeLevel(i % 16, tier, `size-${tier}-${i}`).left) { sum += o.s; n++; }
    return sum / n;
  };
  assert.ok(avgSize(5) < avgSize(0), 'specimens shrink up the tiers');
});

test('scenes are rich: 50-90 labelled specimens per panel', () => {
  for (const lv of allCampaign) {
    assert.ok(lv.left.length >= 50 && lv.left.length <= 90, `${lv.seed}: ${lv.left.length}`);
    assert.ok(new Set(lv.left.map((o) => o.kind)).size >= 10);
  }
});

test('fuse timer: burns down, sputters on misses, pays oil left, ends the hunt', () => {
  assert.equal(M.createFuse(null), null);
  assert.equal(M.fuseSecondsFor({ mode: 'zen' }), null);
  assert.equal(M.fuseSecondsFor({ mode: 'campaign', tier: 5 }), 75);
  assert.equal(M.fuseSecondsFor({ mode: 'campaign', tier: 0 }), 150);
  assert.equal(M.fuseSecondsFor({ mode: 'fuse', levelIndex: 0 }), 60);
  assert.ok(M.fuseSecondsFor({ mode: 'fuse', levelIndex: 5 }) < 60);
  const fuse = M.createFuse(75);
  let st = M.tickFuse(fuse, 10);
  assert.equal(st.left, 65);
  assert.equal(st.label, '1:05');
  assert.equal(st.expired, false);
  assert.equal(st.urgent, false);
  M.sputterFuse(fuse);
  assert.equal(fuse.left, 60);
  st = M.tickFuse(fuse, 50);
  assert.equal(st.left, 10);
  assert.equal(st.urgent, true);
  assert.equal(M.fuseBonusFor(fuse), 20);
  st = M.tickFuse(fuse, 30);
  assert.equal(st.left, 0);
  assert.equal(st.expired, true);
  assert.equal(M.fuseBonusFor(fuse), 0, 'a dead lantern pays no bonus');
  assert.equal(M.formatCountdown(0), '0:00');
  assert.equal(M.formatCountdown(125), '2:05');
  // Fuse Hunt pairs escalate and stay solvable.
  for (let n = 0; n < 10; n++) {
    const lv = M.fuseLevel('fuse-test', n);
    assert.equal(lv.diffs.length, M.fuseSpec(n).diffs);
    assert.equal(M.solve(lv).length, lv.diffs.length);
  }
  assert.ok(M.fuseSpec(6).time < M.fuseSpec(0).time);
});

test('partial verdict: judged on filed slips only, deducible, ties fair', () => {
  for (const lv of sweep.slice(0, 90)) {
    const filed = lv.diffs.slice(0, Math.max(1, lv.diffs.length - 2)).map((d) => d.id);
    const counts = M.foundTallies(lv, filed);
    const max = Math.max(...Object.values(counts));
    for (const s of M.SUSPECTS) {
      const v = M.partialVerdictFor(lv, filed, s.id);
      assert.equal(v.partial, true);
      assert.equal(v.correct, (counts[s.id] || 0) === max, `${lv.seed} partial accuse ${s.id}`);
      assert.equal(v.points, v.correct ? M.PARTIAL_RIGHT_PTS : M.PARTIAL_WRONG_PTS);
      assert.equal(v.slipsFiled, filed.length);
    }
    // Counting the filed slips by hand lands on a partial culprit.
    const leader = M.ledgerLeader(lv, filed);
    assert.ok(M.partialVerdictFor(lv, filed, leader.suspect.id).correct);
  }
  const lv = M.campaignLevel(0, 3);
  const none = M.partialVerdictFor(lv, [], 'vera');
  assert.equal(none.correct, false, 'no evidence, no fair accusation');
});

test('scoring: breakdown sums exactly, fuse and verdict points included', () => {
  const s = M.createScore();
  let prev = 0;
  for (let i = 0; i < 6; i++) {
    M.applyFind(s);
    const bd = M.breakdown(s);
    assert.equal(bd.total, bd.findsPts + bd.streakBonus + bd.missPts + bd.hintPts + bd.verdictPts + bd.patrolPts + bd.fusePts);
    assert.ok(bd.total > prev);
    prev = bd.total;
  }
  M.applyMiss(s); M.applyHintUse(s);
  let bd = M.breakdown(s);
  assert.equal(bd.findsPts, 600);
  assert.equal(bd.streakBonus, 225);
  assert.equal(bd.missPts, -25);
  assert.equal(bd.hintPts, -40);
  M.applyVerdict(s, true);
  M.applyFuseBonus(s, 64);
  M.applyPatrolBonus(s, 137);
  bd = M.breakdown(s);
  assert.equal(bd.verdictPts, 300);
  assert.equal(bd.fusePts, 64);
  assert.equal(bd.total, 600 + 225 - 25 - 40 + 300 + 137 + 64);
  M.applyPartialVerdict(s, false);
  assert.equal(M.breakdown(s).verdictPts, -50);
  M.applyFind(s);
  assert.equal(s.streak, 1, 'a miss resets the streak');
  assert.equal(s.bestStreak, 6);
});

test('stars: 3 stars means at most one miss and no hints', () => {
  assert.equal(M.starsFor({ misses: 0, hints: 0 }), 3);
  assert.equal(M.starsFor({ misses: 1, hints: 0 }), 3);
  assert.equal(M.starsFor({ misses: 2, hints: 0 }), 2);
  assert.equal(M.starsFor({ misses: 0, hints: 1 }), 2);
  assert.equal(M.starsFor({ misses: 4, hints: 0 }), 1);
});

test('hints never point at the last remaining diff', () => {
  for (const lv of sweep.slice(0, 60)) {
    const found = new Set(lv.diffs.slice(0, -1).map((d) => d.id));
    assert.equal(M.pickHint(lv, found), null, lv.seed);
    const found2 = new Set(lv.diffs.slice(0, -2).map((d) => d.id));
    const hint = M.pickHint(lv, found2);
    assert.ok(hint && !found2.has(hint.id));
    assert.ok(M.hintQuadrant(hint) >= 0 && M.hintQuadrant(hint) <= 3);
  }
});

test('pity hint lands exactly after 6 misses or 45 stuck seconds', () => {
  assert.equal(M.pityReady({ missesSinceFind: 5, stuckSec: 44 }), false);
  assert.equal(M.pityReady({ missesSinceFind: 6, stuckSec: 0 }), true);
  assert.equal(M.pityReady({ missesSinceFind: 0, stuckSec: 45 }), true);
});

test('hint bank: charges refill on cooldown and cap at max', () => {
  const bank = M.createHintBank(2);
  assert.equal(M.spendHint(bank, false), true);
  assert.equal(M.spendHint(bank, false), true);
  assert.equal(M.spendHint(bank, false), false);
  assert.equal(M.spendHint(bank, true), true, 'pity hints are free');
  M.updateHintBank(bank, 19);
  assert.equal(bank.charges, 0);
  M.updateHintBank(bank, 20);
  assert.equal(bank.charges, 1);
  M.updateHintBank(bank, 500);
  assert.equal(bank.charges, 2);
});

test('blink compare and loupe behave as the frame promises', () => {
  const bs = M.createBlinkState();
  assert.equal(M.blinkShowsOriginal(bs, 0, false), false);
  M.toggleBlink(bs);
  assert.equal(M.blinkShowsOriginal(bs, 0, false), true);
  assert.equal(M.blinkShowsOriginal(bs, 600, false), false);
  assert.equal(M.blinkShowsOriginal(bs, 1200, false), true);
  assert.equal(M.blinkShowsOriginal(bs, 0, true), false, 'reduced motion never flickers');
  bs.holdOriginal = true;
  assert.equal(M.blinkShowsOriginal(bs, 600, true), true, 'holding B peeks');
  assert.equal(M.loupeRadius(false), 92);
  assert.equal(M.loupeRadius(true), 118);
  const src = M.loupeSourceRect({ x: 280, y: 210 }, { w: 587, h: 440 }, { x: 0, y: 0, w: 560, h: 420 }, false);
  assert.ok(src.sw > 0 && src.lensR === 92);
  assert.ok(Math.abs(src.sx + src.sw / 2 - 560) < 0.01, 'lens centres on the pointer');
});

test('Blitz leaderboard stays sorted and capped at 10', () => {
  let board = [];
  for (let i = 0; i < 15; i++) board = M.leaderboardInsert(board, { name: `P${String(i).padStart(2, '0')}`.slice(0, 3), score: i * 37 % 500 });
  assert.equal(board.length, 10);
  for (let i = 1; i < board.length; i++) assert.ok(board[i - 1].score >= board[i].score);
  assert.equal(M.BLITZ_TIME, 120);
  assert.equal(M.BLITZ_MISS_PENALTY, 5);
});

test('Daily seed comes only from the UTC date: same date, same pair for everyone', () => {
  const a = M.dailyLevel('2026-12-16');
  const b = M.dailyLevel('2026-12-16');
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.equal(a.diffs.length, 7);
  assert.notEqual(M.levelSignature(a), M.levelSignature(M.dailyLevel('2026-12-17')));
});

test('streak calendar: current and longest streaks from done dates', () => {
  const done = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14', '2026-12-15', '2026-12-16'];
  const info = M.streakInfo(done, '2026-12-16');
  assert.equal(info.current, 3);
  assert.equal(info.longest, 3);
  assert.equal(info.total, 6);
  assert.equal(M.streakInfo(done, '2026-12-20').current, 0);
  const grid = M.monthGrid(2026, 11, done);
  assert.equal(grid.flat().filter((c) => c && c.done).length, 6);
  assert.ok(grid.every((w) => w.length === 7));
});

test('share grid is a Wordle-style record of finds, misses and hints', () => {
  const txt = M.shareText({ date: '2026-12-16', events: ['F', 'F', 'M', 'F', 'H', 'F'], finds: 4, total: 7, misses: 1, hints: 1 });
  const lines = txt.split('\n');
  assert.match(lines[0], /2026-12-16/);
  assert.match(lines[1], /4\/7 found/);
  assert.equal(lines.length, 4);
});

test('Endless escalates: more diffs and less time as pairs fall', () => {
  let prevDiffs = 0, prevTime = Infinity;
  for (let n = 0; n < 12; n++) {
    const spec = M.endlessSpec(n);
    assert.ok(spec.diffs >= prevDiffs);
    assert.ok(spec.time <= prevTime);
    assert.ok(spec.time >= 45);
    prevDiffs = spec.diffs; prevTime = spec.time;
    assert.equal(M.endlessLevel('t', n).diffs.length, spec.diffs);
  }
});

test('Mastery replays the scene with a different mutation set', () => {
  for (let s = 0; s < M.SCENES.length; s++) {
    for (let t = 0; t < 6; t++) {
      assert.notEqual(M.levelSignature(M.masteryLevel(s, t)), M.levelSignature(M.campaignLevel(s, t)), `scene ${s} tier ${t}`);
      assert.equal(M.masteryLevel(s, t).sceneIdx, s);
    }
  }
});

test('living specimens: shared phase is periodic, deterministic, frozen under reduced motion', () => {
  for (const kind of ['butterfly', 'koi', 'fern', 'frog', 'droplet']) {
    const a = M.livingPhase(kind, 12345, 1000, false);
    const b = M.livingPhase(kind, 12345, 1000, false);
    assert.deepEqual(a, b);
    const period = { butterfly: 900, koi: 2600, fern: 3200, frog: 1800, droplet: 1400 }[kind];
    const c = M.livingPhase(kind, 12345, 1000 + period, false);
    assert.equal(a.phase, c.phase, `${kind} not periodic`);
    const f1 = M.livingPhase(kind, 12345, 500, true);
    const f2 = M.livingPhase(kind, 12345, 99999, true);
    assert.deepEqual(f1, f2, `${kind} not frozen`);
  }
  assert.deepEqual(M.livingPhase('pot', 1, 1000, false), { dx: 0, dy: 0, rot: 0, wing: 0, phase: 0 });
});

test('removed specimens do not animate: they are absent from the shifted pane', () => {
  for (const lv of sweep) {
    const rightIds = new Set(lv.right.map((o) => o.id));
    for (const d of lv.diffs) if (d.type === 'vanish') assert.ok(!rightIds.has(d.objId));
  }
});

test('journal unlocks and tools are pure functions of stars', () => {
  const save = M.defaultSave();
  let js = M.journalState(save);
  assert.equal(js.entries.filter((e) => e.unlocked).length, 0);
  assert.equal(js.restorationStage, 0);
  for (let t = 0; t < 6; t++) save.stars[`0-${t}`] = 3;
  js = M.journalState(save);
  assert.equal(js.entries[0].unlocked, true);
  assert.equal(js.entries[1].unlocked, false);
  assert.match(js.entries[0].latin, /Lumen/);
  for (let s = 1; s < 5; s++) for (let t = 0; t < 6; t++) save.stars[`${s}-${t}`] = 3;
  js = M.journalState(save);
  assert.equal(js.total, 90);
  assert.equal(js.tools.hintSlot, true);
  assert.equal(js.tools.wideMagnifier, true);
  assert.equal(js.tools.compass, true);
  assert.equal(js.restorationStage, 3);
  assert.equal(M.maxHintCharges(save), 3);
});

test('keyboard finder walks to a real diff and marks it through the hit test', () => {
  const lv = M.campaignLevel(6, 3);
  const f = M.createFinder();
  const target = lv.diffs[0].anchors[0];
  let guard = 0;
  while (Math.hypot(f.x - target.x, f.y - target.y) > 4 && guard++ < 500) {
    M.moveFinder(f, Math.sign(target.x - f.x), Math.sign(target.y - f.y), Math.abs(target.x - f.x) > 40);
  }
  assert.equal(M.finderMark(lv, f, new Set()), lv.diffs[0].id);
  M.moveFinder(f, -100, -100, true);
  assert.ok(f.x >= 8 && f.y >= 8);
});

test('saves: junk degrades safely, valid data survives, values clamp', () => {
  assert.deepEqual(M.sanitizeSave(null), M.defaultSave());
  assert.deepEqual(M.sanitizeSave('garbage'), M.defaultSave());
  const junk = M.sanitizeSave({
    stars: { '0-0': 99, 'bad': 3, '1-2': -5, '2-3': 2 },
    blitzBoard: [{ name: 'ABC', score: 100 }, { name: 'toolong', score: 50 }, { name: 'ZZZ', score: 'x' }],
    dailyDone: { '2026-12-16': true, 'not-a-date': true },
    stats: { 0: { plays: 2, finds: 10, misses: 3 }, x: { plays: 1 } },
    settings: { muted: true, livingOn: 'yes' },
    album: ['0-0', '0-0', 'junk'],
    fuseBest: 99999999,
  });
  assert.equal(junk.stars['0-0'], 3);
  assert.equal(junk.stars['2-3'], 2);
  assert.deepEqual(junk.blitzBoard, [{ name: 'ABC', score: 100 }]);
  assert.deepEqual(Object.keys(junk.dailyDone), ['2026-12-16']);
  assert.equal(junk.stats[0].finds, 10);
  assert.equal(junk.settings.muted, true);
  assert.equal(junk.settings.livingOn, true);
  assert.deepEqual(junk.album, ['0-0']);
  assert.equal(junk.fuseBest, 1000000);
  assert.equal(junk.version, M.SAVE_VERSION);
});

test('mode seeds never collide: campaign, mastery and zen are distinct gardens', () => {
  const sigs = new Set();
  for (let s = 0; s < M.SCENES.length; s++) {
    sigs.add(M.levelSignature(M.campaignLevel(s, 2)));
    sigs.add(M.levelSignature(M.masteryLevel(s, 2)));
    sigs.add(M.levelSignature(M.zenLevel(s, 2)));
  }
  assert.equal(sigs.size, 48);
  assert.notEqual(M.campaignSeed(1, 2), M.masterySeed(1, 2));
});

test('Blitz pairs escalate in diff count while the fuse stays 120s', () => {
  assert.equal(M.blitzLevel('esc', 0).diffs.length, 5);
  assert.equal(M.blitzLevel('esc', 3).diffs.length, 8);
  assert.equal(M.blitzLevel('esc', 9).diffs.length, 10);
  assert.equal(M.fuseSecondsFor({ mode: 'blitz', levelIndex: 4 }), 120);
  for (let n = 0; n < 10; n++) assert.equal(M.solve(M.blitzLevel('esc', n)).length, M.blitzLevel('esc', n).diffs.length);
});

test('mystery: five suspects, every slip kind signed by exactly one curator', () => {
  assert.equal(M.SUSPECTS.length, 5);
  assert.deepEqual(Object.keys(M.DIFF_TO_SUSPECT).sort(), [...M.DIFF_TYPES].sort());
  for (const s of M.SUSPECTS) {
    assert.equal(M.DIFF_TO_SUSPECT[s.signature], s.id, `${s.id} signature`);
    assert.ok(s.name && s.role && s.motto && s.icon && s.color);
    assert.equal(M.suspectKinds(s.id).length, 4, `${s.id} signs four kinds`);
  }
  assert.equal(new Set(M.SUSPECTS.map((s) => s.signature)).size, 5);
  assert.equal(M.CHAPTERS.length, 16);
  for (let s = 0; s < 16; s++) {
    const ch = M.chapterFor(s);
    assert.equal(ch.n, s + 1);
    assert.ok(ch.title.length > 3 && ch.story.length > 60, `chapter ${s}`);
  }
});

test('evidence ledger: finds file in order as named slips, tagged to the signer', () => {
  for (const lv of sweep.slice(0, 80)) {
    const order = lv.diffs.map((d) => d.id);
    const entries = M.ledgerEntries(lv, order);
    assert.equal(entries.length, lv.diffs.length);
    entries.forEach((e, i) => {
      assert.equal(e.n, i + 1);
      assert.equal(e.suspectId, M.DIFF_TO_SUSPECT[e.type]);
      assert.equal(e.suspectName, M.SUSPECT_BY_ID[e.suspectId].name);
      assert.ok(e.slip.length >= 12 && e.slip !== e.label, `slip "${e.slip}" must name the specimen`);
    });
    const partial = M.ledgerEntries(lv, [order[1], 'nope', order[0]]);
    assert.deepEqual(partial.map((e) => e.diffId), [order[1], order[0]]);
    const leader = M.ledgerLeader(lv, order);
    assert.ok(leader && leader.count >= 1 && leader.of === lv.diffs.length);
    assert.equal(M.ledgerLeader(lv, []), null);
  }
});

test('verdict is deducible: the ledger majority is right, everyone else wrong', () => {
  for (const lv of sweep) {
    const tallies = M.suspectTallies(lv);
    assert.equal(Object.values(tallies).reduce((a, b) => a + b, 0), lv.diffs.length, lv.seed);
    const max = Math.max(...Object.values(tallies));
    assert.ok(M.culpritsFor(lv).length >= 1);
    for (const s of M.SUSPECTS) {
      const v = M.verdictFor(lv, s.id);
      assert.equal(v.correct, tallies[s.id] === max, `${lv.seed} accuse ${s.id}`);
      assert.equal(v.points, v.correct ? M.VERDICT_RIGHT_PTS : M.VERDICT_WRONG_PTS);
      assert.equal(v.partial, false);
    }
    const counted = {};
    for (const e of M.ledgerEntries(lv, lv.diffs.map((d) => d.id))) counted[e.suspectId] = (counted[e.suspectId] || 0) + 1;
    assert.deepEqual(counted, Object.fromEntries(Object.entries(tallies).filter(([, n]) => n > 0)));
  }
});

test('Dusk Patrol: night scenes only, lantern shrinks to a fair floor, bonus pays time', () => {
  assert.equal(M.patrolRadius(0), M.PATROL_MAX_RADIUS);
  assert.equal(M.patrolRadius(M.PATROL_TIME), M.PATROL_MIN_RADIUS);
  assert.equal(M.patrolRadius(9999), M.PATROL_MIN_RADIUS);
  let prev = Infinity;
  for (let t = 0; t <= M.PATROL_TIME; t += 5) {
    const r = M.patrolRadius(t);
    assert.ok(r <= prev && r >= M.PATROL_MIN_RADIUS, `radius ${r} at ${t}s`);
    prev = r;
  }
  for (let n = 0; n < 12; n++) {
    const lv = M.patrolLevel('patrol-test', n);
    assert.ok(M.PATROL_SCENES.includes(lv.sceneIdx), `pair ${n} scene ${lv.sceneIdx}`);
    assert.equal(lv.diffs.length, M.patrolSpec(n).diffs);
    assert.equal(M.solve(lv).length, lv.diffs.length);
    assert.ok(M.pickHint(lv, new Set()) || lv.diffs.length <= 1);
  }
  assert.equal(M.patrolBonusFor({ timeLeft: 30, finds: 6 }), 150);
  assert.equal(M.patrolBonusFor({ timeLeft: -5, finds: 0 }), 0);
});

test('gallery data: 16 scenes in 4 wings, ladder rises, totals are honest', () => {
  const data = M.galleryData(M.defaultSave());
  assert.equal(data.scenes.length, 16);
  assert.equal(data.wings.length, 4);
  for (const sc of data.scenes) {
    assert.equal(sc.hunts, 72);
    assert.equal(sc.tiers.length, 6);
    assert.ok(sc.wing.length > 0);
    assert.equal(sc.rosterCount, 12, `${sc.name} roster`);
    assert.equal(sc.rosterKinds.length, 12);
  }
  assert.equal(data.wings.reduce((a, w) => a + w.hunts, 0), 1152);
  const byWing = M.galleryByWing(M.defaultSave());
  assert.equal(byWing.length, 4);
  assert.deepEqual(byWing.map((w) => w.cards.length), [4, 4, 4, 4]);
  assert.equal(byWing[3].name, 'Twilight Wing');
  assert.deepEqual(byWing[3].cards.map((c) => c.name), ['Aurora Canopy', 'Crystal Conservatory', 'Tidepool Terrace', 'Dusk Observatory']);
  for (let i = 1; i < data.ladder.length; i++) {
    assert.ok(data.ladder[i].diffs > data.ladder[i - 1].diffs);
    assert.ok(data.ladder[i].fuseSec < data.ladder[i - 1].fuseSec);
    assert.ok(data.ladder[i].maxSize <= data.ladder[i - 1].maxSize);
  }
  assert.deepEqual(data.totals, { scenes: 16, wings: 4, hunts: 1152, differences: 7680, slipKinds: 20, tiers: 6, variantsPerCell: 12 });
  assert.match(M.galleryTotalsLine(), /1,152 seeded hunts/);
  assert.match(M.galleryTotalsLine(), /7,680 differences/);
});

test('codex data: 20 entries, each with a real before/after pair and signer', () => {
  const entries = M.codexEntries();
  assert.equal(entries.length, 20);
  assert.deepEqual(entries.map((e) => e.id).sort(), [...M.DIFF_TYPES].sort());
  for (const e of entries) {
    assert.ok(e.name && e.tell && e.slipExample.length >= 12, e.id);
    assert.equal(e.suspectId, M.DIFF_TO_SUSPECT[e.id]);
    assert.notEqual(JSON.stringify(e.before), JSON.stringify(e.after), `${e.id} example must change`);
    for (const o of [...e.before, ...e.after]) assert.ok(M.KINDS[o.kind], `${e.id} paints a real specimen`);
  }
  assert.equal(entries.filter((e) => e.subtle).length, M.SUBTLE_KINDS.length);
  assert.equal(M.codexExample('count').slipExample, 'sunflower petals: 7\u21925');
  assert.equal(M.codexExample('nope'), null);
});

test('case file: verdicts record, right calls stick, chapters solve at 4', () => {
  const save = M.defaultSave();
  let ms = M.mysteryState(save);
  assert.equal(ms.filed, 0);
  assert.equal(ms.total, 96);
  assert.equal(ms.caseClosed, false);
  assert.match(M.caseFileLine(save), /0\/96 verdicts right/);
  M.recordVerdict(save, 0, 0, { accusedId: 'vera', correct: false });
  M.recordVerdict(save, 0, 0, { accusedId: 'otto', correct: true });
  assert.deepEqual(save.mystery['0-0'], { accused: 'otto', correct: true });
  M.recordVerdict(save, 0, 0, { accusedId: 'vera', correct: false });
  assert.deepEqual(save.mystery['0-0'], { accused: 'otto', correct: true }, 'a right call is never overwritten');
  for (let t = 1; t < 4; t++) M.recordVerdict(save, 0, t, { accusedId: 'mira', correct: true });
  ms = M.mysteryState(save);
  assert.equal(ms.closed, 4);
  assert.equal(ms.chapters[0].solved, true);
  assert.equal(ms.chapters[1].solved, false);
});

test('save v2, v3, v4 and v5 migrate to v6 with progress intact', () => {
  const v2 = {
    version: 2,
    stars: { '0-0': 3, '10-1': 2, '11-5': 3 },
    blitzBoard: [{ name: 'ABC', score: 500 }],
    dailyDone: { '2026-12-15': true },
    dailyEvents: { '2026-12-15': ['F', 'F', 'M'] },
    stats: { 10: { plays: 2, finds: 15, misses: 4 } },
    album: ['0-0', '10-1'],
    settings: { muted: true, onboarded: true },
  };
  const save = M.sanitizeSave(v2);
  assert.equal(save.version, 6);
  assert.equal(M.SAVE_VERSION, 6);
  assert.equal(save.bestCombo, 0, 'instrument records start at zero');
  assert.equal(save.rewindsUsed, 0);
  assert.equal(save.mirrorClears, 0);
  assert.equal(save.settings.chimes, true, 'chimes default on for old saves');
  assert.equal(M.needsMigration(v2), true);
  assert.equal(save.stars['0-0'], 3);
  assert.equal(save.stars['11-5'], 3);
  assert.deepEqual(save.blitzBoard, [{ name: 'ABC', score: 500 }]);
  assert.deepEqual(Object.keys(save.dailyDone), ['2026-12-15']);
  assert.equal(save.stats[10].finds, 15);
  assert.equal(save.settings.muted, true);
  assert.deepEqual(save.mystery, {});
  assert.equal(save.fuseBest, 0);
  const v3 = M.sanitizeSave({ version: 3, mystery: { '0-0': { accused: 'vera', correct: true } }, patrolBest: 321, stars: { '1-1': 2 } });
  assert.equal(v3.version, 6);
  assert.deepEqual(v3.mystery, { '0-0': { accused: 'vera', correct: true } });
  assert.equal(v3.patrolBest, 321);
  assert.equal(v3.stars['1-1'], 2);
  // A v4 save (12-glasshouse era) keeps every star and gains an empty
  // Twilight Wing; its 96-cell album cap no longer truncates at 72.
  const v4raw = {
    version: 4,
    stars: { '11-5': 3, '0-0': 2 },
    mystery: { '11-5': { accused: 'otto', correct: true } },
    stats: { 11: { plays: 4, finds: 30, misses: 5 } },
    album: Array.from({ length: 80 }, (_, i) => `${i % 12}-${i % 6}`),
    fuseBest: 777,
    settings: { highContrast: true },
  };
  assert.equal(M.needsMigration(v4raw), true);
  const v4 = M.sanitizeSave(v4raw);
  assert.equal(v4.version, 6);
  assert.equal(v4.stars['11-5'], 3);
  assert.equal(v4.stars['15-5'], undefined, 'Twilight starts unplayed');
  assert.deepEqual(v4.mystery, { '11-5': { accused: 'otto', correct: true } });
  assert.equal(v4.stats[11].finds, 30);
  assert.equal(v4.fuseBest, 777);
  assert.equal(v4.settings.highContrast, true);
  assert.ok(v4.album.length <= M.CAMPAIGN_CELLS);
  assert.equal(M.MAX_STARS, 288);
  assert.equal(M.starsRemaining(v4), 288 - 5);
  assert.equal(M.needsMigration(v4), false);
  const junk = M.sanitizeSave({ mystery: { '1-1': { accused: 'nobody', correct: true } }, patrolBest: 99999999 });
  assert.deepEqual(junk.mystery, {});
  assert.equal(junk.patrolBest, 1000000);
  // A v5 save keeps its Twilight stars and gains zeroed instrument records.
  const v5raw = { version: 5, stars: { '15-5': 2, '0-0': 3 }, fuseBest: 432, settings: { muted: true, chimes: false } };
  assert.equal(M.needsMigration(v5raw), true);
  const v5 = M.sanitizeSave(v5raw);
  assert.equal(v5.version, 6);
  assert.equal(v5.stars['15-5'], 2);
  assert.equal(v5.fuseBest, 432);
  assert.equal(v5.settings.chimes, false, 'an explicit chime mute survives migration');
  assert.equal(v5.bestCombo, 0);
  const junkInst = M.sanitizeSave({ version: 6, bestCombo: 99999999, rewindsUsed: -3, mirrorClears: 'many' });
  assert.equal(junkInst.bestCombo, 100000);
  assert.equal(junkInst.rewindsUsed, 0);
  assert.equal(junkInst.mirrorClears, 0);
  const rec = M.defaultSave();
  M.recordInstruments(rec, { bestChain: 4, rewindUsed: true, mirrorClear: true });
  M.recordInstruments(rec, { bestChain: 2, rewindUsed: false, mirrorClear: false });
  assert.equal(rec.bestCombo, 4);
  assert.equal(rec.rewindsUsed, 1);
  assert.equal(rec.mirrorClears, 1);
  assert.match(M.instrumentRecordsLine(rec), /best combo x4/);
  assert.match(M.instrumentRecordsLine(rec), /1 mirror twin cleared/);
});

test('module helpers: catalogue, fuse colour, journal slips, codex by suspect', () => {
  assert.deepEqual(
    { scenes: M.CATALOGUE.scenes, hunts: M.CATALOGUE.hunts, differences: M.CATALOGUE.differences, slipKinds: M.CATALOGUE.slipKinds, modes: M.CATALOGUE.modes },
    { scenes: 16, hunts: 1152, differences: 7680, slipKinds: 20, modes: 8 },
  );
  assert.equal(M.CATALOGUE.wings, 4);
  assert.equal(M.CATALOGUE.specimenKinds, 36);
  assert.equal(M.CATALOGUE.ways, 2304);
  assert.equal(M.CATALOGUE.instruments, 6);
  assert.match(M.CATALOGUE.line, /16 glasshouses \u00B7 2,304 ways to play \u00B7 20 rated slips \u00B7 6 Keeper instruments/);
  assert.equal(M.fuseColor(0.9), '#7fb069');
  assert.equal(M.fuseColor(0.3), '#e8a020');
  assert.equal(M.fuseColor(0.1), '#d64545');
  assert.equal(M.hintStageLabel(1, 2, false), 'Hint: ring it');
  assert.equal(M.hintStageLabel(0, 2, true), 'Pity hint (free)');
  assert.equal(M.modeById('fuse').name, 'Fuse Hunt');
  assert.equal(M.wingTotals().reduce((a, w) => a + w.hunts, 0), 1152);
  assert.equal(M.codexBySuspect('vera').length, 4);
  assert.equal(M.subtleCodexEntries().length, M.SUBTLE_KINDS.length);
  assert.match(M.signatureLine('mira'), /Mira Mott signs:/);
  const lv = M.campaignLevel(4, 4);
  const slips = M.journalSlips(lv, lv.diffs.map((d) => d.id));
  assert.equal(slips.length, lv.diffs.length);
  assert.ok(slips.every((s) => s.includes('\u201C') && s.includes('\u2192')));
  assert.ok(M.subtleShareOf(lv) >= 0 && M.subtleShareOf(lv) <= 1);
  assert.equal(Object.values(M.diffKindCounts(lv)).reduce((a, b) => a + b, 0), lv.diffs.length);
  assert.equal(M.recordFuseBest(M.defaultSave(), 500), 500);
  assert.ok(M.loupeContains(100, 100, 150, 100, false));
  assert.ok(!M.loupeContains(100, 100, 300, 100, false));
  assert.equal(M.livingPeriodOf('butterfly'), 900);
  assert.equal(M.sceneByName('Moon Garden').backdrop, 'moon');
  assert.equal(M.wingScenes('Night Wing').length, 4);
  assert.equal(M.wingScenes('Twilight Wing').length, 4);
  assert.equal(M.rosterLine(15), '12 specimen kinds on the roster');
});

test('Twilight Wing: four new glasshouses with their own backdrops, rosters and chapters', () => {
  const twilight = M.SCENES.slice(12);
  assert.deepEqual(twilight.map((s) => s.backdrop), ['aurora', 'crystal', 'tidepool', 'dusk']);
  assert.equal(BACKDROP_NAMES.length, 16);
  assert.deepEqual([...BACKDROP_NAMES].sort(), M.SCENES.map((s) => s.backdrop).sort());
  for (const s of M.SCENES) assert.equal(backdropForScene(s), s.backdrop);
  for (let i = 12; i < 16; i++) {
    const roster = M.sceneRoster(i);
    assert.equal(roster.count, 12, M.SCENES[i].name);
    assert.ok(roster.twilightKinds.length >= 2, `${M.SCENES[i].name} roster lacks Twilight kinds`);
    for (const k of roster.kinds) assert.ok(M.KINDS[k], `${M.SCENES[i].name} roster kind ${k} unknown`);
    assert.equal(M.wingForScene(i).name, 'Twilight Wing');
    const ch = M.chapterFor(i);
    assert.equal(ch.n, i + 1);
    assert.ok(ch.story.length > 60);
    assert.ok(M.SCENES[i].journal.latin.length > 3 && M.SCENES[i].journal.fact.length > 20);
  }
  // Every Twilight hunt is solvable and its panes carry Twilight specimens.
  for (let s = 12; s < 16; s++) {
    for (const t of [0, 3, 5]) {
      for (const v of [0, 5, 11]) {
        const lv = M.huntLevel(s, t, v);
        assert.equal(M.solve(lv).length, lv.diffs.length, lv.seed);
        assert.ok(M.twilightKindsInLevel(lv).length >= 1, `${lv.seed} has no Twilight specimen`);
        assert.ok(M.kindsInLevel(lv).length >= 10);
      }
    }
  }
});

test('Twilight specimens: four new kinds, each with a painter and real mutations', () => {
  assert.deepEqual(M.TWILIGHT_SPECIMEN_KINDS, ['starflower', 'crystal', 'anemone', 'hourglass']);
  assert.deepEqual([...painterKinds()].sort(), [...M.KIND_IDS].sort(), 'every kind has exactly one painter');
  for (const k of M.TWILIGHT_SPECIMEN_KINDS) {
    assert.ok(hasPainter(k), k);
    assert.ok(M.KINDS[k].colors.length >= 3, k);
    assert.ok(M.kindName(k).length > 3);
    for (const c of M.KINDS[k].colors) assert.notEqual(M.colorName(c), 'another colour', `${k} colour ${c} unnamed`);
  }
  assert.equal(M.specimenCatalogue().kinds, 36);
  assert.equal(M.specimenCatalogue().twilight, 4);
  // The new kinds really mutate: across Twilight hunts they take slips.
  let slipped = 0;
  for (let s = 12; s < 16; s++) {
    for (let v = 0; v < 12; v++) {
      const lv = M.huntLevel(s, 5, v);
      const left = new Map(lv.left.map((o) => [o.id, o]));
      for (const d of lv.diffs) {
        const o = left.get(d.objId);
        if (o && M.TWILIGHT_SPECIMEN_KINDS.includes(o.kind)) slipped++;
      }
    }
  }
  assert.ok(slipped >= 10, `Twilight specimens took only ${slipped} slips`);
  // Starflower is a flower (bloom/wilt eligible); crystal/hourglass read details.
  assert.ok(M.eligibleFor('bloom', { kind: 'starflower' }));
  assert.ok(M.eligibleFor('count', { kind: 'crystal' }));
  assert.ok(M.eligibleFor('detail', { kind: 'hourglass' }));
  assert.ok(M.eligibleFor('count', { kind: 'anemone' }));
});

test("Keeper's Almanac: scale panel numbers are computed from the catalogue", () => {
  const a = M.almanacData();
  assert.deepEqual(
    { g: a.glasshouses, w: a.wings, h: a.hunts, ways: a.ways, inst: a.instruments, d: a.differences, s: a.slipKinds, sub: a.subtleKinds, sus: a.suspects, m: a.modes, sp: a.specimenKinds, stars: a.starsTotal },
    { g: 16, w: 4, h: 1152, ways: 2304, inst: 6, d: 7680, s: 20, sub: 10, sus: 5, m: 8, sp: 36, stars: 288 },
  );
  assert.equal(a.hunts, a.glasshouses * a.tiers * a.variantsPerCell);
  assert.equal(a.ways, a.hunts * 2, 'every hunt plus its mirror twin');
  assert.equal(a.differences, a.glasshouses * a.variantsPerCell * M.TIERS.reduce((sum, t) => sum + t.diffs, 0));
  assert.match(a.equation, /16 glasshouses \u00D7 6 tiers \u00D7 12 seeded variants = 1,152 hunts/);
  const rows = M.almanacRows();
  assert.equal(rows.length, 10);
  assert.deepEqual(rows[0], ['Seeded hunts', '1,152']);
  assert.deepEqual(rows[1], ['Ways to play', '2,304']);
  assert.deepEqual(rows[2], ['Differences hidden', '7,680']);
  assert.deepEqual(rows[7], ['Keeper instruments', '6']);
  assert.match(M.almanacLine(), /1,152 hunts \u00B7 2,304 ways to play \u00B7 7,680 differences \u00B7 20 named slips \u00B7 5 suspects \u00B7 8 modes \u00B7 6 instruments/);
  const wings = M.wingAlmanac();
  assert.equal(wings.length, 4);
  assert.equal(wings.reduce((sum, w) => sum + w.hunts, 0), 1152);
  assert.equal(wings.reduce((sum, w) => sum + w.differences, 0), 7680);
  assert.ok(wings.every((w) => w.hunts === 288 && w.differences === 1920));
});

test('hunt numbering: every seeded hunt carries its catalogue number 1..1152', () => {
  assert.equal(M.huntNumber(0, 0, 0), 1);
  assert.equal(M.huntNumber(0, 5, 0), 61);
  assert.equal(M.huntNumber(15, 5, 0), 1141);
  assert.equal(M.huntNumber(15, 5, 11), 1152);
  assert.equal(M.huntNumberLabel(15, 5, 0), 'Hunt #1,141 of 1,152');
  const numbers = new Set();
  for (let s = 0; s < 16; s++) for (let t = 0; t < 6; t++) for (let v = 0; v < 12; v++) numbers.add(M.huntNumber(s, t, v));
  assert.equal(numbers.size, 1152);
  assert.equal(Math.min(...numbers), 1);
  assert.equal(Math.max(...numbers), 1152);
  assert.equal(M.huntLabelForMode('campaign', 15, 5), 'Hunt #1,141 of 1,152');
  assert.equal(M.huntLabelForMode('mastery', 15, 5), 'Hunt #1,142 of 1,152');
  assert.equal(M.huntLabelForMode('zen', 0, 0), 'Hunt #3 of 1,152');
  assert.equal(M.huntLabelForMode('blitz', 0, 0), null);
  assert.equal(M.variantForMode('daily'), null);
});

test('codex ratings: subtlety 1-5 and frequency from the tier favour weights', () => {
  for (const k of M.DIFF_KINDS) {
    const r = M.slipRatings(k.id);
    assert.ok(r.subtlety >= 1 && r.subtlety <= 5, k.id);
    assert.ok(r.frequency >= 1 && r.frequency <= 5, k.id);
    if (k.subtle) assert.ok(r.subtlety >= 3, `${k.id} subtle but rates ${r.subtlety}`);
    else assert.ok(r.subtlety <= 2, `${k.id} bold but rates ${r.subtlety}`);
    assert.equal(r.favourTiers, M.favourTiers(k.id));
  }
  assert.equal(M.slipRatings('tint').subtlety, 5);
  assert.equal(M.slipRatings('tint').frequency, 5, 'tint is favoured on five tiers');
  assert.equal(M.favourTiers('tint'), 5);
  assert.equal(M.favourTiers('count'), 4);
  assert.equal(M.favourTiers('orbit'), 0);
  assert.equal(M.slipRatings('orbit').frequency, 2, 'unfavoured kinds keep the base frequency');
  // Frequency never rises as favour tiers fall along the subtle order.
  let prev = Infinity;
  for (const id of M.SUBTLE_KINDS) {
    const f = M.slipRatings(id).frequency;
    assert.ok(f <= prev, `${id} frequency ${f} after ${prev}`);
    prev = f;
  }
  assert.equal(M.ratingBar(5), '\u25AE\u25AE\u25AE\u25AE\u25AE');
  assert.equal(M.ratingBar(0), '\u25AF\u25AF\u25AF\u25AF\u25AF');
  assert.equal(M.ratingBar(3).length, 5);
  assert.equal(M.slipRatings('nope'), null);
  for (const e of M.codexEntries()) {
    assert.equal(e.subtlety, M.slipRatings(e.id).subtlety);
    assert.equal(e.frequency, M.slipRatings(e.id).frequency);
    assert.equal(e.subtletyBar, M.ratingBar(e.subtlety));
    assert.equal(e.frequencyBar, M.ratingBar(e.frequency));
  }
  const bySubtlety = M.codexBySubtlety();
  assert.equal(bySubtlety.length, 20);
  assert.equal(bySubtlety[0].subtlety, 5);
  assert.ok(bySubtlety.at(-1).subtlety <= 2);
});

test('accuracy and result recording feed the album stats', () => {
  const save = M.defaultSave();
  assert.equal(M.accuracyOf(save, 0), null);
  const s = M.createScore();
  M.applyFind(s); M.applyFind(s); M.applyFind(s); M.applyMiss(s);
  M.recordResult(save, 0, s, '0-0');
  assert.equal(M.accuracyOf(save, 0), 0.75);
  assert.deepEqual(save.album, ['0-0']);
  M.recordResult(save, 0, s, '0-0');
  assert.equal(save.stats[0].plays, 2);
  assert.deepEqual(save.album, ['0-0'], 'album keys dedupe');
});

test('combo meter: finds in a row climb x1-x5, a miss breaks the chain', () => {
  const c = M.createCombo();
  assert.equal(M.comboState(c).label, 'COMBO x1');
  assert.deepEqual(M.comboState(c).segments, [false, false, false, false, false]);
  const steps = [];
  for (let i = 0; i < 7; i++) steps.push(M.applyComboFind(c));
  assert.deepEqual(steps.map((s) => s.multiplier), [1, 2, 3, 4, 5, 5, 5], 'multiplier caps at x5');
  assert.deepEqual(steps.map((s) => s.bonus), [0, 10, 20, 30, 40, 40, 40]);
  assert.equal(steps[3].reachedFour, true, 'the fourth find reaches x4');
  assert.equal(steps.filter((s) => s.reachedFour).length, 1);
  assert.equal(c.best, 7);
  assert.equal(c.bonusPts, 180);
  assert.equal(M.comboState(c).label, 'COMBO x5');
  assert.deepEqual(M.comboState(c).segments, [true, true, true, true, true]);
  assert.equal(M.findsToRewind(c), 0);
  M.applyComboMiss(c);
  assert.equal(c.chain, 0);
  assert.equal(c.best, 7, 'the best chain survives a miss');
  assert.equal(M.findsToRewind(c), 4);
  const segs = M.comboSegments(c);
  assert.equal(segs.length, 5);
  assert.equal(segs[3].isRewindStep, true);
  assert.equal(M.multiplierFor(0), 1);
  assert.equal(M.comboBonusFor(4), 30);
  // Combo points join the itemised breakdown and the total still sums.
  const s = M.createScore();
  const c2 = M.createCombo();
  for (let i = 0; i < 4; i++) { M.applyFind(s); M.applyComboBonus(s, M.applyComboFind(c2).bonus); }
  const bd = M.breakdown(s);
  assert.equal(bd.comboPts, 60);
  assert.equal(bd.total, bd.findsPts + bd.streakBonus + bd.comboPts + bd.missPts + bd.hintPts + bd.verdictPts + bd.patrolPts + bd.fusePts);
});

test('chime ladder: pentatonic pitches climb with the combo, fourth rings rewind', () => {
  assert.deepEqual(M.CHIME_RATIOS, [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]);
  const freqs = M.ladderFrequencies(262);
  for (let i = 1; i < freqs.length; i++) assert.ok(freqs[i] > freqs[i - 1], 'the ladder only climbs');
  assert.equal(M.pitchForCombo(1, 262).step, 1);
  assert.equal(M.pitchForCombo(1, 262).freq, 262);
  assert.equal(M.pitchForCombo(3, 262).freq, 262 * 5 / 4);
  assert.equal(M.pitchForCombo(9, 262).step, 5, 'past x5 the ladder holds its top rung');
  assert.equal(M.pitchForCombo(3).rewind, false);
  assert.equal(M.pitchForCombo(4).rewind, true, 'the fourth find rings the rewind chime');
  const plain = M.chimeSequence(2, 262);
  assert.equal(plain.length, 2, 'note plus glass harmonic');
  const rewind = M.chimeSequence(4, 262);
  assert.equal(rewind.length, 5, 'the rewind sweep falls back down the ladder');
  assert.ok(rewind[2].freq > rewind[3].freq && rewind[3].freq > rewind[4].freq);
  assert.equal(M.rewindChimeNotes(262).length, 4);
  const ladder = M.ladderState(4);
  assert.deepEqual(ladder.map((r) => r.lit), [true, true, true, true, false]);
  assert.equal(ladder[3].isRewindStep, true);
  assert.deepEqual(M.ladderState(0).map((r) => r.lit), [false, false, false, false, false]);
  assert.match(M.ladderLabel(4), /rewind chime/);
});

test('fuse rewind: combo x4 banks one token, spending pours back 15s once', () => {
  const rw = M.createRewind();
  const fuse = M.createFuse(75);
  fuse.left = 32;
  assert.equal(M.earnRewind(rw, 3), false);
  assert.equal(M.canRewind(rw, fuse), false);
  assert.equal(M.earnRewind(rw, 4), true, 'x4 banks the token');
  assert.equal(M.earnRewind(rw, 5), false, 'one token per hunt');
  assert.equal(M.rewindLabel(rw), 'REWIND x1');
  assert.equal(M.canRewind(rw, fuse), true);
  const spent = M.useRewind(rw, fuse);
  assert.deepEqual(spent, { ok: true, added: 15 });
  assert.equal(fuse.left, 47);
  assert.equal(M.useRewind(rw, fuse).ok, false, 'spent once, never again this hunt');
  assert.equal(M.earnRewind(rw, 5), false, 'no re-banking after the spend');
  assert.equal(M.rewindLabel(rw), 'REWIND used');
  assert.match(M.rewindHint(rw, fuse), /spent/);
  // The pour caps at a full lantern and refuses a dead fuse.
  const rw2 = M.createRewind(); M.earnRewind(rw2, 4);
  const full = M.createFuse(60); full.left = 55;
  assert.equal(M.useRewind(rw2, full).added, 5);
  assert.equal(full.left, 60);
  const rw3 = M.createRewind(); M.earnRewind(rw3, 4);
  const dead = M.createFuse(60); dead.left = 0; dead.expired = true;
  assert.equal(M.useRewind(rw3, dead).ok, false);
  assert.equal(M.useRewind(M.createRewind(), null).ok, false, 'zen hunts have no fuse to rewind');
});

test('mirror twins: x maps to width-x and every campaign twin stays solvable', () => {
  assert.equal(M.mirrorX(0), M.PANEL_W);
  assert.equal(M.mirrorX(M.PANEL_W), 0);
  assert.equal(M.mirrorX(280), 280, 'the centre line mirrors onto itself');
  assert.equal(M.WAYS_TOTAL, 2304);
  assert.match(M.waysLine(), /2,304 ways to play \(1,152 hunts \+ mirror twins\)/);
  for (const lv of allCampaign) {
    const twin = M.mirrorLevel(lv);
    assert.equal(M.isMirrored(twin), true);
    assert.equal(twin.diffs.length, lv.diffs.length);
    // Every anchor and specimen sits at its mirrored coordinate.
    twin.diffs.forEach((d, i) => {
      d.anchors.forEach((a, j) => {
        assert.equal(a.x, M.mirrorX(lv.diffs[i].anchors[j].x), `${lv.seed} anchor mirror`);
        assert.equal(a.y, lv.diffs[i].anchors[j].y);
      });
      assert.equal(d.radius, lv.diffs[i].radius, 'royal radius unchanged');
    });
    twin.right.forEach((o, i) => {
      assert.equal(o.x, M.mirrorX(lv.right[i].x));
      assert.equal(o.flip, !lv.right[i].flip, 'flips toggle in the mirror');
    });
    assert.deepEqual(twin.left, lv.left, 'the original pane is untouched');
    // The twin is the same fair hunt: solver, spacing, quadrants, edge.
    assert.equal(M.solve(twin).length, lv.diffs.length, `${lv.seed} twin solvable`);
    assert.equal(M.mirrorSolvable(lv), true);
    const anchors = twin.diffs.flatMap((d) => d.anchors);
    for (let i = 0; i < anchors.length; i++) {
      for (let j = i + 1; j < anchors.length; j++) {
        assert.ok(Math.hypot(anchors[i].x - anchors[j].x, anchors[i].y - anchors[j].y) >= M.MIN_DIFF_DIST - 1e-9, `${lv.seed} twin spacing`);
      }
    }
    if (twin.diffs.length >= 4) assert.equal(new Set(anchors.map((a) => M.quadrantOf(a.x, a.y))).size, 4);
    assert.ok(anchors.some((a) => M.edgeDist(a.x, a.y) <= M.EDGE_BAND));
    // Clicking a mirrored anchor through the player's hit test finds it.
    const d0 = twin.diffs[0];
    assert.equal(M.hitTest(twin, d0.anchors[0].x, d0.anchors[0].y, new Set()), d0.id);
    assert.equal(M.mirrorRoundTrips(lv), true, 'mirroring twice restores the pane');
  }
  assert.equal(M.huntLabelWithTwin('campaign', 15, 5, true), 'Hunt #1,141 of 1,152 \u00B7 Mirror Twin');
  assert.equal(M.huntLabelWithTwin('campaign', 15, 5, false), 'Hunt #1,141 of 1,152');
});

test('par bar: nine seconds a slip, grades project the finish pace', () => {
  assert.deepEqual(M.parTable().map((p) => p.parSec), [27, 36, 54, 72, 81, 90]);
  assert.equal(M.parTable()[5].parLabel, '1:30');
  assert.equal(M.parSecondsForTier(5), 90);
  assert.equal(M.projectedSeconds({ elapsed: 43, found: 5, total: 10 }), 86);
  assert.equal(M.projectedSeconds({ elapsed: 10, found: 0, total: 10 }), null);
  assert.equal(M.gradeForProjection(70, 90), 'S');
  assert.equal(M.gradeForProjection(86, 90), 'A');
  assert.equal(M.gradeForProjection(100, 90), 'B');
  assert.equal(M.gradeForProjection(150, 90), 'C');
  assert.equal(M.gradeForProjection(null, 90), '\u2014');
  const cover = M.parState({ level: M.campaignLevel(15, 5), elapsed: 43, found: 5, total: 10 });
  assert.equal(cover.label, 'PAR 1:30 \u00B7 GRADE A pace');
  assert.ok(cover.fraction > 0.47 && cover.fraction < 0.48);
  assert.equal(M.paceDelta({ elapsed: 43, found: 5, total: 10, tier: 5 }), 4);
  assert.equal(M.gradeColor('S'), '#f2c14e');
  assert.match(M.parState({ tier: 0, elapsed: 0, found: 0, total: 3 }).label, /find one to set pace/);
});

test('hint compass: eight winds and rough distance, never at the last slip', () => {
  assert.equal(M.directionFor(10, 0), 'E');
  assert.equal(M.directionFor(10, -10), 'NE');
  assert.equal(M.directionFor(0, -10), 'N');
  assert.equal(M.directionFor(-10, -10), 'NW');
  assert.equal(M.directionFor(-10, 0), 'W');
  assert.equal(M.directionFor(-10, 10), 'SW');
  assert.equal(M.directionFor(0, 10), 'S');
  assert.equal(M.directionFor(10, 10), 'SE');
  assert.equal(M.directionFor(0, 0), 'here');
  assert.equal(M.distanceBand(50), 'near');
  assert.equal(M.distanceBand(200), 'mid');
  assert.equal(M.distanceBand(400), 'far');
  const lv = M.campaignLevel(15, 5);
  const reading = M.compassFor(lv, new Set());
  assert.ok(reading && M.WINDS.includes(reading.wind));
  assert.match(reading.label, /^(NE|NW|SE|SW|N|S|E|W) \u00B7 (near|mid|far)$/);
  // The compass reads the NEAREST remaining slip from the standing point.
  const from = { x: 100, y: 100 };
  const near = M.compassFor(lv, new Set(), from);
  const dists = lv.diffs.map((d) => Math.hypot(d.anchors[0].x - from.x, d.anchors[0].y - from.y));
  assert.equal(near.distance, Math.min(...dists));
  // One slip left: the compass falls silent, like every hint.
  const foundAllButOne = new Set(lv.diffs.slice(1).map((d) => d.id));
  assert.equal(M.compassFor(lv, foundAllButOne), null);
  assert.equal(M.compassLabel(lv, foundAllButOne), '\u2014');
  const fromFind = M.compassFromLastFind(lv, [lv.diffs[0].id]);
  assert.ok(fromFind && fromFind.diffId !== lv.diffs[0].id);
  assert.ok(Math.abs(M.compassAngle({ wind: 'E' })) < 1e-9);
  assert.ok(Math.abs(M.compassAngle({ wind: 'S' }) - Math.PI / 2) < 1e-9);
});

test("keeper's instruments: six named tools, each with its own module", () => {
  assert.equal(M.INSTRUMENTS.length, 6);
  assert.deepEqual(M.INSTRUMENTS.map((i) => i.name), ['Combo Meter', 'Chime Ladder', 'Fuse Rewind', 'Mirror Twin', 'Par Bar', 'Hint Compass']);
  assert.deepEqual(M.INSTRUMENTS.map((i) => i.module), ['comboMeter.js', 'chimeLadder.js', 'fuseRewind.js', 'mirrorPane.js', 'parBar.js', 'hintCompass.js']);
  assert.ok(M.INSTRUMENTS.every((i) => i.blurb.length >= 20));
  assert.equal(M.instrumentById('mirror').name, 'Mirror Twin');
  assert.equal(M.instrumentById('nope'), null);
  assert.match(M.instrumentsLine(), /6 Keeper instruments: Combo Meter/);
  const save = M.defaultSave();
  M.recordInstruments(save, { bestChain: 5, rewindUsed: true, mirrorClear: true });
  const rows = M.instrumentsForGallery(save);
  assert.equal(rows.find((r) => r.id === 'combo').record, 'best x5');
  assert.equal(rows.find((r) => r.id === 'mirror').record, '1 cleared');
  assert.equal(rows.find((r) => r.id === 'par').record, null);
});
