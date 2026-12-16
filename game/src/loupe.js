// loupe.js — the magnifier loupe: lens geometry for close inspection.
// The loupe follows the pointer over either pane at 2.2x; the wide
// magnifier tool (60 journal stars) widens the lens. Pure geometry here,
// the drawing lives with the play screen.

export const LOUPE_ZOOM = 2.2;
export const LOUPE_RADIUS = 92;
export const LOUPE_RADIUS_WIDE = 118;

export function loupeRadius(wideMagnifier) {
  return wideMagnifier ? LOUPE_RADIUS_WIDE : LOUPE_RADIUS;
}

/** Source square (in offscreen 2x pixels) the lens magnifies. */
export function loupeSourceRect(panelPos, panelRect, view, wideMagnifier) {
  const lensR = loupeRadius(wideMagnifier);
  const srcW = (lensR * 2 / panelRect.w) * view.w / LOUPE_ZOOM * 2;
  return {
    sx: panelPos.x * 2 - srcW / 2,
    sy: panelPos.y * 2 - srcW / 2,
    sw: srcW,
    sh: srcW,
    lensR,
  };
}

/** Is a screen point inside the loupe lens centred at (cx, cy)? */
export function loupeContains(cx, cy, x, y, wideMagnifier) {
  return Math.hypot(x - cx, y - cy) <= loupeRadius(wideMagnifier);
}

export function loupeLabel(on) {
  return on ? 'Magnifier: on' : 'Magnifier (M)';
}
