// specimens.js — the 36 specimen kinds that populate the twin panes.
// `flower` kinds can bloom and wilt, `detail` kinds carry a countable or
// readable detail (petals, dots, a hygrometer needle, label lines),
// `flip` kinds are asymmetric enough for a mirror difference, and
// `living` kinds animate with a phase shared by both panels. The Twilight
// Wing adds four kinds of its own: starflower, crystal, anemone, hourglass.

export const KINDS = {
  orchid:      { flower: true,  detail: 'petals', colors: ['#e86aa8', '#f4f0e6', '#b565d8', '#f2a65a'] },
  tulip:       { flower: true,  detail: 'petals', colors: ['#e4572e', '#f2c14e', '#e86aa8', '#f4f0e6'] },
  sunflower:   { flower: true,  detail: 'petals', colors: ['#f2c14e', '#f28c28', '#f7e08b', '#e4572e'] },
  lily:        { flower: true,  detail: 'petals', colors: ['#f4f0e6', '#f2a7c3', '#f2c14e', '#c9a7eb'] },
  lotus:       { flower: true,  detail: 'petals', colors: ['#f2a7c3', '#f4f0e6', '#e86aa8', '#f7c8d8'] },
  fern:        { living: 'sway', flip: true, colors: ['#2e7d4f', '#3f9e63', '#256b42', '#57b06e'] },
  monstera:    { living: 'sway', flip: true, detail: 'stripes', colors: ['#1f6f43', '#2e8b57', '#3f9e63', '#14532d'] },
  cactus:      { detail: 'spines', colors: ['#3f9e63', '#2e7d4f', '#57b06e', '#7fb069'] },
  bonsai:      { flip: true, colors: ['#2e7d4f', '#57b06e', '#1f6f43', '#8a5a3b'] },
  herb:        { living: 'sway', colors: ['#57b06e', '#3f9e63', '#7fb069', '#2e7d4f'] },
  mushroom:    { detail: 'dots', colors: ['#d64545', '#e8b04b', '#f4f0e6', '#b565d8'] },
  vine:        { living: 'sway', flip: true, colors: ['#2e7d4f', '#57b06e', '#3f9e63', '#7fb069'] },
  sprout:      { living: 'sway', flip: true, colors: ['#7fb069', '#57b06e', '#a7c957', '#3f9e63'] },
  pot:         { colors: ['#c96f4a', '#a85b3f', '#d98e6a', '#8a5a3b'] },
  seedjar:     { detail: 'lines', colors: ['#d9e6d0', '#f2e3b3', '#cfe3ea', '#f2d7c4'] },
  label:       { flip: true, detail: 'lines', colors: ['#f4f0e6', '#f2e3b3', '#e8f0e2', '#f7e8d8'] },
  wateringcan: { flip: true, colors: ['#4a7d8c', '#5b8e7d', '#c96f4a', '#7d6a4a'] },
  lantern:     { colors: ['#f2c14e', '#f28c28', '#f7e08b', '#e8b04b'] },
  hygrometer:  { detail: 'needle', colors: ['#f4f0e6', '#e8dcc3', '#dfe8dd', '#f2e3b3'] },
  sprayer:     { flip: true, colors: ['#5b8e7d', '#4a7d8c', '#c9a227', '#a85b3f'] },
  trowel:      { flip: true, colors: ['#9aa5a1', '#b08968', '#7d6a4a', '#6c757d'] },
  basket:      { colors: ['#b08968', '#c9a227', '#a85b3f', '#8a5a3b'] },
  book:        { flip: true, detail: 'lines', colors: ['#7d3c4a', '#2e5a6b', '#5b6b3a', '#8a5a3b'] },
  koi:         { living: 'swim', flip: true, colors: ['#f28c28', '#f4f0e6', '#e4572e', '#f2c14e'] },
  frog:        { living: 'bob', flip: true, colors: ['#57b06e', '#3f9e63', '#7fb069', '#2e7d4f'] },
  butterfly:   { living: 'flutter', flip: true, detail: 'dots', colors: ['#b565d8', '#4a7dd8', '#f28c28', '#e86aa8'] },
  dragonfly:   { living: 'flutter', flip: true, colors: ['#4a9dd8', '#57b06e', '#b565d8', '#f2c14e'] },
  bee:         { living: 'flutter', flip: true, detail: 'stripes', colors: ['#f2c14e', '#f28c28', '#f7e08b', '#e8b04b'] },
  snail:       { flip: true, colors: ['#c9a227', '#b08968', '#a7c957', '#d98e6a'] },
  stone:       { colors: ['#9aa5a1', '#b8beb9', '#8a938e', '#c9cdc9'] },
  bell:        { colors: ['#c9a227', '#e8b04b', '#b08968', '#f2c14e'] },
  droplet:     { living: 'drip', colors: ['#7fc8e8', '#a8d8ea', '#5ba8c9', '#cfeef8'] },
  starflower:  { flower: true,  detail: 'petals', colors: ['#b565d8', '#7fc8e8', '#f2a7c3', '#c9d4f2'] },
  crystal:     { flip: true, detail: 'dots', colors: ['#a8d8ea', '#c9a7eb', '#7fe8c9', '#f2a7c3'] },
  anemone:     { living: 'sway', detail: 'dots', colors: ['#f28c6a', '#e86aa8', '#b565d8', '#f2c14e'] },
  hourglass:   { flip: true, detail: 'lines', colors: ['#c9a227', '#f2c14e', '#8a5a3b', '#e8b04b'] },
};
export const KIND_IDS = Object.keys(KINDS);
export const FLOWER_KINDS = KIND_IDS.filter((k) => KINDS[k].flower);
export const DETAIL_KINDS = KIND_IDS.filter((k) => KINDS[k].detail);
export const FLIP_KINDS = KIND_IDS.filter((k) => KINDS[k].flip);

