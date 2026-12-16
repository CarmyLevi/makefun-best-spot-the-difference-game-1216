// Lumen Botanica — canvas rendering. Every specimen is drawn from canvas
// primitives (no image assets), so each difference the model registers is
// exactly what the player sees. Living specimens take their phase from
// model.livingPhase, identical in both panels. v2 paints the two new
// mutations — ROTATE turns the whole specimen on its stem, PATTERN repaints
// its surface plain/hatched/spotted — and the two new backdrops: the
// lantern-lit Night Herbarium and the honeycombed Pollinator Vault.

import { KINDS, PANEL_W, PANEL_H, livingPhase, quadrantOf } from './model.js';

let OUTLINE = 'rgba(18,42,30,0.38)';
let OUTLINE_W = 1.4;

const FLYING = new Set(['butterfly', 'dragonfly', 'bee', 'droplet']);

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
}
function line(ctx, x1, y1, x2, y2, color, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function leaf(ctx, x, y, len, ang, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  line(ctx, 2, 0, len - 2, 0, OUTLINE, 1);
  ctx.restore();
}
function petal(ctx, x, y, len, wid, ang, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.restore();
}
function potShape(ctx, s, color) {
  const w = s * 0.62, h = s * 0.42, y = s * 0.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2, y - h); ctx.lineTo(w / 2, y - h);
  ctx.lineTo(w * 0.38, y); ctx.lineTo(-w * 0.38, y); ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 - 2, y - h - 5, w + 4, 6);
  ctx.strokeRect(-w / 2 - 2, y - h - 5, w + 4, 6);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-w / 2, y - h - 3, w, 3);
}
function stem(ctx, s, lean = 0) {
  line(ctx, lean, s * 0.18, 0, -s * 0.05, '#2e7d4f', 3);
  leaf(ctx, lean * 0.5, s * 0.08, s * 0.3, -0.5, '#3f9e63');
  leaf(ctx, lean * 0.5, s * 0.12, s * 0.26, Math.PI + 0.5, '#57b06e');
}
function flowerHead(ctx, o, color, style) {
  const s = o.s;
  const cy = -s * 0.22;
  if (!o.bloom) {
    // Closed bud: the BLOOM difference swaps this for the open head.
    ctx.beginPath();
    ctx.moveTo(0, cy - s * 0.3);
    ctx.quadraticCurveTo(s * 0.2, cy - s * 0.05, s * 0.12, cy + s * 0.16);
    ctx.quadraticCurveTo(0, cy + s * 0.24, -s * 0.12, cy + s * 0.16);
    ctx.quadraticCurveTo(-s * 0.2, cy - s * 0.05, 0, cy - s * 0.3);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
    line(ctx, 0, cy - s * 0.26, 0, cy + s * 0.18, OUTLINE, 1.2);
    leaf(ctx, -s * 0.05, cy + s * 0.2, s * 0.24, Math.PI * 0.75, '#2e7d4f');
    leaf(ctx, s * 0.05, cy + s * 0.2, s * 0.24, Math.PI * 0.25, '#2e7d4f');
    return;
  }
  const n = Math.max(4, o.detail || 6);
  if (style === 'sunflower') {
    for (let i = 0; i < n + 6; i++) petal(ctx, 0, cy, s * 0.34, s * 0.07, (i / (n + 6)) * Math.PI * 2, color);
    circle(ctx, 0, cy, s * 0.17, '#6b4a2a');
    for (let i = 0; i < 7; i++) circle(ctx, Math.cos(i * 2.4) * s * 0.09, cy + Math.sin(i * 2.4) * s * 0.09, 1.6, '#8a5a3b');
  } else if (style === 'tulip') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, cy - s * 0.22);
    ctx.quadraticCurveTo(-s * 0.22, cy + s * 0.18, 0, cy + s * 0.2);
    ctx.quadraticCurveTo(s * 0.22, cy + s * 0.18, s * 0.2, cy - s * 0.22);
    ctx.lineTo(s * 0.1, cy - s * 0.12); ctx.lineTo(0, cy - s * 0.24); ctx.lineTo(-s * 0.1, cy - s * 0.12);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
    line(ctx, 0, cy - s * 0.2, 0, cy + s * 0.16, OUTLINE, 1.2);
    for (let i = 1; i < n - 3; i++) line(ctx, -s * 0.2 + i * (s * 0.4 / (n - 3)), cy - s * 0.14, -s * 0.12 + i * (s * 0.24 / (n - 3)), cy + s * 0.12, OUTLINE, 0.8);
  } else if (style === 'orchid') {
    for (let i = 0; i < 3; i++) petal(ctx, 0, cy, s * 0.3, s * 0.13, -Math.PI / 2 + (i - 1) * 0.85, color);
    petal(ctx, 0, cy, s * 0.24, s * 0.1, Math.PI * 0.82, color);
    petal(ctx, 0, cy, s * 0.24, s * 0.1, Math.PI * 0.18, color);
    circle(ctx, 0, cy + s * 0.05, s * 0.09, '#8e2a5c');
    for (let i = 0; i < n - 3; i++) circle(ctx, (i - (n - 4) / 2) * 4, cy + s * 0.05, 1.3, '#f7e08b');
  } else { // lily / lotus: pointed petals in a star
    for (let i = 0; i < n; i++) petal(ctx, 0, cy, s * 0.32, s * 0.09, (i / n) * Math.PI * 2 - Math.PI / 2, color);
    circle(ctx, 0, cy, s * 0.08, '#f2c14e');
    for (let i = 0; i < 5; i++) line(ctx, 0, cy, Math.cos(i * 1.26) * s * 0.14, cy + Math.sin(i * 1.26) * s * 0.14, '#c9a227', 1.4);
  }
}

