# The Old Study

**The Old Study — seven differences hide in the lamplight**

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Riven-Wong/lantern-study-differences/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Riven-Wong/lantern-study-differences/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Two pictures of the same cosy old study, side by side. They look
identical — bookshelves, a sleeping cat, tea going cold, moonlight in
the window. They are not. Seven details differ: a missing book, a
candle snuffed, a bird that was not on the sill a moment ago. Click a
difference in either picture to ring it on both, and watch the counter
at the top tick down from seven to none before the clock runs out.

![Main play: three differences ringed, four still hiding](screenshots/1-play.jpg)
![A hint rings one hiding place](screenshots/2-hint.jpg)
![Three evenings to choose from](screenshots/3-levels.jpg)
![Settlement: grade seal, score, accuracy](screenshots/4-done.jpg)

## How to play

1. **Look** — both pictures show the same study. The counter at the
   top says how many differences still hide, and the pips fill as you
   find them.
2. **Click** — click a difference in *either* picture. It is ringed
   in gold on both, with a tick badge, and the counter drops.
3. **Mind the clock** — a wrong click costs five seconds and breaks
   your combo. Differences found in a row pay more: 1000, then 1150,
   then 1300...
4. **Hint** — press **H** to spend a hint (−150 points): a dashed
   ring pulses around one hiding place for a few seconds.
5. **Finish the evening** — find all seven before time runs out for a
   time bonus and a grade from D to S, then unlock the next evening.

## Three evenings

| Evening | Scene | Time | Hints | The catch |
|---|---|---|---|---|
| 1 · Dawn in the Study | first light, crescent moon | 3:00 | 3 | gentle clues |
| 2 · Afternoon Chapters | bright afternoon | 2:30 | 3 | the cat is awake now |
| 3 · By Lamplight | lamp glow, deep night | 2:00 | 2 | smaller clues, less time |

## Controls

| Input | Action |
|---|---|
| Click either picture | Mark a difference |
| 1–3 | Jump to an unlocked evening |
| H | Hint (−150 points) |
| R | Restart the evening |
| L | Evening select |
| ? | How to play |
| M | Mute |
| Esc | Back to the pictures |

## Features

- **One room, drawn twice** — the study is a single parameterised
  canvas painting (bookshelves, clock, painting, window, desk, cat);
  the right-hand picture flips exactly seven named details, so every
  difference is fair, findable and reproducible.
- **Fifteen possible differences** — moon phase, clock hands, a
  missing book, book spines, the painting, curtain tie, a bird, a
  flower, the cat waking, teacup, spectacles, candle, lampshade,
  globe and rug stripe — dealt seven at a time across three evenings.
- **A real game loop** — countdown with last-seconds ticks, combo
  scoring, wrong-click penalties, limited hints, accuracy tracking,
  time bonus, grade seal and unlockable evenings.
- **Zero assets, fully offline** — every pixel is canvas-drawn and
  every sound is synthesised with WebAudio (mutable with M). No
  network, no downloads, keyboard + mouse.

## Run it

Open `game/index.html` in any modern browser, or serve the folder:

```sh
node serve.ts        # tiny static server (Node stdlib), http://localhost:8080
```

Screenshot states (the exact scenes in `screenshots/`):
`game/index.html?shot=play&seed=20261215`, and likewise `shot=hint`,
`shot=levels`, `shot=done`. Add `?selftest=1` for an in-page test
that clicks every difference and reports PASS/FAIL.

## Layout

- `game/` — the static game (`index.html`, `style.css`,
  `src/scene.js`, `src/levels.js`, `src/audio.js`, `src/main.js`)
- `screenshots/` — 1280×720 captures of the four staged scenes
- `shots.json` — screenshot manifest
- `serve.ts` — local static server · `main.ts` — make.fun hand-in program

MIT licensed. Built for the make.fun
[best-spot-the-difference-game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
bounty.
