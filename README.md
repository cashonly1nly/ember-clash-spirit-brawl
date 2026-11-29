# Ember Clash — Spirit Brawl

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cashonly1nly/ember-clash-spirit-brawl/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cashonly1nly/ember-clash-spirit-brawl/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game: **Ember the fox spirit** vs **Frost the wolf spirit**,
duelling in a shrine arena at sunset. Best of 3 rounds, 60 seconds a round, health bars,
spirit meter, and a round that always ends with a winner.

## The fighters

- **Ember** — quick paws, quick temper. The fastest jab in the shrine.
- **Frost** — slow paws, heavy paws. His kick hurts more than it has any right to.

Pick the same fighter twice and the mirror match gets a tint so you can still tell
the two apart.

## Moves

| Move | What it does |
| --- | --- |
| Spirit Jab | Fast, short reach |
| Spirit Kick | Long reach, heavy, more recovery |
| Tail Sweep | Low — knocks down, and beats a standing block |
| Spirit Bolt | A projectile that flies the whole stage; costs 25 spirit |
| Dash | Double-tap toward to close the gap |
| Jump / cross-up | Jump over your foe and attack from behind |

Blocking: hold **away** from your foe. Crouch-block stops sweeps. Blocked hits
chip you and push you back. Spirit bolts clash and cancel mid-air. Meter builds
as you deal and take damage.

Feel: hitstop freezes the action on every landed blow, screen shake, hit sparks,
dust, floating damage numbers, KO slow-mo and a big **K.O.!** banner.

## Modes

- **2 Players** — two fighters on one keyboard.
- **VS CPU** — fight the computer opponent, which approaches, pokes, blocks
  telegraphed attacks, jumps sweeps and spends meter on bolts.

## Controls

| | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Jab | F | J |
| Kick | G | K |
| Spirit bolt | H | L |
| Tail sweep | S + G | ↓ + K |
| Block | hold away from foe | hold away from foe |
| Dash | tap toward twice | tap toward twice |

Mouse: click menu buttons and character cards. **P / Esc** pause, **M** mute,
**Enter** confirm.

## How to run

No build step, no network requests. All art is drawn in code (canvas) and all
sound is synthesized with WebAudio.

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html`.

## Handing in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page
- `game/src/main.js` — screens + game loop
- `game/src/config.js` — stage size, round rules, move list
- `game/src/fighters.js` — Ember and Frost: palettes, proportions, stats
- `game/src/engine.js` — movement, hitboxes, blocking, projectiles, rounds
- `game/src/ai.js` — CPU opponent
- `game/src/render.js` — arena, fighters, sparks, HUD
- `game/src/screens.js` — title, character select, how-to, pause, results
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized SFX and music
- `game/src/shots.js` — staged screenshot scenes using the real engine, frozen
- `main.ts` — copies `game/` and `screenshots/` to `/output`, writes `dossier.json`
- `serve.ts` — small static-server helper for local play
- `screenshots/` — real renders of the game running in a browser
