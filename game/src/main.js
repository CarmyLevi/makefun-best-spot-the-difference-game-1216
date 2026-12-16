// main.js — Lumen Botanica UI, input, audio and screens.
// All rules live in the model modules; this file presents them: the play
// screen with its lantern-oil fuse bar, the Keeper's Instruments strip
// (Combo Meter, Chime Ladder, Fuse Rewind, Mirror Twin, Par Bar, Hint
// Compass) and the named-slip Evidence Ledger, the Gallery and Codex
// screens, the Verdict (full or partial when the fuse runs dry),
// campaign map, daily streaks and results. It also stages the
// deterministic ?shot= renders for the entry screenshots.

import * as M from './model.js';
import { drawPanel } from './render.js';
import { drawGalleryScreen } from './galleryScreen.js';
import { drawCodexScreen } from './codexScreen.js';

const W = 1280, H = 800;
const PANEL_RECT = [
  { x: 18, y: 112, w: 587, h: 440 },
  { x: 675, y: 112, w: 587, h: 440 },
];
const TITLE_LINE = '16 glasshouses \u00B7 2,304 ways to play \u00B7 20 rated slips \u00B7 6 Keeper instruments';
const SAVE_KEY = 'lumen-botanica-save-v6';
const SAVE_KEYS_OLD = ['lumen-botanica-save-v5', 'lumen-botanica-save-v4', 'lumen-botanica-save-v3', 'lumen-botanica-save-v2'];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// ------------------------------------------------------------------ save

function loadSave() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) for (const k of SAVE_KEYS_OLD) { raw = localStorage.getItem(k); if (raw) break; }
    return M.sanitizeSave(raw ? JSON.parse(raw) : null);
  } catch { return M.defaultSave(); }
}
let save = loadSave();
function persist() {
  if (SHOT) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}
const settings = () => save.settings;

// ------------------------------------------------------------------ audio

let audioCtx = null, ambienceNodes = null;
function ensureAudio() {
  if (SHOT || settings().muted) return;
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (!audioCtx || settings().muted) return;
  const t0 = audioCtx.currentTime + when;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];
function playNotes(notes) {
  if (!settings().chimes) return;
  notes.forEach((n) => tone(n.freq, n.dur, n.type, n.gain, n.delay));
}
/** The Chime Ladder: one pentatonic glass note per find, higher with the combo. */
function chimeFind(chain, root) {
  playNotes(M.chimeSequence(chain, root));
}
function chimeRewind(root) {
  playNotes(M.rewindChimeNotes(root));
}
function thudMiss() { tone(138, 0.22, 'triangle', 0.1); }
function fanfare(root) { [0, 2, 4, 5].forEach((i, k) => tone(root * SCALE[i], 0.6, 'sine', 0.12, k * 0.09)); }
function startAmbience(root) {
  stopAmbience();
  if (!audioCtx || settings().muted) return;
  const g = audioCtx.createGain(); g.gain.value = 0.016; g.connect(audioCtx.destination);
  const o1 = audioCtx.createOscillator(); o1.type = 'sine'; o1.frequency.value = root / 2;
  const o2 = audioCtx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = root * 0.75;
  const lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.07;
  const lg = audioCtx.createGain(); lg.gain.value = 0.008;
  lfo.connect(lg); lg.connect(g.gain);
  o1.connect(g); o2.connect(g); o1.start(); o2.start(); lfo.start();
  ambienceNodes = { g, o1, o2, lfo };
}
function stopAmbience() {
  if (!ambienceNodes) return;
  try { ambienceNodes.o1.stop(); ambienceNodes.o2.stop(); ambienceNodes.lfo.stop(); ambienceNodes.g.disconnect(); } catch { /* already stopped */ }
  ambienceNodes = null;
}

// ------------------------------------------------------------------ state

const S = {
  screen: 'menu',
  mapMode: 'campaign',
  regions: [],
  pointer: { x: -100, y: -100, down: false, downX: 0, downY: 0, dragged: false, panel: -1 },
  run: null,
  message: '',
  messageUntil: 0,
  onboardingStep: -1,
  journalDetail: null,
  initials: '',
  enteringInitials: false,
  copied: false,
  t0: performance.now(),
};

function announce(text) { if (statusEl) statusEl.textContent = text; }
function say(text, ms = 2600) { S.message = text; S.messageUntil = now() + ms; announce(text); }
function now() { return SHOT ? 1400 : performance.now() - S.t0; }
function go(screen) {
  if (screen === 'campaign') { S.screen = 'campaign'; S.mapMode = 'campaign'; }
  else S.screen = screen;
}

function newRun(mode, opts = {}) {
  const run = {
    mode,
    scene: opts.scene ?? 0,
    tier: opts.tier ?? 0,
    levelIndex: 0,
    runSeed: opts.runSeed ?? `run-${Math.floor(Math.random() * 1e9)}`,
    level: null,
    found: new Set(),
    foundOrder: [],
    levelElapsed: 0,
    verdict: null,
    partial: false,
    score: M.createScore(),
    combo: M.createCombo(),
    rewind: M.createRewind(),
    mirror: !!opts.mirror,
    baseLevel: null,
    instrumentsRecorded: false,
    events: [],
    hintStage: 0,
    hintTarget: null,
    bank: M.createHintBank(M.maxHintCharges(save)),
    missesSinceFind: 0,
    lastFindAt: 0,
    elapsed: 0,
    fuse: null,
    missMarks: [],
    blinkState: M.createBlinkState(),
    magnifier: false,
    zoom: { z: 1, cx: M.PANEL_W / 2, cy: M.PANEL_H / 2 },
    finder: M.createFinder(),
    finderVisible: false,
    finished: false,
    lastTick: performance.now(),
  };
  loadLevel(run);
  return run;
}

function loadLevel(run) {
  const n = run.levelIndex;
  switch (run.mode) {
    case 'campaign': run.level = M.campaignLevel(run.scene, run.tier); break;
    case 'mastery': run.level = M.masteryLevel(run.scene, run.tier); break;
    case 'zen': run.level = M.zenLevel(run.scene, run.tier); break;
    case 'daily': run.level = M.dailyLevel(M.dateStrUTC(new Date())); break;
    case 'blitz': run.level = M.blitzLevel(run.runSeed, n); break;
    case 'endless': run.level = M.endlessLevel(run.runSeed, n); break;
    case 'patrol': run.level = M.patrolLevel(run.runSeed, n); break;
    case 'fuse': run.level = M.fuseLevel(run.runSeed, n); break;
  }
  run.baseLevel = run.level;
  run.level = run.mirror ? M.mirrorLevel(run.baseLevel) : run.baseLevel;
  run.scene = run.level.sceneIdx;
  run.tier = run.level.tier;
  run.found = new Set();
  run.foundOrder = [];
  run.levelElapsed = 0;
  run.verdict = null;
  run.partial = false;
  run.combo = M.createCombo();
  run.rewind = M.createRewind();
  run.instrumentsRecorded = false;
  run.hintStage = 0; run.hintTarget = null;
  run.missesSinceFind = 0;
  run.lastFindAt = run.elapsed;
  run.missMarks = [];
  run.zoom = { z: 1, cx: M.PANEL_W / 2, cy: M.PANEL_H / 2 };
  // The lantern fuse: blitz keeps one fuse for the whole run; every other
  // timed mode lights a fresh fuse per pair.
  if (run.mode === 'blitz' && n > 0 && run.fuse) { /* same fuse burns on */ }
  else run.fuse = M.createFuse(M.fuseSecondsFor({ mode: run.mode, tier: run.tier, levelIndex: n }));
  startAmbience(M.SCENES[run.scene].root);
}

function startRun(mode, opts = {}) {
  ensureAudio();
  S.run = newRun(mode, opts);
  S.screen = 'play';
  S.enteringInitials = false;
  if (!settings().onboarded && !SHOT) S.onboardingStep = 0;
  announce(`${M.SCENES[S.run.scene].name}: find ${S.run.level.diffs.length} differences before the lantern oil runs out.`);
}

// ------------------------------------------------------------------ gameplay actions

function remaining(run) { return run.level.diffs.length - run.found.size; }

function doFind(run, diffId) {
  run.found.add(diffId);
  run.foundOrder.push(diffId);
  M.applyFind(run.score);
  const cr = M.applyComboFind(run.combo);
  M.applyComboBonus(run.score, cr.bonus);
  const banked = M.earnRewind(run.rewind, cr.chain);
  run.events.push('F');
  run.missesSinceFind = 0;
  run.lastFindAt = run.elapsed;
  run.hintStage = 0; run.hintTarget = null;
  chimeFind(cr.chain, M.SCENES[run.scene].root);
  const entry = M.ledgerEntries(run.level, run.foundOrder).at(-1);
  say(`Slip ${entry.n}: \u201C${entry.slip}\u201D — ${entry.suspectName}\u2019s hand${cr.multiplier >= 2 ? ` \u00B7 COMBO x${cr.multiplier}` : ''}${banked ? ' \u00B7 rewind banked' : ''}`, 1900);
  if (remaining(run) === 0) completeLevel(run);
}

function doMiss(run, x, y) {
  M.applyMiss(run.score);
  M.applyComboMiss(run.combo);
  run.events.push('M');
  run.missesSinceFind++;
  run.missMarks.push({ x, y, at: run.elapsed });
  if ((run.mode === 'blitz' || run.mode === 'fuse') && run.fuse) M.sputterFuse(run.fuse);
  thudMiss();
  say(run.mode === 'blitz' || run.mode === 'fuse' ? 'Not there — the lantern sputters, 5s of oil gone' : 'Not there', 1200);
  if (run.fuse && run.fuse.expired) fuseExpired(run);
}

function tryMark(run, panel, x, y) {
  const hit = M.hitTest(run.level, x, y, run.found);
  if (hit) doFind(run, hit);
  else doMiss(run, x, y);
}

/** Spend the Fuse Rewind token: +15s of lantern oil, once per hunt. */
function useRewindAction(run) {
  const r = M.useRewind(run.rewind, run.fuse);
  if (r.ok) {
    chimeRewind(M.SCENES[run.scene].root);
    say(`Fuse Rewind — +${r.added}s of oil poured back into the lantern`, 2000);
  } else {
    say(`Rewind: ${M.rewindHint(run.rewind, run.fuse)}`, 1600);
  }
}

