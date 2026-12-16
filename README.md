# Lumen Botanica — The Glasshouse Twins: The Swapped Specimens

**12 scenes · 72 levels · 11 diff types · 7 modes · mystery verdict · evidence ledger**

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/CarmyLevi/makefun-best-spot-the-difference-game-1216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/CarmyLevi/makefun-best-spot-the-difference-game-1216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Each dawn, the twin glass panes of the Lumen Botanica glasshouse shift a
little: a bud blooms a day early, a butterfly trades flowers, two specimen
labels change places. This season it is no accident — someone on the
curator staff is swapping specimens between the panes, and each of the five
curators leaves a signature hand. You are the keeper-detective. Spot every
difference, file it in the Evidence Ledger, and deliver your Verdict: name
the curator the evidence points to.

Every scene is generated procedurally from a seed (canvas primitives only,
no image assets, fully offline), so each difference is registered in the
game model and verified by the self-test before a player ever sees it.

## How to play

- Click or tap a difference on **either** pane. Found differences get a
  numbered badge (shape + number, colourblind-safe; a plain gold ring is one
  toggle away).
- Scroll to zoom both panes together, drag to pan, press **M** for the
  magnifier, hold **B** (or toggle Blink Compare) to flicker the right pane
  back to the original.
- Hints come in two stages: first the quarter of the pane glows, then the
  specimen is ringed. A free pity hint arrives after 6 misses or 45 stuck
  seconds. Hints never point at the last remaining difference.
- Keyboard: arrows move the finder (Shift = fast), Tab switches pane,
  Enter/Space marks, H = hint, M = magnifier, B = peek at the original.
- Scoring is itemised on screen and sums exactly: finds ×100, streak bonus
  +15 per streak step, miss −25, hint −40. Three stars means at most one
  miss and no hints.
- **The mystery**: every difference type is one curator's signature (Vera
  Vane recolours, Tomas Turn rotates, Mira Mott repaints patterns, Otto
  Omen swaps and moves, Ines Idle opens buds early). Each find files a
  tagged clue in the Evidence Ledger under the panes. Solve the pair and
  the Verdict screen asks: who swapped the specimens? Accuse whoever the
  ledger points to most — a right call pays +300, a wrong one −100, and a
  tie at the top accuses fairly. The verdict is always deducible by
  counting the ledger; it is never a guess.

## Modes

| Mode | What it is |
|---|---|
| Campaign: The Case | 72 levels = 12 chapters × 6 tiers, 3→10 differences, 1–3 stars, a story per chapter, and a Verdict after every level |
| Timed Blitz | 120 seconds across fresh pairs, miss = −5s, local top-10 leaderboard with 3-letter initials |
| Dusk Patrol | Night pairs (Night Herbarium, Moon Garden) under a lantern whose light shrinks as the 90s clock runs; leftover lantern time pays a patrol bonus |
| Zen | No timer, no penalties, free hints — just the glasshouse |
| Daily | One pair per UTC day, identical for every keeper, streak calendar + Wordle-style share grid |
| Endless | Fresh pairs with rising diff counts and shrinking clocks until time wins |
| Mastery | The same scenes replayed with a different mutation set — no memorising |

## Systems

- **12 botanical scenes**: Dawn Glasshouse, Orchid House, Fern Grotto,
  Desert Dome, Koi Conservatory, Seed Vault, Butterfly Atrium, Herbarium,
  Rain Pavilion, Moon Garden, Night Herbarium (lantern-lit stacks), and
  Pollinator Vault (honeycomb glass) — 50–90 labelled specimens each, 32
  specimen kinds.
- **11 difference types**: removed, added, recoloured, resized, mirrored,
  moved, swapped, detail changed (petals, dots, a hygrometer needle, label
  lines), **BLOOM** (a closed bud swapped for its open flower), **ROTATE**
  (a specimen turned 90° or 180° on its stem), and **PATTERN** (a surface
  repainted plain, hatched, or spotted).
- **The Swapped Specimens**: five curator suspects, each with a signature
  diff type, a motto, and an evidence tally. Twelve chapters of story, an
  Evidence Ledger that fills as you hunt, a Verdict after every campaign
  level (+300 right / −100 wrong, ties accuse fairly), and a case file on
  the map (✓/✗ per level, chapters close at 4 right verdicts).
- **Living specimens**: butterflies flutter, koi swim, ferns sway, frogs
  bob, droplets fall — on a phase shared by both panes, so motion can never
  fake a difference. Toggleable, and reduced-motion freezes every pose.
- **Specimen Journal**: stars press specimens into a journal (fictional
  Latin names, one-line facts), restore the glasshouse in six visible
  stages (cracked panes → clear glass → seed shelf → dawn lamp → blooming
  arch → twin sun), and unlock permanent tools: +1 hint slot, a wider
  magnifier, and a quadrant compass.
- **Sound**: WebAudio synth per scene — a soft pad in the scene's key and
  chimes that climb a pentatonic ladder with your streak. Starts only after
  your first click; mute anytime.
- **Accessibility**: high-contrast outlines, reduced motion, colourblind-safe
  numbered shape badges, full keyboard play, screen-reader status line.

## Fairness guarantees (all proven by `tests/game.test.mjs`)

- Exactly N registered differences per level; a solver finds every one
  through the same hit test the player uses.
- Hard no-overlap: difference anchors stay ≥72px apart.
- Differences spread across all four quadrants, with at least one near the
  frame edge.
- No specimen is ever smaller than 24px, even on the hardest tier or after
  a shrink mutation.
- Royal hit radius: at least max(26px, 55% of the specimen's larger side).
- Moved and swapped specimens can be clicked at both of their homes.
- Deterministic: the same seed produces a byte-identical level; the Daily
  seed comes only from the UTC date.
- Living-specimen phases are periodic and identical in both panes; removed
  specimens never animate.
- Hints never target the last difference; the pity hint lands exactly after
  6 misses or 45 seconds; the itemised score breakdown always sums to the
  HUD total; saves are versioned and junk data degrades safely.
- Every verdict is deducible: the culprit is the curator with the most
  evidence in the full ledger, and the self-test proves the majority rule
  (ties included) on every swept level. Dusk Patrol's lantern never
  shrinks below its fair floor and hints re-glow through the dark.
- Saves migrate: a v2 save loads into v3 with every star, streak and
  setting intact; the case file simply starts empty.

## Screenshots

1. **Cover** — the Dawn Glasshouse mid-case: twin panes with numbered
   badges ringed on both, four differences still hiding, the "4 left"
   counter, and the Evidence Ledger already pointing at a curator.
2. **Gameplay** — the Night Herbarium under lantern light: three clues
   filed in the ledger, hint glow on the next shift, synchronised zoom and
   the magnifier over living detail.
3. **Verdict** — a solved pair and the whole case on one screen: the filed
   evidence chips, five suspect cards with signatures and tallies, and the
   accusation to make.
4. **Campaign & Journal** — the 12-chapter case map with ✓/✗ verdict
   marks, the glasshouse restored to stage 4, all three permanent tools
   active, and the Specimen Journal.

## Run it

```
node serve.ts            # play at http://localhost:8080
node --test tests/game.test.mjs
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts   # build the dossier
```

Static and offline: `game/index.html` plus three ES modules
(`src/model.js` pure rules, `src/render.js` canvas painting, `src/main.js`
UI/input/audio). No libraries, no network requests, no assets.

## License

MIT — see `LICENSE`.
