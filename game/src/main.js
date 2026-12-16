// Lumen Botanica — The Glasshouse Twins: UI, input, audio, screens.
// All rules live in model.js; this file only presents them and stages the
// deterministic ?shot= renders used for the entry screenshots.
// v2 presents The Swapped Specimens: an Evidence Ledger strip under the
// panes (every find files a tagged clue), a Verdict screen after each
// campaign level (accuse one of five curators), chapter stories on the
// campaign map, and Dusk Patrol — night pairs under a shrinking lantern.

import * as M from './model.js';
import { drawPanel } from './render.js';

const W = 1280, H = 800;
const PANEL_RECT = [
  { x: 18, y: 108, w: 596, h: 447 },
  { x: 666, y: 108, w: 596, h: 447 },
];
const TITLE_LINE = '12 scenes \u00B7 72 levels \u00B7 11 diff types \u00B7 7 modes \u00B7 Mystery verdict \u00B7 Evidence ledger';
const SAVE_KEY = 'lumen-botanica-save-v3';
const SAVE_KEY_V2 = 'lumen-botanica-save-v2';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// ------------------------------------------------------------------ save

function loadSave() {
  try {
    // v3 first; a v2 save migrates through sanitizeSave with every star,
    // streak and setting intact (the case file simply starts empty).
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(SAVE_KEY_V2);
    return M.sanitizeSave(raw ? JSON.parse(raw) : null);
  } catch { return M.defaultSave(); }
}
let save = loadSave();
function persist() {
  if (SHOT) return; // screenshot staging never writes the player's save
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
function chimeFind(streak, root) {
  tone(root * SCALE[Math.min(streak, SCALE.length - 1)], 0.5, 'sine', 0.14);
  tone(root * SCALE[Math.min(streak, SCALE.length - 1)] * 2, 0.3, 'triangle', 0.05);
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
    score: M.createScore(),
    events: [],
    hintStage: 0,
    hintTarget: null,
    bank: M.createHintBank(M.maxHintCharges(save)),
    missesSinceFind: 0,
    lastFindAt: 0,
    elapsed: 0,
    timeLeft: null,
    missMarks: [],
    blink: false,
    blinkShowOriginal: false,
    holdOriginal: false,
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
    case 'blitz': run.level = M.blitzLevel(run.runSeed, n); if (n === 0) run.timeLeft = M.BLITZ_TIME; break;
    case 'endless': run.level = M.endlessLevel(run.runSeed, n); run.timeLeft = M.endlessSpec(n).time; break;
    case 'patrol': run.level = M.patrolLevel(run.runSeed, n); run.timeLeft = M.patrolSpec(n).time; break;
  }
  run.scene = run.level.sceneIdx;
  run.found = new Set();
  run.foundOrder = [];
  run.levelElapsed = 0;
  run.verdict = null;
  run.hintStage = 0; run.hintTarget = null;
  run.missesSinceFind = 0;
  run.lastFindAt = run.elapsed;
  run.missMarks = [];
  run.zoom = { z: 1, cx: M.PANEL_W / 2, cy: M.PANEL_H / 2 };
  startAmbience(M.SCENES[run.scene].root);
}

function startRun(mode, opts = {}) {
  ensureAudio();
  S.run = newRun(mode, opts);
  S.screen = 'play';
  S.enteringInitials = false;
  if (!settings().onboarded && !SHOT) S.onboardingStep = 0;
  announce(`${M.SCENES[S.run.scene].name}: find ${S.run.level.diffs.length} differences.`);
}

// ------------------------------------------------------------------ gameplay actions

function remaining(run) { return run.level.diffs.length - run.found.size; }

function doFind(run, diffId) {
  run.found.add(diffId);
  run.foundOrder.push(diffId);
  M.applyFind(run.score);
  run.events.push('F');
  run.missesSinceFind = 0;
  run.lastFindAt = run.elapsed;
  run.hintStage = 0; run.hintTarget = null;
  chimeFind(run.score.streak, M.SCENES[run.scene].root);
  const entry = M.ledgerEntries(run.level, run.foundOrder).at(-1);
  say(`Evidence ${entry.n}: ${entry.label} — ${entry.suspectName}\u2019s hand`, 1600);
  if (remaining(run) === 0) completeLevel(run);
}

function doMiss(run, x, y) {
  M.applyMiss(run.score);
  run.events.push('M');
  run.missesSinceFind++;
  run.missMarks.push({ x, y, at: run.elapsed });
  if (run.mode === 'blitz') run.timeLeft = Math.max(0, run.timeLeft - M.BLITZ_MISS_PENALTY);
  thudMiss();
  say(run.mode === 'blitz' ? `Not there — ${M.BLITZ_MISS_PENALTY}s off the clock` : 'Not there', 1200);
}

function tryMark(run, panel, x, y) {
  const hit = M.hitTest(run.level, x, y, run.found);
  if (hit) doFind(run, hit);
  else doMiss(run, x, y);
}

