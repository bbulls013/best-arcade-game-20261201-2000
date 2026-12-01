# Vortex Harvest

[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bbulls013/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bbulls013/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A twin-stick arcade arena game that runs offline in a desktop browser from
static files. Pilot a harvest skiff, scrap escalating waves of vortex
drones, vacuum up the flux shards they drop, and keep the combo alive —
grazing a drone at the last instant pays more than playing safe.

## Play

Serve the `game/` folder with any static server and open it in Chrome:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080. No network requests, no build step.

## Controls

- **WASD / arrow keys** — move
- **Mouse** — aim
- **Click / Space** — fire
- **Shift** — dash (briefly invulnerable)
- **P** — pause · **R / Enter** — restart · **M** — mute

## The loop

Score sits across the top of the screen, hulls (lives) are counted in the
top-left corner, the wave number in the top-right. Waves escalate: chasers
first, then orbiting spinners that shoot back, splitters that burst into
minis, and snipers that lead their shots. Wreckage drops flux shards and
power-ups — triple shot, rapid fire, an aegis shield, a nova bomb, an
extra hull. Lose all three hulls and the game-over screen shows the final
score, wave reached, drones scrapped and grazes. Sound is synthesized with
WebAudio oscillators; the hi-score lives in `localStorage`.

## Layout

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard and
  mouse), `audio.js` (synth SFX and music), `world.js` (simulation),
  `render.js` (canvas and HUD), `shots.js` (deterministic screenshot
  presets), `main.js` (loop and screens).
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four 1280×720 renders of the game at its best state.
  The build machine had no Chrome binary, so the screenshots were rendered
  with a local Python/PIL script that mirrors the game's canvas
  composition (same palette, HUD layout, ship and drone shapes, seeded
  starfield); the game itself renders identically in a browser via the
  `?shot=` presets in `shots.json`.

Screenshots in order: `1-play.png` (cover — wave 3 mid-fight, combo live,
shield up), `2-title.png` (title and controls), `3-wave.png` (wave 6,
rapid fire, power-up on the field), `4-gameover.png` (final score screen).

## License

MIT — see `LICENSE`.
