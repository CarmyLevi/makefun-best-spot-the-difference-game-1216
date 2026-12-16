# Lumen Botanica — The Swapped Specimens: 20 Named Slips, 864 Seeded Hunts

**12 glasshouses · 864 seeded hunts · 20 named slips · 8 modes · fuse-timer verdicts · gallery & codex**

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/CarmyLevi/makefun-best-spot-the-difference-game-1216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/CarmyLevi/makefun-best-spot-the-difference-game-1216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Each dawn, the twin glass panes of the Lumen Botanica glasshouse shift a
little: a bud blooms a day early, a butterfly trades flowers, two specimen
labels change places. This season it is no accident — someone on the
curator staff is swapping specimens between the panes, and each of the five
curators leaves a signature hand. You are the keeper-detective. Spot every
slip before the lantern oil runs out, file it by name in the Evidence
Ledger, and deliver your Verdict: name the curator the evidence points to.

Every hunt is generated procedurally from a seed (canvas primitives only,
no image assets, fully offline), so each difference is registered in the
game model and verified by the self-test before a player ever sees it.
12 glasshouses × 6 tiers × 12 seeded variants = **864 hunts** holding
**5,760 differences**, each one a genuinely different placement.

## How to play

- Click or tap a difference on **either** pane. Found differences get a
  numbered badge (shape + number, colourblind-safe; a plain gold ring is one
  toggle away). The big counter always shows how many remain.
- **The lantern-oil fuse burns while you hunt**: a shrinking oil bar, a
  draining lantern jar and a countdown in the frame. Clear the pair for a
  fuse bonus (oil left × 2); run dry and the hunt ends in a **partial
  verdict** judged on the slips you filed (+150 / −50). Higher tiers burn
  shorter fuses: 150s at Sprout down to 75s at Master Keeper.
- Every find files a **named slip** in the Evidence Ledger — “tulip turned
  pink”, “sunflower petals: 7→5”, “twin bees no longer match” — tagged to
  the curator whose signature it bears. Count the ledger and the verdict
  is deducible, never a guess; a tie at the top accuses fairly.
- Scroll to zoom both panes together, drag to pan, press **M** for the
  magnifier loupe, hold **B** (or toggle Blink Compare) to flicker the
  right pane back to the original.
- Hints come in two stages: first the quarter of the pane glows, then the
  specimen is ringed. A free pity hint arrives after 6 misses or 45 stuck
  seconds. Hints never point at the last remaining difference.
- Keyboard: arrows move the finder (Shift = fast), Tab switches pane,
  Enter/Space marks, H = hint, M = loupe, B = peek at the original.
- Scoring is itemised on screen and sums exactly: finds ×100, streak bonus
  +15 per streak step, miss −25, hint −40, fuse bonus, verdict +300/−100.
  Three stars means at most one miss and no hints.

## The 20 named slips (the Codex)

The in-game **Codex of 20 Named Slips** catalogues every shift a curator
can leave, each with a real before/after specimen pair and its signing
curator. All 20 are implemented in the generator:

| Curator | Signature slips |
|---|---|
| Vera Vane, Head of Colour | recolor, tint, resize, glow |
| Tomas Turn, Keeper of Angles | rotate, mirror, flip, orbit |
| Mira Mott, Pattern Archivist | pattern, count, detail, phase |
| Otto Omen, Night Registrar | swap, move, vanish, pair-break |
| Ines Idle, Bud Tender | bloom, wilt, duplicate, shadow |

Subtle slips (tint, count, detail, wilt, pattern, phase, shadow, glow,
pair-break, orbit) grow more common as tiers rise, specimens shrink, and
the fuse shortens — the difficulty ramp the **Gallery** lays out wing by
wing: Dawn Wing, Still Wing and Night Wing, four glasshouses each, with
the six-tier ladder beside them.

## Modes

| Mode | What it is |
|---|---|
| Campaign: The Case | 864 seeded hunts = 12 chapters × 6 tiers × 12 variants, 3→10 slips, fuse 150→75s, a Verdict after every hunt |
| Fuse Hunt | Short-fuse pairs (60s, shrinking): clear for the oil bonus, run dry for a partial verdict |
| Timed Blitz | 120 seconds across fresh pairs, miss = −5s of oil, local top-10 leaderboard with 3-letter initials |
| Dusk Patrol | Night pairs (Night Herbarium, Moon Garden) under a lantern whose light shrinks as the 90s clock runs |
| Zen | No fuse, no penalties, free hints — just the glasshouse |
| Daily | One pair per UTC day, identical for every keeper, streak calendar + Wordle-style share grid |
| Endless | Fresh pairs with rising slip counts and shrinking fuses until time wins |
| Mastery | The same scenes replayed with a different seeded variant — no memorising |

## Systems

