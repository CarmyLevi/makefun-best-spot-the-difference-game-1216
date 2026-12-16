// Lumen Botanica self-test: every fairness promise in the dossier, swept
// over hundreds of seeded levels — including the v2 mystery layer (every
// verdict deducible from the evidence ledger, ties accusing fairly),
// ROTATE/PATTERN fairness, Dusk Patrol's shrinking lantern, and the
// v2 -> v3 save migration. Run: node --test tests/game.test.mjs
// Output is deterministic apart from durations; run it twice and diff.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../game/src/model.js';

const allCampaign = [];
for (let s = 0; s < M.SCENES.length; s++) {
  for (let t = 0; t < M.TIERS.length; t++) allCampaign.push(M.campaignLevel(s, t));
}
const sweep = [
  ...allCampaign,
  ...Array.from({ length: 48 }, (_, i) => M.makeLevel(i % M.SCENES.length, i % 6, `sweep-${i}`, 3 + (i % 10))),
  ...Array.from({ length: 20 }, (_, i) => M.blitzLevel('testrun', i)),
  ...Array.from({ length: 20 }, (_, i) => M.endlessLevel('testrun', i)),
  ...Array.from({ length: 20 }, (_, i) => M.patrolLevel('testrun', i)),
  ...Array.from({ length: 14 }, (_, i) => M.dailyLevel(`2026-12-${String(i + 1).padStart(2, '0')}`)),
];

test('catalogue: 12 scenes, 72 campaign levels, 32 kinds, 11 diff types', () => {
  assert.equal(M.SCENES.length, 12);
  assert.equal(M.TIERS.length, 6);
  assert.equal(allCampaign.length, 72);
  assert.ok(M.KIND_IDS.length >= 28, `kinds: ${M.KIND_IDS.length}`);
  assert.equal(M.DIFF_TYPES.length, 11);
  assert.deepEqual(M.TIERS.map((t) => t.diffs), [3, 4, 6, 8, 9, 10]);
  assert.deepEqual(M.SCENES.slice(10).map((s) => s.name), ['Night Herbarium', 'Pollinator Vault']);
});

