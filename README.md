# STARFORGE DRIFT — Salvage · Near Misses · Forge Hulks

[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Victorcollin123/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Victorcollin123/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun bounty "Make the best arcade game"](https://make.fun/bounty/best-arcade-game-20261201-2000): pilot a salvage skiff through a neon asteroid field, blast tumbling rocks, scoop the salvage shards they drop, and thread the gaps for near-miss bonuses — all from static files, no network, no build step.

## The game

You are a salvage pilot in the **Starforge Drift**. Rocks pay, shards pay, and flying close pays best of all.

- **One rule, learned in ten seconds** — shoot rocks, collect gold shards, don't get hit. Everything else is a reward for doing it dangerously.
- **Rocks that split** — large asteroids break into two medium ones, medium into two small. Clearing a field takes aim, not just firepower.
- **Near misses pay** — skim a rock without touching it for +25 and a climbing combo multiplier, up to x8. Hits within 3 seconds keep the combo alive.
- **Salvage shards** — every rock drops gold shards worth 25 each. A magnet power-up pulls them in from across the field.
- **Power-ups** — S shield (eats one hit), R rapid fire, M shard magnet, each lasting 10–12 seconds.
- **Escalating waves** — each wave adds rocks, speed and density; shard drones weave down from wave 2; every 5th wave a Forge Hulk arrives, a huge armoured rock that fires radial bullet bursts.
- **Feel** — same-frame controls with real drift physics, screen shake and flash on every death, particles on every kill, synthesised WebAudio (laser, booms, pickup blips, boss alarm) with a mute toggle, and an instant restart.
- **Screens** — title, play, pause, help, and a game over that names exactly how you died and shows your final score, wave, rocks, shards and near misses. Best score is kept in localStorage.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Fly (with drift) |
| Space / Z / Mouse | Fire |
| P / Esc | Pause / resume |
| H | Help |
| M | Mute / unmute |
| R | Instant restart |
| Enter / Click | Launch / play again |

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts   # http://localhost:8080
```

Deterministic screenshot scenes (seeded, same frame every run): `?shot=start`, `?shot=play`, `?shot=powerup`, `?shot=end` — see `shots.json`.

## Layout

| File | Job |
| --- | --- |
| `game/src/config.js` | Tuning, palette, field geometry |
| `game/src/random.js` | Seeded RNG for replays and screenshots |
| `game/src/input.js` | Keyboard and mouse state |
| `game/src/audio.js` | Synthesised WebAudio sound effects |
| `game/src/world.js` | State, spawning, physics, collisions, scoring, waves |
| `game/src/render.js` | All canvas drawing: field, sprites, HUD, screens |
| `game/src/shots.js` | Deterministic screenshot scenes and autopilot |
| `game/src/main.js` | Boot, fixed-timestep loop, screen state machine |
| `main.ts` | Hand-in program: copies game/ + screenshots/ to /output, writes dossier.json |
| `serve.ts` | Tiny static server for local play |
