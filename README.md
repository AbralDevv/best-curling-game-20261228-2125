# HAMMER & HOUSE — granite & brass curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/AbralDevv/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/AbralDevv/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![make.fun bounty](https://img.shields.io/badge/make.fun-best--curling--game--20261228--2125-c9973f)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![GitHub](https://img.shields.io/badge/GitHub-AbralDevv%2Fbest--curling--game--20261228--2125-181717?logo=github)](https://github.com/AbralDevv/best-curling-game-20261228-2125)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A complete, original curling game that plays offline in a desktop browser from
its own static files. You are RED on a night rink of deep-blue ice, brass lamps
and wooden boards; the GOLD skip answers every stone with a plan — draw, guard
or take-out.

## How to play

- **Aim** with the mouse (or ↑/↓): the dotted line is the real predicted path,
  curl included, and marks where the stone rests or which stone it hits.
- **Weight** with the mouse wheel or W/S: the meter is zoned GUARD / DRAW /
  TAKE-OUT, and the weight you set is the shot you get.
- **Curl** with C (or right-click): in-turn or out-turn, breaking late as the
  stone slows.
- **Release** with a click or Enter.
- **Sweep** while your stone slides: click or tap Space again and again. The
  brushes leave a frosted trail, cut friction so the stone runs longer, and
  straighten the curl — hard sweeping visibly bends the line back.

## The match

4 ends, 4 stones per team per end, throws alternating with the hammer
throwing last. Only stones in the house count; the closest stone scores one
for every stone closer than the opponent's best. The hammer goes to the team
that lost the end (a blank end keeps it). Stones past the back line, off the
sides, or short of the hog line untouched are removed. End, hammer and score
stay on the brass scoreboard at all times, with per-end marks below. Press R
on the final board for a new match.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No network, no
build step, no dependencies; sounds are synthesised with WebAudio.

## Layout

- `game/src/physics.js` — friction, late curl, stone collisions, out-of-play
- `game/src/ai-skip.js` — the GOLD skip: draw / guard / take-out plans
- `game/src/sweep.js` — sweep strokes, brush trail, line straightening
- `game/src/scoreboard.js` — scoring, hammer rule, brass scoreboard
- `game/src/render-sheet.js` — sheet, house rings, granite stones, weight meter
- `game/src/input.js` — mouse + keyboard controls
- `game/src/shots.js` — screenshot staging through the real rules (`?shot=1..4`)
- `main.ts` — copies `game/` + `screenshots/` to the output and writes the dossier
