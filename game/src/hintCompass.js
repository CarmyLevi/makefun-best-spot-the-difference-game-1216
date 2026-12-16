// hintCompass.js — the Hint Compass: a wind and a distance, not a pin.
// When a hint is spent the compass reads the nearest hidden slip from
// where the keeper stands: one of eight winds (NE, S, NW...) and a
// rough distance (near, mid, far). It sharpens the glowing quarter
// without ever pointing at the last remaining difference — the same
// fairness rule the hint ring keeps.

import { PANEL_W, PANEL_H } from './huntState.js';
import { remainingDiffs } from './hintRing.js';
import { dist } from './seededRng.js';

// Screen y grows downward, so a positive dy blows south.
export const WINDS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export const NEAR_PX = 120;
export const MID_PX = 260;

export function directionFor(dx, dy) {
  if (dx === 0 && dy === 0) return 'here';
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return WINDS[((sector % 8) + 8) % 8];
}

export function distanceBand(d) {
  if (d < NEAR_PX) return 'near';
  if (d < MID_PX) return 'mid';
  return 'far';
}

export const PANE_CENTRE = { x: PANEL_W / 2, y: PANEL_H / 2 };

/**
 * Compass reading to the nearest remaining slip from `from` (the pane
 * centre unless the keeper just found one nearby). Null when one or
 * zero slips remain: hints never point at the last difference.
 */
export function compassFor(level, foundSet, from = PANE_CENTRE) {
  const rem = remainingDiffs(level, foundSet);
  if (rem.length <= 1) return null;
  let best = null;
  let bestD = Infinity;
  for (const d of rem) {
    const a = d.anchors[0];
    const dd = dist(a.x, a.y, from.x, from.y);
    if (dd < bestD) { bestD = dd; best = d; }
  }
  const a = best.anchors[0];
  const wind = directionFor(a.x - from.x, a.y - from.y);
  const band = distanceBand(bestD);
  return { diffId: best.id, wind, band, distance: bestD, label: `${wind} \u00B7 ${band}` };
}

/** Compass read from the last slip found: the keeper's own standing point. */
export function compassFromLastFind(level, foundOrder) {
  const last = level.diffs.find((d) => d.id === foundOrder[foundOrder.length - 1]);
  const from = last ? last.anchors[0] : PANE_CENTRE;
  return compassFor(level, new Set(foundOrder), from);
}

/** The needle angle for drawing the compass rose, radians, 0 = east. */
export function compassAngle(reading) {
  if (!reading) return null;
  const idx = WINDS.indexOf(reading.wind);
  return idx < 0 ? null : (idx * Math.PI) / 4;
}

export function compassLabel(level, foundSet, from = PANE_CENTRE) {
  const c = compassFor(level, foundSet, from);
  return c ? c.label : '\u2014';
}
