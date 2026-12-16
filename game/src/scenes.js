// scenes.js — the 16 glasshouses of Lumen Botanica and their case chapters.
// Each scene carries its palette, backdrop, specimen roster, journal entry
// and story chapter; the gallery groups them into four wings. The Twilight
// Wing (scenes 12–15) adds aurora light, crystal glass, tide pools and a
// dusk observatory, with four specimen kinds of its own.

export const SCENES = [
  { name: 'Dawn Glasshouse', backdrop: 'arches', root: 261.6,
    sky: ['#fdf3d8', '#cfe8c9'], ground: '#8a6a4a', accent: '#c9a227', glass: '#eaf6ee',
    kinds: ['orchid', 'tulip', 'fern', 'pot', 'lantern', 'butterfly', 'label', 'wateringcan', 'sprout', 'hygrometer', 'seedjar', 'vine'],
    journal: { latin: 'Lumen vitrea dawnensis', fact: 'Its panes hum a soft chord when the first sunbeam lands.' } },
  { name: 'Orchid House', backdrop: 'shelves', root: 293.7,
    sky: ['#fbeef5', '#e8d5f0'], ground: '#6b4a5a', accent: '#e86aa8', glass: '#fdf0f6',
    kinds: ['orchid', 'lily', 'mushroom', 'label', 'sprayer', 'butterfly', 'pot', 'book', 'hygrometer', 'vine', 'seedjar', 'bee'],
    journal: { latin: 'Orchidea speculorum', fact: 'Every bloom here opens facing its twin across the aisle.' } },
  { name: 'Fern Grotto', backdrop: 'grotto', root: 246.9,
    sky: ['#dff2e2', '#b9dcc4'], ground: '#4a5d4a', accent: '#2e7d4f', glass: '#e6f4e8',
    kinds: ['fern', 'monstera', 'mushroom', 'stone', 'frog', 'snail', 'droplet', 'vine', 'sprout', 'label', 'basket', 'herb'],
    journal: { latin: 'Filix umbrae', fact: 'The grotto ferns unfurl one frond per keeper visit.' } },
  { name: 'Desert Dome', backdrop: 'dome', root: 329.6,
    sky: ['#fdf0d0', '#f7dcae'], ground: '#c9a06a', accent: '#e4572e', glass: '#fdf6e0',
    kinds: ['cactus', 'stone', 'sunflower', 'pot', 'label', 'hygrometer', 'snail', 'bell', 'seedjar', 'trowel', 'basket', 'bee'],
    journal: { latin: 'Cactus solis gemini', fact: 'Its spines cast two shadows at noon, one per twin pane.' } },
  { name: 'Koi Conservatory', backdrop: 'pond', root: 220.0,
    sky: ['#e2f2f8', '#c9e8dd'], ground: '#5a7d6b', accent: '#f28c28', glass: '#eaf7f2',
    kinds: ['koi', 'lotus', 'lily', 'frog', 'dragonfly', 'stone', 'lantern', 'label', 'droplet', 'fern', 'bell', 'vine'],
    journal: { latin: 'Cyprinus aurorae', fact: 'The oldest koi surfaces only when both panels agree.' } },
  { name: 'Seed Vault', backdrop: 'vault', root: 196.0,
    sky: ['#f5eeda', '#e3d3ae'], ground: '#7a6248', accent: '#8a5a3b', glass: '#f8f1de',
    kinds: ['seedjar', 'label', 'book', 'sprout', 'basket', 'hygrometer', 'trowel', 'pot', 'lantern', 'herb', 'stone', 'bell'],
    journal: { latin: 'Semen archivum', fact: 'Jar 13 holds seeds for a flower no one has named yet.' } },
  { name: 'Butterfly Atrium', backdrop: 'atrium', root: 311.1,
    sky: ['#eaf4fd', '#d8ecf7'], ground: '#6b8a5a', accent: '#b565d8', glass: '#f0f8fe',
    kinds: ['butterfly', 'dragonfly', 'bee', 'sunflower', 'tulip', 'herb', 'vine', 'lantern', 'label', 'droplet', 'fern', 'orchid'],
    journal: { latin: 'Papilio gemina', fact: 'Atrium butterflies trade flowers at every chime of the bell.' } },
  { name: 'Herbarium', backdrop: 'herbarium', root: 277.2,
    sky: ['#f3ecd9', '#e0d5b8'], ground: '#6b5d45', accent: '#5b6b3a', glass: '#f7f2e2',
    kinds: ['book', 'label', 'herb', 'fern', 'seedjar', 'mushroom', 'trowel', 'basket', 'hygrometer', 'stone', 'pot', 'sprout'],
    journal: { latin: 'Herba memorialis', fact: 'Pressed leaves here keep the scent of their first dawn.' } },
  { name: 'Rain Pavilion', backdrop: 'rain', root: 233.1,
    sky: ['#dceef5', '#c2dde8'], ground: '#54707a', accent: '#4a9dd8', glass: '#eaf6fb',
    kinds: ['droplet', 'frog', 'monstera', 'lotus', 'snail', 'wateringcan', 'sprayer', 'stone', 'vine', 'fern', 'label', 'lantern'],
    journal: { latin: 'Pluvia vitrea', fact: 'Rain on the pavilion roof spells the keeper\u2019s name in drops.' } },
  { name: 'Moon Garden', backdrop: 'moon', root: 207.7,
    sky: ['#e8ecf7', '#cdd8ee'], ground: '#4a5570', accent: '#c9d4f2', glass: '#eef1fa',
    kinds: ['lily', 'lotus', 'mushroom', 'lantern', 'bell', 'dragonfly', 'fern', 'stone', 'label', 'vine', 'orchid', 'droplet'],
    journal: { latin: 'Lunaria noctis', fact: 'Moon lilies bloom only in the panel you are not watching.' } },
  { name: 'Night Herbarium', backdrop: 'night', root: 185.0,
    sky: ['#232f52', '#3a4a78'], ground: '#2c3550', accent: '#f2c14e', glass: '#39466e',
    kinds: ['book', 'label', 'lantern', 'mushroom', 'fern', 'seedjar', 'bell', 'stone', 'herb', 'droplet', 'vine', 'hygrometer'],
    journal: { latin: 'Herba nocturna', fact: 'Pressed by lantern light, its leaves keep a silver edge.' } },
  { name: 'Pollinator Vault', backdrop: 'pollinator', root: 349.2,
    sky: ['#fdf6d8', '#f7e3a1'], ground: '#8a6a3a', accent: '#e8a020', glass: '#fdf3cf',
    kinds: ['bee', 'butterfly', 'sunflower', 'tulip', 'orchid', 'herb', 'lantern', 'label', 'seedjar', 'vine', 'droplet', 'basket'],
    journal: { latin: 'Apis archivum', fact: 'The vault bees file pollen by colour, never by flower.' } },
  { name: 'Aurora Canopy', backdrop: 'aurora', root: 174.6,
    sky: ['#1d2b4f', '#3d5a80'], ground: '#24344f', accent: '#7fe8c9', glass: '#2c4066',
    kinds: ['starflower', 'crystal', 'lantern', 'lily', 'fern', 'vine', 'label', 'droplet', 'bell', 'orchid', 'mushroom', 'hygrometer'],
    journal: { latin: 'Aurora vitrea', fact: 'Its canopy ribbons bend toward whichever pane the keeper reads first.' } },
  { name: 'Crystal Conservatory', backdrop: 'crystal', root: 261.6,
    sky: ['#e8f4f8', '#d3e6ee'], ground: '#5a707c', accent: '#6fc3df', glass: '#eef8fb',
    kinds: ['crystal', 'hourglass', 'seedjar', 'label', 'stone', 'fern', 'orchid', 'hygrometer', 'lantern', 'book', 'bell', 'sprout'],
    journal: { latin: 'Crystallum geminum', fact: 'Every shard here rings the same note as its twin, a breath later.' } },
  { name: 'Tidepool Terrace', backdrop: 'tidepool', root: 196.0,
    sky: ['#dff2ee', '#bfe3da'], ground: '#4f7268', accent: '#f28c6a', glass: '#e9f7f2',
    kinds: ['anemone', 'koi', 'lotus', 'frog', 'snail', 'stone', 'droplet', 'crystal', 'fern', 'label', 'lantern', 'dragonfly'],
    journal: { latin: 'Anemone aestus', fact: 'The terrace anemones count the tide in tentacles, never in hours.' } },
  { name: 'Dusk Observatory', backdrop: 'dusk', root: 155.6,
    sky: ['#3a2f5e', '#8a5a7a'], ground: '#3c3355', accent: '#f2c14e', glass: '#4a4066',
    kinds: ['starflower', 'hourglass', 'crystal', 'lantern', 'book', 'label', 'bell', 'mushroom', 'fern', 'vine', 'hygrometer', 'seedjar'],
    journal: { latin: 'Observatorium crepusculi', fact: 'Its hourglasses agree with the stars, and disagree with everyone else.' } },
];

