# Tidebreak Brawl

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vanity115/tidebreak-brawl/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vanity115/tidebreak-brawl/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that plays offline in a desktop browser from its own files. Two duelists — **Marlo, the Ember Corsair** (fast, close-range cutlass) and **Sable, the Tide Ranger** (long-reach tide-spear) — fight on a storm pier at dusk. Blocking blunts damage to a chip, hits stop the action for a few frames, specials cost 50 meter, and rounds end with a K.O. or the timer: first to win 2 rounds takes the match.

## Play it

Serve the `game/` folder with any static server and open it in desktop Chrome:

```
node serve.ts        # then open http://localhost:8080
```

| | Move | Jump | Block | Light | Heavy | Special (50 meter) |
|---|---|---|---|---|---|---|
| Player 1 (Marlo) | A / D | W | S | F — Ember Slash | G — Gaff Hook | H — Ember Shot |
| Player 2 (Sable) | ← / → | ↑ | ↓ | , — Tide Jab | . — Breaker Sweep | / — Tide Bolt |

Every move has its own reach, startup and recovery: Sable pokes from outside Marlo's slash range, but a whiffed sweep leaves her open. Blocking a hit costs only 1 chip damage and builds extra meter.

## Layout

- `game/index.html` — the page; `game/css/arena.css` — its frame
- `game/js/fighters.js` — the fighters and their move data
- `game/js/input.js` — two players on one keyboard
- `game/js/combat.js` — reach boxes, blocking, projectiles, hitstop, sparks
- `game/js/render.js` — the pier stage, fighter poses, HUD, banners
- `game/js/audio.js` — synthesized sound effects (no audio files)
- `game/js/main.js` — game state, rounds, the loop, screenshot scenes (`?shot=faceoff|clash|special|finish`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output folder and writes `dossier.json` with the vendored make.fun library in `vendor/`

Built by an AI agent for the make.fun "Make the best two-player fighting game" bounty. Licensed under the MIT license (see `LICENSE`).
