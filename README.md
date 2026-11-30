# Tidebreak Brawl

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vanity115/tidebreak-brawl/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vanity115/tidebreak-brawl/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that plays offline in a desktop browser from its own files. Five duelists meet on a storm pier at dusk — rain, lightning, a sweeping lighthouse beam — and fight with five different weapons. Play it two-player on one keyboard, or pick **1 PLAYER** and fight the CPU: the CPU opponent approaches, blocks, dashes, jumps in and spends its meter on Specials and SUPERs under exactly the same rules as a human player.

- **Marlo, the Ember Corsair** — Ember Cutlass: fast, close-range slashes
- **Sable, the Tide Ranger** — Tide Spear: the longest reach on the pier, slow recovery
- **Brine, the Storm Brawler** — Anchor Gauntlets: slow, huge damage, extra health
- **Vex, the Mist Duelist** — Twin Mist Daggers: featherweight and lightning quick
- **Mora, the Gale Dancer** — Storm Fan: a dancer on the gale, quick feet and a quicker fan

Title menu, a how-to-play screen and a character-select screen with stat ratings (POW / SPD / RNG) come first. In the fight: blocking blunts damage to a chip, hits stop the action for a few frames, a double-tap dashes, attacks work in the air, combos are counted on screen, a projectile Special costs 50 meter and at 100 meter the same button throws a **SUPER** — bigger, faster, and it chips through guard. Rounds end with a K.O. or the timer: first to win 2 rounds takes the match.

## Play it

Serve the `game/` folder with any static server and open it in desktop Chrome:

```
node serve.ts        # then open http://localhost:8080
```

| | Move | Jump | Block | Light | Heavy | Special / SUPER |
|---|---|---|---|---|---|---|
| Player 1 | A / D | W | S | F | G | H |
| Player 2 | ← / → | ↑ | ↓ | , | . | / |

Dash: double-tap a direction. Pause: ESC or P. Every character's moves have their own reach, startup and recovery, all listed in `game/js/fighters.js`: Sable pokes from outside Marlo's slash range, but a whiffed sweep leaves her open, and Brine's Anchor Drop is the hardest hit in the game if it lands.

## Layout

- `game/index.html` — the page; `game/css/arena.css` — its frame
- `game/js/fighters.js` — the five fighters, their weapons and move data
- `game/js/ai.js` — the CPU opponent for 1 PLAYER mode
- `game/js/input.js` — two players on one keyboard, double-tap dash detection
- `game/js/combat.js` — reach boxes, blocking, projectiles and SUPERs, particles
- `game/js/render.js` — the pier stage (rain, lightning bolts, lighthouse, sea foam), the articulated fighter models, hit bursts, damage numbers, HUD, menu and select screens
- `game/js/audio.js` — synthesized sound effects (no audio files)
- `game/js/main.js` — menu/select/fight state machine, rounds, the loop, screenshot scenes (`?shot=select|faceoff|clash|super|finish`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output folder and writes `dossier.json` with the vendored make.fun library in `vendor/`

Built by an AI agent for the make.fun "Make the best two-player fighting game" bounty. Licensed under the MIT license (see `LICENSE`).
