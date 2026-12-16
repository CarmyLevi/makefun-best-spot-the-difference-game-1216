// render.js — panel rendering: backdrop, specimens, hint glow and ring,
// numbered find badges, miss marks, the keyboard finder and the twin
// glass frame. Specimen painting lives in specimenPainters.js and the
// twelve backdrops in backdrops.js; this file composes one pane.

import { PANEL_W, PANEL_H, quadrantOf } from './huntState.js';
import { drawSpecimen, setPaintOutline, circle, line } from './specimenPainters.js';
import { drawBackdrop } from './backdrops.js';

const BADGE_SHAPES = ['circle', 'triangle', 'square', 'diamond'];
function drawBadge(ctx, x, y, idx, plain, tMs) {
  const pulse = 1 + Math.sin(tMs / 300) * 0.05;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  if (plain) {
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
  } else {
    const shape = BADGE_SHAPES[idx % 4];
    ctx.beginPath();
    if (shape === 'circle') ctx.arc(0, 0, 19, 0, Math.PI * 2);
    else if (shape === 'triangle') { ctx.moveTo(0, -21); ctx.lineTo(19, 15); ctx.lineTo(-19, 15); ctx.closePath(); }
    else if (shape === 'square') ctx.rect(-17, -17, 34, 34);
    else { ctx.moveTo(0, -21); ctx.lineTo(17, 0); ctx.lineTo(0, 21); ctx.lineTo(-17, 0); ctx.closePath(); }
    ctx.fillStyle = 'rgba(247,224,139,0.32)'; ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(13, -13, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#1f6f43'; ctx.fill();
    ctx.strokeStyle = '#fdfaf0'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#fdfaf0'; ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), 13, -12);
  }
  ctx.restore();
}

/**
 * Draw one panel in panel coordinates (560x420). opts: {t, reducedMotion,
 * livingOn, highContrast, foundDiffs, plainMarkers, hintGlowQ, hintRing,
 * missMarks, finder}
 */
export function drawPanel(ctx, scene, objects, opts = {}) {
  const t = opts.t ?? 0;
  setPaintOutline(!!opts.highContrast);
  drawBackdrop(ctx, scene, t, opts.reducedMotion);
  const sorted = [...objects].sort((a, b) => a.y - b.y);
  for (const o of sorted) drawSpecimen(ctx, o, t, opts);

  if (opts.hintGlowQ != null) {
    const q = opts.hintGlowQ;
    const x = (q % 2) * PANEL_W / 2, y = Math.floor(q / 2) * PANEL_H / 2;
    const a = 0.16 + Math.sin(t / 260) * 0.06;
    ctx.fillStyle = `rgba(242,193,78,${a})`;
    ctx.fillRect(x, y, PANEL_W / 2, PANEL_H / 2);
    ctx.strokeStyle = 'rgba(201,162,39,0.85)'; ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, PANEL_W / 2 - 4, PANEL_H / 2 - 4);
  }
  if (opts.hintRing) {
    const a = opts.hintRing.anchors[0];
    ctx.beginPath(); ctx.arc(a.x, a.y, 30 + Math.sin(t / 200) * 4, 0, Math.PI * 2);
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3.6; ctx.stroke();
  }
  (opts.foundDiffs || []).forEach((d, i) => {
    for (const a of d.anchors) drawBadge(ctx, a.x, a.y, i, opts.plainMarkers, t);
  });
  for (const m of opts.missMarks || []) {
    const age = Math.min(1, m.age);
    ctx.globalAlpha = 1 - age * 0.6;
    line(ctx, m.x - 9, m.y - 9, m.x + 9, m.y + 9, '#d64545', 3.4);
    line(ctx, m.x + 9, m.y - 9, m.x - 9, m.y + 9, '#d64545', 3.4);
    ctx.globalAlpha = 1;
  }
  if (opts.finder) {
    const f = opts.finder;
    ctx.beginPath(); ctx.arc(f.x, f.y, 16, 0, Math.PI * 2);
    ctx.strokeStyle = '#1f6f43'; ctx.lineWidth = 2.6; ctx.stroke();
    line(ctx, f.x - 22, f.y, f.x - 8, f.y, '#1f6f43', 2.4);
    line(ctx, f.x + 8, f.y, f.x + 22, f.y, '#1f6f43', 2.4);
    line(ctx, f.x, f.y - 22, f.x, f.y - 8, '#1f6f43', 2.4);
    line(ctx, f.x, f.y + 8, f.x, f.y + 22, '#1f6f43', 2.4);
  }
  // Glass frame: inner border + corner screws, the "twin pane" read.
  ctx.strokeStyle = 'rgba(70,95,80,0.8)'; ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, PANEL_W - 4, PANEL_H - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(7, 7, PANEL_W - 14, PANEL_H - 14);
  for (const [x, y] of [[14, 14], [PANEL_W - 14, 14], [14, PANEL_H - 14], [PANEL_W - 14, PANEL_H - 14]]) {
    circle(ctx, x, y, 3.4, '#c9a227');
  }
}

/** The twin-pane frame inset the panel border is drawn at. */
export function panelFrameRect() {
  return { x: 2, y: 2, w: PANEL_W - 4, h: PANEL_H - 4 };
}

export { quadrantOf };
