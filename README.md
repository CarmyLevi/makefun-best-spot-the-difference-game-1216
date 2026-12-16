# Lumen Botanica — The Swapped Specimens: 20 Rated Slips, 2,304 Ways to Play

**16 glasshouses · 1,152 seeded hunts + mirror twins = 2,304 ways to play · 7,680 differences · 20 rated slips · 8 modes · 6 Keeper's Instruments · fuse-timer verdicts · gallery, codex & Keeper's Almanac**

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
16 glasshouses × 6 tiers × 12 seeded variants = **1,152 hunts** holding
**7,680 differences**, each one a genuinely different placement, and
every hunt carries its catalogue number (Hunt #1,141 of 1,152) in the
**Keeper's Almanac** — the gallery panel that totals the whole case:
hunts, differences, slip kinds, suspects, modes and specimen kinds.
Every hunt also has a **Mirror Twin**: the shifted pane reflected
left-to-right (x → width − x, flips toggled, anchors mirrored), the same
fair slips seen with fresh eyes — **2,304 ways to play**, each twin
solver-verified. Six **Keeper's Instruments** ride the hunt HUD: a Combo
Meter (x1–x5), a Chime Ladder of pentatonic glass chimes, a Fuse Rewind
banked at combo x4 (+15s of oil, once per hunt), the Mirror Twin toggle,
a Par Bar grading your pace S/A/B/C live, and a Hint Compass that reads
a wind and a distance to the nearest hidden slip.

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
- **Chain finds to climb the Combo Meter** x1→x5 (a miss breaks the
  chain): each find rings the next pentatonic glass note of the **Chime
  Ladder**, higher with the combo, and the fourth find rings the rewind
  chime and banks a **Fuse Rewind** token — spend it (click the token or
  press **R**) to pour +15s of lantern oil back, once per hunt. The
  **Par Bar** grades your pace live (S/A/B/C against 9s per slip; Master
  Keeper par is 1:30), and the **Mirror Twin** toggle (**T**) reflects
  the shifted pane mid-hunt — finds, ledger and verdict carry across.
- Scroll to zoom both panes together, drag to pan, press **M** for the
  magnifier loupe, hold **B** (or toggle Blink Compare) to flicker the
  right pane back to the original.
- Hints come in two stages: first the quarter of the pane glows, then the
  specimen is ringed — and the **Hint Compass** reads a wind and a rough
  distance to the nearest hidden slip (“NE · near”). A free pity hint
  arrives after 6 misses or 45 stuck seconds. Hints never point at the
  last remaining difference.
- Keyboard: arrows move the finder (Shift = fast), Tab switches pane,
  Enter/Space marks, H = hint, R = rewind, T = mirror twin, M = loupe,
  B = peek at the original.
- Scoring is itemised on screen and sums exactly: finds ×100, streak bonus
  +15 per streak step, combo bonus +10 per combo step above x1, miss −25,
  hint −40, fuse bonus, verdict +300/−100. Three stars means at most one
  miss and no hints.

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
wing: Dawn Wing, Still Wing, Night Wing and the new **Twilight Wing**,
four glasshouses each, with the six-tier ladder beside them. Every codex
card also rates its slip: a **subtlety bar** (1–5, how hard it is to see)
and a **frequency bar** (1–5, from the tier favour weights), so a keeper
can study exactly which slips the Master Keeper tier loves to hide.

## Modes

| Mode | What it is |
|---|---|
| Campaign: The Case | 2,304 ways to play = 1,152 seeded hunts (16 chapters × 6 tiers × 12 variants) + mirror twins, 3→10 slips, fuse 150→75s, a Verdict after every hunt |
| Fuse Hunt | Short-fuse pairs (60s, shrinking): clear for the oil bonus, run dry for a partial verdict |
| Timed Blitz | 120 seconds across fresh pairs, miss = −5s of oil, local top-10 leaderboard with 3-letter initials |
| Dusk Patrol | Night pairs (Night Herbarium, Moon Garden, Dusk Observatory, Aurora Canopy) under a lantern whose light shrinks as the 90s clock runs |
| Zen | No fuse, no penalties, free hints — just the glasshouse |
| Daily | One pair per UTC day, identical for every keeper, streak calendar + Wordle-style share grid |
| Endless | Fresh pairs with rising slip counts and shrinking fuses until time wins |
| Mastery | The same scenes replayed with a different seeded variant — no memorising |

## Systems

- **16 botanical glasshouses** in 4 wings: Dawn Glasshouse, Orchid House,
  Fern Grotto, Desert Dome, Koi Conservatory, Seed Vault, Butterfly
  Atrium, Herbarium, Rain Pavilion, Moon Garden, Night Herbarium
  (lantern-lit stacks), Pollinator Vault (honeycomb glass), and the
  Twilight Wing — Aurora Canopy (aurora ribbons), Crystal Conservatory
  (faceted shards), Tidepool Terrace (anemone pools) and Dusk Observatory
  (telescope and hourglasses) — 50–90 labelled specimens each, 36 specimen
  kinds (the Twilight four: starflower, crystal, anemone, hourglass, each
  with its own painter), 16 story chapters.
- **Gallery & Keeper's Almanac**: live previews of all 16 glasshouses in
  four wing rows, each quoting its specimen roster count, hunts and stars,
  plus the tier ladder (slips, fuse seconds, par times, specimen sizes,
  subtle kinds) and the Almanac scale panel: 1,152 hunts, 2,304 ways to
  play, 7,680 differences, 20 slip kinds, 5 suspects, 8 modes, 6 Keeper
  instruments, 36 specimen kinds, 288 stars.
- **Keeper's Instruments**: six tools named in the Gallery panel and live
  on the play HUD — Combo Meter (`comboMeter.js`), Chime Ladder
  (`chimeLadder.js`, pure pitch logic the self-test proves without an
  audio context), Fuse Rewind (`fuseRewind.js`), Mirror Twin
  (`mirrorPane.js`), Par Bar (`parBar.js`) and Hint Compass
  (`hintCompass.js`). Your best combo, rewinds spent and mirror twins
  cleared are kept in the save and quoted beside the panel.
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
  the Chime Ladder's pentatonic glass notes climbing with your combo (the
  fourth find rings the rewind chime). Starts only after your first click;
  mute anytime, or silence just the chimes with their own toggle.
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
- Mirror twins are the same fair hunt reflected: the self-test mirrors
  every campaign hunt and proves x → width − x on every anchor and
  specimen, flips toggled, royal radius unchanged, no-overlap spacing,
  quadrant spread and the edge slip preserved, and the solver finding
  every slip through the player's own hit test — so “2,304 ways to play”
  is counted, not claimed. The combo caps at x5, the rewind banks exactly
  at x4 and pours exactly +15s once (capped at a full lantern), the par
  grades project the finish pace, and the compass reads the nearest
  remaining slip — all proven in the same suite.