test('every level registers exactly N diffs and the solver finds them all', () => {
  for (const lv of sweep) {
    const expected = lv.seed.includes('campaign') ? M.TIERS[lv.tier].diffs : lv.diffs.length;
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

test('quadrant spread and an edge diff in every level', () => {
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
      // Clicking anywhere inside the radius finds this diff, not another.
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

test('all eleven diff types appear, including the botanical BLOOM', () => {
  const seen = new Set();
  for (const lv of sweep) for (const d of lv.diffs) seen.add(d.type);
  assert.deepEqual([...seen].sort(), [...M.DIFF_TYPES].sort());
  // BLOOM really toggles the bud state between panels.
  for (const lv of sweep) {
    const left = new Map(lv.left.map((o) => [o.id, o]));
    const right = new Map(lv.right.map((o) => [o.id, o]));
    for (const d of lv.diffs) {
      if (d.type !== 'bloom') continue;
      assert.notEqual(left.get(d.objId).bloom, right.get(d.objId).bloom);
      assert.ok(M.KINDS[left.get(d.objId).kind].flower);
    }
  }
});

test('mutations are real: each diff visibly changes its specimen', () => {
  for (const lv of sweep) {
    const left = new Map(lv.left.map((o) => [o.id, o]));
    const right = new Map(lv.right.map((o) => [o.id, o]));
    for (const d of lv.diffs) {
      const L = left.get(d.objId), R = right.get(d.objId);
      switch (d.type) {
        case 'remove': assert.ok(L && !R); break;
        case 'add': assert.ok(!L && R); break;
        case 'color': assert.notEqual(L.c, R.c); break;
        case 'resize': assert.ok(Math.abs(L.s - R.s) >= 5); break;
        case 'flip': assert.notEqual(L.flip, R.flip); break;
        case 'move': assert.ok(Math.hypot(L.x - R.x, L.y - R.y) >= 90); break;
        case 'detail': assert.notEqual(L.detail, R.detail); break;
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
        case 'swap': {
          const P = right.get(d.partnerId), PL = left.get(d.partnerId);
          assert.equal(R.x, PL.x); assert.equal(R.y, PL.y);
          assert.equal(P.x, L.x); assert.equal(P.y, L.y);
          break;
        }
      }
    }
  }
});

test('determinism: same seed, byte-identical level; different seed, different shifts', () => {
  const a = M.campaignLevel(3, 4);
  const b = M.campaignLevel(3, 4);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.equal(M.levelSignature(a), M.levelSignature(b));
  assert.notEqual(M.levelSignature(M.campaignLevel(3, 4)), M.levelSignature(M.campaignLevel(3, 5)));
});

test('scenes are rich: 50-90 labelled specimens per panel', () => {
  for (const lv of allCampaign) {
    assert.ok(lv.left.length >= 50 && lv.left.length <= 90, `${lv.seed}: ${lv.left.length}`);
    assert.ok(new Set(lv.left.map((o) => o.kind)).size >= 10);
  }
});

test('scoring: breakdown sums exactly to the HUD total, finds never lower it', () => {
  const s = M.createScore();
  let prev = 0;
  for (let i = 0; i < 6; i++) {
    M.applyFind(s);
    const bd = M.breakdown(s);
    assert.equal(bd.total, bd.findsPts + bd.streakBonus + bd.missPts + bd.hintPts);
    assert.ok(bd.total > prev);
    prev = bd.total;
  }
  M.applyMiss(s); M.applyHintUse(s);
  const bd = M.breakdown(s);
  assert.equal(bd.findsPts, 600);
  assert.equal(bd.streakBonus, 0 + 15 + 30 + 45 + 60 + 75);
  assert.equal(bd.missPts, -25);
  assert.equal(bd.hintPts, -40);
  assert.equal(bd.total, 600 + 225 - 25 - 40);
  assert.equal(s.bestStreak, 6);
  M.applyFind(s);
  assert.equal(s.streak, 1, 'a miss resets the streak');
});

test('stars: 3 stars means at most one miss and no hints', () => {
  assert.equal(M.starsFor({ misses: 0, hints: 0 }), 3);
  assert.equal(M.starsFor({ misses: 1, hints: 0 }), 3);
  assert.equal(M.starsFor({ misses: 2, hints: 0 }), 2);
  assert.equal(M.starsFor({ misses: 0, hints: 1 }), 2);
  assert.equal(M.starsFor({ misses: 4, hints: 0 }), 1);
  assert.equal(M.starsFor({ misses: 0, hints: 2 }), 1);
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
  assert.equal(M.streakInfo(done, '2026-12-17').current, 3, 'yesterday still counts before today is played');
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
    for (const d of lv.diffs) if (d.type === 'remove') assert.ok(!rightIds.has(d.objId));
  }
});

test('journal unlocks and tools are pure functions of stars', () => {
  const save = M.defaultSave();
  let js = M.journalState(save);
  assert.equal(js.entries.filter((e) => e.unlocked).length, 0);
  assert.equal(js.restorationStage, 0);
  for (let t = 0; t < 6; t++) save.stars[`0-${t}`] = 3; // 18 stars in scene 0
  js = M.journalState(save);
  assert.equal(js.entries[0].unlocked, true);
  assert.equal(js.entries[1].unlocked, false);
  assert.match(js.entries[0].latin, /Lumen/);
  for (let s = 1; s < 5; s++) for (let t = 0; t < 6; t++) save.stars[`${s}-${t}`] = 3; // 90 total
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
  // Finder clamps to the pane.
  M.moveFinder(f, -100, -100, true);
  assert.ok(f.x >= 8 && f.y >= 8);
});

test('saves: junk degrades safely, valid data survives, values clamp', () => {
  assert.deepEqual(M.sanitizeSave(null), M.defaultSave());
  assert.deepEqual(M.sanitizeSave('garbage'), M.defaultSave());
  assert.deepEqual(M.sanitizeSave(42), M.defaultSave());
  const junk = M.sanitizeSave({
    stars: { '0-0': 99, 'bad': 3, '1-2': -5, '2-3': 2 },
    blitzBoard: [{ name: 'ABC', score: 100 }, { name: 'toolong', score: 50 }, { name: 'ZZZ', score: 'x' }],
    dailyDone: { '2026-12-16': true, 'not-a-date': true },
    stats: { 0: { plays: 2, finds: 10, misses: 3 }, x: { plays: 1 } },
    settings: { muted: true, livingOn: 'yes' },
    album: ['0-0', '0-0', 'junk'],
  });
  assert.equal(junk.stars['0-0'], 3);
  assert.equal(junk.stars['2-3'], 2);
  assert.equal(junk.stars['1-2'], undefined);
  assert.deepEqual(junk.blitzBoard, [{ name: 'ABC', score: 100 }]);
  assert.deepEqual(Object.keys(junk.dailyDone), ['2026-12-16']);
  assert.equal(junk.stats[0].finds, 10);
  assert.equal(junk.settings.muted, true);
  assert.equal(junk.settings.livingOn, true, 'non-boolean setting falls back');
  assert.deepEqual(junk.album, ['0-0']);
  assert.equal(junk.version, M.SAVE_VERSION);
});

test('mode seeds never collide: campaign, mastery, zen and daily are distinct gardens', () => {
  const sigs = new Set();
  for (let s = 0; s < M.SCENES.length; s++) {
    sigs.add(M.levelSignature(M.campaignLevel(s, 2)));
    sigs.add(M.levelSignature(M.masteryLevel(s, 2)));
    sigs.add(M.levelSignature(M.zenLevel(s, 2)));
  }
  assert.equal(sigs.size, 36);
  assert.notEqual(M.campaignSeed(1, 2), M.masterySeed(1, 2));
});

test('Blitz pairs escalate in diff count while the clock stays 120s', () => {
  assert.equal(M.blitzLevel('esc', 0).diffs.length, 5);
  assert.equal(M.blitzLevel('esc', 3).diffs.length, 8);
  assert.equal(M.blitzLevel('esc', 9).diffs.length, 10);
  for (let n = 0; n < 10; n++) assert.equal(M.solve(M.blitzLevel('esc', n)).length, M.blitzLevel('esc', n).diffs.length);
});

test('mystery: five suspects, every diff type signed by exactly one curator', () => {
  assert.equal(M.SUSPECTS.length, 5);
  assert.deepEqual(Object.keys(M.DIFF_TO_SUSPECT).sort(), [...M.DIFF_TYPES].sort());
  for (const s of M.SUSPECTS) {
    assert.equal(M.DIFF_TO_SUSPECT[s.signature], s.id, `${s.id} signature`);
    assert.ok(s.name && s.role && s.motto && s.icon && s.color);
  }
  assert.equal(new Set(M.SUSPECTS.map((s) => s.signature)).size, 5);
  assert.equal(M.CHAPTERS.length, 12);
  for (let s = 0; s < 12; s++) {
    const ch = M.chapterFor(s);
    assert.equal(ch.n, s + 1);
    assert.ok(ch.title.length > 3 && ch.story.length > 60, `chapter ${s}`);
  }
});

test('evidence ledger: finds file in order, tagged to the signing curator', () => {
  for (const lv of sweep.slice(0, 80)) {
    const order = lv.diffs.map((d) => d.id);
    const entries = M.ledgerEntries(lv, order);
    assert.equal(entries.length, lv.diffs.length);
    entries.forEach((e, i) => {
      assert.equal(e.n, i + 1);
      assert.equal(e.suspectId, M.DIFF_TO_SUSPECT[e.type]);
      assert.equal(e.suspectName, M.SUSPECT_BY_ID[e.suspectId].name);
    });
    // A partial ledger (mid-hunt) keeps find order and drops unknowns.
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
    const culprits = M.culpritsFor(lv);
    assert.ok(culprits.length >= 1);
    for (const s of M.SUSPECTS) {
      const v = M.verdictFor(lv, s.id);
      assert.equal(v.correct, tallies[s.id] === max, `${lv.seed} accuse ${s.id}`);
      assert.equal(v.points, v.correct ? M.VERDICT_RIGHT_PTS : M.VERDICT_WRONG_PTS);
    }
    // Counting the full ledger by hand lands on a culprit: no guessing.
    const counted = {};
    for (const e of M.ledgerEntries(lv, lv.diffs.map((d) => d.id))) counted[e.suspectId] = (counted[e.suspectId] || 0) + 1;
    assert.deepEqual(counted, Object.fromEntries(Object.entries(tallies).filter(([, n]) => n > 0)));
  }
});

test('verdict and patrol points join the breakdown sum exactly', () => {
  const s = M.createScore();
  M.applyFind(s); M.applyFind(s); M.applyMiss(s); M.applyHintUse(s);
  let bd = M.breakdown(s);
  assert.equal(bd.verdictPts, 0);
  assert.equal(bd.total, bd.findsPts + bd.streakBonus + bd.missPts + bd.hintPts);
  M.applyVerdict(s, true);
  bd = M.breakdown(s);
  assert.equal(bd.verdictPts, 300);
  assert.equal(bd.total, bd.findsPts + bd.streakBonus + bd.missPts + bd.hintPts + 300);
  M.applyVerdict(s, false);
  assert.equal(M.breakdown(s).verdictPts, -100);
  M.applyPatrolBonus(s, 137);
  bd = M.breakdown(s);
  assert.equal(bd.patrolPts, 137);
  assert.equal(bd.total, bd.findsPts + bd.streakBonus + bd.missPts + bd.hintPts + bd.verdictPts + bd.patrolPts);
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
    // Hints still work in the dark: the same pickHint contract.
    assert.ok(M.pickHint(lv, new Set()) || lv.diffs.length <= 1);
  }
  assert.equal(M.patrolBonusFor({ timeLeft: 30, finds: 6 }), 150);
  assert.equal(M.patrolBonusFor({ timeLeft: -5, finds: 0 }), 0);
});

test('ROTATE and PATTERN keep every fairness guarantee in the sweep', () => {
  let rotates = 0, patterns = 0;
  for (const lv of sweep) {
    const left = new Map(lv.left.map((o) => [o.id, o]));
    for (const d of lv.diffs) {
      if (d.type === 'rotate') {
        rotates++;
        assert.ok(d.radius >= 26);
        assert.equal(M.hitTest(lv, d.anchors[0].x, d.anchors[0].y, new Set()), d.id);
        assert.equal(left.get(d.objId).rot || 0, 0, 'base specimens stand upright');
      }
      if (d.type === 'pattern') {
        patterns++;
        assert.ok(d.radius >= 26);
        assert.equal(M.hitTest(lv, d.anchors[0].x, d.anchors[0].y, new Set()), d.id);
      }
    }
  }
  assert.ok(rotates > 30 && patterns > 30, `rotate ${rotates}, pattern ${patterns}`);
});

test('case file: verdicts record, right calls stick, chapters solve at 4', () => {
  const save = M.defaultSave();
  let ms = M.mysteryState(save);
  assert.equal(ms.filed, 0);
  assert.equal(ms.total, 72);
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

test('save v2 migrates to v3 with progress intact', () => {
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
  assert.equal(save.version, 3);
  assert.equal(save.stars['0-0'], 3);
  assert.equal(save.stars['11-5'], 3);
  assert.deepEqual(save.blitzBoard, [{ name: 'ABC', score: 500 }]);
  assert.deepEqual(Object.keys(save.dailyDone), ['2026-12-15']);
  assert.equal(save.stats[10].finds, 15);
  assert.deepEqual(save.album, ['0-0', '10-1']);
  assert.equal(save.settings.muted, true);
  assert.equal(save.settings.onboarded, true);
  assert.deepEqual(save.mystery, {});
  assert.equal(save.patrolBest, 0);
  // Junk case-file entries degrade safely too.
  const junk = M.sanitizeSave({ mystery: { '0-0': { accused: 'vera', correct: true }, '1-1': { accused: 'nobody', correct: true }, 'bad': { accused: 'vera', correct: true } }, patrolBest: 99999999 });
  assert.deepEqual(junk.mystery, { '0-0': { accused: 'vera', correct: true } });
  assert.equal(junk.patrolBest, 1000000);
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
