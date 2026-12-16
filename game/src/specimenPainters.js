// specimenPainters.js — every specimen drawn from canvas primitives.
// No image assets: each of the 36 kinds is painted by its own painter, so
// every difference the model registers is exactly what the player sees.
// The Twilight painters (starflower, crystal, anemone, hourglass) close
// the table: star petals, faceted shards, tentacle crowns, falling sand.
// Slip overlays live here too: tint washes, cast shadows, lantern glow,
// crescent phases, orbiting motes, wilted heads and vertical flips.

import { KINDS } from './specimens.js';
import { livingPhase } from './living.js';

let OUTLINE = 'rgba(18,42,30,0.5)';
let OUTLINE_W = 1.5;
export function setPaintOutline(highContrast) {
  OUTLINE = highContrast ? 'rgba(8,26,16,0.85)' : 'rgba(18,42,30,0.5)';
  OUTLINE_W = highContrast ? 2.2 : 1.5;
}

const FLYING = new Set(['butterfly', 'dragonfly', 'bee', 'droplet']);

export function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
}
export function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
}
export function line(ctx, x1, y1, x2, y2, color, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
export function leaf(ctx, x, y, len, ang, color) {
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
function wiltedColor(color) {
  // Dull a colour toward dry straw for a wilted head.
  const n = parseInt(color.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.55 + 150 * 0.45);
  const g = Math.round(((n >> 8) & 255) * 0.55 + 125 * 0.45);
  const b = Math.round((n & 255) * 0.55 + 80 * 0.45);
  return `rgb(${r},${g},${b})`;
}
function flowerHead(ctx, o, colorIn, style) {
  const s = o.s;
  const cy = -s * 0.22;
  const color = o.wilt ? wiltedColor(colorIn) : colorIn;
  ctx.save();
  if (o.wilt) { ctx.translate(0, cy + s * 0.1); ctx.rotate(0.85); ctx.translate(0, -(cy + s * 0.1)); }
  if (!o.bloom) {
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
    ctx.restore();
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
  } else {
    for (let i = 0; i < n; i++) petal(ctx, 0, cy, s * 0.32, s * 0.09, (i / n) * Math.PI * 2 - Math.PI / 2, color);
    circle(ctx, 0, cy, s * 0.08, '#f2c14e');
    for (let i = 0; i < 5; i++) line(ctx, 0, cy, Math.cos(i * 1.26) * s * 0.14, cy + Math.sin(i * 1.26) * s * 0.14, '#c9a227', 1.4);
  }
  if (o.wilt) leaf(ctx, s * 0.1, cy + s * 0.24, s * 0.22, 1.1, '#8a7a4a');
  ctx.restore();
}

const PAINTERS = {
  orchid(ctx, o, c) { potShape(ctx, o.s, '#a85b3f'); stem(ctx, o.s, 3); flowerHead(ctx, o, c, 'orchid'); },
  tulip(ctx, o, c) { stem(ctx, o.s, -2); flowerHead(ctx, o, c, 'tulip'); },
  sunflower(ctx, o, c) { stem(ctx, o.s, 2); flowerHead(ctx, o, c, 'sunflower'); },
  lily(ctx, o, c) { stem(ctx, o.s, 0); flowerHead(ctx, o, c, 'lily'); },
  lotus(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.34, o.s * 0.42, o.s * 0.13, 0, '#3f9e63');
    flowerHead(ctx, o, c, 'lily');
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
  starflower(ctx, o, c) {
    stem(ctx, o.s, 1);
    if (!o.bloom || o.wilt) { flowerHead(ctx, o, c, 'lily'); return; }
    const cy = -o.s * 0.22;
    const n = Math.max(4, o.detail || 6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      petal(ctx, 0, cy, o.s * 0.42, o.s * 0.055, a, c);
      circle(ctx, Math.cos(a) * o.s * 0.42, cy + Math.sin(a) * o.s * 0.42, 2.2, '#f7e08b');
    }
    circle(ctx, 0, cy, o.s * 0.1, '#f2c14e');
    circle(ctx, 0, cy, o.s * 0.045, '#fff3c4');
  },
  crystal(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.4, o.s * 0.36, o.s * 0.1, 0, '#8a938e');
    const shard = (x, h, w, tilt) => {
      ctx.save(); ctx.translate(x, o.s * 0.4); ctx.rotate(tilt);
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h * 0.62); ctx.lineTo(0, -h); ctx.lineTo(w / 2, -h * 0.62); ctx.lineTo(w / 2, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.globalAlpha = 0.82; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = OUTLINE_W; ctx.stroke();
      line(ctx, 0, -h, 0, -h * 0.1, 'rgba(255,255,255,0.65)', 1.6);
      line(ctx, -w / 2, -h * 0.62, w / 2, -h * 0.62, 'rgba(255,255,255,0.5)', 1.2);
      ctx.restore();
    };
    shard(0, o.s * 0.88, o.s * 0.34, 0);
    shard(-o.s * 0.24, o.s * 0.56, o.s * 0.24, -0.22);
    shard(o.s * 0.25, o.s * 0.66, o.s * 0.26, 0.18);
    const dots = Math.max(2, o.detail || 3);
    for (let i = 0; i < dots; i++) {
      const x = Math.sin(i * 2.9) * o.s * 0.2, y = -o.s * 0.32 + (i % 3) * o.s * 0.18;
      line(ctx, x - 4, y, x + 4, y, '#fff3c4', 1.8);
      line(ctx, x, y - 4, x, y + 4, '#fff3c4', 1.8);
    }
  },
  anemone(ctx, o, c) {
    ellipse(ctx, 0, o.s * 0.36, o.s * 0.38, o.s * 0.16, 0, '#7a5a4a');
    ellipse(ctx, 0, o.s * 0.28, o.s * 0.3, o.s * 0.12, 0, c);
    const tips = Math.max(2, o.detail || 3);
    const tentacles = 4 + tips;
    for (let i = 0; i < tentacles; i++) {
      const t = tentacles === 1 ? 0.5 : i / (tentacles - 1);
      const bx = (t - 0.5) * o.s * 0.52;
      const sway = Math.sin(i * 1.9) * o.s * 0.06;
      ctx.beginPath(); ctx.moveTo(bx, o.s * 0.26);
      ctx.quadraticCurveTo(bx + sway, -o.s * 0.02, bx + sway * 1.8, -o.s * 0.3 - (i % 3) * o.s * 0.05);
      ctx.strokeStyle = c; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
      circle(ctx, bx + sway * 1.8, -o.s * 0.32 - (i % 3) * o.s * 0.05, 3, '#fdfaf0');
    }
    for (let i = 0; i < tips; i++) circle(ctx, (i - (tips - 1) / 2) * o.s * 0.13, o.s * 0.18, 2.6, '#fdfaf0');
  },
  hourglass(ctx, o, c) {
    const w = o.s * 0.52, h = o.s * 0.86;
    ctx.fillStyle = c;
    ctx.fillRect(-w / 2 - 4, -h / 2 - 6, w + 8, 7); ctx.strokeStyle = OUTLINE; ctx.strokeRect(-w / 2 - 4, -h / 2 - 6, w + 8, 7);
    ctx.fillRect(-w / 2 - 4, h / 2 - 1, w + 8, 7); ctx.strokeRect(-w / 2 - 4, h / 2 - 1, w + 8, 7);
    line(ctx, -w / 2, -h / 2, -w / 2, h / 2, c, 3.4);
    line(ctx, w / 2, -h / 2, w / 2, h / 2, c, 3.4);
    ctx.beginPath();
    ctx.moveTo(-w * 0.36, -h / 2 + 2); ctx.lineTo(w * 0.36, -h / 2 + 2); ctx.lineTo(0, -2); ctx.closePath();
    ctx.fillStyle = 'rgba(207,238,248,0.55)'; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.lineTo(w * 0.36, h / 2 - 2); ctx.lineTo(-w * 0.36, h / 2 - 2); ctx.closePath();
    ctx.fillStyle = 'rgba(207,238,248,0.55)'; ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -h / 2 + 6); ctx.lineTo(w * 0.2, -h / 2 + 6); ctx.lineTo(0, -4); ctx.closePath();
    ctx.fillStyle = '#f2c14e'; ctx.fill();
    line(ctx, 0, -3, 0, h * 0.22, '#f2c14e', 2);
    ctx.beginPath();
    ctx.moveTo(-w * 0.24, h / 2 - 4); ctx.quadraticCurveTo(0, h * 0.18, w * 0.24, h / 2 - 4); ctx.closePath();
    ctx.fillStyle = '#f2c14e'; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    const lines = Math.max(2, o.detail || 3);
    for (let i = 0; i < lines; i++) line(ctx, -w * 0.16, h * 0.3 + i * 4, w * 0.16, h * 0.3 + i * 4, '#8a6a1a', 1.3);
  },
};