- Saves migrate: v2, v3, v4 and v5 saves load into v6 with every star,
  streak and setting intact (the Keeper's Instruments records simply
  start at zero); junk data degrades safely. Hunt numbering is exact:
  the 1,152 catalogue numbers are unique, 1 through 1,152, and the
  Almanac totals are computed from the same tables the generator builds
  hunts from.

## Screenshots

1. **Cover** — a Master Keeper hunt mid-case in the Dusk Observatory on
   its Mirror Twin, Hunt #1,141 of 1,152: twin panes with numbered badges
   ringed on both, five slips still hiding, the “5 left” counter, the
   lantern-oil fuse at 0:32, and the Keeper's Instruments strip live in
   the frame — COMBO x4 with its meter lit, the Chime Ladder at the
   rewind rung, REWIND x1 banked, “PAR 1:30 · GRADE A pace”, a compass
   reading, and the MIRROR TWIN badge — above the Evidence Ledger filing
   named slips against their curators.
2. **Gallery** — all 16 glasshouses with live pane previews in four wing
   rows, each with its specimen roster count, beside the six-tier
   difficulty ladder (with par times), the Keeper's Almanac scale panel
   (2,304 ways to play) and the Keeper's Instruments panel naming all
   six instruments with the keeper's records.
3. **Codex** — the 20 named slips catalogued with before/after specimen
   pairs, example slip sentences, their signing curators, and subtlety /
   frequency rating bars.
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
`specimens.js` (36 kinds), `scenes.js` (16 glasshouses, 4 wings),
`kinds.js` (20 named slips + ratings), `huntState.js` (seeded hunts +
fairness), `evidenceLedger.js` (named slips per find), `verdict.js` (5
suspects), `fuseTimer.js` (lantern-oil countdown), `hintRing.js`,
`blinkCompare.js`, `loupe.js`, `scoring.js`, `modes.js` (8 modes, 1,152
hunts, hunt numbering), `gallery.js`, `codex.js`, `almanac.js` (the
Keeper's Almanac scale panel), `living.js`, `save.js` (v6), the six
Keeper's Instruments — `comboMeter.js`, `chimeLadder.js`,
`fuseRewind.js`, `mirrorPane.js` (2,304 ways to play), `parBar.js`,
`hintCompass.js` — catalogued in `instruments.js`,
`specimenPainters.js`, `backdrops.js` (16 backdrops), `render.js`,
`galleryScreen.js`, `codexScreen.js` and `main.js`. No libraries, no
network requests, no assets.

## License

MIT — see `LICENSE`. Every specimen, backdrop and sound is generated by
the game's own code; no external assets are downloaded or borrowed.