const PAINTERS = {
  orchid(ctx, o, c) { potShape(ctx, o.s, '#a85b3f'); stem(ctx, o.s, 3); flowerHead(ctx, o, c, 'orchid'); },
  tulip(ctx, o, c) { stem(ctx, o.s, -2); flowerHead(ctx, o, c, 'tulip'); },
  sunflower(ctx, o, c) { stem(ctx, o.s, 2); flowerHead(ctx, o, c, 'sunflower'); },
  lily(ctx, o, c) { stem(ctx, o.s, 0); flowerHead(ctx, o, c, 'lily'); },
  lotus(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.34, o.s * 0.42, o.s * 0.13, 0, '#3f9e63');
    flowerHead(ctx, { ...o, s: o.s }, c, 'lily');
  },
  fern(ctx, o, c) {
    for (let i = -2; i <= 2; i++) {
      const ang = -Math.PI / 2 + i * 0.42;
      const len = o.s * (0.52 - Math.abs(i) * 0.07);
      const x2 = Math.cos(ang) * len, y2 = o.s * 0.42 + Math.sin(ang) * len;
      ctx.beginPath(); ctx.moveTo(0, o.s * 0.42);
      ctx.quadraticCurveTo(Math.cos(ang) * len * 0.5, o.s * 0.42 + Math.sin(ang) * len * 0.6, x2, y2);
      ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.stroke();
      for (let k = 1; k <= 5; k++) {
        const t = k / 6;
        const px = Math.cos(ang) * len * t, py = o.s * 0.42 + Math.sin(ang) * len * t;
        line(ctx, px, py, px + Math.cos(ang - 0.9) * o.s * 0.13 * (1 - t * 0.5), py + Math.sin(ang - 0.9) * o.s * 0.13 * (1 - t * 0.5), c, 1.6);
        line(ctx, px, py, px + Math.cos(ang + 0.9) * o.s * 0.13 * (1 - t * 0.5), py + Math.sin(ang + 0.9) * o.s * 0.13 * (1 - t * 0.5), c, 1.6);
      }
    }
  },
  monstera(ctx, o, c) {
    line(ctx, 0, o.s * 0.45, 0, o.s * 0.05, '#2e7d4f', 3);
    ellipse(ctx, 0, -o.s * 0.14, o.s * 0.34, o.s * 0.4, 0.15, c);
    const slits = Math.max(2, o.detail || 3);
    for (let i = 0; i < slits; i++) {
      const y = -o.s * 0.34 + i * (o.s * 0.62 / slits);
      line(ctx, -o.s * 0.3, y, -o.s * 0.08, y + 4, '#dff2e2', 2.4);
      line(ctx, o.s * 0.3, y + 3, o.s * 0.08, y + 7, '#dff2e2', 2.4);
    }
    line(ctx, 0, -o.s * 0.5, 0, o.s * 0.2, OUTLINE, 1.2);
  },
  cactus(ctx, o, c) {
    potShape(ctx, o.s, '#c96f4a');
    ellipse(ctx, 0, -o.s * 0.08, o.s * 0.17, o.s * 0.34, 0, c);
    ellipse(ctx, -o.s * 0.28, -o.s * 0.02, o.s * 0.09, o.s * 0.18, 0, c);
    ellipse(ctx, o.s * 0.28, -o.s * 0.14, o.s * 0.09, o.s * 0.15, 0, c);
    const sp = Math.max(3, o.detail || 5);
    for (let i = 0; i < sp; i++) {
      const y = -o.s * 0.34 + i * (o.s * 0.5 / sp);
      line(ctx, -3, y, -8, y - 3, '#f4f0e6', 1.4);
      line(ctx, 3, y + 4, 8, y + 1, '#f4f0e6', 1.4);
    }
    circle(ctx, 0, -o.s * 0.44, o.s * 0.07, '#e86aa8');
  },
  bonsai(ctx, o, c) {
    potShape(ctx, o.s, '#4a7d8c');
    ctx.beginPath(); ctx.moveTo(0, o.s * 0.12);
    ctx.quadraticCurveTo(o.s * 0.14, -o.s * 0.1, o.s * 0.05, -o.s * 0.26);
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4.5; ctx.stroke();
    circle(ctx, o.s * 0.08, -o.s * 0.34, o.s * 0.2, c);
    circle(ctx, -o.s * 0.14, -o.s * 0.24, o.s * 0.15, c);
    circle(ctx, o.s * 0.24, -o.s * 0.2, o.s * 0.13, c);
  },
  herb(ctx, o, c) {
    potShape(ctx, o.s, '#8a5a3b');
    for (let i = -2; i <= 2; i++) leaf(ctx, i * 3, o.s * 0.1, o.s * 0.34, -Math.PI / 2 + i * 0.4, c);
  },
  mushroom(ctx, o, c) {
    ctx.fillStyle = '#f4f0e6';
    ctx.fillRect(-o.s * 0.09, -o.s * 0.02, o.s * 0.18, o.s * 0.44);
    ctx.strokeStyle = OUTLINE; ctx.strokeRect(-o.s * 0.09, -o.s * 0.02, o.s * 0.18, o.s * 0.44);
    ctx.beginPath(); ctx.arc(0, -o.s * 0.02, o.s * 0.36, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.stroke();
    const dots = Math.max(2, o.detail || 4);
    for (let i = 0; i < dots; i++) {
      const a = Math.PI + (i + 0.5) / dots * Math.PI;
      circle(ctx, Math.cos(a) * o.s * 0.22, -o.s * 0.02 + Math.sin(a) * o.s * 0.2, o.s * 0.055, '#f4f0e6');
    }
  },
  vine(ctx, o, c) {
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.5);
    ctx.bezierCurveTo(o.s * 0.3, -o.s * 0.2, -o.s * 0.3, o.s * 0.15, o.s * 0.05, o.s * 0.48);
    ctx.strokeStyle = c; ctx.lineWidth = 2.6; ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const y = -o.s * 0.38 + i * o.s * 0.2;
      leaf(ctx, Math.sin(i * 1.7) * o.s * 0.12, y, o.s * 0.26, i % 2 ? 0.3 : Math.PI - 0.3, c);
    }
  },
  sprout(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.4, o.s * 0.3, o.s * 0.1, 0, '#5a4030');
    line(ctx, 0, o.s * 0.4, 0, -o.s * 0.05, '#2e7d4f', 3);
    leaf(ctx, 0, -o.s * 0.05, o.s * 0.34, -0.6, c);
    leaf(ctx, 0, -o.s * 0.05, o.s * 0.3, Math.PI + 0.6, c);
  },
  pot(ctx, o, c) { potShape(ctx, o.s, c); leaf(ctx, 0, o.s * 0.08, o.s * 0.24, -1.1, '#57b06e'); leaf(ctx, 0, o.s * 0.08, o.s * 0.2, Math.PI + 1.1, '#3f9e63'); },
  seedjar(ctx, o, c) {
    const w = o.s * 0.5, h = o.s * 0.72;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6);
    ctx.fillStyle = c; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
    ctx.fillStyle = '#8a5a3b'; ctx.fillRect(-w / 2 - 2, -h / 2 - 6, w + 4, 7); ctx.strokeRect(-w / 2 - 2, -h / 2 - 6, w + 4, 7);
    for (let i = 0; i < 8; i++) circle(ctx, Math.sin(i * 2.7) * w * 0.3, h * 0.28 - (i % 3) * 5, 2.4, '#6b4a2a');
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(-w * 0.32, -h * 0.18, w * 0.64, h * 0.3); ctx.strokeRect(-w * 0.32, -h * 0.18, w * 0.64, h * 0.3);
    const lines = Math.max(2, o.detail || 3);
    for (let i = 0; i < lines; i++) line(ctx, -w * 0.24, -h * 0.1 + i * 5, w * 0.24, -h * 0.1 + i * 5, '#7a6248', 1.4);
  },
  label(ctx, o, c) {
    line(ctx, 0, o.s * 0.5, 0, -o.s * 0.05, '#8a5a3b', 3.4);
    ctx.beginPath(); ctx.roundRect(-o.s * 0.34, -o.s * 0.42, o.s * 0.68, o.s * 0.4, 4);
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    const lines = Math.max(2, o.detail || 3);
    for (let i = 0; i < lines; i++) line(ctx, -o.s * 0.24, -o.s * 0.3 + i * (o.s * 0.26 / lines), o.s * 0.24, -o.s * 0.3 + i * (o.s * 0.26 / lines), '#5a4a38', 1.6);
    circle(ctx, -o.s * 0.24, -o.s * 0.34, 2.2, '#c9a227');
  },
  wateringcan(ctx, o, c) {
    ellipse(ctx, -o.s * 0.05, o.s * 0.18, o.s * 0.3, o.s * 0.24, 0, c);
    ctx.beginPath(); ctx.moveTo(o.s * 0.18, o.s * 0.08); ctx.lineTo(o.s * 0.48, -o.s * 0.18); ctx.lineTo(o.s * 0.54, -o.s * 0.1); ctx.lineTo(o.s * 0.24, o.s * 0.2); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    ctx.beginPath(); ctx.arc(-o.s * 0.2, -o.s * 0.02, o.s * 0.2, Math.PI * 0.9, Math.PI * 2.05); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke();
    circle(ctx, -o.s * 0.05, -o.s * 0.08, o.s * 0.09, c);
    line(ctx, o.s * 0.52, -o.s * 0.08, o.s * 0.58, o.s * 0.02, '#7fc8e8', 2);
    line(ctx, o.s * 0.46, -o.s * 0.04, o.s * 0.5, o.s * 0.08, '#7fc8e8', 2);
  },
  lantern(ctx, o, c) {
    line(ctx, 0, -o.s * 0.5, 0, -o.s * 0.34, '#5a4a38', 2.4);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, o.s * 0.55);
    g.addColorStop(0, 'rgba(247,224,139,0.85)'); g.addColorStop(1, 'rgba(247,224,139,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, o.s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-o.s * 0.2, -o.s * 0.34, o.s * 0.4, o.s * 0.62, 8);
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    line(ctx, -o.s * 0.2, -o.s * 0.14, o.s * 0.2, -o.s * 0.14, OUTLINE, 1.4);
    line(ctx, -o.s * 0.2, o.s * 0.08, o.s * 0.2, o.s * 0.08, OUTLINE, 1.4);
    circle(ctx, 0, -o.s * 0.03, o.s * 0.09, '#fff3c4');
    ctx.fillStyle = '#5a4a38'; ctx.fillRect(-o.s * 0.14, o.s * 0.28, o.s * 0.28, 4);
  },
  hygrometer(ctx, o, c) {
    circle(ctx, 0, 0, o.s * 0.4, c);
    circle(ctx, 0, 0, o.s * 0.33, '#fdfaf0');
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
      line(ctx, Math.cos(a) * o.s * 0.26, Math.sin(a) * o.s * 0.26, Math.cos(a) * o.s * 0.31, Math.sin(a) * o.s * 0.31, '#5a4a38', 1.6);
    }
    const na = Math.PI * 0.75 + ((o.detail || 0) / 7) * Math.PI * 1.5;
    line(ctx, 0, 0, Math.cos(na) * o.s * 0.27, Math.sin(na) * o.s * 0.27, '#d64545', 2.6);
    circle(ctx, 0, 0, 3.4, '#5a4a38');
    line(ctx, 0, -o.s * 0.4, 0, -o.s * 0.52, '#8a5a3b', 3);
  },
  sprayer(ctx, o, c) {
    ctx.beginPath(); ctx.roundRect(-o.s * 0.2, -o.s * 0.05, o.s * 0.4, o.s * 0.52, 6);
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(-o.s * 0.13, o.s * 0.08, o.s * 0.26, o.s * 0.2); ctx.strokeRect(-o.s * 0.13, o.s * 0.08, o.s * 0.26, o.s * 0.2);
    ctx.beginPath(); ctx.moveTo(-o.s * 0.06, -o.s * 0.05); ctx.lineTo(-o.s * 0.06, -o.s * 0.2); ctx.lineTo(o.s * 0.3, -o.s * 0.24); ctx.lineTo(o.s * 0.3, -o.s * 0.14); ctx.lineTo(o.s * 0.06, -o.s * 0.12); ctx.lineTo(o.s * 0.06, -o.s * 0.05); ctx.closePath();
    ctx.fillStyle = '#5a4a38'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) line(ctx, o.s * 0.34, -o.s * 0.2 + i * 4, o.s * 0.46, -o.s * 0.24 + i * 5, '#7fc8e8', 1.6);
  },
  trowel(ctx, o, c) {
    ctx.save(); ctx.rotate(0.6);
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.5); ctx.quadraticCurveTo(o.s * 0.16, -o.s * 0.1, o.s * 0.08, o.s * 0.08); ctx.lineTo(-o.s * 0.08, o.s * 0.08); ctx.quadraticCurveTo(-o.s * 0.16, -o.s * 0.1, 0, -o.s * 0.5);
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    ctx.fillStyle = '#8a5a3b'; ctx.beginPath(); ctx.roundRect(-o.s * 0.07, o.s * 0.08, o.s * 0.14, o.s * 0.34, 5); ctx.fill(); ctx.stroke();
    ctx.restore();
  },
  basket(ctx, o, c) {
    ctx.beginPath(); ctx.moveTo(-o.s * 0.4, -o.s * 0.02); ctx.lineTo(o.s * 0.4, -o.s * 0.02); ctx.lineTo(o.s * 0.3, o.s * 0.44); ctx.lineTo(-o.s * 0.3, o.s * 0.44); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    for (let i = 1; i <= 3; i++) line(ctx, -o.s * 0.4 + i * 2, -o.s * 0.02 + i * o.s * 0.12, o.s * 0.4 - i * 2, -o.s * 0.02 + i * o.s * 0.12, OUTLINE, 1.2);
    ctx.beginPath(); ctx.arc(0, -o.s * 0.02, o.s * 0.34, Math.PI, 0); ctx.strokeStyle = c; ctx.lineWidth = 3.4; ctx.stroke();
    circle(ctx, -o.s * 0.18, -o.s * 0.12, o.s * 0.11, '#e86aa8');
    circle(ctx, o.s * 0.05, -o.s * 0.18, o.s * 0.12, '#f2c14e');
    circle(ctx, o.s * 0.24, -o.s * 0.1, o.s * 0.1, '#f4f0e6');
    leaf(ctx, -o.s * 0.05, -o.s * 0.06, o.s * 0.22, -0.4, '#57b06e');
  },
  book(ctx, o, c) {
    ctx.beginPath(); ctx.roundRect(-o.s * 0.3, -o.s * 0.4, o.s * 0.6, o.s * 0.8, 4);
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    ctx.fillStyle = '#f7f2e2'; ctx.fillRect(-o.s * 0.2, -o.s * 0.32, o.s * 0.44, o.s * 0.64); ctx.strokeRect(-o.s * 0.2, -o.s * 0.32, o.s * 0.44, o.s * 0.64);
    const lines = Math.max(2, o.detail || 3);
    for (let i = 0; i < lines; i++) line(ctx, -o.s * 0.14, -o.s * 0.22 + i * (o.s * 0.44 / lines), o.s * 0.18, -o.s * 0.22 + i * (o.s * 0.44 / lines), '#7a6248', 1.5);
    leaf(ctx, -o.s * 0.02, o.s * 0.16, o.s * 0.18, -0.7, '#57b06e');
  },
  koi(ctx, o, c) {
    ctx.beginPath(); ctx.moveTo(o.s * 0.42, 0);
    ctx.quadraticCurveTo(o.s * 0.1, -o.s * 0.22, -o.s * 0.24, -o.s * 0.1);
    ctx.quadraticCurveTo(-o.s * 0.42, 0, -o.s * 0.24, o.s * 0.1);
    ctx.quadraticCurveTo(o.s * 0.1, o.s * 0.22, o.s * 0.42, 0);
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-o.s * 0.36, 0); ctx.lineTo(-o.s * 0.56, -o.s * 0.2); ctx.lineTo(-o.s * 0.5, 0); ctx.lineTo(-o.s * 0.56, o.s * 0.2); ctx.closePath();
    ctx.fillStyle = c; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
    circle(ctx, o.s * 0.26, -o.s * 0.05, 2.6, '#22301f');
    circle(ctx, o.s * 0.05, o.s * 0.02, o.s * 0.09, '#f4f0e6');
    circle(ctx, -o.s * 0.16, -o.s * 0.04, o.s * 0.06, '#f4f0e6');
    line(ctx, o.s * 0.05, o.s * 0.14, -o.s * 0.05, o.s * 0.26, c, 3);
  },
  frog(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.14, o.s * 0.34, o.s * 0.26, 0, c);
    circle(ctx, -o.s * 0.16, -o.s * 0.14, o.s * 0.11, c);
    circle(ctx, o.s * 0.16, -o.s * 0.14, o.s * 0.11, c);
    circle(ctx, -o.s * 0.16, -o.s * 0.15, o.s * 0.055, '#fdfaf0');
    circle(ctx, o.s * 0.16, -o.s * 0.15, o.s * 0.055, '#fdfaf0');
    circle(ctx, -o.s * 0.16, -o.s * 0.15, 2.4, '#22301f');
    circle(ctx, o.s * 0.16, -o.s * 0.15, 2.4, '#22301f');
    ctx.beginPath(); ctx.arc(0, o.s * 0.08, o.s * 0.16, 0.3, Math.PI - 0.3); ctx.strokeStyle = '#22301f'; ctx.lineWidth = 2; ctx.stroke();
    ellipse(ctx, -o.s * 0.36, o.s * 0.3, o.s * 0.13, o.s * 0.08, 0.4, c);
    ellipse(ctx, o.s * 0.36, o.s * 0.3, o.s * 0.13, o.s * 0.08, -0.4, c);
    circle(ctx, -o.s * 0.08, o.s * 0.22, o.s * 0.05, '#a7c957');
    circle(ctx, o.s * 0.12, o.s * 0.3, o.s * 0.04, '#a7c957');
  },
  butterfly(ctx, o, c, ph) {
    const flap = 0.45 + (ph ? ph.wing : 0.5) * 0.55;
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.scale(dir * flap, 1);
      ellipse(ctx, o.s * 0.26, -o.s * 0.14, o.s * 0.26, o.s * 0.17, -0.5, c);
      ellipse(ctx, o.s * 0.22, o.s * 0.14, o.s * 0.2, o.s * 0.13, 0.5, c);
      const dots = Math.max(2, o.detail || 3);
      for (let i = 0; i < dots; i++) circle(ctx, o.s * (0.16 + i * 0.09), -o.s * 0.16 + (i % 2) * 5, 2.4, '#fdfaf0');
      ctx.restore();
    }
    ellipse(ctx, 0, 0, o.s * 0.07, o.s * 0.3, 0, '#3a2f3f');
    circle(ctx, 0, -o.s * 0.32, o.s * 0.08, '#3a2f3f');
    line(ctx, 0, -o.s * 0.36, -o.s * 0.16, -o.s * 0.5, '#3a2f3f', 1.6);
    line(ctx, 0, -o.s * 0.36, o.s * 0.16, -o.s * 0.5, '#3a2f3f', 1.6);
  },
  dragonfly(ctx, o, c, ph) {
    const flap = 0.6 + (ph ? ph.wing : 0.5) * 0.4;
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.scale(dir, 1); ctx.globalAlpha = 0.65;
      ellipse(ctx, o.s * 0.3, -o.s * 0.16, o.s * 0.3 * flap, o.s * 0.08, -0.35, '#cfeef8');
      ellipse(ctx, o.s * 0.28, o.s * 0.06, o.s * 0.26 * flap, o.s * 0.07, 0.3, '#cfeef8');
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    line(ctx, 0, -o.s * 0.3, 0, o.s * 0.44, c, 4);
    circle(ctx, 0, -o.s * 0.36, o.s * 0.09, c);
    circle(ctx, -o.s * 0.06, -o.s * 0.38, 2.6, '#22301f');
    circle(ctx, o.s * 0.06, -o.s * 0.38, 2.6, '#22301f');
    for (let i = 1; i <= 3; i++) line(ctx, -3, -o.s * 0.1 + i * o.s * 0.14, 3, -o.s * 0.1 + i * o.s * 0.14, OUTLINE, 1.4);
  },
  bee(ctx, o, c, ph) {
    const flap = 0.5 + (ph ? ph.wing : 0.5) * 0.5;
    ctx.globalAlpha = 0.7;
    ellipse(ctx, -o.s * 0.1, -o.s * 0.26, o.s * 0.2 * flap, o.s * 0.1, -0.6, '#eaf6fb');
    ellipse(ctx, o.s * 0.12, -o.s * 0.26, o.s * 0.2 * flap, o.s * 0.1, 0.6, '#eaf6fb');
    ctx.globalAlpha = 1;
    ellipse(ctx, 0, 0, o.s * 0.3, o.s * 0.22, 0, c);
    const stripes = Math.max(2, o.detail || 3);
    for (let i = 0; i < stripes; i++) {
      const x = -o.s * 0.14 + i * (o.s * 0.28 / stripes);
      line(ctx, x, -o.s * 0.18, x, o.s * 0.18, '#3a2f1f', 3.4);
    }
    circle(ctx, o.s * 0.24, -o.s * 0.06, 2.6, '#22301f');
    line(ctx, -o.s * 0.3, 0, -o.s * 0.42, 0, '#3a2f1f', 2.4);
  },
  snail(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.3, o.s * 0.38, o.s * 0.12, 0, '#d9c9a8');
    circle(ctx, -o.s * 0.08, -o.s * 0.02, o.s * 0.28, c);
    ctx.beginPath(); ctx.arc(-o.s * 0.08, -o.s * 0.02, o.s * 0.19, 0.4, Math.PI * 1.9); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(-o.s * 0.08, -o.s * 0.02, o.s * 0.1, 0.4, Math.PI * 1.9); ctx.stroke();
    circle(ctx, o.s * 0.34, o.s * 0.16, o.s * 0.1, '#d9c9a8');
    line(ctx, o.s * 0.36, o.s * 0.08, o.s * 0.44, -o.s * 0.1, '#b8a888', 2);
    line(ctx, o.s * 0.3, o.s * 0.08, o.s * 0.34, -o.s * 0.12, '#b8a888', 2);
    circle(ctx, o.s * 0.45, -o.s * 0.12, 2.6, '#3a2f1f');
    circle(ctx, o.s * 0.34, -o.s * 0.14, 2.6, '#3a2f1f');
  },
  stone(ctx, o, c) {
    ctx.beginPath();
    const pts = [[-0.42, 0.3], [-0.34, -0.12], [-0.08, -0.3], [0.22, -0.26], [0.42, 0.05], [0.36, 0.3]];
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px * o.s, py * o.s) : ctx.moveTo(px * o.s, py * o.s)));
    ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    line(ctx, -o.s * 0.2, -o.s * 0.08, o.s * 0.05, o.s * 0.02, 'rgba(255,255,255,0.55)', 2.4);
    leaf(ctx, o.s * 0.1, -o.s * 0.26, o.s * 0.2, -0.8, '#57b06e');
  },
  bell(ctx, o, c) {
    line(ctx, 0, -o.s * 0.5, 0, -o.s * 0.34, '#5a4a38', 2.6);
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.26, o.s * 0.2);
    ctx.quadraticCurveTo(-o.s * 0.24, -o.s * 0.3, 0, -o.s * 0.34);
    ctx.quadraticCurveTo(o.s * 0.24, -o.s * 0.3, o.s * 0.26, o.s * 0.2);
    ctx.lineTo(o.s * 0.32, o.s * 0.3); ctx.lineTo(-o.s * 0.32, o.s * 0.3); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    circle(ctx, 0, o.s * 0.36, o.s * 0.07, '#8a5a3b');
    line(ctx, -o.s * 0.18, -o.s * 0.05, -o.s * 0.12, o.s * 0.18, 'rgba(255,255,255,0.6)', 2.6);
    leaf(ctx, o.s * 0.12, -o.s * 0.32, o.s * 0.18, -0.5, '#57b06e');
  },
  droplet(ctx, o, c, ph) {
    const stretch = 1 + (ph ? ph.wing * 0.25 : 0);
    ctx.beginPath();
    ctx.moveTo(0, -o.s * 0.4 * stretch);
    ctx.quadraticCurveTo(o.s * 0.26, -o.s * 0.02, o.s * 0.24, o.s * 0.16);
    ctx.quadraticCurveTo(o.s * 0.2, o.s * 0.4, 0, o.s * 0.4);
    ctx.quadraticCurveTo(-o.s * 0.2, o.s * 0.4, -o.s * 0.24, o.s * 0.16);
    ctx.quadraticCurveTo(-o.s * 0.26, -o.s * 0.02, 0, -o.s * 0.4 * stretch);
    ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = OUTLINE; ctx.stroke();
    circle(ctx, -o.s * 0.08, o.s * 0.12, o.s * 0.06, 'rgba(255,255,255,0.75)');
  },
};

