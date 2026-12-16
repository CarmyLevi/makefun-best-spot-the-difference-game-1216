// backdrops.js — the twelve glasshouse backdrops behind the panes.
// Arches, shelves, grotto stone, desert dome, koi pond, seed vault,
// atrium vines, herbarium frames, rain, moon, lantern-lit night stacks
// and honeycomb glass: each scene's backdrop is drawn from primitives
// and shared identically by both panes.

import { PANEL_W, PANEL_H } from './huntState.js';
import { circle, ellipse, line, leaf } from './specimenPainters.js';

function archFrame(ctx, scene, rows = 3) {
  ctx.strokeStyle = 'rgba(90,110,95,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    const x = (PANEL_W / 4) * i;
    line(ctx, x, 0, x, PANEL_H, 'rgba(90,110,95,0.35)', 2);
  }
  for (let r = 0; r < rows; r++) {
    ctx.beginPath();
    ctx.arc(PANEL_W / 2, PANEL_H * (0.62 + r * 0.16), PANEL_W * (0.52 - r * 0.1), Math.PI, 0);
    ctx.strokeStyle = 'rgba(90,110,95,0.4)'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 62;
    ctx.beginPath(); ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + 8, 26, x - 4, 44 + (i % 3) * 10);
    ctx.strokeStyle = 'rgba(46,125,79,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    leaf(ctx, x - 4, 40 + (i % 3) * 10, 18, 0.9, 'rgba(87,176,110,0.55)');
    leaf(ctx, x + 2, 30 + (i % 2) * 12, 15, Math.PI - 0.9, 'rgba(63,158,99,0.5)');
  }
  const g = ctx.createRadialGradient(90, 70, 6, 90, 70, 190);
  g.addColorStop(0, 'rgba(255,236,170,0.9)'); g.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  circle(ctx, 90, 70, 26, '#f7e08b');
}

export const BACKDROP_NAMES = ['arches', 'shelves', 'grotto', 'dome', 'pond', 'vault', 'atrium', 'herbarium', 'rain', 'moon', 'night', 'pollinator'];

