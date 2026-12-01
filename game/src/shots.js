// Deterministic screenshot presets: ?shot=start|play|wave|end&seed=N
// builds a fixed scene with a seeded RNG and steps the simulation a fixed
// number of frames, so the same URL always renders the same frame.

import { createWorld, startWave, spawnEnemy, stepWorld } from './world.js';
import { makeRng } from './random.js';

const IDLE = { moveX: 0, moveY: 0, mouseX: 900, mouseY: 240, firing: false, dashPressed: false };

function stepN(world, input, n) {
  for (let i = 0; i < n; i++) stepWorld(world, input, 1 / 60);
}

export function shotScene(name, seed) {
  const rng = makeRng(seed);
  const world = createWorld(rng);
  if (name === 'start') {
    world.wave = 1;
    return { world, screen: 'title' };
  }
  if (name === 'play') {
    startWave(world, 3);
    world.score = 18450;
    world.combo = 2.75;
    world.comboTimer = 2.4;
    world.lives = 3;
    world.player.tripleTimer = 8;
    world.player.shield = true;
    world.player.x = 560;
    world.player.y = 430;
    world.player.angle = -0.6;
    for (let i = 0; i < 7; i++) spawnEnemy(world, 'chaser');
    for (let i = 0; i < 3; i++) spawnEnemy(world, 'spinner');
    spawnEnemy(world, 'splitter');
    spawnEnemy(world, 'sniper');
    world.spawnQueue = [];
    world.powers.push({ x: 470, y: 300, kind: 'triple', life: 11, spin: 0.4 });
    const aim = { ...IDLE, mouseX: 980, mouseY: 180, firing: true };
    stepN(world, aim, 26);
    world.score = 18450;
    world.combo = 2.75;
    world.comboTimer = 2.4;
    return { world, screen: 'play' };
  }
  if (name === 'wave') {
    startWave(world, 6);
    world.score = 52750;
    world.combo = 3.5;
    world.comboTimer = 2.9;
    world.lives = 2;
    world.player.rapidTimer = 6;
    world.player.x = 640;
    world.player.y = 500;
    world.player.angle = -1.2;
    for (let i = 0; i < 10; i++) spawnEnemy(world, 'chaser');
    for (let i = 0; i < 4; i++) spawnEnemy(world, 'spinner');
    for (let i = 0; i < 3; i++) spawnEnemy(world, 'splitter');
    for (let i = 0; i < 2; i++) spawnEnemy(world, 'sniper');
    world.spawnQueue = [];
    const aim = { ...IDLE, mouseX: 300, mouseY: 140, firing: true };
    stepN(world, aim, 34);
    world.score = 52750;
    world.combo = 3.5;
    world.comboTimer = 2.9;
    return { world, screen: 'play' };
  }
  // end: a finished run on the game-over screen.
  startWave(world, 8);
  world.score = 96420;
  world.kills = 87;
  world.grazes = 23;
  world.lives = 0;
  world.player.alive = false;
  world.over = true;
  for (let i = 0; i < 5; i++) spawnEnemy(world, 'chaser');
  spawnEnemy(world, 'spinner');
  world.spawnQueue = [];
  stepN(world, IDLE, 20);
  world.score = 96420;
  return { world, screen: 'over' };
}
