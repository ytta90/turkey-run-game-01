# Gobble Dash — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ytta90/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ytta90/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming. The farmer has the oven hot and the carving knife
out. You are the turkey. Run 1500 metres from the farmyard, through the
pumpkin patch and the kitchen yard, to the forest gate — and do not get
caught.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network: the game is plain static files under `game/`.

## Controls

- **Space / ↑ / W / click** — jump
- **↓ / S** — slide under washing lines, and hide in a haystack when one is
  close (the farmer loses your trail)
- **→ / D** — burst of speed (opens up the gap, but mind the timing)
- **← / A** — slow down
- **P** — pause, **M** — mute, **R** — run again

## The run

- **The farmer chases you.** Every stumble lets him close in; run fast,
  eat corn and hide well to open the gap up again. If he reaches you, you
  are Thanksgiving dinner.
- **Three lives.** Fences, hay bales, pumpkins, hot ovens and carving knives
  (some falling from the sky, some stuck in the ground) all cost a life.
  Washing lines must be slid under, not jumped.
- **Four zones, one escape.** The farmyard, the pumpkin patch, the kitchen
  yard and the forest gate get faster and denser as you run. Reach 1500 m
  and you are free.
- **Score** from distance, corn (+50), cranberries (+25), golden feathers
  (+100), clean jumps (+10) and successful hides (+30).
- **Sound** is synthesised live with WebAudio: gobbles, pickups, the alarm
  when the farmer is close, and a jingle when you escape.

## Layout

- `game/index.html` — the page, `game/src/` — the game, one job per file:
  `config.js` (tuning), `rng.js` (seeded random), `audio.js` (synth sound),
  `input.js` (keyboard + mouse), `world.js` (rules, physics, farmer AI),
  `render.js` (all the canvas art), `shots.js` (screenshot scenes),
  `main.js` (loop and screens).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json`.
- `screenshots/` — 4 real renders of the game: title, mid-run, the chase,
  and the escape. Taken with `?shot=title|play|chase|end`, which replays a
  real run from a fixed seed.

## Screenshots

`?shot=title` stages the title screen, `?shot=play` a mid-run frame,
`?shot=chase` the farmer closing in in the kitchen yard, and `?shot=end`
the escape at the forest gate. Every frame comes out of the real game
rules, steered by the autopilot in `game/src/shots.js`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
