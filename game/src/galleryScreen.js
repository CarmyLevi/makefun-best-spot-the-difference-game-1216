// galleryScreen.js — the Gallery of 16 Glasshouses screen.
// Sixteen scene cards with live pane previews, one row per wing (Dawn,
// Still, Night, Twilight), each quoting its specimen roster count, beside
// the six-tier difficulty ladder and the Keeper's Almanac scale panel:
// more slips, smaller specimens, shorter fuses and subtler kinds as the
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
    text(`${sc.rosterCount} specimen kinds \u00B7 ${sc.hunts} hunts`, x + cw / 2, y + 99, 11.5, '#e8b04b', 'center');
    text(sc.stars ? `\u2605 ${sc.stars}/18 \u00B7 ${sc.wing}` : `6 tiers \u00D7 12 variants \u00B7 ${sc.wing}`, x + cw / 2, y + 114, 10.5, 'rgba(247,242,226,0.7)', 'center');
    ui.regions.push({ x, y, w: cw, h: ch, action: () => go('campaign') });
  });

  // The difficulty ladder: the ramp made visible.
  const lx = gx + 4 * (cw + gap) + 6, lw = W - lx - 24;
  text('Wings of difficulty', lx, gy + 8, 18, '#f7f2e2', 'left', 'Georgia, serif', 'bold');
  text('diffs rise, specimens shrink, fuses shorten', lx, gy + 30, 12, 'rgba(247,242,226,0.7)', 'left');
  data.ladder.forEach((tier, i) => {
    const y = gy + 44 + i * 62;
    rr(lx, y, lw, 54, 10);
    ctx.fillStyle = `rgba(201,162,39,${0.08 + i * 0.045})`; ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(`T${tier.tier + 1} ${tier.name}`, lx + 12, y + 15, 14.5, '#f7f2e2', 'left', 'sans-serif', 'bold');
    text(`${tier.diffs} slips \u00B7 fuse ${tier.fuseSec}s`, lx + lw - 12, y + 15, 12.5, '#f2c14e', 'right', 'sans-serif', 'bold');
    // Specimen size bar: visibly shrinking up the ladder.
    const bw = (tier.maxSize / 56) * (lw - 120);
    rr(lx + 12, y + 26, bw, 9, 5);
    ctx.fillStyle = '#7fb069'; ctx.fill();
    text(`${Math.round(tier.minSize)}\u2013${Math.round(tier.maxSize)}px`, lx + 16 + bw, y + 31, 11, 'rgba(247,242,226,0.75)', 'left');
    text(tier.note, lx + 12, y + 46, 11.5, 'rgba(247,242,226,0.75)', 'left');
    if (tier.subtleKinds.length) text(`subtle: ${tier.subtleKinds.join(', ')}`, lx + lw - 12, y + 46, 10.5, '#e8b04b', 'right');
  });

  // The Keeper's Almanac: the whole case's scale, computed from the data.
  const ay = gy + 44 + 6 * 62 + 6;
  rr(lx, ay, lw, 104, 12);
  ctx.fillStyle = 'rgba(201,162,39,0.14)'; ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
  text('Keeper\u2019s Almanac', lx + 14, ay + 18, 17, '#f2c14e', 'left', 'Georgia, serif', 'bold');
  text('16 \u00D7 6 \u00D7 12 = 1,152 hunts', lx + lw - 14, ay + 18, 11, 'rgba(247,242,226,0.75)', 'right', 'sans-serif', 'bold');
  M.almanacRows().forEach(([label, value], i) => {
    const x = lx + 14 + (i % 2) * (lw / 2), y = ay + 40 + Math.floor(i / 2) * 16;
    text(label, x, y, 11.5, 'rgba(247,242,226,0.75)', 'left');
    text(value, x + lw / 2 - 28, y, 12.5, '#f7f2e2', 'right', 'sans-serif', 'bold');
  });

  const by = gy + 4 * (ch + gap) + 4;
  text('Every hunt is seeded and solver-verified: 16 glasshouses \u00D7 6 tiers \u00D7 12 variants = 1,152 hunts, 7,680 differences, 20 named slips.', W / 2, by + 12, 14.5, '#cfe8c9', 'center', 'sans-serif', 'bold');
  text('Click a glasshouse to open its case map. The Codex catalogues every slip a curator can leave, rated for subtlety and frequency.', W / 2, by + 34, 13, 'rgba(247,242,226,0.6)', 'center');
  button(W / 2 - 220, by + 44, 210, 42, 'Campaign Map', () => go('campaign'), { size: 15 });
  button(W / 2 + 10, by + 44, 210, 42, 'Codex of 20 Slips', () => go('codex'), { primary: true, size: 15 });
}
