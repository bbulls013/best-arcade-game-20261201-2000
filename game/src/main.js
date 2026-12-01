// Vortex Harvest — boot, game loop and screen flow (title → play → over).
// Fixed-timestep simulation with an accumulator so controls answer in the
// same frame on any refresh rate; rendering is one canvas, no assets.

import { ARENA, SHOT_HIGH } from './config.js';
import { makeRng, seedFromClock } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startWave, stepWorld } from './world.js';
import { makeStars, renderFrame } from './render.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = ARENA.width;
canvas.height = ARENA.height;
const ctx = canvas.getContext('2d');

const HIGH_KEY = 'vortex-harvest-high';
function loadHigh() {
  try { return Number(localStorage.getItem(HIGH_KEY)) || 0; } catch { return 0; }
}
function saveHigh(v) {
  try { localStorage.setItem(HIGH_KEY, String(v)); } catch { /* private mode */ }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.style.width = Math.floor(ARENA.width * scale) + 'px';
  canvas.style.height = Math.floor(ARENA.height * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed')) || 7;

if (shotName) {
  // Screenshot mode: one deterministic frame, no loop, no audio.
  const { world, screen } = shotScene(shotName, shotSeed);
  const stars = makeStars(makeRng(shotSeed + 1000), 130);
  renderFrame(ctx, world, stars, { screen, high: SHOT_HIGH });
  status.textContent = 'Vortex Harvest screenshot: ' + shotName;
} else {
  bootGame();
}

function bootGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let high = loadHigh();
  let world = createWorld(makeRng(seedFromClock()));
  let stars = makeStars(makeRng(seedFromClock() + 5), 130);
  let screen = 'title';
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function newRun() {
    world = createWorld(makeRng(seedFromClock()));
    stars = makeStars(makeRng(seedFromClock() + 5), 130);
    startWave(world, 1);
    screen = 'play';
    status.textContent = 'Wave 1. Good hunting.';
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'shoot') audio.sfx.shoot();
      else if (ev.type === 'hit') audio.sfx.hit(ev.combo);
      else if (ev.type === 'explode') audio.sfx.explode();
      else if (ev.type === 'hurt' || ev.type === 'shieldBreak') audio.sfx.hurt();
      else if (ev.type === 'pickup') audio.sfx.pickup();
      else if (ev.type === 'power') audio.sfx.power();
      else if (ev.type === 'dash') audio.sfx.dash();
      else if (ev.type === 'graze') audio.sfx.graze();
      else if (ev.type === 'wave' || ev.type === 'waveClear') {
        audio.sfx.wave();
        status.textContent = 'Wave ' + world.wave + ' incoming.';
      } else if (ev.type === 'gameover') {
        audio.sfx.over();
        if (world.score > high) { high = world.score; saveHigh(high); }
        screen = 'over';
        status.textContent = 'Game over. Final score ' + world.score + '.';
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    const sampled = input.sample();
    if (sampled.mutePressed) audio.toggleMute();
    if (screen === 'title') {
      if (sampled.confirmPressed || sampled.firing) { audio.unlock(); newRun(); }
    } else if (screen === 'over') {
      if (sampled.confirmPressed) { audio.unlock(); newRun(); }
    } else if (sampled.pausePressed) {
      screen = screen === 'paused' ? 'play' : 'paused';
    }
    if (screen === 'play') {
      acc += dt;
      while (acc >= STEP) {
        handleEvents(stepWorld(world, sampled, STEP));
        acc -= STEP;
        if (screen !== 'play') break;
      }
      audio.updateMusic(dt, world.wave);
    } else {
      world.time += dt;
    }
    input.clearPresses();
    renderFrame(ctx, world, stars, { screen, high });
  }
  requestAnimationFrame(frame);
}
