// codexScreen.js — the Codex of 20 Named Slips screen.
// Every slip kind a curator can leave, catalogued with a real before/after
// specimen pair painted by the game's own painters, its example slip
// sentence, its signing curator, and two rating bars: subtlety (how hard
// the slip is to see) and frequency (how often the tiers favour it).
// Subtle slips carry a gold dot: they are the ones high tiers favour.

import * as M from './model.js';
import { drawSpecimen, setPaintOutline } from './specimenPainters.js';

function drawExamplePair(ctx, entry, cx, cy) {
  // Two mini panes: before on the left, after on the right, arrow between.
  const w = 104, h = 62;
  for (const [objs, ox] of [[entry.before, cx - w - 8], [entry.after, cx + 8]]) {
    ctx.fillStyle = '#fdf3d8';
    ctx.beginPath(); ctx.roundRect(ox, cy - h / 2, w, h, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(70,95,80,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (!objs.length) {
      ctx.fillStyle = 'rgba(90,74,56,0.6)'; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('gone', ox + w / 2, cy);
    }
    for (const o of objs) {
      drawSpecimen(ctx, { ...o, x: ox + w / 2 + o.x, y: cy + 6 }, 1400, { livingOn: false });
    }
  }
  ctx.fillStyle = '#c9a227'; ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('\u2192', cx, cy);
}

// One 1–5 rating bar: five segments, filled to the rating, labelled.
// Sized so subtlety and frequency sit side by side inside one card.
function drawRatingBar(ctx, text, x, y, label, rating, color, labelW) {
  text(label, x, y, 9, 'rgba(247,242,226,0.7)', 'left', 'sans-serif', 'bold');
  const bw = 38, seg = bw / 5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.roundRect(x + labelW + i * seg, y - 4, seg - 1.6, 8, 2);
    ctx.fillStyle = i < rating ? color : 'rgba(247,242,226,0.14)';
    ctx.fill();
  }
  text(`${rating}/5`, x + labelW + bw + 3, y, 9, '#f7f2e2', 'left', 'sans-serif', 'bold');
}

export function drawCodexScreen(ui) {
  const { ctx, W, text, rr, button, drawBackground, drawHeader, go } = ui;
  drawBackground();
  drawHeader(false);
  setPaintOutline(false);
  text('Codex of 20 Named Slips', 24, 96, 26, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text('Every shift a curator can leave — named, pictured, signed, and rated. Gold dot = subtle slip; bars rate subtlety and frequency.', 24, 124, 14.5, '#e8b04b', 'left', 'sans-serif', 'bold');
  button(W - 180, 78, 156, 44, 'Menu', () => go('menu'), { size: 16 });
  button(W - 348, 78, 156, 44, 'Gallery', () => go('gallery'), { size: 16 });

  const entries = M.codexEntries();
  const gx = 24, gy = 134, cw = 242, ch = 138, gap = 6;
  entries.forEach((e, i) => {
    const x = gx + (i % 5) * (cw + gap), y = gy + Math.floor(i / 5) * (ch + gap);
    rr(x, y, cw, ch, 11);
    ctx.fillStyle = 'rgba(247,242,226,0.07)'; ctx.fill();
    ctx.strokeStyle = e.suspectColor; ctx.lineWidth = 1.8; ctx.stroke();
    text(`${e.suspectIcon} ${e.name}`, x + 12, y + 16, 15, e.suspectColor, 'left', 'sans-serif', 'bold');
    if (e.subtle) {
      ctx.beginPath(); ctx.arc(x + cw - 16, y + 16, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c14e'; ctx.fill();
    }
    text(e.suspectName, x + cw - 28, y + 16, 11.5, 'rgba(247,242,226,0.75)', 'right');
    drawExamplePair(ctx, e, x + cw / 2, y + 52);
    text(`\u201C${e.slipExample}\u201D`, x + cw / 2, y + 92, 12, '#f7f2e2', 'center', 'sans-serif', 'bold');
    ui.wrapText(e.tell, x + cw / 2, y + 106, cw - 24, 10, 'rgba(247,242,226,0.65)', 12);
    drawRatingBar(ctx, text, x + 10, y + 126, 'subtlety', e.subtlety, '#f2c14e', 42);
    drawRatingBar(ctx, text, x + 122, y + 126, 'frequency', e.frequency, '#7fb069', 52);
  });

  const by = gy + 4 * (ch + gap) + 8;
  M.SUSPECTS.forEach((s, i) => {
    const x = 66 + i * 236;
    rr(x, by - 4, 220, 26, 8);
    ctx.fillStyle = 'rgba(247,242,226,0.08)'; ctx.fill();
    ctx.strokeStyle = s.color; ctx.lineWidth = 1.6; ctx.stroke();
    text(`${s.icon} ${s.name}: ${M.suspectKinds(s.id).join(', ')}`, x + 110, by + 9, 10.5, '#f7f2e2', 'center');
  });
  button(W / 2 - 220, by + 30, 210, 44, 'Gallery of Glasshouses', () => go('gallery'), { size: 14 });
  button(W / 2 + 10, by + 30, 210, 44, 'Play the Case', () => go('campaign'), { primary: true, size: 15 });
}
