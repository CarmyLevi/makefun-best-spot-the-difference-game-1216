// seededRng.js — deterministic randomness for replayable seeded hunts.
// Every hunt in Lumen Botanica grows from a seed string through hashSeed
// and mulberry32, so the same seed always rebuilds the byte-identical
// pair of panes and every seeded variant is a genuinely different hunt.

/** String hash (xmur3-style) -> uint32 seed. */
export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** mulberry32: small, fast, deterministic. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFrom(seedStr) {
  return mulberry32(hashSeed(String(seedStr)));
}

export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickFrom(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Integer in [lo, hi] from a seeded rng stream. */
export function rngInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** A fresh rng for one seeded variant of a hunt cell. */
export function variantRng(scene, tier, variant) {
  return rngFrom(`lb-hunt-${scene}-${tier}-v${variant}`);
}

// Small numeric helpers shared by the pure model modules.
export const r1 = (n) => Math.round(n * 10) / 10;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