/** Flip the shifted pane to its Mirror Twin (or back); finds carry across. */
function setMirror(run, on) {
  run.mirror = on;
  run.level = on ? M.mirrorLevel(run.baseLevel) : run.baseLevel;
  if (run.hintTarget) run.hintTarget = run.level.diffs.find((d) => d.id === run.hintTarget.id) || null;
  run.missMarks = run.missMarks.map((m) => ({ ...m, x: M.mirrorX(m.x) }));
}
function toggleMirror(run) {
  setMirror(run, !run.mirror);
  say(run.mirror ? 'Mirror Twin — the shifted pane is reflected; every slip still hides fair' : 'Mirror Twin off — the shifted pane stands as grown', 1800);
}

/** File this hunt's instrument records once, however the hunt ends. */
function finishInstruments(run, cleared) {
  if (run.instrumentsRecorded) return;
  run.instrumentsRecorded = true;
  M.recordInstruments(save, {
    bestChain: run.combo ? run.combo.best : 0,
    rewindUsed: run.rewind ? run.rewind.used : false,
    mirrorClear: !!(cleared && run.mirror),
  });
  persist();
}

function useHint(run) {
  if (run.mode === 'zen') {
    const target = M.pickHint(run.level, run.found);
    if (!target) { say('The last one is yours to find'); return; }
    run.hintTarget = target;
    run.hintStage = run.hintStage === 1 ? 2 : 1;
    if (run.hintStage === 1) { M.applyHintUse(run.score); run.events.push('H'); }
    say(run.hintStage === 1 ? 'Hint: look in the glowing quarter' : 'Hint: the ringed specimen shifted');
    return;
  }
  const target = M.pickHint(run.level, run.found);
  if (!target) { say('Hints never point at the last difference'); return; }
  if (run.hintStage === 1) { run.hintStage = 2; say('Hint: the ringed specimen shifted'); return; }
  const pity = M.pityReady({ missesSinceFind: run.missesSinceFind, stuckSec: run.elapsed - run.lastFindAt });
  if (!M.spendHint(run.bank, pity)) { say('Hint recharging — a new charge every 20s'); return; }
  run.hintTarget = target;
  run.hintStage = 1;
  M.applyHintUse(run.score);
  run.events.push('H');
  const compass = M.compassFromLastFind(run.level, run.foundOrder);
  say(`${pity ? 'Pity hint (free)' : 'Hint'}: glowing quarter \u00B7 compass ${compass ? compass.label : '\u2014'}`, 2200);
}

function completeLevel(run) {
  finishInstruments(run, true);
  fanfare(M.SCENES[run.scene].root);
  const fuseBonus = M.fuseBonusFor(run.fuse);
  if (run.mode === 'campaign' || run.mode === 'mastery') {
    M.applyFuseBonus(run.score, fuseBonus);
    const key = `${run.scene}-${run.tier}`;
    const stars = M.starsFor(run.score);
    save.stars[key] = Math.max(save.stars[key] || 0, stars);
    M.recordResult(save, run.scene, run.score, key);
    persist();
    run.pendingStars = stars;
    if (run.mode === 'campaign') {
      S.screen = 'verdict';
      announce('All differences found. Deliver your verdict: who swapped the specimens?');
    } else {
      run.result = { stars, bd: M.breakdown(run.score) };
      S.screen = 'results';
    }
    return;
  }
  if (run.mode === 'patrol') {
    const bonus = M.patrolBonusFor({ timeLeft: run.fuse ? run.fuse.left : 0, finds: run.level.diffs.length });
    M.applyPatrolBonus(run.score, bonus);
    run.levelIndex++;
    say(`Pair cleared — patrol bonus +${bonus}. Fresh night twins`, 1800);
    loadLevel(run);
    return;
  }
  if (run.mode === 'fuse') {
    M.applyFuseBonus(run.score, fuseBonus);
    run.levelIndex++;
    say(`Pair cleared with oil to spare — fuse bonus +${fuseBonus}. Fresh twins, shorter fuse`, 1800);
    loadLevel(run);
    return;
  }
  if (run.mode === 'daily') {
    M.applyFuseBonus(run.score, fuseBonus);
    const today = M.dateStrUTC(new Date());
    save.dailyDone[today] = true;
    save.dailyEvents[today] = run.events.slice();
    M.recordResult(save, run.scene, run.score, null);
    persist();
    run.result = { bd: M.breakdown(run.score), share: M.shareText({ date: today, events: run.events, finds: run.score.finds, total: run.level.diffs.length, misses: run.score.misses, hints: run.score.hints }) };
    S.screen = 'results';
    announce('Level complete.');
    return;
  }
  if (run.mode === 'blitz' || run.mode === 'endless') {
    run.levelIndex++;
    say(`Pair ${run.levelIndex} cleared — fresh twins`, 1600);
    loadLevel(run);
    return;
  }
  // zen
  M.recordResult(save, run.scene, run.score, null);
  persist();
  run.result = { bd: M.breakdown(run.score) };
  S.screen = 'results';
  announce('Level complete.');
}

/** The lantern oil ran out: the hunt ends, the slips filed still speak. */
function fuseExpired(run) {
  if (run.finished) return;
  finishInstruments(run, false);
  const partialModes = ['campaign', 'mastery', 'daily', 'fuse'];
  if (partialModes.includes(run.mode) && run.found.size > 0) {
    run.partial = true;
    if (run.mode === 'campaign' || run.mode === 'mastery') {
      const key = `${run.scene}-${run.tier}`;
      const stars = run.found.size * 2 >= run.level.diffs.length ? 1 : 0;
      if (stars) save.stars[key] = Math.max(save.stars[key] || 0, stars);
      run.pendingStars = stars;
      M.recordResult(save, run.scene, run.score, key);
      persist();
    }
    S.screen = 'verdict';
    announce(`The lantern oil is out. Deliver a partial verdict on the ${run.found.size} slips you filed.`);
    return;
  }
  timeOut(run);
}

function accuse(run, suspectId) {
  const verdict = run.partial
    ? M.partialVerdictFor(run.level, run.foundOrder, suspectId)
    : M.verdictFor(run.level, suspectId);
  run.verdict = verdict;
  if (run.partial) M.applyPartialVerdict(run.score, verdict.correct);
  else M.applyVerdict(run.score, verdict.correct);
  if (run.mode === 'campaign' || run.mode === 'mastery') {
    M.recordVerdict(save, run.scene, run.tier, verdict);
    persist();
  }
  if (verdict.correct) fanfare(M.SCENES[run.scene].root); else thudMiss();
  run.result = { stars: run.pendingStars, bd: M.breakdown(run.score), verdict };
  S.screen = 'results';
  announce(verdict.correct ? 'Verdict correct. Case evidence filed.' : 'Verdict wrong. The ledger pointed elsewhere.');
}

function timeOut(run) {
  run.finished = true;
  finishInstruments(run, false);
  stopAmbience();
  const bd = M.breakdown(run.score);
  if (run.mode === 'patrol') { save.patrolBest = Math.max(save.patrolBest || 0, bd.total); persist(); }
  if (run.mode === 'fuse') { save.fuseBest = Math.max(save.fuseBest || 0, bd.total); persist(); }
  run.result = { bd, timedOut: true, pairs: run.levelIndex };
  if (run.mode === 'blitz') {
    const qualifies = save.blitzBoard.length < 10 || bd.total > save.blitzBoard[save.blitzBoard.length - 1].score;
    if (qualifies && bd.total > 0) { S.enteringInitials = true; S.initials = ''; }
  }
  S.screen = 'results';
  announce('The lantern oil is out.');
}

// ------------------------------------------------------------------ drawing helpers

