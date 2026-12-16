// gallery.js — the gallery data: 16 glasshouses in four wings, each with
// 72 seeded hunts across six tiers of rising difficulty, a Mirror Twin
// for every hunt (144 ways to play per glasshouse), and a specimen
// roster of its own. The tier ladder is the difficulty ramp made visible:
// more slips, smaller specimens, shorter fuses and subtler kinds the
// higher the keeper climbs. Scale totals live in almanac.js.

import { SCENES, WINGS, wingForScene, sceneRoster } from './scenes.js';
import { TIERS, tierParams } from './huntState.js';
import { HUNTS_TOTAL, DIFFS_TOTAL, HUNTS_PER_SCENE, VARIANTS_PER_CELL } from './modes.js';
import { DIFF_KINDS } from './kinds.js';

export function galleryData(save = null) {
  const scenes = SCENES.map((scene, i) => {
    let stars = 0;
    if (save) for (let t = 0; t < TIERS.length; t++) stars += save.stars[`${i}-${t}`] || 0;
    const roster = sceneRoster(i);
    return {
      scene: i,
      name: scene.name,
      backdrop: scene.backdrop,
      accent: scene.accent,
      wing: wingForScene(i).name,
      hunts: HUNTS_PER_SCENE,
      ways: HUNTS_PER_SCENE * 2, // hunts + their mirror twins
      rosterCount: roster.count,
      rosterKinds: roster.kinds,
      twilightKinds: roster.twilightKinds,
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
      wings: WINGS.length,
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
  return `${t.scenes} glasshouses \u00B7 ${t.hunts.toLocaleString('en-US')} seeded hunts + mirror twins \u00B7 ${t.differences.toLocaleString('en-US')} differences \u00B7 ${t.slipKinds} rated slips`;
}

/** Scenes grouped wing by wing, in gallery reading order (one row per wing). */
export function galleryByWing(save = null) {
  const data = galleryData(save);
  return data.wings.map((w) => ({
    ...w,
    cards: w.scenes.map((i) => data.scenes[i]),
  }));
}