- **12 botanical glasshouses** in 3 wings: Dawn Glasshouse, Orchid House,
  Fern Grotto, Desert Dome, Koi Conservatory, Seed Vault, Butterfly
  Atrium, Herbarium, Rain Pavilion, Moon Garden, Night Herbarium
  (lantern-lit stacks), and Pollinator Vault (honeycomb glass) — 50–90
  labelled specimens each, 32 specimen kinds, 12 story chapters.
- **Gallery**: live previews of all 12 glasshouses with hunts and stars,
  plus the tier ladder (slips, fuse seconds, specimen sizes, subtle kinds).
- **Evidence Ledger & Verdict**: five curator suspects, each signing four
  slip kinds; named-slip evidence chips, suspect cards with signatures and
  tallies, a case file on the map (✓/✗ per hunt, chapters close at 4 right
  verdicts), and partial verdicts when the fuse dies first.
- **Living specimens**: butterflies flutter, koi swim, ferns sway, frogs
  bob, droplets fall — on a phase shared by both panes, so motion can never
  fake a difference. Toggleable, and reduced-motion freezes every pose.
- **Specimen Journal**: stars press specimens into a journal (fictional
  Latin names, one-line facts), restore the glasshouse in six visible
  stages, and unlock permanent tools: +1 hint slot, a wider loupe, and a
  quadrant compass.
- **Sound**: WebAudio synth per scene — a soft pad in the scene's key and
  chimes that climb a pentatonic ladder with your streak. Starts only after
  your first click; mute anytime.
- **Accessibility**: high-contrast outlines, reduced motion, colourblind-safe
  numbered shape badges, full keyboard play, screen-reader status line.

## Fairness guarantees (all proven by `tests/game.test.mjs`)

- Exactly N registered differences per hunt; a solver finds every one
  through the same hit test the player uses — across campaign, seeded
  variants, Blitz, Endless, Patrol, Fuse Hunt and Daily sweeps.
- Hard no-overlap: difference anchors stay ≥72px apart. Differences spread
  across all four quadrants, with at least one near the frame edge.
- No specimen is ever smaller than 24px, even on the hardest tier or after
  a shrink mutation. Royal hit radius: at least max(26px, 55% of the
  specimen's larger side). Moved and swapped specimens click at both homes.
- All 20 slip kinds are real mutations, each verified to visibly change its
  specimen (a pair-break really breaks a matched pair, a phase really
  shifts the crescent, a duplicate copies a real specimen).
- Deterministic: the same seed produces a byte-identical hunt; the 12
  variants of every scene/tier cell are pairwise different; the Daily seed
  comes only from the UTC date.
- Every verdict is deducible: the culprit is the curator with the most
  evidence in the full ledger, partial verdicts follow the filed slips
  only, and the self-test proves the majority rule (ties included) on
  every swept hunt. The fuse pays exactly the oil left and expires exactly
  at zero; the itemised score breakdown always sums to the HUD total.
- Hints never target the last difference; the pity hint lands exactly after
  6 misses or 45 seconds; living-specimen phases are periodic and identical
  in both panes; removed specimens never animate.
- Saves migrate: v2 and v3 saves load into v4 with every star, streak and
  setting intact; junk data degrades safely.

## Screenshots

1. **Cover** — a Master Keeper hunt mid-case: twin panes with numbered
   badges ringed on both, five slips still hiding, the “5 left” counter,
   the lantern-oil fuse at 0:32, and the Evidence Ledger filing named
   slips (“sunflower petals: 7→5”) against their curators.
2. **Gallery** — all 12 glasshouses with live pane previews in three
   wings, beside the six-tier difficulty ladder: slips rise, specimens
   shrink, fuses shorten.
3. **Codex** — the 20 named slips catalogued with before/after specimen
   pairs, example slip sentences and their signing curators.
4. **Verdict** — a solved Night Herbarium case: nine named slips filed,
   five suspect cards with signatures and evidence tallies, and the
   accusation to make.

## Run it

```
node serve.ts            # play at http://localhost:8080
node --test tests/game.test.mjs
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts   # build the dossier
```

Static and offline: `game/index.html` plus ES modules under `game/src/`,
one clear job per file — `seededRng.js` (deterministic seeds),
`specimens.js` (32 kinds), `scenes.js` (12 glasshouses), `kinds.js` (20
named slips), `huntState.js` (seeded hunts + fairness),
`evidenceLedger.js` (named slips per find), `verdict.js` (5 suspects),
`fuseTimer.js` (lantern-oil countdown), `hintRing.js`, `blinkCompare.js`,
`loupe.js`, `scoring.js`, `modes.js` (8 modes, 864 hunts), `gallery.js`,
`codex.js`, `living.js`, `save.js`, `specimenPainters.js`,
`backdrops.js`, `render.js`, `galleryScreen.js`, `codexScreen.js` and
`main.js`. No libraries, no network requests, no assets.

## License

MIT — see `LICENSE`. Every specimen, backdrop and sound is generated by
the game's own code; no external assets are downloaded or borrowed.
