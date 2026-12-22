# Lentera Monsoon GP

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/udinudin893/lentera-monsoon-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/udinudin893/lentera-monsoon-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A neon night-market kart racer for the make.fun **best kart racer game** bounty
(`best-kart-racer-game-20261222-1600`).

After the monsoon rain, the food-stall crews of the Pasar Malam Circuit settle
closing time the only fair way: three laps between the lanterns. Race seven
rival crews — Sate Smoke Co. against Kopi Senja, Bakso Rocket, Melati Motors
and friends — through market lanes, over the harbour bridge, around the palm
hairpin and down the canal straight.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no assets: every kart, stall, lantern and sound is
generated in code (canvas paths + WebAudio).

## Controls

| Input | Action |
|---|---|
| W / ↑ | accelerate |
| S / ↓ | brake |
| A D / ← → | steer (or hold mouse and move) |
| SHIFT | drift — hold through a corner, release for a mini-turbo |
| SPACE / E | use item |
| P / ESC | pause |
| M | mute |

## The race

- **3 laps, 8 racers**, live standings, minimap, lap timer and best lap.
- **Item boxes** (`?` crates) with comeback weighting: Monsoon Boost, Lantern
  Shield, Chili-Oil Slick (drop it behind you) and the rare Tide Surge.
- **Drifting** with spark feedback and a mini-turbo, boost pads hidden on the
  palm-hairpin inside line, off-road slowdown, kart bumps and spin-outs.
- AI rivals take racing lines, dodge slicks, use items and rubber-band gently.
- Synthesised engine, pentatonic pluck music and effects — all WebAudio.

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`, one job
  per file: `track`, `race`, `render`, `kart-art`, `hud`, `audio`, `input`).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (`?shot=start|play|drift|end&seed=1`
  freezes deterministic composed moments; see `shots.json`).
- `serve.ts` — tiny local static server.

MIT licensed. Original theme, names, art and music.