// ------------------------------------------------------------------ slip overlays

function drawPattern(ctx, o) {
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

function drawTint(ctx, o) {
  if (!o.tint) return;
  const r = o.s * 0.46;
  ctx.save();
  ctx.beginPath(); ctx.arc(0, -o.s * 0.04, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = o.tint === 2 ? 'rgba(74,125,216,0.30)' : 'rgba(242,140,40,0.30)';
  ctx.fillRect(-r, -r - o.s * 0.04, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -o.s * 0.04, r, 0, Math.PI * 2);
  ctx.strokeStyle = o.tint === 2 ? 'rgba(74,125,216,0.45)' : 'rgba(242,140,40,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawGlowHalo(ctx, o) {
  if (!o.glow) return;
  const g = ctx.createRadialGradient(0, -o.s * 0.05, 2, 0, -o.s * 0.05, o.s * 0.75);
  g.addColorStop(0, 'rgba(247,224,139,0.85)');
  g.addColorStop(0.55, 'rgba(247,224,139,0.35)');
  g.addColorStop(1, 'rgba(247,224,139,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -o.s * 0.05, o.s * 0.75, 0, Math.PI * 2); ctx.fill();
}

function drawPhaseCrescent(ctx, o) {
  if (!o.phaseMark) return;
  const cx = o.s * 0.34, cy = -o.s * 0.38, r = o.s * 0.16;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f0e6'; ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.3; ctx.stroke();
  const off = ((o.phase % 8) / 8 - 0.5) * r * 1.7;
  ctx.beginPath(); ctx.arc(cx + off, cy - r * 0.15, r * 0.86, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(70,95,80,0.55)'; ctx.fill();
}

function drawOrbit(ctx, o) {
  if (o.orbit === null || o.orbit === undefined) return;
  const rx = o.s * 0.52, ry = o.s * 0.2;
  ctx.beginPath(); ctx.ellipse(0, -o.s * 0.05, rx, ry, -0.25, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(90,110,95,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  const a = (o.orbit % 4) * Math.PI / 2 - 0.25;
  const mx = Math.cos(a) * rx, my = -o.s * 0.05 + Math.sin(a) * ry;
  circle(ctx, mx, my, Math.max(3, o.s * 0.09), '#f2c14e');
}

/** The painter table's coverage: every catalogue kind has a painter. */
export function painterKinds() {
  return Object.keys(PAINTERS);
}
export function hasPainter(kind) {
  return typeof PAINTERS[kind] === 'function';
}

/** Draw one specimen centred at (x, y) — the codex's before/after pairs. */
export function drawSpecimenAt(ctx, o, x, y, tMs = 1400) {
  drawSpecimen(ctx, { ...o, x, y }, tMs, { livingOn: false });
}

/** Draw one specimen at its panel position, slip overlays included. */
export function drawSpecimen(ctx, o, tMs, opts = {}) {
  const ph = opts.livingOn ? livingPhase(o.kind, o.seed, tMs, opts.reducedMotion) : { dx: 0, dy: 0, rot: 0, wing: 0 };
  if (!FLYING.has(o.kind)) {
    if (o.shadow) {
      // The slipped cast shadow: slid sideways, longer and darker.
      ellipse(ctx, o.x + ph.dx + o.s * 0.38, o.y + o.s * 0.47, o.s * 0.44, o.s * 0.09, 0, 'rgba(24,36,28,0.4)');
    } else {
      ellipse(ctx, o.x + ph.dx, o.y + o.s * 0.46, o.s * 0.34, o.s * 0.09, 0, 'rgba(40,60,40,0.18)');
    }
  }
  ctx.save();
  ctx.translate(o.x + ph.dx, o.y + ph.dy);
  drawGlowHalo(ctx, o);
  ctx.rotate(ph.rot + (o.rot || 0));
  if (o.flip) ctx.scale(-1, 1);
  if (o.vflip) ctx.scale(1, -1);
  const paint = PAINTERS[o.kind];
  if (paint) paint(ctx, o, KINDS[o.kind].colors[o.c], ph);
  drawPattern(ctx, o);
  drawTint(ctx, o);
  ctx.restore();
  ctx.save();
  ctx.translate(o.x + ph.dx, o.y + ph.dy);
  drawPhaseCrescent(ctx, o);
  drawOrbit(ctx, o);
  ctx.restore();
}