function useHint(run) {
  if (run.mode === 'zen') {
    // Zen: hints are free and unlimited, but the last diff is still yours.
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
  say(pity ? 'Pity hint (free): look in the glowing quarter' : 'Hint: look in the glowing quarter');
}

function completeLevel(run) {
  fanfare(M.SCENES[run.scene].root);
  if (run.mode === 'campaign') {
    // The case first: stars are banked, then the keeper accuses. The
    // verdict points join the breakdown on the results screen.
    const key = `${run.scene}-${run.tier}`;
    const stars = M.starsFor(run.score);
    save.stars[key] = Math.max(save.stars[key] || 0, stars);
    M.recordResult(save, run.scene, run.score, key);
    persist();
    run.pendingStars = stars;
    S.screen = 'verdict';
    announce('All differences found. Deliver your verdict: who swapped the specimens?');
    return;
  }
  const bd = M.breakdown(run.score);
  if (run.mode === 'mastery') {
    const key = `${run.scene}-${run.tier}`;
    const stars = M.starsFor(run.score);
    save.stars[key] = Math.max(save.stars[key] || 0, stars);
    M.recordResult(save, run.scene, run.score, key);
    persist();
    run.result = { stars, bd };
    S.screen = 'results';
  } else if (run.mode === 'patrol') {
    const bonus = M.patrolBonusFor({ timeLeft: run.timeLeft ?? 0, finds: run.level.diffs.length });
    M.applyPatrolBonus(run.score, bonus);
    run.levelIndex++;
    say(`Pair cleared — patrol bonus +${bonus}. Fresh night twins`, 1800);
    loadLevel(run);
  } else if (run.mode === 'daily') {
    const today = M.dateStrUTC(new Date());
    save.dailyDone[today] = true;
    save.dailyEvents[today] = run.events.slice();
    M.recordResult(save, run.scene, run.score, null);
    persist();
    run.result = { bd, share: M.shareText({ date: today, events: run.events, finds: run.score.finds, total: run.level.diffs.length, misses: run.score.misses, hints: run.score.hints }) };
    S.screen = 'results';
  } else if (run.mode === 'blitz' || run.mode === 'endless') {
    run.levelIndex++;
    say(`Pair ${run.levelIndex} cleared — fresh twins`, 1600);
    loadLevel(run);
  } else { // zen
    M.recordResult(save, run.scene, run.score, null);
    persist();
    run.result = { bd };
    S.screen = 'results';
  }
  announce('Level complete.');
}

function accuse(run, suspectId) {
  const verdict = M.verdictFor(run.level, suspectId);
  run.verdict = verdict;
  M.applyVerdict(run.score, verdict.correct);
  M.recordVerdict(save, run.scene, run.tier, verdict);
  persist();
  if (verdict.correct) fanfare(M.SCENES[run.scene].root); else thudMiss();
  run.result = { stars: run.pendingStars, bd: M.breakdown(run.score), verdict };
  S.screen = 'results';
  announce(verdict.correct ? 'Verdict correct. Case evidence filed.' : 'Verdict wrong. The ledger pointed elsewhere.');
}

function timeOut(run) {
  run.finished = true;
  stopAmbience();
  const bd = M.breakdown(run.score);
  if (run.mode === 'patrol') {
    save.patrolBest = Math.max(save.patrolBest || 0, bd.total);
    persist();
  }
  run.result = { bd, timedOut: true, pairs: run.levelIndex };
  if (run.mode === 'blitz') {
    const qualifies = save.blitzBoard.length < 10 || bd.total > save.blitzBoard[save.blitzBoard.length - 1].score;
    if (qualifies && bd.total > 0) { S.enteringInitials = true; S.initials = ''; }
  }
  S.screen = 'results';
  announce('Time up.');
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
  // Faint glasshouse arches across the page backdrop.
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
  text(TITLE_LINE, W - 24, 34, big ? 17.5 : 14.5, '#cfe8c9', 'right', 'sans-serif', 'bold');
  const js = M.journalState(save);
  text(`\u2605 ${js.total} stars \u00B7 glasshouse ${js.restorationStage}/6 restored`, W - 24, big ? 62 : 56, 13.5, 'rgba(247,242,226,0.75)', 'right');
}

// ------------------------------------------------------------------ screens

function drawMenu() {
  drawBackground();
  drawHeader(true);
  text('Someone is swapping specimens between the twin panes. Spot every shift, file the evidence, and accuse the curator whose hand it bears.', W / 2, 108, 16.5, 'rgba(247,242,226,0.85)', 'center');
  const modes = [
    ['Campaign: The Case', '72 levels \u00B7 verdicts', () => { S.screen = 'campaign'; S.mapMode = 'campaign'; }],
    ['Timed Blitz', '120s \u00B7 leaderboard', () => startRun('blitz')],
    ['Dusk Patrol', 'night pairs \u00B7 lantern', () => startRun('patrol')],
    ['Zen', 'no timer \u00B7 no penalties', () => startRun('zen', { scene: Math.floor(Math.random() * M.SCENES.length), tier: 2 })],
    ['Daily', 'same pair for everyone', () => { S.screen = 'daily'; }],
    ['Endless', 'fresh pairs, rising heat', () => startRun('endless')],
    ['Mastery', 'same scenes, new shifts', () => { S.screen = 'campaign'; S.mapMode = 'mastery'; }],
  ];
  modes.forEach(([label, sub, action], i) => {
    const x = 140 + (i % 3) * 340, y = 140 + Math.floor(i / 3) * 104;
    button(x, y, 300, 88, label, action, { primary: i === 0, sub, size: 22 });
  });
  button(140, 470, 300, 56, 'Campaign Map & Journal', () => { S.screen = 'campaign'; S.mapMode = 'campaign'; }, { size: 17 });
  button(480, 470, 300, 56, 'Daily & Streak', () => { S.screen = 'daily'; }, { size: 17 });
  button(820, 470, 300, 56, 'How to Play', () => { S.onboardingStep = 0; }, { size: 17 });

  // Settings row.
  text('Keeper settings', 140, 562, 17, '#e8b04b', 'left', 'sans-serif', 'bold');
  const toggles = [
    ['Sound', !settings().muted, () => { settings().muted = !settings().muted; if (settings().muted) stopAmbience(); persist(); }],
    ['Living specimens', settings().livingOn, () => { settings().livingOn = !settings().livingOn; persist(); }],
    ['Reduced motion', settings().reducedMotion, () => { settings().reducedMotion = !settings().reducedMotion; persist(); }],
    ['High contrast', settings().highContrast, () => { settings().highContrast = !settings().highContrast; persist(); }],
    ['Plain gold rings', settings().plainMarkers, () => { settings().plainMarkers = !settings().plainMarkers; persist(); }],
  ];
  toggles.forEach(([label, on, action], i) => {
    const x = 140 + i * 208;
    button(x, 584, 192, 52, `${on ? '\u2713' : '\u2014'} ${label}`, action, { size: 14.5 });
  });
  const js = M.journalState(save);
  const ms = M.mysteryState(save);
  text(`The Swapped Specimens: ${ms.closed}/${ms.total} verdicts right \u00B7 Journal ${js.entries.filter((e) => e.unlocked).length}/12 \u00B7 Tools: ${js.tools.hintSlot ? '+1 hint slot' : 'hint slot locked'} \u00B7 ${js.tools.wideMagnifier ? 'wide magnifier' : 'magnifier locked'} \u00B7 ${js.tools.compass ? 'quadrant compass' : 'compass locked'}`, W / 2, 676, 15, 'rgba(247,242,226,0.8)', 'center');
  text('Fair by construction: exact diff counts, no overlaps, royal hit radius, hints never point at the last one, every verdict deducible from the ledger.', W / 2, 706, 14, 'rgba(247,242,226,0.55)', 'center');
  if (S.message && now() < S.messageUntil) text(S.message, W / 2, 742, 17, '#f7e08b', 'center', 'sans-serif', 'bold');
}

function drawGlasshouse(x, y, w, h, stage) {
  // The meta reward: stars restore the glasshouse in six visible stages.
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
  // Panes: cracked early, clear as restoration grows.
  ctx.fillStyle = stage >= 2 ? 'rgba(207,232,201,0.28)' : 'rgba(160,170,160,0.22)';
  ctx.beginPath(); ctx.arc(cx, base, w * 0.32, Math.PI, 0); ctx.closePath(); ctx.fill();
  if (stage < 2) {
    ctx.strokeStyle = 'rgba(247,242,226,0.75)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(cx - 30, base - h * 0.3); ctx.lineTo(cx - 8, base - h * 0.42); ctx.lineTo(cx + 6, base - h * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 24, base - h * 0.44); ctx.lineTo(cx + 38, base - h * 0.3); ctx.stroke();
  }
  // Seed shelf (stage 3+), dawn lamp (stage 4+), blooming arch (stage 5+), twin sun (6).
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
  text(mastery ? 'Mastery — same scenes, fresh shifts' : 'The Swapped Specimens — 12 chapters \u00D7 6 tiers', 24, 96, 20, '#f7f2e2', 'left', 'sans-serif', 'bold');
  button(W - 180, 78, 156, 44, 'Menu', () => { S.screen = 'menu'; }, { size: 16 });

  // Map: one column per chapter, tiers bottom-up like a growing plant.
  const gx = 24, gy = 128, cw = 88, ch = 52;
  const ms = M.mysteryState(save);
  M.SCENES.forEach((scene, s) => {
    const chap = ms.chapters[s];
    text(`Ch.${s + 1} ${scene.name.split(' ')[0]}`, gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 16, 11.5, 'rgba(247,242,226,0.85)', 'center', 'sans-serif', 'bold');
    text(scene.name.split(' ').slice(1).join(' ') || '', gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 31, 11, 'rgba(247,242,226,0.7)', 'center');
    text(chap.solved ? '\u2713 case closed' : `${chap.right}/6 verdicts`, gx + s * (cw + 6) + cw / 2, gy + 6 * ch + 46, 10.5, chap.solved ? '#7fb069' : '#e8b04b', 'center');
    for (let t = 0; t < 6; t++) {
      const x = gx + s * (cw + 6), y = gy + (5 - t) * ch;
      const stars = save.stars[`${s}-${t}`] || 0;
      const locked = t > 0 && !(save.stars[`${s}-${t - 1}`] > 0);
      rr(x, y, cw, ch - 6, 8);
      ctx.fillStyle = locked ? 'rgba(247,242,226,0.05)' : stars ? 'rgba(201,162,39,0.3)' : 'rgba(247,242,226,0.13)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(247,242,226,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      const filed = save.mystery[`${s}-${t}`];
      text(locked ? '\u{1F512}' : `T${t + 1} \u00B7 ${M.TIERS[t].diffs}${filed ? (filed.correct ? ' \u2713' : ' \u2717') : ''}`, x + cw / 2, y + 16, 12.5, locked ? 'rgba(247,242,226,0.4)' : filed ? (filed.correct ? '#7fb069' : '#e88') : '#f7f2e2', 'center', 'sans-serif', 'bold');
      text(stars ? '\u2605'.repeat(stars) + '\u2606'.repeat(3 - stars) : locked ? '' : 'play', x + cw / 2, y + 34, 13, '#f2c14e', 'center');
      if (!locked) S.regions.push({ x, y, w: cw, h: ch - 6, action: () => startRun(mastery ? 'mastery' : 'campaign', { scene: s, tier: t }) });
    }
  });

  // Meta strip: glasshouse restoration, tools, journal cards.
  const js = M.journalState(save);
  drawGlasshouse(24, 528, 330, 234, js.restorationStage);
  text('Permanent tools', 386, 546, 16, '#e8b04b', 'left', 'sans-serif', 'bold');
  const tools = [
    ['+1 hint slot', js.tools.hintSlot, '30 stars'],
    ['Wide magnifier', js.tools.wideMagnifier, '60 stars'],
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
  text(`\u2605 ${js.total} / 216 stars \u00B7 verdicts ${ms.closed}/${ms.total} right`, 386, 714, 15, '#cfe8c9', 'left', 'sans-serif', 'bold');
  text('3\u2605 = at most 1 miss, no hints \u00B7 verdict +300 / \u2212100', 386, 738, 12.5, 'rgba(247,242,226,0.6)', 'left');

  text('Specimen Journal — 6 stars in a scene unlocks its entry', 680, 546, 16, '#e8b04b', 'left', 'sans-serif', 'bold');
  js.entries.forEach((e, i) => {
    const x = 680 + (i % 6) * 97, y = 562 + Math.floor(i / 6) * 88;
    rr(x, y, 89, 78, 8);
    ctx.fillStyle = e.unlocked ? 'rgba(247,242,226,0.14)' : 'rgba(247,242,226,0.05)'; ctx.fill();
    ctx.strokeStyle = e.unlocked ? '#c9a227' : 'rgba(247,242,226,0.25)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(e.unlocked ? '\u{1F33F}' : '\u{1F512}', x + 44, y + 22, 18, '#f7f2e2', 'center');
    text(e.name.split(' ')[0], x + 44, y + 46, 11, '#f7f2e2', 'center', 'sans-serif', 'bold');
    text(e.unlocked ? e.latin.split(' ')[0] : `${e.stars}/6 \u2605`, x + 44, y + 62, 10.5, 'rgba(247,242,226,0.65)', 'center');
    S.regions.push({ x, y, w: 89, h: 78, action: () => { S.journalDetail = e; } });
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

function drawDaily() {
  drawBackground();
  drawHeader(false);
  const today = M.dateStrUTC(new Date());
  const done = Object.keys(save.dailyDone);
  const streak = M.streakInfo(done, today);
  const lvl = M.dailyLevel(today);
  text(`Daily — ${today} (UTC)`, 24, 96, 22, '#f7f2e2', 'left', 'sans-serif', 'bold');
  text(`Today's twins: ${M.SCENES[lvl.sceneIdx].name} \u00B7 ${lvl.diffs.length} differences \u00B7 the same pair for every keeper`, 24, 126, 15.5, 'rgba(247,242,226,0.8)', 'left');
  button(W - 180, 78, 156, 44, 'Menu', () => { S.screen = 'menu'; }, { size: 16 });
  if (save.dailyDone[today]) {
    text('\u2713 Today\u2019s pair is solved', 24, 168, 18, '#7fb069', 'left', 'sans-serif', 'bold');
    button(24, 192, 260, 56, 'Play again (practice)', () => startRun('daily'), { size: 16 });
  } else {
    button(24, 156, 260, 60, 'Play today\u2019s pair', () => startRun('daily'), { primary: true, size: 18 });
  }

  // Streak calendar for the current month.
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

  // Share grid for today's result.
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
  // Accuracy by scene (the album's numbers).
  text('Accuracy by scene', 920, 300, 17, '#e8b04b', 'left', 'sans-serif', 'bold');
  M.SCENES.forEach((scene, i) => {
    const acc = M.accuracyOf(save, i);
    const y = 326 + i * 26;
    text(scene.name, 920, y, 12.5, 'rgba(247,242,226,0.85)', 'left');
    rr(1086, y - 6, 104, 11, 6);
    ctx.fillStyle = 'rgba(247,242,226,0.1)'; ctx.fill();
    if (acc !== null) { rr(1086, y - 6, 104 * acc, 11, 6); ctx.fillStyle = '#7fb069'; ctx.fill(); }
    text(acc === null ? '—' : `${Math.round(acc * 100)}%`, 1252, y, 12, '#cfe8c9', 'right');
  });

  // Keeper's ledger strip: the meta numbers behind the streak.
  const js = M.journalState(save);
  const msDaily = M.mysteryState(save);
  const cards = [
    [`\u2605 ${js.total}`, 'stars earned'],
    [`${js.entries.filter((e) => e.unlocked).length}/12`, 'journal entries'],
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

function drawPlay(t) {
  const run = S.run;
  drawBackground();
  const scene = M.SCENES[run.scene];
  const bd = M.breakdown(run.score);
  const left = remaining(run);

  // Header: title, scene, big remaining counter, score.
  text('Lumen Botanica', 24, 30, 27, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text(TITLE_LINE, 24, 58, 12, '#cfe8c9', 'left', 'sans-serif', 'bold');
  const chap = M.chapterFor(run.scene);
  text(run.mode === 'campaign'
    ? `Ch.${chap.n} ${chap.title} \u00B7 ${scene.name} \u00B7 ${M.TIERS[run.tier].name} tier`
    : `${scene.name} \u00B7 ${run.mode === 'mastery' ? `${M.TIERS[run.tier].name} tier` : run.mode === 'patrol' ? `Dusk Patrol pair ${run.levelIndex + 1}` : run.mode}`, 24, 86, 15, '#e8b04b', 'left');
  // Big counter, readable at thumbnail size.
  rr(W / 2 - 40, 14, 240, 86, 14);
  ctx.fillStyle = 'rgba(201,162,39,0.22)'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.2; ctx.stroke();
  text(`${left} left`, W / 2 + 80, 46, 40, '#f7f2e2', 'center', 'sans-serif', 'bold');
  text(`${run.found.size} of ${run.level.diffs.length} found`, W / 2 + 80, 80, 15, '#cfe8c9', 'center');
  text(`Score ${run.mode === 'zen' ? bd.findsPts + bd.streakBonus : bd.total}`, W - 24, 34, 22, '#f7f2e2', 'right', 'sans-serif', 'bold');
  const timeStr = run.timeLeft !== null
    ? `${Math.max(0, Math.ceil(run.timeLeft))}s`
    : `${Math.floor(run.elapsed / 60)}:${String(Math.floor(run.elapsed % 60)).padStart(2, '0')}`;
  text(run.timeLeft !== null ? `Time ${timeStr}` : `Elapsed ${timeStr}`, W - 24, 64, 16, run.timeLeft !== null && run.timeLeft < 15 ? '#e88' : '#cfe8c9', 'right', 'sans-serif', 'bold');
  if (run.score.streak >= 2) text(`Streak x${run.score.streak}`, W - 24, 90, 15, '#f2c14e', 'right', 'sans-serif', 'bold');

  // Panels via offscreens (zoom + magnifier read from them).
  const blinkOriginal = run.holdOriginal || (run.blink && !settings().reducedMotion && Math.floor(t / 600) % 2 === 0);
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
    const label = p === 0 ? 'Original pane' : (blinkOriginal ? 'Original (blink)' : 'Shifted pane');
    rr(r.x + 10, r.y + 10, 128, 26, 8);
    ctx.fillStyle = 'rgba(12,39,24,0.78)'; ctx.fill();
    text(label, r.x + 74, r.y + 24, 13, '#f7f2e2', 'center', 'sans-serif', 'bold');
  });

  // Dusk Patrol: darkness pools outside the lantern. The lantern follows
  // the pointer (or the keyboard finder), shrinks as the pair clock runs,
  // and never closes below the fair minimum. Hints re-glow through it.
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
    ctx.fillRect(0, 100, W, 470);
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
    text(`Lantern ${radius}px`, W - 24, 90, 14, '#f2c14e', 'right', 'sans-serif', 'bold');
  }

  // Magnifier lens follows the pointer over either panel.
  if (run.magnifier && S.pointer.panel >= 0) {
    const p = S.pointer.panel;
    const r = PANEL_RECT[p];
    const pos = screenToPanel(run, p, S.pointer.x, S.pointer.y);
    const lensR = M.journalState(save).tools.wideMagnifier ? 118 : 92;
    const zoomF = 2.2;
    ctx.save();
    ctx.beginPath(); ctx.arc(S.pointer.x, S.pointer.y, lensR, 0, Math.PI * 2); ctx.clip();
    const srcW = (lensR * 2 / r.w) * v.w / zoomF * 2;
    ctx.drawImage(offscreens[p], pos.x * 2 - srcW / 2, pos.y * 2 - srcW / 2, srcW, srcW, S.pointer.x - lensR, S.pointer.y - lensR, lensR * 2, lensR * 2);
    ctx.restore();
    ctx.beginPath(); ctx.arc(S.pointer.x, S.pointer.y, lensR, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(S.pointer.x, S.pointer.y, lensR + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(247,242,226,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  }

  // Evidence Ledger strip: every find files a tagged clue under the panes.
  const ly = 562;
  rr(18, ly, W - 36, 62, 12);
  ctx.fillStyle = 'rgba(247,242,226,0.07)'; ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,39,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  text('EVIDENCE LEDGER', 32, ly + 18, 13, '#e8b04b', 'left', 'sans-serif', 'bold');
  const entries = M.ledgerEntries(run.level, run.foundOrder);
  const leader = M.ledgerLeader(run.level, run.foundOrder);
  text(leader ? `points to ${leader.suspect.name} (${leader.count}/${leader.of})` : 'no evidence yet — find a shift', 32, ly + 42, 12.5, 'rgba(247,242,226,0.75)', 'left');
  entries.forEach((e, i) => {
    const x = 250 + i * 98;
    if (x + 92 > W - 24) return;
    rr(x, ly + 8, 92, 46, 8);
    ctx.fillStyle = 'rgba(12,39,24,0.85)'; ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 2; ctx.stroke();
    text(`${e.icon} ${e.n}`, x + 46, ly + 19, 13, e.color, 'center', 'sans-serif', 'bold');
    text(e.type, x + 46, ly + 34, 11, '#f7f2e2', 'center');
    text(e.suspectName.split(' ')[0], x + 46, ly + 46, 10, 'rgba(247,242,226,0.7)', 'center');
  });
  if (!entries.length) text('Each difference you spot is filed here with the curator whose signature it bears.', 250, ly + 32, 13.5, 'rgba(247,242,226,0.6)', 'left');

  // Bottom control bar.
  const by = 634;
  const pity = M.pityReady({ missesSinceFind: run.missesSinceFind, stuckSec: run.elapsed - run.lastFindAt });
  const hintLabel = run.hintStage === 1 ? 'Hint: ring it' : pity && run.mode !== 'zen' ? 'Pity hint (free)' : `Hint (${run.bank.charges})`;
  button(24, by, 196, 52, hintLabel, () => useHint(run), { size: 16 });
  button(232, by, 196, 52, run.blink ? 'Blink: on' : 'Blink compare', () => { run.blink = !run.blink; }, { size: 16 });
  button(440, by, 196, 52, run.magnifier ? 'Magnifier: on' : 'Magnifier (M)', () => { run.magnifier = !run.magnifier; }, { size: 16 });
  button(648, by, 196, 52, run.zoom.z > 1 ? `Zoom ${run.zoom.z.toFixed(1)}x — reset` : 'Zoom: scroll', () => { run.zoom = { z: 1, cx: M.PANEL_W / 2, cy: M.PANEL_H / 2 }; }, { size: 15 });
  button(856, by, 196, 52, 'How to play', () => { S.onboardingStep = 0; }, { size: 16 });
  button(1064, by, 192, 52, 'Menu', () => { stopAmbience(); S.screen = 'menu'; }, { size: 16 });

  // Itemised score breakdown: the HUD total is exactly this sum.
  const lines = run.mode === 'zen'
    ? [`Finds ${run.score.finds} \u00D7 100 = ${bd.findsPts}`, `Streak bonus +${bd.streakBonus}`, 'Zen: misses and hints are free']
    : [`Finds ${run.score.finds} \u00D7 100 = ${bd.findsPts} \u00B7 Streak +${bd.streakBonus}`,
       `Misses ${run.score.misses} \u00D7 \u221225 = ${bd.missPts} \u00B7 Hints ${run.score.hints} \u00D7 \u221240 = ${bd.hintPts}`,
       ...(bd.patrolPts ? [`Patrol bonus +${bd.patrolPts}`] : []),
       `Total ${bd.total}`];
  lines.forEach((l, i) => text(l, 24, by + 72 + i * 20, 13.5, i === lines.length - 1 ? '#f2c14e' : 'rgba(247,242,226,0.85)', 'left', 'sans-serif', i === lines.length - 1 ? 'bold' : ''));

  // Hint charges + pity meter.
  text('Hint charges', 440, by + 72, 13.5, 'rgba(247,242,226,0.7)', 'left');
  for (let i = 0; i < run.bank.max; i++) {
    ctx.beginPath(); ctx.arc(452 + i * 26, by + 94, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < run.bank.charges ? '#f2c14e' : 'rgba(247,242,226,0.15)'; ctx.fill();
    ctx.strokeStyle = 'rgba(247,242,226,0.4)'; ctx.stroke();
  }
  text(pity ? 'Pity hint ready' : `Pity hint in ${Math.max(0, 6 - run.missesSinceFind)} misses`, 440, by + 120, 12.5, pity ? '#f2c14e' : 'rgba(247,242,226,0.55)', 'left');

  // Quadrant compass (permanent tool): remaining diffs per quarter.
  if (M.journalState(save).tools.compass) {
    text('Compass', 648, by + 72, 13.5, 'rgba(247,242,226,0.7)', 'left');
    const counts = [0, 0, 0, 0];
    M.remainingDiffs(run.level, run.found).forEach((d) => counts[M.hintQuadrant(d)]++);
    counts.forEach((c, q) => {
      const x = 648 + (q % 2) * 44, y = by + 84 + Math.floor(q / 2) * 32;
      rr(x, y, 40, 28, 6);
      ctx.fillStyle = c ? 'rgba(201,162,39,0.35)' : 'rgba(247,242,226,0.07)'; ctx.fill();
      text(String(c), x + 20, y + 14, 14, '#f7f2e2', 'center', 'sans-serif', 'bold');
    });
  }

  text('Click either pane \u00B7 scroll zooms both panes', 856, by + 72, 13, 'rgba(247,242,226,0.6)', 'left');
  text('Drag pans \u00B7 hold B peeks \u00B7 arrows + Enter mark', 856, by + 92, 13, 'rgba(247,242,226,0.6)', 'left');
  if (S.message && now() < S.messageUntil) text(S.message, 856, by + 120, 15, '#f7e08b', 'left', 'sans-serif', 'bold');
  if (run.timeLeft !== null) {
    const total = run.mode === 'blitz' ? M.BLITZ_TIME : run.mode === 'patrol' ? M.PATROL_TIME : M.endlessSpec(run.levelIndex).time;
    rr(24, H - 22, W - 48, 10, 5);
    ctx.fillStyle = 'rgba(247,242,226,0.12)'; ctx.fill();
    rr(24, H - 22, (W - 48) * Math.max(0, run.timeLeft / total), 10, 5);
    ctx.fillStyle = run.timeLeft < 15 ? '#d64545' : '#7fb069'; ctx.fill();
  }
}

// ------------------------------------------------------------------ verdict

function wrapText(str, x, y, maxW, size, color, lh = 24, align = 'center') {
  ctx.font = `${size}px sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let lineStr = '', ly = y;
  for (const w of words) {
    if (ctx.measureText(lineStr + ' ' + w).width > maxW) { ctx.fillText(lineStr, x, ly); ly += lh; lineStr = w; }
    else lineStr = lineStr ? lineStr + ' ' + w : w;
  }
  if (lineStr) ctx.fillText(lineStr, x, ly);
  return ly;
}

function drawVerdict() {
  drawBackground();
  drawHeader(false);
  const run = S.run;
  const chap = M.chapterFor(run.scene);
  const entries = M.ledgerEntries(run.level, run.foundOrder);
  const tallies = M.suspectTallies(run.level);
  text('The Verdict', W / 2, 112, 34, '#f7f2e2', 'center', 'Georgia, serif', 'bold');
  text(`Ch.${chap.n} ${chap.title} \u00B7 ${chap.scene} \u00B7 ${M.TIERS[run.tier].name} tier`, W / 2, 146, 16, '#e8b04b', 'center', 'sans-serif', 'bold');
  wrapText(chap.story, W / 2, 178, 980, 15.5, 'rgba(247,242,226,0.85)', 23);
  text(`All ${run.level.diffs.length} shifts found. The ledger below is the whole case — accuse the curator the evidence points to. Right: +${M.VERDICT_RIGHT_PTS} \u00B7 Wrong: ${M.VERDICT_WRONG_PTS}`, W / 2, 252, 15, '#cfe8c9', 'center', 'sans-serif', 'bold');

  // The evidence, filed: one chip per find, tagged to its curator.
  entries.forEach((e, i) => {
    const x = 90 + (i % 5) * 222, y = 282 + Math.floor(i / 5) * 64;
    rr(x, y, 206, 54, 9);
    ctx.fillStyle = 'rgba(247,242,226,0.08)'; ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 2; ctx.stroke();
    text(`${e.icon} #${e.n} ${e.type}`, x + 103, y + 18, 13.5, e.color, 'center', 'sans-serif', 'bold');
    text(`${e.label} \u2192 ${e.suspectName}`, x + 103, y + 38, 11.5, '#f7f2e2', 'center');
  });

  // Suspect cards: signature, tally, motto. Click to accuse.
  const sy = entries.length > 5 ? 428 : 364;
  text('Who swapped the specimens?', W / 2, sy, 19, '#f7f2e2', 'center', 'Georgia, serif', 'bold');
  M.SUSPECTS.forEach((s, i) => {
    const x = 66 + i * 236, y = sy + 24, w = 220, h = 196;
    const hover = S.pointer.x >= x && S.pointer.x <= x + w && S.pointer.y >= y && S.pointer.y <= y + h;
    rr(x, y, w, h, 14);
    ctx.fillStyle = hover ? 'rgba(247,242,226,0.2)' : 'rgba(247,242,226,0.09)'; ctx.fill();
    ctx.strokeStyle = s.color; ctx.lineWidth = hover ? 3.4 : 2.2; ctx.stroke();
    text(s.icon, x + w / 2, y + 34, 30, s.color, 'center');
    text(s.name, x + w / 2, y + 66, 19, '#f7f2e2', 'center', 'sans-serif', 'bold');
    text(s.role, x + w / 2, y + 88, 12.5, 'rgba(247,242,226,0.7)', 'center');
    text(`signature: ${s.signature}`, x + w / 2, y + 110, 13, s.color, 'center', 'sans-serif', 'bold');
    text(`evidence: ${tallies[s.id]}`, x + w / 2, y + 132, 15, '#f2c14e', 'center', 'sans-serif', 'bold');
    wrapText(`\u201C${s.motto}\u201D`, x + w / 2, y + 158, w - 24, 11.5, 'rgba(247,242,226,0.65)', 15);
    S.regions.push({ x, y, w, h, action: () => accuse(run, s.id) });
  });
  text('Count the ledger: the culprit is whoever the evidence points to most. A tie accuses fairly.', W / 2, sy + 248, 13.5, 'rgba(247,242,226,0.6)', 'center');
}

// ------------------------------------------------------------------ results

function drawResults() {
  drawBackground();
  drawHeader(false);
  const run = S.run;
  const r = run.result || { bd: M.breakdown(run.score) };
  text(r.timedOut ? 'The dawn bell rings — time up' : 'Every shift spotted', W / 2, 120, 30, '#f7f2e2', 'center', 'Georgia, serif', 'bold');
  if (r.stars) {
    text('\u2605'.repeat(r.stars) + '\u2606'.repeat(3 - r.stars), W / 2, 168, 44, '#f2c14e', 'center');
    text(r.stars === 3 ? 'Flawless keeping: at most one miss, no hints' : r.stars === 2 ? 'Keen eyes' : 'The glasshouse thanks you', W / 2, 204, 15, 'rgba(247,242,226,0.8)', 'center');
  }
  if (r.verdict) {
    const v = r.verdict;
    const accused = M.SUSPECT_BY_ID[v.accusedId];
    const culpritNames = v.culprits.map((id) => M.SUSPECT_BY_ID[id].name).join(' & ');
    text(v.correct
      ? `\u2713 Verdict right: ${accused.name} swapped them. Case evidence filed.`
      : `\u2717 Verdict wrong: you accused ${accused.name}; the ledger pointed to ${culpritNames}.`,
      W / 2, 228, 16.5, v.correct ? '#7fb069' : '#e88', 'center', 'sans-serif', 'bold');
  }
  const bd = r.bd;
  const rows = [
    ['Finds', `${run.score.finds} \u00D7 100`, bd.findsPts],
    ['Streak bonus (best x' + run.score.bestStreak + ')', '', bd.streakBonus],
    ['Misses', `${run.score.misses} \u00D7 \u221225`, bd.missPts],
    ['Hints', `${run.score.hints} \u00D7 \u221240`, bd.hintPts],
    ...(r.verdict ? [['Verdict', r.verdict.correct ? 'right call' : 'wrong call', bd.verdictPts]] : []),
    ...(bd.patrolPts ? [['Patrol bonus', 'lantern time paid', bd.patrolPts]] : []),
    ['Total', '', bd.total],
  ];
  rows.forEach(([label, calc, val], i) => {
    const y = 262 + i * 34;
    const last = i === rows.length - 1;
    text(label, W / 2 - 220, y, last ? 20 : 16, last ? '#f2c14e' : '#f7f2e2', 'left', 'sans-serif', last ? 'bold' : '');
    text(calc, W / 2 + 60, y, 14, 'rgba(247,242,226,0.6)', 'center');
    text(String(val), W / 2 + 220, y, last ? 20 : 16, last ? '#f2c14e' : '#f7f2e2', 'right', 'sans-serif', 'bold');
  });
  if (r.pairs !== undefined) text(`Pairs cleared: ${r.pairs}`, W / 2, 460, 16, '#cfe8c9', 'center');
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
  const by = 660;
  if (run.mode === 'campaign' || run.mode === 'mastery') {
    const nextTier = run.tier + 1;
    if (nextTier < 6) button(W / 2 - 330, by, 210, 54, 'Next tier', () => startRun(run.mode, { scene: run.scene, tier: nextTier }), { primary: true, size: 16 });
    else if (run.scene + 1 < M.SCENES.length) button(W / 2 - 330, by, 210, 54, 'Next chapter', () => startRun(run.mode, { scene: run.scene + 1, tier: 0 }), { primary: true, size: 16 });
    button(W / 2 - 105, by, 210, 54, 'Replay', () => startRun(run.mode, { scene: run.scene, tier: run.tier }), { size: 16 });
    button(W / 2 + 120, by, 210, 54, 'Map & Journal', () => { S.screen = 'campaign'; }, { size: 16 });
  } else {
    button(W / 2 - 220, by, 210, 54, 'Play again', () => startRun(run.mode), { primary: true, size: 16 });
    button(W / 2 + 10, by, 210, 54, 'Menu', () => { S.screen = 'menu'; }, { size: 16 });
  }
}

// ------------------------------------------------------------------ onboarding

const ONBOARDING = [
  ['1. Two panes, one swapper', 'Someone on the curator staff is swapping specimens between the twin panes. Click or tap a difference on EITHER pane — a bud that bloomed, a label turned on its stem, a surface repainted.'],
  ['2. Every find files evidence', 'Each shift bears one curator\u2019s signature and lands in the Evidence Ledger under the panes. Hints glow, then ring, and never point at the last difference. When the pair is solved, deliver your Verdict: accuse whoever the ledger points to most.'],
  ['3. Stars grow the glasshouse', 'Finish levels to earn stars. Stars press specimens into your Journal, restore the glasshouse pane by pane, and unlock permanent tools. Right verdicts close the case, chapter by chapter. 3 stars = at most one miss, no hints.'],
];
function drawOnboarding() {
  ctx.fillStyle = 'rgba(8,26,16,0.82)'; ctx.fillRect(0, 0, W, H);
  const [title, body] = ONBOARDING[S.onboardingStep];
  rr(W / 2 - 360, 210, 720, 330, 16);
  ctx.fillStyle = '#f7f2e2'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3; ctx.stroke();
  text(title, W / 2, 268, 26, '#22301f', 'center', 'Georgia, serif', 'bold');
  // Simple word wrap.
  const words = body.split(' ');
  let lineStr = '', ly = 316;
  ctx.font = '17px sans-serif'; ctx.fillStyle = '#3a4a3a'; ctx.textAlign = 'center';
  for (const w of words) {
    if (ctx.measureText(lineStr + ' ' + w).width > 620) { ctx.fillText(lineStr, W / 2, ly); ly += 26; lineStr = w; }
    else lineStr = lineStr ? lineStr + ' ' + w : w;
  }
  if (lineStr) ctx.fillText(lineStr, W / 2, ly);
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
  // Regions first (buttons), topmost last-drawn wins.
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
    case 'm': case 'M': run.magnifier = !run.magnifier; break;
    case 'b': case 'B': run.holdOriginal = true; break;
    case 'Escape': stopAmbience(); S.screen = 'menu'; break;
  }
});
window.addEventListener('keyup', (e) => {
  if ((e.key === 'b' || e.key === 'B') && S.run) S.run.holdOriginal = false;
});

// ------------------------------------------------------------------ shot staging

function stageShot() {
  if (SHOT === 'cover') {
    S.run = newRun('campaign', { scene: 0, tier: 3, runSeed: 'shot-cover' });
    S.screen = 'play';
    // Four found, four still hiding: badges ring both panes, the counter
    // reads "4 left", and the ledger already points at a curator.
    S.run.level.diffs.slice(0, 4).forEach((d) => { S.run.found.add(d.id); S.run.foundOrder.push(d.id); M.applyFind(S.run.score); });
    S.run.elapsed = 42;
  } else if (SHOT === 'gameplay') {
    S.run = newRun('campaign', { scene: 10, tier: 4, runSeed: 'shot-gameplay' });
    S.screen = 'play';
    // Night Herbarium mid-case: three clues filed in the ledger, the hint
    // glow on a fourth, the magnifier over living detail. Stage around the
    // diff nearest the pane centre so zoom and lens stay in frame.
    const hinted = [...S.run.level.diffs].sort((a, b) =>
      Math.hypot(a.anchors[0].x - 400, a.anchors[0].y - 300) - Math.hypot(b.anchors[0].x - 400, b.anchors[0].y - 300))[0];
    const anchor = hinted.anchors[0];
    const nearest = S.run.level.diffs
      .filter((d) => d.id !== hinted.id)
      .sort((a, b) => Math.hypot(a.anchors[0].x - anchor.x, a.anchors[0].y - anchor.y) - Math.hypot(b.anchors[0].x - anchor.x, b.anchors[0].y - anchor.y))
      .slice(0, 3);
    nearest.forEach((d) => { S.run.found.add(d.id); S.run.foundOrder.push(d.id); M.applyFind(S.run.score); });
    S.run.hintTarget = hinted;
    S.run.hintStage = 1;
    // Zoom and lens centred on the hinted specimen, so the magnifier shows
    // living detail instead of empty sky; nudge the lens inside the pane.
    S.run.zoom = { z: 1.25, cx: anchor.x, cy: anchor.y };
    S.run.magnifier = true;
    const v = viewRect(S.run);
    const r = PANEL_RECT[1];
    S.pointer.x = r.x + ((anchor.x - v.x) / v.w) * r.w - 30;
    S.pointer.y = r.y + ((anchor.y - v.y) / v.h) * r.h + 22;
    S.pointer.panel = 1;
    S.run.elapsed = 87;
    S.run.lastFindAt = 60;
  } else if (SHOT === 'verdict') {
    // The case at its climax: a solved Night Herbarium pair, the full
    // ledger filed, five curators awaiting the accusation.
    save = M.defaultSave();
    save.settings.onboarded = true;
    S.run = newRun('campaign', { scene: 10, tier: 3, runSeed: 'shot-verdict' });
    S.run.level.diffs.forEach((d) => { S.run.found.add(d.id); S.run.foundOrder.push(d.id); M.applyFind(S.run.score); });
    S.run.elapsed = 96;
    S.screen = 'verdict';
  } else if (SHOT === 'journal') {
    // A keeper deep into the case: eight chapters pressed, glasshouse at
    // stage 4 (seed shelf + dawn lamp lit), every tool active, verdicts
    // filed across the map.
    save = M.defaultSave();
    [0, 1, 2, 3, 4, 5].forEach((s) => { for (let t = 0; t < 6; t++) save.stars[`${s}-${t}`] = t < 5 ? 3 : 2; });
    for (let t = 0; t < 6; t++) save.stars[`6-${t}`] = 3;
    save.stars['7-0'] = 3; save.stars['7-1'] = 2;
    save.stars['10-0'] = 3; save.stars['10-1'] = 3; save.stars['10-2'] = 2;
    [0, 1, 2, 3, 4, 5, 6].forEach((s) => { for (let t = 0; t < 6; t++) save.mystery[`${s}-${t}`] = { accused: M.SUSPECTS[(s + t) % 5].id, correct: (s + t) % 4 !== 0 }; });
    save.mystery['7-0'] = { accused: 'vera', correct: true };
    save.mystery['7-1'] = { accused: 'otto', correct: false };
    save.mystery['10-0'] = { accused: 'tomas', correct: true };
    save.mystery['10-1'] = { accused: 'tomas', correct: true };
    save.mystery['10-2'] = { accused: 'mira', correct: true };
    save.settings.onboarded = true;
    S.screen = 'campaign'; S.mapMode = 'campaign';
    S.journalDetail = M.journalState(save).entries[10];
  } else if (SHOT === 'daily') {
    save = M.defaultSave();
    const today = M.dateStrUTC(new Date());
    const d = new Date(`${today}T00:00:00Z`);
    for (let i = 0; i < 6; i++) {
      const dd = new Date(d); dd.setUTCDate(dd.getUTCDate() - i);
      save.dailyDone[M.dateStrUTC(dd)] = true;
    }
    save.dailyEvents[today] = ['F', 'F', 'M', 'F', 'H', 'F', 'F', 'M', 'F', 'F'];
    [0, 1].forEach((s) => { for (let t = 0; t < 6; t++) { save.stars[`${s}-${t}`] = 3; save.album.push(`${s}-${t}`); } });
    save.stats = { 0: { plays: 6, finds: 40, misses: 6 }, 1: { plays: 6, finds: 38, misses: 9 }, 6: { plays: 4, finds: 30, misses: 11 }, 4: { plays: 3, finds: 22, misses: 5 } };
    save.settings.onboarded = true;
    S.screen = 'daily';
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
      if (run.timeLeft !== null) {
        run.timeLeft -= dt;
        if (run.timeLeft <= 0) { run.timeLeft = 0; timeOut(run); }
      }
    }
    drawPlay(t);
  } else if (S.screen === 'campaign') drawCampaign();
  else if (S.screen === 'daily') drawDaily();
  else if (S.screen === 'verdict') drawVerdict();
  else if (S.screen === 'results') drawResults();
  else drawMenu();
  if (S.onboardingStep >= 0) drawOnboarding();
  requestAnimationFrame(tick);
}

if (SHOT) stageShot();
requestAnimationFrame(tick);
