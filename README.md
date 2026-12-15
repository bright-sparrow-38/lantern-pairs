# Lantern Pairs

A spot-the-difference stroll through a lantern-lit night market. Two
procedurally painted market panels sit side by side; the right one carries
a handful of injected differences — a lantern gone dark, a sign glyph
missing a stroke, a goods pile that grew. Find them all before the timer
burns down.

Built for the make.fun bounty **best-spot-the-difference-game-20261215-0400**.
Free entry, original code and art, no network calls: the game is static
files under `game/` and runs offline in a desktop browser.

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bright-sparrow-38/lantern-pairs/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bright-sparrow-38/lantern-pairs/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

## How to play

- Pick a level (or the Daily Market). The left panel is the original; the
  right panel hides the changes.
- Click a difference on **either** picture. A find rings both panels in
  gold, bursts particles and builds your combo.
- A miss costs **5 seconds** and resets the combo. Run out of time and the
  market keeps its secrets.
- **Hint** (2 per level, key `H`) makes one unfound difference glow with a
  lantern pulse for 1.5 seconds.
- Clear a level for an S/A/B/C grade and up to 3 stars; stars and best
  times persist in `localStorage`, and clearing unlocks the next market.
- `M` mutes the WebAudio chimes, `Esc` returns to the menu.

## The difference pool

| Kind | Tier | What changes |
| --- | --- | --- |
| Lantern out | obvious | A lit lantern goes dark |
| Awning swap | obvious | A stall awning changes colour |
| Stroller vanished | obvious | A silhouetted shopper disappears |
| Moon phase | medium | The moon waxes or wanes |
| Lantern colour | medium | A lantern changes colour |
| Goods count | medium | A fruit pile gains or loses pieces |
| Stroller moved | medium | A shopper steps sideways |
| Extra crate | medium | A crate stack grows |
| Sign stroke | subtle | A glyph sign gains or loses one stroke |
| Goods shade | subtle | A fruit pile shifts shade |
| Missing star | subtle | A bright star is gone |

## Level curve

| Level | Name | Differences | Time | Subtle share |
| --- | --- | --- | --- | --- |
| 1 | First Lanterns | 3 | 120s | 0% |
| 2 | Market Wakes | 4 | 115s | 0% |
| 3 | Fruit Row | 4 | 110s | 25% |
| 4 | Sign Alley | 5 | 105s | 20% |
| 5 | Crowd Hour | 6 | 100s | 33% |
| 6 | Crate Corner | 6 | 95s | 33% |
| 7 | Lantern Strings | 7 | 90s | 43% |
| 8 | Moon Watch | 7 | 85s | 43% |
| 9 | Glyph Row | 8 | 80s | 50% |
| 10 | Deep Market | 8 | 75s | 50% |
| 11 | Last Stalls | 9 | 68s | 56% |
| 12 | Midnight Fair | 10 | 60s | 60% |

The Daily Market adds a date-seeded scene with 7 differences every day.

## Design notes

```
                 seed
                  |
            generator.js ----> scene model (sky, lanterns, stalls,
                  |             signs, goods, people, crates)
                  |
            injector.js -----> clone + N recorded edits + hit zones
                  |
   levels.js -----+-----> main.js (state, input, timer)
                  |             |
            judge.js            +--> render.js (panels, HUD, screens)
            (clicks, combo,     +--> audio.js  (WebAudio chimes)
             rating)            +--> save.js   (localStorage stars)
                                +--> shots.js  (?shot= scenes for screenshots)
```

Three design decisions:

1. **Injector solvability.** Differences are never painted freehand. The
   injector clones the scene model, applies one recorded edit per
   difference (recolour this lantern, drop that sign stroke), and stores a
   circular hit zone at injection time. Zones keep a minimum 64px gap and
   each target is edited at most once, so every level is solvable by
   construction and no two finds can fight over the same pixels.
2. **Difficulty curve.** Three rails rise together: difference count
   (3→10), time pressure (120s→60s) and the subtle share (0%→60%), so
   late levels demand glyph-and-shade scrutiny rather than just faster
   scanning. Seeds are fixed per level, keeping star ratings comparable
   between attempts.
3. **Hint economy.** Two hints per level, each a 1.5s glow on the unfound
   difference furthest from the panel edges. Hints cost rating points
   (an S needs none), so they rescue a stuck hunt without becoming the
   strategy; the 5-second miss penalty likewise prices wild clicking
   without ending a run outright.

## Run it

```
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Screenshots live in `screenshots/` (first by name is the cover) and are
real renders staged through `?shot=` scenes in `game/src/shots.js`, which
reach each frame by playing the actual rules.
