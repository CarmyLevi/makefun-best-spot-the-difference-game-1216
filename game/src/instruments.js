// instruments.js — the Keeper's Instruments: six tools on the hunt HUD.
// The catalogue the Gallery panel quotes and the play screen wires up:
// a Combo Meter that climbs x1-x5, a Chime Ladder that rings higher
// with it, a Fuse Rewind banked at x4, a Mirror Twin for every hunt,
// a Par Bar grading the keeper's pace, and a Hint Compass that reads
// a wind and a distance. Each instrument's rules live in its own
// module; this file only names them.

export const INSTRUMENTS = [
  { id: 'combo', name: 'Combo Meter', module: 'comboMeter.js', blurb: 'finds in a row climb x1\u2013x5, a miss breaks the chain' },
  { id: 'chime', name: 'Chime Ladder', module: 'chimeLadder.js', blurb: 'pentatonic glass chimes, the 4th find rings the rewind' },
  { id: 'rewind', name: 'Fuse Rewind', module: 'fuseRewind.js', blurb: 'combo x4 banks +15s of lantern oil, once per hunt' },
  { id: 'mirror', name: 'Mirror Twin', module: 'mirrorPane.js', blurb: 'every hunt mirrored: 2,304 ways to play' },
  { id: 'par', name: 'Par Bar', module: 'parBar.js', blurb: 'par time per hunt with a live S/A/B/C grade pace' },
  { id: 'compass', name: 'Hint Compass', module: 'hintCompass.js', blurb: 'wind + distance to the nearest hidden slip' },
];

export function instrumentById(id) {
  return INSTRUMENTS.find((i) => i.id === id) || null;
}

/** Gallery rows: name + blurb per instrument, with the keeper's records. */
export function instrumentsForGallery(save = null) {
  return INSTRUMENTS.map((i) => ({
    ...i,
    record: !save ? null
      : i.id === 'combo' ? (save.bestCombo ? `best x${save.bestCombo}` : null)
      : i.id === 'rewind' ? (save.rewindsUsed ? `${save.rewindsUsed} spent` : null)
      : i.id === 'mirror' ? (save.mirrorClears ? `${save.mirrorClears} cleared` : null)
      : null,
  }));
}

export function instrumentsLine() {
  return `${INSTRUMENTS.length} Keeper instruments: ${INSTRUMENTS.map((i) => i.name).join(' \u00B7 ')}`;
}
