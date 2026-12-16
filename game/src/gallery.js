// gallery.js — the gallery data: 12 glasshouses in three wings, each with
// 72 seeded hunts across six tiers of rising difficulty. The tier ladder
// is the difficulty ramp made visible: more slips, smaller specimens,
// shorter fuses and subtler kinds the higher the keeper climbs.

import { SCENES, WINGS, wingForScene } from './scenes.js';
import { TIERS, tierParams } from './huntState.js';
import { HUNTS_TOTAL, DIFFS_TOTAL, HUNTS_PER_SCENE, VARIANTS_PER_CELL } from './modes.js';
import { DIFF_KINDS } from './kinds.js';

export function galleryData(save = null) {
  const scenes = SCENES.map((scene, i) => {
    let stars = 0;
    if (save) for (let t = 0; t < TIERS.length; t++) stars += save.stars[`${i}-${t}`] || 0;
    return {
      scene: i,
      name: scene.name,
      backdrop: scene.backdrop,
      accent: scene.accent,
      wing: wingForScene(i).name,
      hunts: HUNTS_PER_SCENE,
      tiers: TIERS.map((t, ti) => ({ tier: ti, name: t.name, diffs: t.diffs, fuseSec: t.fuseSec, variants: VARIANTS_PER_CELL })),
      stars,
      latin: scene.journal.latin,
    };
  });
  return {
    scenes,
    wings: WINGS.map((w) => ({ ...w, hunts: w.scenes.length * HUNTS_PER_SCENE })),
    ladder: TIERS.map((t, ti) => ({
      tier: ti,
      name: t.name,
      diffs: t.diffs,
      fuseSec: t.fuseSec,
      note: t.note,
      minSize: tierParams(ti).minSize,
      maxSize: tierParams(ti).maxSize,
      subtleKinds: tierParams(ti).subtleKinds,
    })),
    totals: {
      scenes: SCENES.length,
      hunts: HUNTS_TOTAL,
      differences: DIFFS_TOTAL,
      slipKinds: DIFF_KINDS.length,
      tiers: TIERS.length,
      variantsPerCell: VARIANTS_PER_CELL,
    },
  };
}

export function wingTotals() {
  return galleryData().wings.map((w) => ({ name: w.name, scenes: w.scenes.length, hunts: w.hunts, note: w.note }));
}

export function galleryTotalsLine() {
  const t = galleryData().totals;
  return `${t.scenes} glasshouses \u00B7 ${t.hunts} seeded hunts \u00B7 ${t.differences.toLocaleString('en-US')} differences \u00B7 ${t.slipKinds} named slips`;
}