export function drawBackdrop(ctx, scene, tMs, reduced) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, scene.sky[0]); g.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.fillStyle = scene.ground; ctx.globalAlpha = 0.46;
  ctx.fillRect(0, PANEL_H * 0.8, PANEL_W, PANEL_H * 0.2);
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_W * 0.72);
  vg.addColorStop(0, 'rgba(30,50,35,0)'); vg.addColorStop(1, 'rgba(30,50,35,0.13)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  for (let i = 0; i < 5; i++) line(ctx, 0, PANEL_H * 0.83 + i * 14, PANEL_W, PANEL_H * 0.83 + i * 14, 'rgba(70,50,35,0.18)', 3);

  switch (scene.backdrop) {
    case 'arches': archFrame(ctx, scene); break;
    case 'atrium': {
      archFrame(ctx, scene, 2);
      for (let i = 0; i < 6; i++) {
        const x = 50 + i * 92;
        ctx.beginPath(); ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + 14, 60, x - 6, 118);
        ctx.strokeStyle = 'rgba(46,125,79,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
        leaf(ctx, x - 4, 60 + (i % 3) * 18, 20, 0.4, 'rgba(87,176,110,0.7)');
      }
      break;
    }
    case 'shelves': case 'vault': case 'herbarium': {
      archFrame(ctx, scene, 1);
      for (let r = 0; r < 4; r++) {
        const y = 92 + r * 82;
        ctx.fillStyle = 'rgba(120,85,55,0.55)'; ctx.fillRect(14, y, PANEL_W - 28, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(14, y, PANEL_W - 28, 2);
      }
      if (scene.backdrop === 'herbarium') {
        for (let i = 0; i < 5; i++) {
          ctx.strokeStyle = 'rgba(90,75,50,0.4)'; ctx.lineWidth = 2;
          ctx.strokeRect(36 + i * 104, 26, 72, 52);
          leaf(ctx, 62 + i * 104, 58, 26, -0.8, 'rgba(91,107,58,0.55)');
        }
      }
      break;
    }
    case 'grotto': {
      for (let i = 0; i < 9; i++) {
        const x = i * 68 + 20;
        ellipse(ctx, x, 26 + (i % 3) * 12, 52, 34, 0.2, 'rgba(120,130,120,0.4)');
      }
      ellipse(ctx, PANEL_W * 0.5, PANEL_H * 0.94, PANEL_W * 0.52, 46, 0, 'rgba(127,200,232,0.35)');
      archFrame(ctx, scene, 1);
      break;
    }
    case 'dome': {
      ctx.beginPath(); ctx.arc(PANEL_W / 2, PANEL_H * 0.86, PANEL_W * 0.54, Math.PI, 0);
      ctx.strokeStyle = 'rgba(140,110,70,0.55)'; ctx.lineWidth = 4; ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.arc(PANEL_W / 2, PANEL_H * 0.86, PANEL_W * 0.54 - Math.abs(i) * 34, Math.PI, 0);
        ctx.strokeStyle = 'rgba(140,110,70,0.3)'; ctx.lineWidth = 2; ctx.stroke();
      }
      circle(ctx, PANEL_W - 96, 74, 30, '#f28c28');
      break;
    }
    case 'pond': {
      archFrame(ctx, scene, 2);
      ellipse(ctx, PANEL_W / 2, PANEL_H * 0.68, PANEL_W * 0.46, PANEL_H * 0.3, 0, 'rgba(120,200,225,0.45)');
      const ph = reduced ? 0 : (tMs / 2400) % 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(PANEL_W * (0.3 + i * 0.2), PANEL_H * (0.6 + i * 0.07), 16 + ph * 26 + i * 8, 5 + ph * 8, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      break;
    }
    case 'rain': {
      archFrame(ctx, scene, 2);
      ctx.strokeStyle = 'rgba(90,160,200,0.4)'; ctx.lineWidth = 1.6;
      const off = reduced ? 0 : (tMs / 14) % 46;
      for (let i = 0; i < 34; i++) {
        const x = (i * 67) % PANEL_W;
        const y = ((i * 89) + off) % PANEL_H;
        line(ctx, x, y, x - 3, y + 13, 'rgba(90,160,200,0.4)', 1.6);
      }
      break;
    }
    case 'moon': {
      circle(ctx, PANEL_W - 92, 72, 30, '#f4f0e6');
      circle(ctx, PANEL_W - 104, 64, 26, scene.sky[0]);
      for (let i = 0; i < 26; i++) {
        const x = (i * 97) % PANEL_W, y = (i * 61) % 190;
        circle(ctx, x, y, i % 3 ? 1.4 : 2.2, 'rgba(255,255,255,0.8)');
      }
      archFrame(ctx, scene, 1);
      break;
    }
    case 'night': {
      for (let i = 0; i < 30; i++) {
        const x = (i * 83) % PANEL_W, y = (i * 47) % 150;
        circle(ctx, x, y, i % 4 ? 1.2 : 2, 'rgba(255,255,255,0.75)');
      }
      circle(ctx, 76, 62, 22, '#f4f0e6');
      circle(ctx, 86, 56, 19, scene.sky[0]);
      for (let r = 0; r < 4; r++) {
        const y = 96 + r * 82;
        ctx.fillStyle = 'rgba(16,22,40,0.55)'; ctx.fillRect(14, y, PANEL_W - 28, 7);
        ctx.fillStyle = 'rgba(242,193,78,0.25)'; ctx.fillRect(14, y, PANEL_W - 28, 2);
      }
      for (const [lx, ly] of [[120, 150], [300, 240], [452, 140], [210, 330], [410, 320]]) {
        const gg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
        gg.addColorStop(0, 'rgba(247,224,139,0.5)'); gg.addColorStop(1, 'rgba(247,224,139,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(lx, ly, 120, 0, Math.PI * 2); ctx.fill();
        circle(ctx, lx, ly, 5, '#f7e08b');
      }
      break;
    }
    case 'pollinator': {
      archFrame(ctx, scene, 1);
      ctx.strokeStyle = 'rgba(201,144,32,0.4)'; ctx.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 8; col++) {
          const cx = 44 + col * 68 + (row % 2 ? 34 : 0), cy = 52 + row * 56, r = 30;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
            const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.stroke();
          if ((row * 8 + col) % 5 === 0) { ctx.fillStyle = 'rgba(242,193,78,0.22)'; ctx.fill(); }
        }
      }
      for (let r = 0; r < 3; r++) {
        const y = 250 + r * 62;
        ctx.fillStyle = 'rgba(120,85,55,0.5)'; ctx.fillRect(14, y, PANEL_W - 28, 7);
      }
      break;
    }
    default: archFrame(ctx, scene);
  }
}
