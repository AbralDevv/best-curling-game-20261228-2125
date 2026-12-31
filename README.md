# COLD LEDGER — eight ends, three rivals, shifting ice

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/AbralDevv/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/AbralDevv/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![make.fun bounty](https://img.shields.io/badge/make.fun-best--curling--game--20261228--2125-c9973f)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![GitHub](https://img.shields.io/badge/GitHub-AbralDevv%2Fbest--curling--game--20261228--2125-181717?logo=github)](https://github.com/AbralDevv/best-curling-game-20261228-2125)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A complete, original curling game that plays offline in a desktop browser from
its own static files. You are RED on a bright pebbled sheet in front of a
crowd; across from you sits a named rival skip with a style of their own, and
the ice itself changes every end. Every shot starts with a call.

## Pick your rival

- **MAREN VOSS · Tier I, draw artist** — rarely hits; draws to the lid and
  freezes onto your shot stone instead.
- **INES HALDEN · Tier II, guard tactician** — builds a guard wall early and
  hides her counters behind it.
- **BRUNO KETT · Tier III, take-out bully** — clears anything of yours that
  sits in the house, hit-and-roll included.

Click a card or press 1–3. Name and style stay on the scoreboard all match.

## How to play

- **Call the shot first** (keys 1–5 or click a chip): **DRAW** slide it onto
  the lid, **GUARD** park a wall out front, **FREEZE** die touching their
  stone without moving it, **TAKE-OUT** remove their stone with a full hit,
  **HIT & ROLL** thin contact and roll to cover. The call sets the suggested
  line and weight for this end's ice; the active call stays lit in the HUD.
- **Aim** with the mouse (or ↑/↓): the dotted line is the real predicted path,
  curl included, and marks where the stone rests or which stone it hits.
- **Weight** with the mouse wheel or W/S: the meter is zoned GUARD / DRAW /
  TAKE-OUT, and the weight you set is the shot you get.
- **Curl** with C (or right-click): in-turn or out-turn, breaking late as the
  stone slows.
- **Release** with a click or Enter.
- **Sweep** while your stone slides: click or tap Space again and again. Your
  two sweepers scrub beside the stone, the brushes leave a trail, cut friction
  so the stone runs longer, and straighten the curl — hard sweeping visibly
  bends the line back.

## The ice changes

Every end is announced with its ice, and the top bar keeps it on screen:
**keen** ice runs long and straight (ease off), **heavy** ice kills weight
early (hit it harder or sweep it home), **swingy** ice curls hard late (aim
wide and let it bend in). Friction and curl really change — the predicted
line, the shot calls and the rival all play the ice they're given.

## The match

8 ends, 8 stones per team per end (16 stones an end), throws alternating with
the hammer throwing last. Only stones in the house count; the closest stone
scores one for every stone closer than the opponent's best. The hammer goes
to the team that lost the end; a blank end keeps it where it is. Tied after
eight ends, an extra end decides it. Stones past the back line, off the
sides, or short of the hog line untouched are removed. End, score, last-stone
holder, rival and ice stay on the scoreboard at all times, with per-end marks
below. Press R on the final board for a rematch, N to pick a new rival.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No network, no
build step, no dependencies; sounds are synthesised with WebAudio.

## Layout

- `game/src/physics.js` — friction, late curl, collisions, freeze/hit-and-roll contact, out-of-play
- `game/src/rivals.js` — the three named rival skips and their styles
- `game/src/ai-skip.js` — the rival reads the house and calls its shot
- `game/src/shot-calls.js` — DRAW / GUARD / FREEZE / TAKE-OUT / HIT & ROLL plans
- `game/src/ice-conditions.js` — keen / heavy / swingy ice, per end
- `game/src/sweep.js` — sweep strokes, brush trail, line straightening
- `game/src/scoreboard.js` — scoring, hammer rule, rival select, final ledger
- `game/src/render-sheet.js` — bright sheet, house rings, stones, sweepers, crowd, chips, weight meter
- `game/src/input.js` — mouse + keyboard controls
- `game/src/shots.js` — screenshot staging through the real rules (`?shot=1..4`)
- `main.ts` — copies `game/` + `screenshots/` to the output and writes the dossier