function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function text(str, x, y, size, color, align = 'left', font = 'sans-serif', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrapText(str, x, y, maxW, size, color, lh = 24, align = 'center', weight = '') {
  ctx.font = `${weight} ${size}px sans-serif`.trim(); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let lineStr = '', ly = y;
  for (const w of words) {
    if (ctx.measureText(lineStr + ' ' + w).width > maxW) { ctx.fillText(lineStr, x, ly); ly += lh; lineStr = w; }
    else lineStr = lineStr ? lineStr + ' ' + w : w;
  }
  if (lineStr) ctx.fillText(lineStr, x, ly);
  return ly;
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = S.pointer.x >= x && S.pointer.x <= x + w && S.pointer.y >= y && S.pointer.y <= y + h;
  rr(x, y, w, h, 10);
  ctx.fillStyle = opts.primary ? (hover ? '#e8b04b' : '#c9a227') : (hover ? 'rgba(247,242,226,0.22)' : 'rgba(247,242,226,0.1)');
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#8a6a1a' : 'rgba(247,242,226,0.45)';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(label, x + w / 2, y + h / 2, opts.size || 17, opts.primary ? '#22301f' : '#f7f2e2', 'center', 'sans-serif', 'bold');
  if (opts.sub) text(opts.sub, x + w / 2, y + h - 13, 11.5, opts.primary ? '#5a4a1a' : 'rgba(247,242,226,0.65)', 'center');
  S.regions.push({ x, y, w, h, action });
}
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#173d28'); g.addColorStop(0.55, '#123524'); g.addColorStop(1, '#0c2718');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(247,242,226,0.07)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(W / 2, H * 1.05, 300 + i * 190, Math.PI, 0); ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath(); ctx.moveTo((W / 6) * i, 0); ctx.lineTo((W / 6) * i, H); ctx.stroke();
  }
}
function drawHeader(big) {
  text('Lumen Botanica', 24, 34, big ? 40 : 30, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text('The Glasshouse Twins', 26, big ? 66 : 58, big ? 17 : 14, '#e8b04b', 'left', 'Georgia, serif', 'italic');
  text(TITLE_LINE, W - 24, 34, big ? 16 : 13.5, '#cfe8c9', 'right', 'sans-serif', 'bold');
  const js = M.journalState(save);
  text(`\u2605 ${js.total} stars \u00B7 glasshouse ${js.restorationStage}/6 restored`, W - 24, big ? 62 : 56, 13.5, 'rgba(247,242,226,0.75)', 'right');
}
function uiKit() {
  return { ctx, W, H, text, rr, button, wrapText, drawBackground, drawHeader, save, regions: S.regions, go };
}

// ------------------------------------------------------------------ menu

function drawMenu() {
  drawBackground();
  drawHeader(true);
  text('Someone is swapping specimens between the twin panes. Spot every slip, file it in the ledger, and accuse the curator — before the lantern oil runs out.', W / 2, 104, 16, 'rgba(247,242,226,0.85)', 'center');
  const actions = {
    campaign: () => { S.screen = 'campaign'; S.mapMode = 'campaign'; },
    fuse: () => startRun('fuse'),
    blitz: () => startRun('blitz'),
    patrol: () => startRun('patrol'),
    zen: () => startRun('zen', { scene: Math.floor(Math.random() * M.SCENES.length), tier: 2 }),
    daily: () => { S.screen = 'daily'; },
    endless: () => startRun('endless'),
    mastery: () => { S.screen = 'campaign'; S.mapMode = 'mastery'; },
  };
  M.MODES.forEach((m, i) => {
    const x = 140 + (i % 3) * 340, y = 132 + Math.floor(i / 3) * 100;
    button(x, y, 300, 84, m.name, actions[m.id], { primary: i === 0, sub: m.blurb, size: 21 });
  });
  button(140, 446, 300, 54, 'Gallery of Glasshouses', () => go('gallery'), { size: 16 });
  button(480, 446, 300, 54, 'Codex of 20 Slips', () => go('codex'), { size: 16 });
  button(820, 446, 300, 54, 'How to Play', () => { S.onboardingStep = 0; }, { size: 16 });

  text('Keeper settings', 140, 532, 17, '#e8b04b', 'left', 'sans-serif', 'bold');
  const toggles = [
    ['Sound', !settings().muted, () => { settings().muted = !settings().muted; if (settings().muted) stopAmbience(); persist(); }],
    ['Chimes', settings().chimes, () => { settings().chimes = !settings().chimes; persist(); }],
    ['Living specimens', settings().livingOn, () => { settings().livingOn = !settings().livingOn; persist(); }],
    ['Reduced motion', settings().reducedMotion, () => { settings().reducedMotion = !settings().reducedMotion; persist(); }],
    ['High contrast', settings().highContrast, () => { settings().highContrast = !settings().highContrast; persist(); }],
    ['Plain gold rings', settings().plainMarkers, () => { settings().plainMarkers = !settings().plainMarkers; persist(); }],
  ];
  toggles.forEach(([label, on, action], i) => {
    const x = 140 + i * 172;
    button(x, 552, 160, 50, `${on ? '\u2713' : '\u2014'} ${label}`, action, { size: 13.5 });
  });
  const js = M.journalState(save);
  const ms = M.mysteryState(save);
  text(`The Swapped Specimens: ${ms.closed}/${ms.total} verdicts right \u00B7 Journal ${js.entries.filter((e) => e.unlocked).length}/${M.SCENES.length} \u00B7 Tools: ${js.tools.hintSlot ? '+1 hint slot' : 'hint slot locked'} \u00B7 ${js.tools.wideMagnifier ? 'wide loupe' : 'loupe locked'} \u00B7 ${js.tools.compass ? 'quadrant compass' : 'compass locked'}`, W / 2, 638, 15, 'rgba(247,242,226,0.8)', 'center');
  text('Fair by construction: exact slip counts, no overlaps, royal hit radius, hints never point at the last one, every verdict deducible from the ledger.', W / 2, 666, 14, 'rgba(247,242,226,0.55)', 'center');
  text(M.galleryTotalsLine(), W / 2, 690, 14.5, '#e8b04b', 'center', 'sans-serif', 'bold');
  text(`Keeper\u2019s Almanac: ${M.almanacLine()} \u00B7 ${M.almanacData().specimenKinds} specimen kinds`, W / 2, 712, 12.5, 'rgba(247,242,226,0.65)', 'center');
  text(M.instrumentsLine(), W / 2, 734, 13, '#7fb069', 'center', 'sans-serif', 'bold');
  if (S.message && now() < S.messageUntil) text(S.message, W / 2, 760, 17, '#f7e08b', 'center', 'sans-serif', 'bold');
}

// ------------------------------------------------------------------ campaign map & journal

function drawGlasshouse(x, y, w, h, stage) {
  rr(x, y, w, h, 12);
  ctx.fillStyle = 'rgba(247,242,226,0.06)'; ctx.fill();
  ctx.strokeStyle = 'rgba(247,242,226,0.3)'; ctx.lineWidth = 1.4; ctx.stroke();
  const cx = x + w / 2, base = y + h - 26;
  ctx.beginPath(); ctx.arc(cx, base, w * 0.34, Math.PI, 0);
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - w * 0.34, base); ctx.lineTo(cx + w * 0.34, base); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(cx + i * w * 0.13, base);
    ctx.quadraticCurveTo(cx + i * w * 0.16, base - h * 0.42, cx + i * w * 0.05, base - h * 0.62);
    ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.fillStyle = stage >= 2 ? 'rgba(207,232,201,0.28)' : 'rgba(160,170,160,0.22)';
  ctx.beginPath(); ctx.arc(cx, base, w * 0.32, Math.PI, 0); ctx.closePath(); ctx.fill();
  if (stage < 2) {
    ctx.strokeStyle = 'rgba(247,242,226,0.75)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(cx - 30, base - h * 0.3); ctx.lineTo(cx - 8, base - h * 0.42); ctx.lineTo(cx + 6, base - h * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 24, base - h * 0.44); ctx.lineTo(cx + 38, base - h * 0.3); ctx.stroke();
  }
  if (stage >= 3) {
    ctx.fillStyle = '#8a5a3b'; ctx.fillRect(cx - w * 0.26, base - 22, w * 0.2, 5);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#d9e6d0'; ctx.fillRect(cx - w * 0.25 + i * 14, base - 34, 9, 12); }
  }
  if (stage >= 4) {
    const g = ctx.createRadialGradient(cx + w * 0.2, base - h * 0.4, 2, cx + w * 0.2, base - h * 0.4, 44);
    g.addColorStop(0, 'rgba(247,224,139,0.9)'); g.addColorStop(1, 'rgba(247,224,139,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + w * 0.2, base - h * 0.4, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(cx + w * 0.2, base - h * 0.4, 7, 0, Math.PI * 2); ctx.fill();
  }
  if (stage >= 5) {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.fillStyle = i % 2 ? '#e86aa8' : '#f2c14e';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * w * 0.34, base + Math.sin(a) * w * 0.34, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stage >= 6) {
    ctx.fillStyle = '#f7e08b'; ctx.beginPath(); ctx.arc(cx - w * 0.2, base - h * 0.52, 9, 0, Math.PI * 2); ctx.fill();
  }
  text(`Glasshouse restoration ${stage}/6`, cx, y + 18, 14.5, '#e8b04b', 'center', 'sans-serif', 'bold');
}

function drawCampaign() {
  drawBackground();
  drawHeader(false);
  const mastery = S.mapMode === 'mastery';
  text(mastery ? 'Mastery — same scenes, fresh shifts' : 'The Swapped Specimens — 16 chapters \u00D7 6 tiers \u00D7 12 variants = 1,152 hunts + mirror twins = 2,304 ways', 24, 96, 18, '#f7f2e2', 'left', 'sans-serif', 'bold');
  button(W - 180, 78, 156, 44, 'Menu', () => go('menu'), { size: 16 });
  button(W - 348, 78, 156, 44, 'Gallery', () => go('gallery'), { size: 16 });

  const gx = 24, gy = 128, cw = 68, ch = 52;
  const ms = M.mysteryState(save);
  M.SCENES.forEach((scene, s) => {
    const chap = ms.chapters[s];
    text(`Ch.${s + 1}`, gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 14, 11, 'rgba(247,242,226,0.85)', 'center', 'sans-serif', 'bold');
    text(scene.name.split(' ')[0], gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 28, 10.5, 'rgba(247,242,226,0.85)', 'center', 'sans-serif', 'bold');
    text(scene.name.split(' ').slice(1).join(' ') || '', gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 41, 9.5, 'rgba(247,242,226,0.7)', 'center');
    text(chap.solved ? '\u2713 closed' : `${chap.right}/6 right`, gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 54, 9.5, chap.solved ? '#7fb069' : '#e8b04b', 'center');
    for (let t = 0; t < 6; t++) {
      const x = gx + s * (cw + 6), y = gy + (5 - t) * ch;
      const stars = save.stars[`${s}-${t}`] || 0;
      const locked = t > 0 && !(save.stars[`${s}-${t - 1}`] > 0);
      rr(x, y, cw, ch - 6, 8);
      ctx.fillStyle = locked ? 'rgba(247,242,226,0.05)' : stars ? 'rgba(201,162,39,0.3)' : 'rgba(247,242,226,0.13)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(247,242,226,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      const filed = save.mystery[`${s}-${t}`];
      text(locked ? '\u{1F512}' : `T${t + 1} \u00B7 ${M.TIERS[t].diffs}${filed ? (filed.correct ? ' \u2713' : ' \u2717') : ''}`, x + cw / 2, y + 16, 11, locked ? 'rgba(247,242,226,0.4)' : filed ? (filed.correct ? '#7fb069' : '#e88') : '#f7f2e2', 'center', 'sans-serif', 'bold');
      text(stars ? '\u2605'.repeat(stars) + '\u2606'.repeat(3 - stars) : locked ? '' : 'play', x + cw / 2, y + 34, 11.5, '#f2c14e', 'center');
      if (!locked) S.regions.push({ x, y, w: cw, h: ch - 6, action: () => startRun(mastery ? 'mastery' : 'campaign', { scene: s, tier: t }) });
    }
  });

  const js = M.journalState(save);
  drawGlasshouse(24, 528, 330, 234, js.restorationStage);
  text('Permanent tools', 386, 546, 16, '#e8b04b', 'left', 'sans-serif', 'bold');
  const tools = [
    ['+1 hint slot', js.tools.hintSlot, '30 stars'],
    ['Wide loupe', js.tools.wideMagnifier, '60 stars'],
    ['Quadrant compass', js.tools.compass, '90 stars'],
  ];
  tools.forEach(([label, on, need], i) => {
    const y = 566 + i * 44;
    rr(386, y, 250, 36, 8);
    ctx.fillStyle = on ? 'rgba(201,162,39,0.3)' : 'rgba(247,242,226,0.07)'; ctx.fill();
    ctx.strokeStyle = 'rgba(247,242,226,0.3)'; ctx.stroke();
    text(`${on ? '\u2713' : '\u{1F512}'} ${label}`, 398, y + 18, 14.5, '#f7f2e2', 'left', 'sans-serif', 'bold');
    text(on ? 'active' : need, 624, y + 18, 12.5, 'rgba(247,242,226,0.6)', 'right');
  });
  text(`\u2605 ${js.total} / ${M.MAX_STARS} stars \u00B7 verdicts ${ms.closed}/${ms.total} right`, 386, 714, 15, '#cfe8c9', 'left', 'sans-serif', 'bold');
  text('3\u2605 = at most 1 miss, no hints \u00B7 verdict +300 / \u2212100 \u00B7 partial +150 / \u221250', 386, 738, 12.5, 'rgba(247,242,226,0.6)', 'left');

  text('Specimen Journal — 6 stars in a scene unlocks its entry', 680, 546, 16, '#e8b04b', 'left', 'sans-serif', 'bold');
  js.entries.forEach((e, i) => {
    const x = 680 + (i % 8) * 72, y = 562 + Math.floor(i / 8) * 88;
    rr(x, y, 65, 78, 8);
    ctx.fillStyle = e.unlocked ? 'rgba(247,242,226,0.14)' : 'rgba(247,242,226,0.05)'; ctx.fill();
    ctx.strokeStyle = e.unlocked ? '#c9a227' : 'rgba(247,242,226,0.25)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(e.unlocked ? '\u{1F33F}' : '\u{1F512}', x + 32, y + 22, 17, '#f7f2e2', 'center');
    text(e.name.split(' ')[0], x + 32, y + 46, 9.5, '#f7f2e2', 'center', 'sans-serif', 'bold');
    text(e.unlocked ? e.latin.split(' ')[0] : `${e.stars}/6 \u2605`, x + 32, y + 62, 9, 'rgba(247,242,226,0.65)', 'center');
    S.regions.push({ x, y, w: 65, h: 78, action: () => { S.journalDetail = e; } });
  });
  if (S.journalDetail) {
    const e = S.journalDetail;
    rr(680, 742, 576, 44, 8);
    ctx.fillStyle = 'rgba(12,39,24,0.92)'; ctx.fill();
    ctx.strokeStyle = '#c9a227'; ctx.stroke();
    const chap = M.chapterFor(e.scene);
    text(e.unlocked ? `${e.latin} — ${e.fact}` : `${e.name}: earn 6 stars here to press this specimen into the journal.`, 968, 758, 12.5, '#f7f2e2', 'center');
    text(`Ch.${chap.n} ${chap.title}`, 968, 776, 11.5, '#e8b04b', 'center', 'sans-serif', 'bold');
  }
}

// ------------------------------------------------------------------ daily

function drawDaily() {
  drawBackground();
  drawHeader(false);
  const today = M.dateStrUTC(new Date());
  const done = Object.keys(save.dailyDone);
  const streak = M.streakInfo(done, today);
  const lvl = M.dailyLevel(today);
  text(`Daily — ${today} (UTC)`, 24, 96, 22, '#f7f2e2', 'left', 'sans-serif', 'bold');
  text(`Today's twins: ${M.SCENES[lvl.sceneIdx].name} \u00B7 ${lvl.diffs.length} differences \u00B7 fuse 2:00 \u00B7 the same pair for every keeper`, 24, 126, 15.5, 'rgba(247,242,226,0.8)', 'left');
  button(W - 180, 78, 156, 44, 'Menu', () => go('menu'), { size: 16 });
  if (save.dailyDone[today]) {
    text('\u2713 Today\u2019s pair is solved', 24, 168, 18, '#7fb069', 'left', 'sans-serif', 'bold');
    button(24, 192, 260, 56, 'Play again (practice)', () => startRun('daily'), { size: 16 });
  } else {
    button(24, 156, 260, 60, 'Play today\u2019s pair', () => startRun('daily'), { primary: true, size: 18 });
  }
  const d = new Date();
  const weeks = M.monthGrid(d.getUTCFullYear(), d.getUTCMonth(), done);
  text(`Streak: ${streak.current} day${streak.current === 1 ? '' : 's'} \u00B7 longest ${streak.longest} \u00B7 ${streak.total} dailies solved`, 24, 300, 17, '#e8b04b', 'left', 'sans-serif', 'bold');
  const cx = 24, cy = 330, cell = 54;
  ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((dow, i) => text(dow, cx + i * cell + cell / 2, cy - 16, 13, 'rgba(247,242,226,0.6)', 'center', 'sans-serif', 'bold'));
  weeks.forEach((week, r) => {
    week.forEach((c, i) => {
      if (!c) return;
      const x = cx + i * cell, y = cy + r * cell;
      rr(x + 3, y + 3, cell - 6, cell - 6, 8);
      ctx.fillStyle = c.done ? 'rgba(127,176,105,0.5)' : 'rgba(247,242,226,0.07)';
      ctx.fill();
      ctx.strokeStyle = c.date === today ? '#f2c14e' : 'rgba(247,242,226,0.25)';
      ctx.lineWidth = c.date === today ? 2.4 : 1.2; ctx.stroke();
      text(String(c.day), x + cell / 2, y + cell / 2 - 6, 15, '#f7f2e2', 'center', 'sans-serif', 'bold');
      if (c.done) text('\u2713', x + cell / 2, y + cell / 2 + 12, 13, '#cfe8c9', 'center');
    });
  });
  const events = save.dailyEvents[today];
  text('Share grid', 560, 300, 17, '#e8b04b', 'left', 'sans-serif', 'bold');
  if (events && events.length) {
    const share = M.shareText({ date: today, events, finds: events.filter((e) => e === 'F').length, total: lvl.diffs.length, misses: events.filter((e) => e === 'M').length, hints: events.filter((e) => e === 'H').length });
    share.split('\n').forEach((lineStr, i) => text(lineStr, 560, 336 + i * 30, i < 2 ? 15 : 21, '#f7f2e2', 'left', i < 2 ? 'sans-serif' : 'monospace'));
    button(560, 336 + share.split('\n').length * 30 + 12, 240, 48, S.copied ? 'Copied \u2713' : 'Copy share text', () => {
      try { navigator.clipboard.writeText(share); S.copied = true; } catch { say('Clipboard unavailable here'); }
    }, { size: 15 });
  } else {
    text('Solve today\u2019s pair to grow your share grid:', 560, 336, 14.5, 'rgba(247,242,226,0.7)', 'left');
    text('\u{1F7E9} found \u00B7 \u{1F7E7} miss \u00B7 \u{1F7E8} hint', 560, 366, 15, '#f7f2e2', 'left');
  }
  text('Accuracy by scene', 920, 300, 17, '#e8b04b', 'left', 'sans-serif', 'bold');
  M.SCENES.forEach((scene, i) => {
    const acc = M.accuracyOf(save, i);
    const y = 322 + i * 20;
    text(scene.name, 920, y, 11, 'rgba(247,242,226,0.85)', 'left');
    rr(1086, y - 5, 104, 10, 5);
    ctx.fillStyle = 'rgba(247,242,226,0.1)'; ctx.fill();
    if (acc !== null) { rr(1086, y - 5, 104 * acc, 10, 5); ctx.fillStyle = '#7fb069'; ctx.fill(); }
    text(acc === null ? '—' : `${Math.round(acc * 100)}%`, 1252, y, 11, '#cfe8c9', 'right');
  });
  const js = M.journalState(save);
  const msDaily = M.mysteryState(save);
  const cards = [
    [`\u2605 ${js.total}`, 'stars earned'],
    [`${js.entries.filter((e) => e.unlocked).length}/${M.SCENES.length}`, 'journal entries'],
    [`${msDaily.closed}/${msDaily.total}`, 'verdicts right'],
    [`${js.restorationStage}/6`, 'glasshouse restored'],
  ];
  cards.forEach(([big, small], i) => {
    const x = 24 + i * 262, y = 668;
    rr(x, y, 240, 92, 12);
    ctx.fillStyle = 'rgba(247,242,226,0.07)'; ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(big, x + 120, y + 34, 30, '#f2c14e', 'center', 'sans-serif', 'bold');
    text(small, x + 120, y + 66, 13.5, 'rgba(247,242,226,0.75)', 'center');
  });
  text('Tomorrow\u2019s twins grow at 00:00 UTC — the streak calendar above is your garden fence.', W / 2, 640, 14, 'rgba(247,242,226,0.6)', 'center');
}

// ------------------------------------------------------------------ play screen

const offscreens = [document.createElement('canvas'), document.createElement('canvas')];
offscreens.forEach((c) => { c.width = M.PANEL_W * 2; c.height = M.PANEL_H * 2; });

function viewRect(run) {
  const { z, cx, cy } = run.zoom;
  const w = M.PANEL_W / z, h = M.PANEL_H / z;
  return {
    x: Math.max(0, Math.min(M.PANEL_W - w, cx - w / 2)),
    y: Math.max(0, Math.min(M.PANEL_H - h, cy - h / 2)),
    w, h,
  };
}
function screenToPanel(run, panelIdx, sx, sy) {
  const r = PANEL_RECT[panelIdx];
  const v = viewRect(run);
  return { x: v.x + ((sx - r.x) / r.w) * v.w, y: v.y + ((sy - r.y) / r.h) * v.h };
}
function panelAt(sx, sy) {
  return PANEL_RECT.findIndex((r) => sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h);
}

/** The lantern-oil fuse: a shrinking bar, a draining lantern jar and the countdown. */
function drawFuse(run, t) {
  const fs = M.fuseState(run.fuse);
  const bx = 452, bw = 428, by = 94;
  if (!fs) {
    text('Zen — no fuse, no pressure', W / 2, by + 5, 13, 'rgba(247,242,226,0.6)', 'center');
    return;
  }
  const urgent = fs.urgent;
  const pulse = urgent ? 0.75 + Math.sin(t / 160) * 0.25 : 1;
  text('LANTERN OIL', bx, by - 2, 12, urgent ? '#e88' : '#e8b04b', 'left', 'sans-serif', 'bold');
  text(fs.label, bx + bw, by - 2, 17, urgent ? '#e88' : '#f7f2e2', 'right', 'sans-serif', 'bold');
  rr(bx, by + 6, bw, 10, 5);
  ctx.fillStyle = 'rgba(247,242,226,0.12)'; ctx.fill();
  ctx.strokeStyle = 'rgba(247,242,226,0.3)'; ctx.lineWidth = 1; ctx.stroke();
  const fw = Math.max(6, bw * fs.fraction);
  rr(bx, by + 6, fw, 10, 5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = M.fuseColor(fs.fraction);
  ctx.fill();
  ctx.globalAlpha = 1;
  // The lantern jar beside the bar: oil level falls with the fuse.
  const jx = bx + bw + 18, jy = by - 14, jw = 26, jh = 34;
  rr(jx, jy, jw, jh, 5);
  ctx.fillStyle = 'rgba(247,242,226,0.08)'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 1.6; ctx.stroke();
  const oilH = (jh - 6) * fs.fraction;
  ctx.fillStyle = fs.fraction > 0.2 ? '#f2c14e' : '#d64545';
  ctx.fillRect(jx + 3, jy + jh - 3 - oilH, jw - 6, oilH);
  ctx.beginPath(); ctx.arc(jx + jw / 2, jy + jh - 6 - oilH, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4'; ctx.fill();
}

/** The Keeper's Instruments strip: combo, chimes, rewind, par, compass, mirror. */
function drawInstruments(run) {
  const y = 556, h = 30;
  rr(18, y, W - 36, h, 10);
  ctx.fillStyle = 'rgba(12,39,24,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,39,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  const cs = M.comboState(run.combo);
  text(cs.label, 32, y + h / 2, 15, cs.chain >= 2 ? '#f2c14e' : 'rgba(247,242,226,0.75)', 'left', 'sans-serif', 'bold');
  M.comboSegments(run.combo).forEach((seg, i) => {
    const x = 132 + i * 22;
    rr(x, y + 9, 17, 12, 3);
    ctx.fillStyle = seg.lit ? (seg.isRewindStep ? '#e4572e' : '#f2c14e') : 'rgba(247,242,226,0.14)';
    ctx.fill();
    ctx.strokeStyle = seg.isRewindStep ? '#e4572e' : 'rgba(247,242,226,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  });
  text('CHIME', 258, y + h / 2, 11.5, 'rgba(247,242,226,0.7)', 'left', 'sans-serif', 'bold');
  M.ladderState(run.combo.chain).forEach((rung, i) => {
    const x = 312 + i * 21, cy = y + 21 - i * 2.6;
    ctx.beginPath(); ctx.arc(x, cy, 6.4, 0, Math.PI * 2);
    ctx.fillStyle = rung.lit ? '#f7e08b' : 'rgba(247,242,226,0.16)'; ctx.fill();
    ctx.strokeStyle = rung.isRewindStep ? '#e4572e' : 'rgba(247,242,226,0.4)'; ctx.lineWidth = rung.isRewindStep ? 1.8 : 1.1; ctx.stroke();
  });
  const rw = M.rewindState(run.rewind, run.fuse);
  rr(430, y + 4, 122, 22, 11);
  ctx.fillStyle = rw.canUse ? '#c9a227' : 'rgba(247,242,226,0.1)'; ctx.fill();
  ctx.strokeStyle = rw.canUse ? '#8a6a1a' : 'rgba(247,242,226,0.3)'; ctx.lineWidth = 1.3; ctx.stroke();
  text(rw.label, 491, y + h / 2, 13.5, rw.canUse ? '#22301f' : 'rgba(247,242,226,0.65)', 'center', 'sans-serif', 'bold');
  S.regions.push({ x: 430, y: y + 4, w: 122, h: 22, action: () => useRewindAction(run) });
  const par = M.parState({ level: run.level, elapsed: run.levelElapsed, found: run.found.size, total: run.level.diffs.length });
  text(par.label, 570, y + 11, 13, M.gradeColor(par.grade), 'left', 'sans-serif', 'bold');
  rr(570, y + 20, 170, 6, 3);
  ctx.fillStyle = 'rgba(247,242,226,0.14)'; ctx.fill();
  rr(570, y + 20, Math.max(5, 170 * par.fraction), 6, 3);
  ctx.fillStyle = M.gradeColor(par.grade); ctx.fill();
  const compass = run.hintStage >= 1 ? M.compassFromLastFind(run.level, run.foundOrder) : null;
  text('COMPASS', 772, y + h / 2, 11.5, 'rgba(247,242,226,0.7)', 'left', 'sans-serif', 'bold');
  if (compass) {
    const ang = M.compassAngle(compass);
    const nx = 856, ny = y + h / 2;
    ctx.beginPath(); ctx.arc(nx, ny, 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + Math.cos(ang) * 8, ny + Math.sin(ang) * 8);
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.2; ctx.stroke();
    text(compass.label, 874, y + h / 2, 14, '#f7e08b', 'left', 'sans-serif', 'bold');
  } else {
    text('\u2014 spend a hint', 856, y + h / 2, 12, 'rgba(247,242,226,0.5)', 'left');
  }
  if (run.mirror) {
    rr(1052, y + 4, 196, 22, 11);
    ctx.fillStyle = 'rgba(127,176,105,0.85)'; ctx.fill();
    text('\u25D0 MIRROR TWIN', 1150, y + h / 2, 13.5, '#12240f', 'center', 'sans-serif', 'bold');
  } else {
    text('mirror twin off \u00B7 T', 1248, y + h / 2, 11.5, 'rgba(247,242,226,0.45)', 'right');
  }
}

function drawPlay(t) {
  const run = S.run;
  drawBackground();
  const scene = M.SCENES[run.scene];
  const bd = M.breakdown(run.score);
  const left = remaining(run);
  const fs = M.fuseState(run.fuse);

  // Header: title, scene, big remaining counter, score, streak.
  text('Lumen Botanica', 24, 28, 26, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text(TITLE_LINE, 24, 52, 11, '#cfe8c9', 'left', 'sans-serif', 'bold');
  const chap = M.chapterFor(run.scene);
  text(run.mode === 'campaign' || run.mode === 'mastery'
    ? `Ch.${chap.n} ${chap.title} \u00B7 ${scene.name} \u00B7 ${M.TIERS[run.tier].name} tier`
    : `${scene.name} \u00B7 ${run.mode === 'patrol' ? `Dusk Patrol pair ${run.levelIndex + 1}` : run.mode === 'fuse' ? `Fuse Hunt pair ${run.levelIndex + 1}` : run.mode}`, 24, 76, 14.5, '#e8b04b', 'left');
  const huntLabel = M.huntLabelWithTwin(run.mode, run.scene, run.tier, run.mirror);
  text(huntLabel ? `${huntLabel} \u00B7 Seed ${run.level.seed}` : `Seed ${run.level.seed}`, 24, 94, 11, 'rgba(247,242,226,0.6)', 'left', 'sans-serif', 'bold');
  rr(W / 2 - 120, 10, 240, 78, 14);
  ctx.fillStyle = 'rgba(201,162,39,0.22)'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.2; ctx.stroke();
  text(`${left} left`, W / 2, 40, 38, '#f7f2e2', 'center', 'sans-serif', 'bold');
  text(`${run.found.size} of ${run.level.diffs.length} found`, W / 2, 68, 14.5, '#cfe8c9', 'center');
  text(`Score ${run.mode === 'zen' ? bd.findsPts + bd.streakBonus + bd.comboPts : bd.total}`, W - 24, 30, 21, '#f7f2e2', 'right', 'sans-serif', 'bold');
  if (fs) text(`Fuse ${fs.label}`, W - 24, 56, 16, fs.urgent ? '#e88' : '#cfe8c9', 'right', 'sans-serif', 'bold');
  else text(`Elapsed ${M.formatCountdown(run.elapsed)}`, W - 24, 56, 16, '#cfe8c9', 'right', 'sans-serif', 'bold');
  if (run.score.streak >= 2) text(`Streak x${run.score.streak}`, W - 24, 80, 15, '#f2c14e', 'right', 'sans-serif', 'bold');
  drawFuse(run, t);

  // Panels via offscreens (zoom + loupe read from them).
  const blinkOriginal = M.blinkShowsOriginal(run.blinkState, t, settings().reducedMotion);
  const foundDiffs = run.level.diffs.filter((d) => run.found.has(d.id));
  const missMarks = run.missMarks.map((m) => ({ x: m.x, y: m.y, age: Math.min(1, (run.elapsed - m.at) / 1.6) }));
  const panelOpts = {
    t, reducedMotion: settings().reducedMotion, livingOn: settings().livingOn,
    highContrast: settings().highContrast, foundDiffs, plainMarkers: settings().plainMarkers,
    hintGlowQ: run.hintStage >= 1 && run.hintTarget ? M.hintQuadrant(run.hintTarget) : null,
    hintRing: run.hintStage >= 2 ? run.hintTarget : null,
    missMarks,
  };
  const v = viewRect(run);
  [0, 1].forEach((p) => {
    const oc = offscreens[p].getContext('2d');
    oc.setTransform(2, 0, 0, 2, 0, 0);
    const objects = p === 0 ? run.level.left : (blinkOriginal ? run.level.left : run.level.right);
    drawPanel(oc, scene, objects, { ...panelOpts, finder: run.finderVisible && run.finder.panel === p ? run.finder : null });
    const r = PANEL_RECT[p];
    ctx.drawImage(offscreens[p], v.x * 2, v.y * 2, v.w * 2, v.h * 2, r.x, r.y, r.w, r.h);
    const label = p === 0 ? 'Original pane' : (blinkOriginal ? 'Original (blink)' : (run.mirror ? 'Shifted \u00B7 MIRROR TWIN' : 'Shifted pane'));
    const lw = run.mirror && p === 1 && !blinkOriginal ? 178 : 128;
    rr(r.x + 10, r.y + 10, lw, 26, 8);
    ctx.fillStyle = run.mirror && p === 1 && !blinkOriginal ? 'rgba(31,111,67,0.85)' : 'rgba(12,39,24,0.78)'; ctx.fill();
    text(label, r.x + 10 + lw / 2, r.y + 24, 13, '#f7f2e2', 'center', 'sans-serif', 'bold');
  });

  // Dusk Patrol darkness outside the lantern.
  if (run.mode === 'patrol') {
    const radius = M.patrolRadius(run.levelElapsed, M.PATROL_TIME);
    let lx = W / 2, ly = 330;
    if (S.pointer.panel >= 0) { lx = S.pointer.x; ly = S.pointer.y; }
    else if (run.finderVisible) {
      const r0 = PANEL_RECT[run.finder.panel];
      lx = r0.x + (run.finder.x / M.PANEL_W) * r0.w;
      ly = r0.y + (run.finder.y / M.PANEL_H) * r0.h;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(PANEL_RECT[0].x, PANEL_RECT[0].y, PANEL_RECT[0].w, PANEL_RECT[0].h);
    ctx.rect(PANEL_RECT[1].x, PANEL_RECT[1].y, PANEL_RECT[1].w, PANEL_RECT[1].h);
    ctx.clip();
    const g = ctx.createRadialGradient(lx, ly, radius * 0.45, lx, ly, radius);
    g.addColorStop(0, 'rgba(10,14,34,0)');
    g.addColorStop(0.75, 'rgba(10,14,34,0.34)');
    g.addColorStop(1, 'rgba(10,14,34,0.62)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 104, W, 460);
    ctx.beginPath(); ctx.arc(lx, ly, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(242,193,78,0.55)'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
    if (run.hintStage >= 1 && run.hintTarget) {
      const a = run.hintTarget.anchors[0];
      for (const r of PANEL_RECT) {
        const sx = r.x + ((a.x - v.x) / v.w) * r.w, sy = r.y + ((a.y - v.y) / v.h) * r.h;
        ctx.beginPath(); ctx.arc(sx, sy, run.hintStage >= 2 ? 30 : 52, 0, Math.PI * 2);
        ctx.strokeStyle = run.hintStage >= 2 ? '#e4572e' : 'rgba(242,193,78,0.95)'; ctx.lineWidth = 3.4; ctx.stroke();
      }
    }
    text(`Lantern ${radius}px`, W - 24, 80, 14, '#f2c14e', 'right', 'sans-serif', 'bold');
  }

  // The loupe follows the pointer over either panel.
  if (run.magnifier && S.pointer.panel >= 0) {
    const p = S.pointer.panel;
    const r = PANEL_RECT[p];
    const pos = screenToPanel(run, p, S.pointer.x, S.pointer.y);
    const src = M.loupeSourceRect(pos, r, v, M.journalState(save).tools.wideMagnifier);
    ctx.save();
    ctx.beginPath(); ctx.arc(S.pointer.x, S.pointer.y, src.lensR, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(offscreens[p], src.sx, src.sy, src.sw, src.sh, S.pointer.x - src.lensR, S.pointer.y - src.lensR, src.lensR * 2, src.lensR * 2);
    ctx.restore();
    ctx.beginPath(); ctx.arc(S.pointer.x, S.pointer.y, src.lensR, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(S.pointer.x, S.pointer.y, src.lensR + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(247,242,226,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  }

  drawInstruments(run);

  // Evidence Ledger: every find filed as a named slip sentence.
  const ly = 592;
  rr(18, ly, W - 36, 72, 12);
  ctx.fillStyle = 'rgba(247,242,226,0.07)'; ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,39,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  text('EVIDENCE LEDGER', 32, ly + 16, 13.5, '#e8b04b', 'left', 'sans-serif', 'bold');
  const entries = M.ledgerEntries(run.level, run.foundOrder);
  const leader = M.ledgerLeader(run.level, run.foundOrder);
  text(leader ? `points to ${leader.suspect.name} (${leader.count}/${leader.of})` : 'no evidence yet — find a slip', 32, ly + 37, 12.5, 'rgba(247,242,226,0.8)', 'left');
  text(fs ? `oil ${fs.label} — verdict at 0:00` : 'zen hunt', 32, ly + 57, 11.5, fs && fs.urgent ? '#e88' : 'rgba(247,242,226,0.55)', 'left');
  if (entries.length > 4) text(`+${entries.length - 4} earlier`, 196, ly + 16, 10.5, 'rgba(247,242,226,0.55)', 'left');
  const shown = entries.slice(-4);
  shown.forEach((e, i) => {
    const x = 252 + i * 252;
    rr(x, ly + 5, 242, 58, 9);
    ctx.fillStyle = 'rgba(12,39,24,0.88)'; ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 2; ctx.stroke();
    text(`${e.icon} #${e.n} ${M.DIFF_KIND_BY_ID[e.type].name}`, x + 12, ly + 16, 12, e.color, 'left', 'sans-serif', 'bold');
    wrapText(`\u201C${e.slip}\u201D`, x + 12, ly + 30, 218, 12.5, '#f7f2e2', 13, 'left', 'bold');
    text(`\u2192 ${e.suspectName}`, x + 12, ly + 54, 11, 'rgba(247,242,226,0.7)', 'left');
  });
  if (!entries.length) text('Each difference you spot is filed here as a named slip — \u201Ctulip turned pink\u201D, \u201Csunflower petals: 7\u21925\u201D — signed by its curator.', 252, ly + 37, 13.5, 'rgba(247,242,226,0.65)', 'left');

  // Bottom control bar.
  const by = 670;
  const pity = M.pityReady({ missesSinceFind: run.missesSinceFind, stuckSec: run.elapsed - run.lastFindAt });
  const hintLabel = run.hintStage === 1 ? 'Hint: ring it' : pity && run.mode !== 'zen' ? 'Pity hint (free)' : `Hint (${run.bank.charges})`;
  button(24, by, 168, 46, hintLabel, () => useHint(run), { size: 15 });
  button(200, by, 168, 46, M.blinkLabel(run.blinkState), () => M.toggleBlink(run.blinkState), { size: 15 });
  button(376, by, 168, 46, M.loupeLabel(run.magnifier), () => { run.magnifier = !run.magnifier; }, { size: 15 });
  button(552, by, 168, 46, run.mirror ? 'Mirror: on' : 'Mirror Twin', () => toggleMirror(run), { size: 15, primary: run.mirror });
  button(728, by, 168, 46, run.zoom.z > 1 ? `Zoom ${run.zoom.z.toFixed(1)}x — reset` : 'Zoom: scroll', () => { run.zoom = { z: 1, cx: M.PANEL_W / 2, cy: M.PANEL_H / 2 }; }, { size: 14 });
  button(904, by, 168, 46, 'Codex', () => go('codex'), { size: 15 });
  button(1080, by, 176, 46, 'Menu', () => { stopAmbience(); go('menu'); }, { size: 15 });

  // Itemised score + hint charges + compass, compact under the controls.
  const scoreLine = run.mode === 'zen'
    ? `Finds ${run.score.finds} \u00D7 100 = ${bd.findsPts} \u00B7 Streak +${bd.streakBonus} \u00B7 Combo +${bd.comboPts} \u00B7 Zen: misses and hints free`
    : `Finds ${run.score.finds}\u00D7100=${bd.findsPts} \u00B7 Streak +${bd.streakBonus} \u00B7 Combo +${bd.comboPts} \u00B7 Misses ${bd.missPts} \u00B7 Hints ${bd.hintPts}${bd.fusePts ? ` \u00B7 Fuse +${bd.fusePts}` : ''}${bd.patrolPts ? ` \u00B7 Patrol +${bd.patrolPts}` : ''} \u00B7 Total ${bd.total}`;
  text(scoreLine, 24, by + 62, 13.5, '#cfe8c9', 'left');
  text('Hint charges', 552, by + 62, 12.5, 'rgba(247,242,226,0.7)', 'left');
  for (let i = 0; i < run.bank.max; i++) {
    ctx.beginPath(); ctx.arc(646 + i * 24, by + 62, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < run.bank.charges ? '#f2c14e' : 'rgba(247,242,226,0.15)'; ctx.fill();
    ctx.strokeStyle = 'rgba(247,242,226,0.4)'; ctx.stroke();
  }
  text(pity ? 'Pity hint ready' : `Pity in ${Math.max(0, 6 - run.missesSinceFind)} misses`, 552, by + 84, 12, pity ? '#f2c14e' : 'rgba(247,242,226,0.55)', 'left');
  if (M.journalState(save).tools.compass) {
    const counts = [0, 0, 0, 0];
    M.remainingDiffs(run.level, run.found).forEach((d) => counts[M.hintQuadrant(d)]++);
    text(`Quadrants ${counts.join(' \u00B7 ')}`, 728, by + 62, 12.5, '#e8b04b', 'left', 'sans-serif', 'bold');
  }
  text('Click either pane \u00B7 T mirror \u00B7 R rewind \u00B7 B peeks', 904, by + 62, 12, 'rgba(247,242,226,0.6)', 'left');
  if (S.message && now() < S.messageUntil) text(S.message, 904, by + 86, 14, '#f7e08b', 'left', 'sans-serif', 'bold');
}

// ------------------------------------------------------------------ verdict

function drawVerdict() {
  drawBackground();
  drawHeader(false);
  const run = S.run;
  const chap = M.chapterFor(run.scene);
  const entries = M.ledgerEntries(run.level, run.foundOrder);
  const tallies = run.partial ? M.foundTallies(run.level, run.foundOrder) : M.suspectTallies(run.level);
  text(run.partial ? 'Partial Verdict — the oil ran out' : 'The Verdict', W / 2, 108, 32, '#f7f2e2', 'center', 'Georgia, serif', 'bold');
  text(`Ch.${chap.n} ${chap.title} \u00B7 ${chap.scene} \u00B7 ${M.TIERS[run.tier].name} tier`, W / 2, 140, 16, '#e8b04b', 'center', 'sans-serif', 'bold');
  wrapText(chap.story, W / 2, 170, 980, 15, 'rgba(247,242,226,0.85)', 22);
  text(run.partial
    ? `The lantern died with ${entries.length} of ${run.level.diffs.length} slips filed. Accuse on the evidence you hold: right +${M.PARTIAL_RIGHT_PTS} \u00B7 wrong ${M.PARTIAL_WRONG_PTS}`
    : `All ${run.level.diffs.length} slips found. The ledger below is the whole case — accuse the curator the evidence points to. Right: +${M.VERDICT_RIGHT_PTS} \u00B7 Wrong: ${M.VERDICT_WRONG_PTS}`,
    W / 2, 242, 15, run.partial ? '#e8a020' : '#cfe8c9', 'center', 'sans-serif', 'bold');

  // The evidence, filed: one named slip per find.
  entries.forEach((e, i) => {
    const x = 66 + (i % 5) * 236, y = 266 + Math.floor(i / 5) * 66;
    rr(x, y, 222, 58, 9);
    ctx.fillStyle = 'rgba(247,242,226,0.08)'; ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 2; ctx.stroke();
    text(`${e.icon} #${e.n} ${M.DIFF_KIND_BY_ID[e.type].name}`, x + 12, y + 14, 12, e.color, 'left', 'sans-serif', 'bold');
    wrapText(`\u201C${e.slip}\u201D`, x + 12, y + 27, 198, 12, '#f7f2e2', 12, 'left', 'bold');
    text(`\u2192 ${e.suspectName}`, x + 12, y + 53, 10.5, 'rgba(247,242,226,0.65)', 'left');
  });

  const sy = entries.length > 5 ? 416 : 350;
  text('Who swapped the specimens?', W / 2, sy, 19, '#f7f2e2', 'center', 'Georgia, serif', 'bold');
  M.SUSPECTS.forEach((s, i) => {
    const x = 66 + i * 236, y = sy + 22, w = 220, h = 210;
    const hover = S.pointer.x >= x && S.pointer.x <= x + w && S.pointer.y >= y && S.pointer.y <= y + h;
    rr(x, y, w, h, 14);
    ctx.fillStyle = hover ? 'rgba(247,242,226,0.2)' : 'rgba(247,242,226,0.09)'; ctx.fill();
    ctx.strokeStyle = s.color; ctx.lineWidth = hover ? 3.4 : 2.2; ctx.stroke();
    text(s.icon, x + w / 2, y + 30, 28, s.color, 'center');
    text(s.name, x + w / 2, y + 60, 19, '#f7f2e2', 'center', 'sans-serif', 'bold');
    text(s.role, x + w / 2, y + 81, 12.5, 'rgba(247,242,226,0.7)', 'center');
    text(`signs: ${M.suspectKinds(s.id).join(', ')}`, x + w / 2, y + 102, 11, s.color, 'center', 'sans-serif', 'bold');
    text(`evidence: ${tallies[s.id] || 0}`, x + w / 2, y + 124, 16, '#f2c14e', 'center', 'sans-serif', 'bold');
    wrapText(`\u201C${s.motto}\u201D`, x + w / 2, y + 152, w - 24, 11.5, 'rgba(247,242,226,0.65)', 15);
    text('Accuse', x + w / 2, y + h - 18, 13, hover ? '#f2c14e' : 'rgba(247,242,226,0.6)', 'center', 'sans-serif', 'bold');
    S.regions.push({ x, y, w, h, action: () => accuse(run, s.id) });
  });
  const journal = M.SCENES[run.scene].journal;
  text(`Journal — ${journal.latin}: ${journal.fact}`, W / 2, sy + 258, 12.5, 'rgba(247,242,226,0.6)', 'center');
  text(run.partial ? 'Count the filed slips: the partial verdict follows the evidence you actually hold. A tie accuses fairly.' : 'Count the ledger: the culprit is whoever the evidence points to most. A tie accuses fairly.', W / 2, sy + 280, 13, 'rgba(247,242,226,0.6)', 'center');
}

// ------------------------------------------------------------------ results

function drawResults() {
  drawBackground();
  drawHeader(false);
  const run = S.run;
  const r = run.result || { bd: M.breakdown(run.score) };
  text(r.timedOut ? 'The lantern is out' : 'Every slip spotted', W / 2, 116, 30, '#f7f2e2', 'center', 'Georgia, serif', 'bold');
  if (r.stars) {
    text('\u2605'.repeat(r.stars) + '\u2606'.repeat(3 - r.stars), W / 2, 160, 44, '#f2c14e', 'center');
    text(r.stars === 3 ? 'Flawless keeping: at most one miss, no hints' : r.stars === 2 ? 'Keen eyes' : 'The glasshouse thanks you', W / 2, 196, 15, 'rgba(247,242,226,0.8)', 'center');
  }
  if (r.verdict) {
    const v = r.verdict;
    const accused = M.SUSPECT_BY_ID[v.accusedId];
    const culpritNames = v.culprits.map((id) => M.SUSPECT_BY_ID[id].name).join(' & ');
    text(v.correct
      ? `\u2713 ${v.partial ? 'Partial verdict' : 'Verdict'} right: ${accused.name} swapped them. Case evidence filed.`
      : `\u2717 ${v.partial ? 'Partial verdict' : 'Verdict'} wrong: you accused ${accused.name}; the ledger pointed to ${culpritNames}.`,
      W / 2, 222, 16.5, v.correct ? '#7fb069' : '#e88', 'center', 'sans-serif', 'bold');
    if (v.partial) text(`Judged on ${v.slipsFiled} of ${v.slipsTotal} slips filed before the oil ran out.`, W / 2, 246, 13.5, 'rgba(247,242,226,0.65)', 'center');
  }
  const bd = r.bd;
  const rows = [
    ['Finds', `${run.score.finds} \u00D7 100`, bd.findsPts],
    ['Streak bonus (best x' + run.score.bestStreak + ')', '', bd.streakBonus],
    ...(bd.comboPts ? [['Combo bonus', `best combo x${Math.min(5, run.combo ? run.combo.best : 1)}${run.mirror ? ' \u00B7 mirror twin' : ''}`, bd.comboPts]] : []),
    ['Misses', `${run.score.misses} \u00D7 \u221225`, bd.missPts],
    ['Hints', `${run.score.hints} \u00D7 \u221240`, bd.hintPts],
    ...(bd.fusePts ? [['Fuse bonus', 'oil left in the lantern', bd.fusePts]] : []),
    ...(r.verdict ? [[r.verdict.partial ? 'Partial verdict' : 'Verdict', r.verdict.correct ? 'right call' : 'wrong call', bd.verdictPts]] : []),
    ...(bd.patrolPts ? [['Patrol bonus', 'lantern time paid', bd.patrolPts]] : []),
    ['Total', '', bd.total],
  ];
  rows.forEach(([label, calc, val], i) => {
    const y = 262 + i * 32;
    const last = i === rows.length - 1;
    text(label, W / 2 - 220, y, last ? 20 : 16, last ? '#f2c14e' : '#f7f2e2', 'left', 'sans-serif', last ? 'bold' : '');
    text(calc, W / 2 + 60, y, 14, 'rgba(247,242,226,0.6)', 'center');
    text(String(val), W / 2 + 220, y, last ? 20 : 16, last ? '#f2c14e' : '#f7f2e2', 'right', 'sans-serif', 'bold');
  });
  if (r.pairs !== undefined) text(`Pairs cleared: ${r.pairs}`, W / 2, 262 + rows.length * 32 + 8, 16, '#cfe8c9', 'center');
  if (r.share) {
    r.share.split('\n').forEach((l, i) => text(l, W / 2, 452 + i * 28, i < 2 ? 14.5 : 20, '#f7f2e2', 'center', i < 2 ? 'sans-serif' : 'monospace'));
    button(W / 2 - 120, 452 + r.share.split('\n').length * 28 + 8, 240, 48, S.copied ? 'Copied \u2713' : 'Copy share text', () => {
      try { navigator.clipboard.writeText(r.share); S.copied = true; } catch { say('Clipboard unavailable here'); }
    }, { size: 15 });
  }

  if (S.enteringInitials) {
    text('New Blitz leaderboard score! Enter 3 initials:', W / 2, 500, 17, '#f2c14e', 'center', 'sans-serif', 'bold');
    text(S.initials.padEnd(3, '_'), W / 2, 540, 34, '#f7f2e2', 'center', 'monospace', 'bold');
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').forEach((ch, i) => {
      const x = W / 2 - 270 + (i % 12) * 46, y = 572 + Math.floor(i / 12) * 46;
      button(x, y, 40, 40, ch, () => { if (S.initials.length < 3) S.initials += ch; }, { size: 16 });
    });
    button(W / 2 + 290, 572, 110, 40, 'Del', () => { S.initials = S.initials.slice(0, -1); }, { size: 15 });
    button(W / 2 + 290, 618, 110, 40, 'Save', () => {
      if (S.initials.length === 3) {
        save.blitzBoard = M.leaderboardInsert(save.blitzBoard, { name: S.initials, score: bd.total });
        persist();
        S.enteringInitials = false;
      }
    }, { primary: true, size: 15 });
    return;
  }
  if (run.mode === 'blitz' && save.blitzBoard.length) {
    text('Blitz leaderboard', W / 2, 500, 16, '#e8b04b', 'center', 'sans-serif', 'bold');
    save.blitzBoard.slice(0, 5).forEach((e, i) => text(`${i + 1}. ${e.name} — ${e.score}`, W / 2, 528 + i * 24, 14.5, 'rgba(247,242,226,0.85)', 'center'));
  }
  if (run.mode === 'fuse' && save.fuseBest) text(`Fuse Hunt best: ${save.fuseBest}`, W / 2, 500, 16, '#e8b04b', 'center', 'sans-serif', 'bold');
  const by = 660;
  if (run.mode === 'campaign' || run.mode === 'mastery') {
    const nextTier = run.tier + 1;
    if (nextTier < 6) button(W / 2 - 330, by, 210, 54, 'Next tier', () => startRun(run.mode, { scene: run.scene, tier: nextTier }), { primary: true, size: 16 });
    else if (run.scene + 1 < M.SCENES.length) button(W / 2 - 330, by, 210, 54, 'Next chapter', () => startRun(run.mode, { scene: run.scene + 1, tier: 0 }), { primary: true, size: 16 });
    button(W / 2 - 105, by, 210, 54, 'Replay', () => startRun(run.mode, { scene: run.scene, tier: run.tier }), { size: 16 });
    button(W / 2 + 120, by, 210, 54, 'Map & Journal', () => go('campaign'), { size: 16 });
  } else {
    button(W / 2 - 330, by, 210, 54, 'Play again', () => startRun(run.mode), { primary: true, size: 16 });
    button(W / 2 - 105, by, 210, 54, 'Gallery', () => go('gallery'), { size: 16 });
    button(W / 2 + 120, by, 210, 54, 'Menu', () => go('menu'), { size: 16 });
  }
}

// ------------------------------------------------------------------ onboarding

const ONBOARDING = [
  ['1. Two panes, one swapper', 'Someone on the curator staff is swapping specimens between the twin panes. Click or tap a difference on EITHER pane — a tulip turned pink, petals 7\u21925, a shadow slid sideways. The Codex catalogues all 20 rated slips, and every hunt has a Mirror Twin (T) for fresh eyes.'],
  ['2. File slips, beat the fuse', 'Each find files a named slip in the Evidence Ledger, signed by its curator. The lantern-oil fuse burns while you hunt: chain finds to climb the Combo Meter x1\u2013x5 (the chimes climb with you), bank a Fuse Rewind at x4 for +15s of oil, and watch the Par Bar grade your pace. Hints glow, ring, and read a compass wind — never at the last difference.'],
  ['3. Stars grow the glasshouse', 'Finish hunts to earn stars across 2,304 ways to play — 1,152 seeded hunts plus their mirror twins in 16 glasshouses, every hunt numbered in the Keeper\u2019s Almanac. Stars press specimens into your Journal, restore the glasshouse pane by pane, and unlock permanent tools. 3 stars = at most one miss, no hints.'],
];
function drawOnboarding() {
  ctx.fillStyle = 'rgba(8,26,16,0.82)'; ctx.fillRect(0, 0, W, H);
  const [title, body] = ONBOARDING[S.onboardingStep];
  rr(W / 2 - 360, 210, 720, 330, 16);
  ctx.fillStyle = '#f7f2e2'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3; ctx.stroke();
  text(title, W / 2, 268, 26, '#22301f', 'center', 'Georgia, serif', 'bold');
  wrapText(body, W / 2, 316, 620, 17, '#3a4a3a', 26);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(W / 2 - 30 + i * 30, 452, 6, 0, Math.PI * 2);
    ctx.fillStyle = i === S.onboardingStep ? '#c9a227' : 'rgba(34,48,31,0.25)'; ctx.fill();
  }
  const dark = (x, y, w, h, label, action) => {
    rr(x, y, w, h, 10); ctx.fillStyle = '#1f6f43'; ctx.fill();
    text(label, x + w / 2, y + h / 2, 16, '#f7f2e2', 'center', 'sans-serif', 'bold');
    S.regions.push({ x, y, w, h, action });
  };
  if (S.onboardingStep > 0) dark(W / 2 - 330, 478, 140, 46, 'Back', () => S.onboardingStep--);
  dark(W / 2 - 70, 478, 140, 46, S.onboardingStep === 2 ? 'Start keeping' : 'Next', () => {
    S.onboardingStep++;
    if (S.onboardingStep > 2) { S.onboardingStep = -1; settings().onboarded = true; persist(); }
  });
  dark(W / 2 + 190, 478, 140, 46, 'Skip', () => { S.onboardingStep = -1; settings().onboarded = true; persist(); });
}

// ------------------------------------------------------------------ input

function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) };
}
canvas.addEventListener('pointermove', (e) => {
  const p = toCanvas(e);
  S.pointer.x = p.x; S.pointer.y = p.y;
  S.pointer.panel = S.screen === 'play' ? panelAt(p.x, p.y) : -1;
  if (S.pointer.down && S.screen === 'play' && S.run) {
    const dx = p.x - S.pointer.downX, dy = p.y - S.pointer.downY;
    if (Math.hypot(dx, dy) > 7) S.pointer.dragged = true;
    if (S.pointer.dragged && S.run.zoom.z > 1 && S.pointer.panel >= 0) {
      const r = PANEL_RECT[S.pointer.panel];
      const v = viewRect(S.run);
      S.run.zoom.cx -= (dx / r.w) * v.w * 0.06;
      S.run.zoom.cy -= (dy / r.h) * v.h * 0.06;
      S.pointer.downX = p.x; S.pointer.downY = p.y;
    }
  }
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toCanvas(e);
  S.pointer.down = true; S.pointer.downX = p.x; S.pointer.downY = p.y; S.pointer.dragged = false;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', (e) => {
  const p = toCanvas(e);
  S.pointer.down = false;
  if (S.pointer.dragged) return;
  for (let i = S.regions.length - 1; i >= 0; i--) {
    const r = S.regions[i];
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { r.action(); return; }
  }
  if (S.screen === 'play' && S.run && S.onboardingStep < 0) {
    const panel = panelAt(p.x, p.y);
    if (panel >= 0) {
      const pos = screenToPanel(S.run, panel, p.x, p.y);
      tryMark(S.run, panel, pos.x, pos.y);
    }
  }
});
canvas.addEventListener('wheel', (e) => {
  if (S.screen !== 'play' || !S.run) return;
  const p = toCanvas(e);
  const panel = panelAt(p.x, p.y);
  if (panel < 0) return;
  e.preventDefault();
  const run = S.run;
  const before = screenToPanel(run, panel, p.x, p.y);
  run.zoom.z = Math.max(1, Math.min(2.6, run.zoom.z * (e.deltaY < 0 ? 1.18 : 0.85)));
  const r = PANEL_RECT[panel];
  const v = viewRect(run);
  run.zoom.cx = before.x - ((p.x - r.x) / r.w - 0.5) * v.w;
  run.zoom.cy = before.y - ((p.y - r.y) / r.h - 0.5) * v.h;
}, { passive: false });

window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (S.enteringInitials) {
    if (/^[a-z0-9]$/i.test(e.key) && S.initials.length < 3) S.initials += e.key.toUpperCase();
    if (e.key === 'Backspace') S.initials = S.initials.slice(0, -1);
    if (e.key === 'Enter' && S.initials.length === 3) {
      save.blitzBoard = M.leaderboardInsert(save.blitzBoard, { name: S.initials, score: M.breakdown(S.run.score).total });
      persist(); S.enteringInitials = false;
    }
    return;
  }
  if (S.screen !== 'play' || !S.run) return;
  const run = S.run;
  const fast = e.shiftKey;
  switch (e.key) {
    case 'ArrowLeft': run.finderVisible = true; M.moveFinder(run.finder, -1, 0, fast); e.preventDefault(); break;
    case 'ArrowRight': run.finderVisible = true; M.moveFinder(run.finder, 1, 0, fast); e.preventDefault(); break;
    case 'ArrowUp': run.finderVisible = true; M.moveFinder(run.finder, 0, -1, fast); e.preventDefault(); break;
    case 'ArrowDown': run.finderVisible = true; M.moveFinder(run.finder, 0, 1, fast); e.preventDefault(); break;
    case 'Tab': run.finderVisible = true; run.finder.panel = run.finder.panel ? 0 : 1; e.preventDefault(); break;
    case 'Enter': case ' ': {
      if (run.finderVisible) {
        const hit = M.finderMark(run.level, run.finder, run.found);
        if (hit) doFind(run, hit); else doMiss(run, run.finder.x, run.finder.y);
      }
      e.preventDefault(); break;
    }
    case 'h': case 'H': useHint(run); break;
    case 'r': case 'R': useRewindAction(run); break;
    case 't': case 'T': toggleMirror(run); break;
    case 'm': case 'M': run.magnifier = !run.magnifier; break;
    case 'b': case 'B': run.blinkState.holdOriginal = true; break;
    case 'Escape': stopAmbience(); go('menu'); break;
  }
});
window.addEventListener('keyup', (e) => {
  if ((e.key === 'b' || e.key === 'B') && S.run) S.run.blinkState.holdOriginal = false;
});

// ------------------------------------------------------------------ shot staging

function stagedSave() {
  const s = M.defaultSave();
  [0, 1, 2, 3, 4, 5].forEach((sc) => { for (let t = 0; t < 6; t++) s.stars[`${sc}-${t}`] = t < 5 ? 3 : 2; });
  for (let t = 0; t < 6; t++) s.stars[`6-${t}`] = 3;
  s.stars['7-0'] = 3; s.stars['7-1'] = 2;
  s.stars['10-0'] = 3; s.stars['10-1'] = 3; s.stars['10-2'] = 2;
  [0, 1, 2, 3, 4, 5, 6].forEach((sc) => { for (let t = 0; t < 6; t++) s.mystery[`${sc}-${t}`] = { accused: M.SUSPECTS[(sc + t) % 5].id, correct: (sc + t) % 4 !== 0 }; });
  s.mystery['7-0'] = { accused: 'vera', correct: true };
  s.mystery['7-1'] = { accused: 'otto', correct: false };
  s.mystery['10-0'] = { accused: 'tomas', correct: true };
  s.mystery['10-1'] = { accused: 'tomas', correct: true };
  s.mystery['10-2'] = { accused: 'mira', correct: true };
  // Twilight Wing progress, so the gallery's fourth row reads as played.
  s.stars['12-0'] = 3; s.stars['12-1'] = 3; s.stars['12-2'] = 2;
  s.stars['13-0'] = 3; s.stars['13-1'] = 2;
  s.stars['14-0'] = 2;
  s.mystery['12-0'] = { accused: 'ines', correct: true };
  s.mystery['12-1'] = { accused: 'mira', correct: true };
  s.mystery['13-0'] = { accused: 'vera', correct: true };
  // Keeper's Instruments records, so the Gallery panel reads as played.
  s.bestCombo = 5;
  s.rewindsUsed = 3;
  s.mirrorClears = 12;
  s.settings.onboarded = true;
  return s;
}

/** Stage one find through the real combo/rewind path (screenshot staging). */
function stageFind(run, d) {
  run.found.add(d.id);
  run.foundOrder.push(d.id);
  M.applyFind(run.score);
  const cr = M.applyComboFind(run.combo);
  M.applyComboBonus(run.score, cr.bonus);
  M.earnRewind(run.rewind, cr.chain);
}

function stageShot() {
  if (SHOT === 'cover') {
    // Master Keeper tier in the Dusk Observatory (Hunt #1,141 of 1,152),
    // mid-hunt on its Mirror Twin: five slips filed as named sentences,
    // five still hiding, the lantern fuse at 0:32, COMBO x4 with the
    // rewind token banked, chimes lit to the rewind rung, par grade A,
    // and a hint spent so the compass reads a wind in the frame.
    save = stagedSave();
    S.run = newRun('campaign', { scene: 15, tier: 5, runSeed: 'shot-cover', mirror: true });
    S.screen = 'play';
    const diffs = S.run.level.diffs;
    stageFind(S.run, diffs[0]);
    M.applyMiss(S.run.score); M.applyComboMiss(S.run.combo); S.run.events.push('M');
    diffs.slice(1, 5).forEach((d) => stageFind(S.run, d));
    S.run.elapsed = 43;
    S.run.levelElapsed = 43;
    S.run.lastFindAt = 43;
    S.run.fuse.left = 32;
    S.run.hintTarget = M.pickHint(S.run.level, S.run.found);
    S.run.hintStage = 1;
  } else if (SHOT === 'gallery') {
    save = stagedSave();
    S.screen = 'gallery';
  } else if (SHOT === 'codex') {
    save = stagedSave();
    S.screen = 'codex';
  } else if (SHOT === 'verdict') {
    save = stagedSave();
    S.run = newRun('campaign', { scene: 10, tier: 4, runSeed: 'shot-verdict' });
    S.run.level.diffs.forEach((d) => { S.run.found.add(d.id); S.run.foundOrder.push(d.id); M.applyFind(S.run.score); });
    S.run.elapsed = 71;
    S.screen = 'verdict';
  } else if (SHOT === 'journal') {
    save = stagedSave();
    S.screen = 'campaign'; S.mapMode = 'campaign';
    S.journalDetail = M.journalState(save).entries[10];
  }
  S.onboardingStep = -1;
}

// ------------------------------------------------------------------ main loop

function tick() {
  const t = now();
  S.regions = [];
  if (S.screen === 'play' && S.run) {
    const run = S.run;
    const realNow = performance.now();
    const dt = SHOT ? 0 : Math.min(0.1, (realNow - run.lastTick) / 1000);
    run.lastTick = realNow;
    if (!run.finished && S.onboardingStep < 0) {
      run.elapsed += dt;
      run.levelElapsed += dt;
      M.updateHintBank(run.bank, run.elapsed);
      if (run.fuse) {
        M.tickFuse(run.fuse, dt);
        if (run.fuse.expired) fuseExpired(run);
      }
    }
    if (S.screen === 'play') drawPlay(t);
    else if (S.screen === 'verdict') drawVerdict();
    else if (S.screen === 'results') drawResults();
  } else if (S.screen === 'campaign') drawCampaign();
  else if (S.screen === 'gallery') drawGalleryScreen(uiKit());
  else if (S.screen === 'codex') drawCodexScreen(uiKit());
  else if (S.screen === 'daily') drawDaily();
  else if (S.screen === 'verdict') drawVerdict();
  else if (S.screen === 'results') drawResults();
  else drawMenu();
  if (S.onboardingStep >= 0) drawOnboarding();
  requestAnimationFrame(tick);
}

if (SHOT) stageShot();
requestAnimationFrame(tick);