// ------------------------------------------------------------------ backdrops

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
  // Hanging leaves along the top beam: the glasshouse is overgrown, alive.
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 62;
    ctx.beginPath(); ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + 8, 26, x - 4, 44 + (i % 3) * 10);
    ctx.strokeStyle = 'rgba(46,125,79,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    leaf(ctx, x - 4, 40 + (i % 3) * 10, 18, 0.9, 'rgba(87,176,110,0.55)');
    leaf(ctx, x + 2, 30 + (i % 2) * 12, 15, Math.PI - 0.9, 'rgba(63,158,99,0.5)');
  }
  // Dawn sun glow, top-left, the glasshouse light source.
  const g = ctx.createRadialGradient(90, 70, 6, 90, 70, 190);
  g.addColorStop(0, 'rgba(255,236,170,0.9)'); g.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  circle(ctx, 90, 70, 26, '#f7e08b');
}

function drawBackdrop(ctx, scene, tMs, reduced) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, scene.sky[0]); g.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // Ground band with soil rows.
  ctx.fillStyle = scene.ground; ctx.globalAlpha = 0.46;
  ctx.fillRect(0, PANEL_H * 0.8, PANEL_W, PANEL_H * 0.2);
  ctx.globalAlpha = 1;
  // A soft vignette so specimens read at thumbnail size.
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
      // Night Herbarium: deep stacks read by lantern light. The panes stay
      // readable — lantern pools lift every shelf row.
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
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
        g.addColorStop(0, 'rgba(247,224,139,0.5)'); g.addColorStop(1, 'rgba(247,224,139,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 120, 0, Math.PI * 2); ctx.fill();
        circle(ctx, lx, ly, 5, '#f7e08b');
      }
      break;
    }
    case 'pollinator': {
      // Pollinator Vault: honeycomb glass over the seed shelves.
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

// ------------------------------------------------------------------ panel

function drawPattern(ctx, o) {
  // The PATTERN surface: plain (nothing), hatched (diagonal strokes) or
  // spotted (a dot grid), clipped to the specimen's body disc so it reads
  // as paint on the specimen, never as weather.
  if (!o.pattern) return;
  const r = o.s * 0.4;
  ctx.save();
  ctx.beginPath(); ctx.arc(0, -o.s * 0.04, r, 0, Math.PI * 2); ctx.clip();
  if (o.pattern === 1) {
    ctx.strokeStyle = 'rgba(24,36,28,0.42)'; ctx.lineWidth = 2.6;
    for (let x = -r * 1.4; x < r * 1.4; x += 7) {
      ctx.beginPath(); ctx.moveTo(x, -r); ctx.lineTo(x + r * 0.7, r); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,252,240,0.35)'; ctx.lineWidth = 1.2;
    for (let x = -r * 1.4 + 3; x < r * 1.4; x += 7) {
      ctx.beginPath(); ctx.moveTo(x, -r); ctx.lineTo(x + r * 0.7, r); ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(24,36,28,0.45)';
    for (let gy = -2; gy <= 2; gy++) {
      for (let gx = -2; gx <= 2; gx++) {
        ctx.beginPath();
        ctx.arc(gx * r * 0.38 + (gy % 2 ? r * 0.18 : 0), -o.s * 0.04 + gy * r * 0.38, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(255,252,240,0.5)';
    for (let gy = -2; gy <= 2; gy++) {
      for (let gx = -2; gx <= 2; gx++) {
        ctx.beginPath();
        ctx.arc(gx * r * 0.38 + (gy % 2 ? r * 0.18 : 0) - 1, -o.s * 0.04 + gy * r * 0.38 - 1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -o.s * 0.04, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(24,36,28,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
}

function drawObject(ctx, o, tMs, opts) {
  const ph = opts.livingOn ? livingPhase(o.kind, o.seed, tMs, opts.reducedMotion) : { dx: 0, dy: 0, rot: 0, wing: 0 };
  if (!FLYING.has(o.kind)) {
    ellipse(ctx, o.x + ph.dx, o.y + o.s * 0.46, o.s * 0.34, o.s * 0.09, 0, 'rgba(40,60,40,0.18)');
  }
  ctx.save();
  ctx.translate(o.x + ph.dx, o.y + ph.dy);
  // ROTATE: the model's quarter/half turn, on top of the living sway.
  ctx.rotate(ph.rot + (o.rot || 0));
  if (o.flip) ctx.scale(-1, 1);
  const paint = PAINTERS[o.kind];
  if (paint) paint(ctx, o, KINDS[o.kind].colors[o.c], ph);
  drawPattern(ctx, o);
  ctx.restore();
}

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
 * missMarks, finder, showQuadrantGrid}
 */
export function drawPanel(ctx, scene, objects, opts = {}) {
  const t = opts.t ?? 0;
  OUTLINE = opts.highContrast ? 'rgba(8,26,16,0.85)' : 'rgba(18,42,30,0.5)';
  OUTLINE_W = opts.highContrast ? 2.2 : 1.5;
  drawBackdrop(ctx, scene, t, opts.reducedMotion);
  const sorted = [...objects].sort((a, b) => a.y - b.y);
  for (const o of sorted) drawObject(ctx, o, t, opts);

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

export { quadrantOf };