// Human names for slip sentences: "wateringcan" reads as "watering can".
export const KIND_NAMES = {
  orchid: 'orchid', tulip: 'tulip', sunflower: 'sunflower', lily: 'lily', lotus: 'lotus',
  fern: 'fern', monstera: 'monstera', cactus: 'cactus', bonsai: 'bonsai', herb: 'herb',
  mushroom: 'mushroom', vine: 'vine', sprout: 'sprout', pot: 'pot', seedjar: 'seed jar',
  label: 'specimen label', wateringcan: 'watering can', lantern: 'lantern',
  hygrometer: 'hygrometer', sprayer: 'sprayer', trowel: 'trowel', basket: 'basket',
  book: 'herbarium book', koi: 'koi', frog: 'frog', butterfly: 'butterfly',
  dragonfly: 'dragonfly', bee: 'bee', snail: 'snail', stone: 'stone', bell: 'bell',
  droplet: 'droplet', starflower: 'starflower', crystal: 'crystal',
  anemone: 'anemone', hourglass: 'hourglass',
};
export function kindName(kind) {
  return KIND_NAMES[kind] || kind;
}

// Palette colour names, so a recolour slip can say "tulip turned pink".
export const COLOR_NAMES = {
  '#e86aa8': 'pink', '#f4f0e6': 'cream', '#b565d8': 'violet', '#f2a65a': 'apricot',
  '#e4572e': 'ember red', '#f2c14e': 'gold', '#f28c28': 'orange', '#f7e08b': 'pale gold',
  '#f2a7c3': 'blush', '#c9a7eb': 'lilac', '#f7c8d8': 'pale pink', '#2e7d4f': 'deep green',
  '#3f9e63': 'leaf green', '#256b42': 'forest green', '#57b06e': 'fresh green',
  '#1f6f43': 'emerald', '#2e8b57': 'sea green', '#14532d': 'dark green', '#7fb069': 'sage',
  '#a7c957': 'lime', '#d64545': 'red', '#e8b04b': 'amber', '#c96f4a': 'terracotta',
  '#a85b3f': 'clay', '#d98e6a': 'peach clay', '#8a5a3b': 'bark brown', '#d9e6d0': 'pale mint',
  '#f2e3b3': 'parchment', '#cfe3ea': 'pale blue', '#f2d7c4': 'sand', '#e8f0e2': 'pale leaf',
  '#f7e8d8': 'ivory', '#4a7d8c': 'teal', '#5b8e7d': 'sage teal', '#7d6a4a': 'brass brown',
  '#e8dcc3': 'oat', '#dfe8dd': 'mist', '#c9a227': 'brass', '#9aa5a1': 'grey',
  '#b08968': 'tan', '#6c757d': 'slate', '#7d3c4a': 'wine', '#2e5a6b': 'deep teal',
  '#5b6b3a': 'moss', '#4a7dd8': 'blue', '#4a9dd8': 'sky blue', '#b8beb9': 'pale grey',
  '#8a938e': 'stone grey', '#c9cdc9': 'silver grey', '#7fc8e8': 'sky', '#a8d8ea': 'pale sky',
  '#5ba8c9': 'rain blue', '#cfeef8': 'ice', '#c9d4f2': 'moonlight',
  '#7fe8c9': 'aurora mint', '#f28c6a': 'coral',
};
export function colorName(hex) {
  return COLOR_NAMES[hex] || 'another colour';
}
export function specimenColorName(obj) {
  return colorName(KINDS[obj.kind].colors[obj.c]);
}

export const LIVING_KINDS = KIND_IDS.filter((k) => KINDS[k].living);
export function isLivingKind(kind) {
  return !!KINDS[kind]?.living;
}
// The Twilight Wing's own four kinds, counted for the Almanac and gallery.
export const TWILIGHT_SPECIMEN_KINDS = ['starflower', 'crystal', 'anemone', 'hourglass'];
export function specimenCatalogue() {
  return {
    kinds: KIND_IDS.length,
    flowers: FLOWER_KINDS.length,
    detailed: DETAIL_KINDS.length,
    living: LIVING_KINDS.length,
    twilight: TWILIGHT_SPECIMEN_KINDS.filter((k) => KINDS[k]).length,
  };
}
export function specimenSummary(kind) {
  const k = KINDS[kind];
  if (!k) return kindName(kind);
  const traits = [];
  if (k.flower) traits.push('flower');
  if (k.detail) traits.push(`detail: ${k.detail}`);
  if (k.living) traits.push(`living (${k.living})`);
  if (k.flip) traits.push('mirrorable');
  return `${kindName(kind)} — ${traits.join(', ') || 'still life'}`;
}
