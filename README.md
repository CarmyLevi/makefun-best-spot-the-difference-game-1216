# Lumen Botanica — The Glasshouse Twins

**10 scenes · 60 levels · 9 diff types · 6 modes · Living specimens · Specimen Journal**

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/CarmyLevi/makefun-best-spot-the-difference-game-1216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/CarmyLevi/makefun-best-spot-the-difference-game-1216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Each dawn, the twin glass panes of the Lumen Botanica glasshouse shift a
little: a bud blooms a day early, a butterfly trades flowers, two specimen
labels change places. You are the keeper. Two near-identical panes hang side
by side — spot every difference before the dawn bell.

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

## Modes

| Mode | What it is |
|---|---|
| Campaign | 60 levels = 10 scenes × 6 tiers, 3→10 differences, 1–3 stars, map with locked tiers |
| Timed Blitz | 120 seconds across fresh pairs, miss = −5s, local top-10 leaderboard with 3-letter initials |
| Zen | No timer, no penalties, free hints — just the glasshouse |
| Daily | One pair per UTC day, identical for every keeper, streak calendar + Wordle-style share grid |
| Endless | Fresh pairs with rising diff counts and shrinking clocks until time wins |
| Mastery | The same scenes replayed with a different mutation set — no memorising |

## Systems

- **10 botanical scenes**: Dawn Glasshouse, Orchid House, Fern Grotto,
  Desert Dome, Koi Conservatory, Seed Vault, Butterfly Atrium, Herbarium,
  Rain Pavilion, Moon Garden — 50–90 labelled specimens each, 32 specimen
  kinds.
- **9 difference types**: removed, added, recoloured, resized, mirrored,
  moved, swapped, detail changed (petals, dots, a hygrometer needle, label
  lines), and **BLOOM** — a closed bud swapped for its open flower.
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

## Screenshots

1. **Cover** — the Dawn Glasshouse mid-hunt: twin panes, four numbered
   badges found, four differences still hiding, the "4 left" counter.
2. **Gameplay** — Butterfly Atrium at Conservatory tier: hint glow on the
   top-right quarter, synchronised zoom, the magnifier over a lantern.
3. **Campaign & Journal** — the 10×6 map, the glasshouse restored to stage
   4 (seed shelf and dawn lamp lit), all three permanent tools active, and
   the Specimen Journal with seven entries pressed.
4. **Daily** — today's pair solved, a 6-day streak calendar, the share
   grid, accuracy by scene, and the keeper's ledger.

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