// Four wings of the glasshouse, four scenes each, for the gallery.
export const WINGS = [
  { name: 'Dawn Wing', scenes: [0, 1, 2, 3], note: 'first light, boldest shifts' },
  { name: 'Still Wing', scenes: [4, 5, 6, 7], note: 'ponds, vaults and pressed leaves' },
  { name: 'Night Wing', scenes: [8, 9, 10, 11], note: 'rain, moonlight and lantern oil' },
  { name: 'Twilight Wing', scenes: [12, 13, 14, 15], note: 'aurora, crystal, tide pools, dusk' },
];
export function wingForScene(sceneIdx) {
  return WINGS.find((w) => w.scenes.includes(sceneIdx)) || WINGS[0];
}

// One chapter per scene: the case opens a new wing of the glasshouse.
export const CHAPTERS = [
  { title: 'The First Swap', story: 'At dawn the Dawn Glasshouse panes no longer agree, and the night log is missing a page. Someone on staff is swapping specimens between the twins. Find every shift, file the evidence, and name them.' },
  { title: 'Pink Is a Confession', story: 'The Orchid House blooms are the wrong pink — or the right pink in the wrong pots. Vera Vane swears she never touches colour after hours. The ledger will decide.' },
  { title: 'Stones Out of Place', story: 'In the Fern Grotto even the stones have moved, and Otto Omen was seen carrying a basket at midnight. Baskets are innocent. Registrars, less so.' },
  { title: 'Quarter-Turns at Noon', story: 'Every cactus in the Desert Dome leans a quarter-turn from yesterday. Tomas Turn calls it light-chasing. The shadows disagree.' },
  { title: 'The Koi Saw Something', story: 'The oldest koi surfaces only when both panes agree, and today it refuses. Whatever shifted in the Conservatory, the fish witnessed it.' },
  { title: 'Jar Thirteen', story: 'Seed Vault jar 13 holds seeds for a flower no one has named, and its label has been repainted. Mira Mott archives patterns. She also, perhaps, forges them.' },
  { title: 'Wings Over the Atrium', story: 'Butterflies trade flowers at every chime, so a shifted wing proves nothing — unless the pattern on the wing is new. Check the ledger twice.' },
  { title: 'Pressed and Swapped', story: 'Herbarium leaves keep the scent of their first dawn, but two pressed specimens have traded pages. Someone with archive keys is tidying history.' },
  { title: 'Rain Writes Names', story: 'Rain on the pavilion roof spells the keeper\u2019s name in drops, and this morning it spelled a different one. Ines Idle tends the buds here. Buds, and perhaps more.' },
  { title: 'Moonlight Alibis', story: 'Moon lilies bloom only in the pane you are not watching, which makes the Moon Garden the perfect room for a quiet swap. Five curators. One moon. No alibis.' },
  { title: 'Lanterns in the Stacks', story: 'The Night Herbarium is read by lantern light, and last night one lantern burned past closing. Whoever read there left the specimens turned.' },
  { title: 'The Vault of Bees', story: 'Vault bees file pollen by colour, never by flower — and the filing is wrong. The final chapter: close the case where the evidence is sweetest.' },
  { title: 'Ribbons Over the Canopy', story: 'The Twilight Wing opens under aurora ribbons that bend toward whichever pane is read first, and tonight they bend the wrong way. Starflowers have traded their sparkle counts. Someone followed the case into the new wing.' },
  { title: 'Shards That Ring Twice', story: 'Crystal Conservatory shards ring the same note as their twins a breath later, but this morning one shard rang early. Mira Mott calls it resonance. The hourglasses, politely, disagree.' },
  { title: 'Counting the Tide', story: 'Tidepool anemones count the tide in tentacles, and the count is off by two. Ines Idle tends the terrace buds. Tentacles, like buds, remember whose hand last touched them.' },
  { title: 'The Last Hourglass', story: 'In the Dusk Observatory every hourglass agrees with the stars — except one, which agrees with the night log\u2019s missing page. Sixteen chapters, five curators, one dusk left to name the swapper.' },
];
export function sceneByName(name) {
  return SCENES.find((s) => s.name === name) || null;
}
export function wingScenes(wingName) {
  const wing = WINGS.find((w) => w.name === wingName);
  return wing ? wing.scenes.map((i) => SCENES[i]) : [];
}

export function chapterFor(sceneIdx) {
  const c = CHAPTERS[sceneIdx] || CHAPTERS[0];
  return { n: sceneIdx + 1, scene: SCENES[sceneIdx]?.name || '', title: c.title, story: c.story };
}

// The specimen roster a gallery card quotes: distinct kinds on the roster,
// and whether the scene belongs to the Twilight Wing's own specimens.
export const TWILIGHT_KINDS = ['starflower', 'crystal', 'anemone', 'hourglass'];
export function sceneRoster(sceneIdx) {
  const scene = SCENES[sceneIdx];
  if (!scene) return { kinds: [], count: 0, twilightKinds: [] };
  return {
    kinds: [...scene.kinds],
    count: new Set(scene.kinds).size,
    twilightKinds: scene.kinds.filter((k) => TWILIGHT_KINDS.includes(k)),
  };
}
export function rosterLine(sceneIdx) {
  const r = sceneRoster(sceneIdx);
  return `${r.count} specimen kinds on the roster`;
}
