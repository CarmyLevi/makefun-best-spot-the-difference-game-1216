// galleryScreen.js — the Gallery of 16 Glasshouses screen.
// Sixteen scene cards with live pane previews, one row per wing (Dawn,
// Still, Night, Twilight), each quoting its specimen roster count, beside
// the six-tier difficulty ladder, the Keeper's Almanac scale panel and
// the Keeper's Instruments panel naming all six hunt instruments: more
// slips, smaller specimens, shorter fuses and subtler kinds as the
// keeper climbs. Clicking a card opens that glasshouse's campaign hunts.

import * as M from './model.js';
import { drawPanel } from './render.js';

const thumbCache = new Map();
function sceneThumb(sceneIdx) {
  if (thumbCache.has(sceneIdx)) return thumbCache.get(sceneIdx);
  const c = document.createElement('canvas');
  c.width = M.PANEL_W; c.height = M.PANEL_H;
  const cx = c.getContext('2d');
  const lv = M.campaignLevel(sceneIdx, 2);
  drawPanel(cx, M.SCENES[sceneIdx], lv.left, { t: 1400, livingOn: true, reducedMotion: false });
  thumbCache.set(sceneIdx, c);
  return c;
}

export function drawGalleryScreen(ui) {
  const { ctx, W, H, text, rr, button, drawBackground, drawHeader, save, go } = ui;
  drawBackground();
  drawHeader(false);
  const data = M.galleryData(save);
  text('Gallery of 16 Glasshouses', 24, 96, 26, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text(M.galleryTotalsLine(), 24, 124, 15, '#e8b04b', 'left', 'sans-serif', 'bold');
  button(W - 180, 78, 156, 44, 'Menu', () => go('menu'), { size: 16 });
  button(W - 348, 78, 156, 44, 'Codex of Slips', () => go('codex'), { size: 15 });

  // Scene cards: 4 columns x 4 rows of live pane previews, one row per wing.
  const gx = 24, gy = 142, cw = 196, ch = 122, gap = 8;
  data.scenes.forEach((sc, i) => {
    const x = gx + (i % 4) * (cw + gap), y = gy + Math.floor(i / 4) * (ch + gap);
    rr(x, y, cw, ch, 12);
    ctx.fillStyle = 'rgba(247,242,226,0.07)'; ctx.fill();
    ctx.strokeStyle = sc.accent; ctx.lineWidth = 2; ctx.stroke();
    ctx.drawImage(sceneThumb(sc.scene), 0, 108, M.PANEL_W, 196, x + 8, y + 8, cw - 16, 62);
    if (i % 4 === 0) {
      rr(x + 8, y + 8, 104, 20, 7);
      ctx.fillStyle = 'rgba(12,39,24,0.82)'; ctx.fill();
      text(sc.wing.toUpperCase(), x + 60, y + 19, 10, '#f2c14e', 'center', 'sans-serif', 'bold');
    }
    text(`Ch.${sc.scene + 1} ${sc.name}`, x + cw / 2, y + 82, 13, '#f7f2e2', 'center', 'sans-serif', 'bold');
    text(`${sc.rosterCount} specimen kinds \u00B7 ${sc.hunts} hunts + twins`, x + cw / 2, y + 99, 11.5, '#e8b04b', 'center');
    text(sc.stars ? `\u2605 ${sc.stars}/18 \u00B7 ${sc.wing}` : `6 tiers \u00D7 12 variants \u00B7 ${sc.wing}`, x + cw / 2, y + 114, 10.5, 'rgba(247,242,226,0.7)', 'center');
    ui.regions.push({ x, y, w: cw, h: ch, action: () => go('campaign') });
  });

  // The difficulty ladder: the ramp made visible.
  const lx = gx + 4 * (cw + gap) + 6, lw = W - lx - 24;
  text('Wings of difficulty', lx, gy + 8, 18, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text('diffs rise, specimens shrink, fuses shorten', lx, gy + 30, 12, 'rgba(247,242,226,0.7)', 'left');
  data.ladder.forEach((tier, i) => {
    const y = gy + 42 + i * 48;
    rr(lx, y, lw, 42, 10);
    ctx.fillStyle = `rgba(201,162,39,${0.08 + i * 0.045})`; ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(`T${tier.tier + 1} ${tier.name}`, lx + 12, y + 12, 13.5, '#f7f2e2', 'left', 'sans-serif', 'bold');
    text(`${tier.diffs} slips \u00B7 fuse ${tier.fuseSec}s \u00B7 par ${M.parTable()[i].parLabel}`, lx + lw - 12, y + 12, 11.5, '#f2c14e', 'right', 'sans-serif', 'bold');
    // Specimen size bar: visibly shrinking up the ladder.
    const bw = (tier.maxSize / 56) * (lw - 130);
    rr(lx + 12, y + 21, bw, 7, 4);
    ctx.fillStyle = '#7fb069'; ctx.fill();
    text(`${Math.round(tier.minSize)}\u2013${Math.round(tier.maxSize)}px`, lx + 16 + bw, y + 25, 10.5, 'rgba(247,242,226,0.75)', 'left');
    text(tier.note, lx + 12, y + 35, 11, 'rgba(247,242,226,0.75)', 'left');
    if (tier.subtleKinds.length) text(`subtle: ${tier.subtleKinds.join(', ')}`, lx + lw - 12, y + 35, 10, '#e8b04b', 'right');
  });

  // The Keeper's Almanac: the whole case's scale, computed from the data.
  const ay = gy + 42 + 6 * 48 + 4;
  rr(lx, ay, lw, 104, 12);
  ctx.fillStyle = 'rgba(201,162,39,0.14)'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
  text('Keeper\u2019s Almanac', lx + 14, ay + 16, 16, '#f2c14e', 'left', 'Georgia, serif', 'bold');
  text('1,152 hunts + mirror twins', lx + lw - 14, ay + 16, 10.5, 'rgba(247,242,226,0.75)', 'right', 'sans-serif', 'bold');
  M.almanacRows().forEach(([label, value], i) => {
    const x = lx + 14 + (i % 2) * (lw / 2), y = ay + 34 + Math.floor(i / 2) * 14.5;
    text(label, x, y, 11, 'rgba(247,242,226,0.75)', 'left');
    text(value, x + lw / 2 - 28, y, 12, '#f7f2e2', 'right', 'sans-serif', 'bold');
  });

  // The Keeper's Instruments: six tools, named, with the keeper's records.
  const iy = ay + 110;
  rr(lx, iy, lw, 78, 12);
  ctx.fillStyle = 'rgba(127,176,105,0.12)'; ctx.fill();
  ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 2; ctx.stroke();
  text('Keeper\u2019s Instruments', lx + 14, iy + 14, 15, '#a8d08d', 'left', 'Georgia, serif', 'bold');
  M.instrumentsForGallery(save).forEach((inst, i) => {
    const x = lx + 14 + (i % 2) * (lw / 2), y = iy + 30 + Math.floor(i / 2) * 14;
    text(`\u25C6 ${inst.name}`, x, y, 12, '#f7f2e2', 'left', 'sans-serif', 'bold');
    if (inst.record) text(inst.record, x + lw / 2 - 28, y, 10.5, '#a8d08d', 'right');
  });
  text(M.instrumentRecordsLine(save), lx + lw - 14, iy + 69, 10, 'rgba(247,242,226,0.65)', 'right');

  const by = gy + 4 * (ch + gap) + 4;
  text('Every hunt is seeded and solver-verified: 16 glasshouses \u00D7 6 tiers \u00D7 12 variants = 1,152 hunts + mirror twins = 2,304 ways to play, 7,680 differences, 20 rated slips.', W / 2, by + 12, 13.5, '#cfe8c9', 'center', 'sans-serif', 'bold');
  text('Click a glasshouse to open its case map. The Codex catalogues every slip a curator can leave, rated for subtlety and frequency.', W / 2, by + 34, 13, 'rgba(247,242,226,0.6)', 'center');
  button(W / 2 - 220, by + 44, 210, 42, 'Campaign Map', () => go('campaign'), { size: 15 });
  button(W / 2 + 10, by + 44, 210, 42, 'Codex of 20 Slips', () => go('codex'), { primary: true, size: 15 });
}
