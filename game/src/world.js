// The simulation: player skiff, vortex drones, bullets, shards, particles.
// One stepWorld() call advances everything by dt seconds. Rendering reads
// the state this module owns; nothing here touches the canvas.

import { ARENA, PLAYER, SCORE, waveRecipe, waveSpeedScale, waveSpawnGap, POWER_KINDS, POWER_TIME } from './config.js';
import { range, pick, chance } from './random.js';

let nextId = 1;

export function createWorld(rng) {
  return {
    rng,
    time: 0,
    player: freshPlayer(),
    enemies: [],
    bullets: [],
    enemyBullets: [],
    shards: [],
    powers: [],
    particles: [],
    floaters: [],
    score: 0,
    lives: PLAYER.startLives,
    wave: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    grazes: 0,
    spawnQueue: [],
    spawnTimer: 0,
    waveState: 'banner',
    bannerTimer: 0,
    shake: 0,
    flash: 0,
    over: false,
    events: [],
  };
}

function freshPlayer() {
  return {
    x: ARENA.width / 2, y: ARENA.height / 2, vx: 0, vy: 0,
    angle: -Math.PI / 2, radius: PLAYER.radius,
    fireCooldown: 0, dashTimer: 0, dashCooldown: 0, invuln: 0,
    shield: false, tripleTimer: 0, rapidTimer: 0, alive: true,
  };
}

export function startWave(world, n) {
  world.wave = n;
  world.spawnQueue = waveRecipe(n);
  world.spawnTimer = 0.4;
  world.waveState = 'fighting';
  world.events.push({ type: 'wave', wave: n });
}

function spawnPoint(world) {
  const m = ARENA.wall + 30;
  const side = Math.floor(world.rng() * 4);
  if (side === 0) return { x: range(world.rng, m, ARENA.width - m), y: m };
  if (side === 1) return { x: range(world.rng, m, ARENA.width - m), y: ARENA.height - m };
  if (side === 2) return { x: m, y: range(world.rng, m, ARENA.height - m) };
  return { x: ARENA.width - m, y: range(world.rng, m, ARENA.height - m) };
}

const ENEMY_STATS = {
  chaser: { radius: 15, speed: 118, hp: 2, score: SCORE.chaser },
  spinner: { radius: 17, speed: 74, hp: 4, score: SCORE.spinner },
  splitter: { radius: 20, speed: 62, hp: 3, score: SCORE.splitter },
  mini: { radius: 9, speed: 168, hp: 1, score: SCORE.mini },
  sniper: { radius: 14, speed: 52, hp: 3, score: SCORE.sniper },
};

export function spawnEnemy(world, kind, at) {
  const s = ENEMY_STATS[kind];
  const p = at || spawnPoint(world);
  const scale = waveSpeedScale(world.wave);
  world.enemies.push({
    id: nextId++, kind, x: p.x, y: p.y, vx: 0, vy: 0,
    radius: s.radius, hp: s.hp, maxHp: s.hp,
    speed: s.speed * scale * range(world.rng, 0.9, 1.1),
    angle: range(world.rng, 0, Math.PI * 2),
    spin: range(world.rng, 1.6, 3.2) * (chance(world.rng, 0.5) ? 1 : -1),
    fireTimer: range(world.rng, 1.2, 2.6),
    orbit: range(world.rng, 0, Math.PI * 2),
    flash: 0, born: world.time, grazed: false,
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: range(world.rng, 0.25, 0.7), maxLife: 0.7, color,
      size: range(world.rng, 1.5, 3.5),
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 0.9 });
}

function addScore(world, base, x, y, label) {
  const gained = Math.round(base * world.combo);
  world.score += gained;
  floater(world, x, y, label || ('+' + gained), '#ffe66d');
  world.combo = Math.min(SCORE.comboMax, world.combo + SCORE.comboStep);
  world.comboTimer = SCORE.comboWindow;
  return gained;
}

function dropLoot(world, x, y) {
  const shards = 1 + Math.floor(world.rng() * 3);
  for (let i = 0; i < shards; i++) {
    world.shards.push({
      x: x + range(world.rng, -14, 14), y: y + range(world.rng, -14, 14),
      vx: range(world.rng, -60, 60), vy: range(world.rng, -60, 60),
      life: 9, spin: world.rng() * Math.PI * 2,
    });
  }
  if (chance(world.rng, 0.11)) {
    world.powers.push({ x, y, kind: pick(world.rng, POWER_KINDS), life: 11, spin: 0 });
  }
}

function killEnemy(world, e) {
  world.kills++;
  addScore(world, ENEMY_STATS[e.kind].score, e.x, e.y - 14);
  burst(world, e.x, e.y, '#ffffff', 10, 220);
  world.events.push({ type: 'explode', x: e.x, y: e.y });
  world.shake = Math.min(9, world.shake + 2.2);
  if (e.kind === 'splitter') {
    for (let i = 0; i < 3; i++) spawnEnemy(world, 'mini', { x: e.x + range(world.rng, -10, 10), y: e.y + range(world.rng, -10, 10) });
  }
  dropLoot(world, e.x, e.y);
}

function hurtPlayer(world) {
  const p = world.player;
  if (p.invuln > 0 || !p.alive) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = PLAYER.invulnTime;
    burst(world, p.x, p.y, '#9be7ff', 16, 260);
    floater(world, p.x, p.y - 24, 'SHIELD DOWN', '#9be7ff');
    world.events.push({ type: 'shieldBreak' });
    return;
  }
  world.lives--;
  world.combo = 1;
  world.comboTimer = 0;
  world.shake = 12;
  world.flash = 0.5;
  burst(world, p.x, p.y, '#3ff2d8', 26, 320);
  world.events.push({ type: 'hurt' });
  if (world.lives <= 0) {
    p.alive = false;
    world.over = true;
    world.events.push({ type: 'gameover', score: world.score });
  } else {
    p.x = ARENA.width / 2; p.y = ARENA.height / 2; p.vx = 0; p.vy = 0;
    p.invuln = PLAYER.invulnTime;
  }
}

function firePlayer(world, input) {
  const p = world.player;
  const rate = PLAYER.fireRate * (p.rapidTimer > 0 ? 1.9 : 1);
  // fireCooldown is ticked down once per step in stepPlayer.
  if (!input.firing || p.fireCooldown > 0 || !p.alive) return;
  p.fireCooldown = 1 / rate;
  const spreads = p.tripleTimer > 0 ? [-0.14, 0, 0.14] : [0];
  for (const off of spreads) {
    const a = p.angle + off;
    world.bullets.push({
      x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18,
      vx: Math.cos(a) * PLAYER.bulletSpeed + p.vx * 0.25,
      vy: Math.sin(a) * PLAYER.bulletSpeed + p.vy * 0.25,
      life: PLAYER.bulletLife,
    });
  }
  world.events.push({ type: 'shoot' });
}

function stepPlayer(world, input, dt) {
  const p = world.player;
  if (!p.alive) return;
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
  if (input.dashPressed && p.dashCooldown <= 0) {
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.08);
    world.events.push({ type: 'dash' });
  }
  const dashing = p.dashTimer > 0;
  const speedCap = dashing ? PLAYER.dashSpeed : PLAYER.maxSpeed;
  p.vx += input.moveX * PLAYER.accel * dt;
  p.vy += input.moveY * PLAYER.accel * dt;
  const damp = Math.exp(-PLAYER.friction * dt * (dashing ? 0.4 : 1));
  p.vx *= damp; p.vy *= damp;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speedCap) { p.vx = (p.vx / sp) * speedCap; p.vy = (p.vy / sp) * speedCap; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  const m = ARENA.wall + p.radius;
  p.x = Math.max(m, Math.min(ARENA.width - m, p.x));
  p.y = Math.max(m, Math.min(ARENA.height - m, p.y));
  p.fireCooldown -= dt;
  p.dashTimer -= dt; p.dashCooldown -= dt; p.invuln -= dt;
  p.tripleTimer -= dt; p.rapidTimer -= dt;
  if (dashing && world.rng() < 0.7) {
    world.particles.push({ x: p.x, y: p.y, vx: -p.vx * 0.2, vy: -p.vy * 0.2, life: 0.3, maxLife: 0.3, color: '#3ff2d8', size: 3 });
  }
  firePlayer(world, input);
}

function stepEnemy(world, e, dt) {
  const p = world.player;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  e.angle += e.spin * dt;
  e.flash = Math.max(0, e.flash - dt * 6);
  if (e.kind === 'chaser' || e.kind === 'mini') {
    e.vx += (ux * e.speed - e.vx) * Math.min(1, dt * 2.4);
    e.vy += (uy * e.speed - e.vy) * Math.min(1, dt * 2.4);
  } else if (e.kind === 'splitter') {
    e.vx += (ux * e.speed - e.vx) * Math.min(1, dt * 1.4);
    e.vy += (uy * e.speed - e.vy) * Math.min(1, dt * 1.4);
  } else if (e.kind === 'spinner') {
    e.orbit += dt * 1.1;
    const want = 210;
    const radial = dist > want ? 1 : -0.4;
    e.vx += ((ux * radial + -uy * 0.85) * e.speed - e.vx) * Math.min(1, dt * 1.8);
    e.vy += ((uy * radial + ux * 0.85) * e.speed - e.vy) * Math.min(1, dt * 1.8);
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && p.alive) {
      e.fireTimer = range(world.rng, 2.0, 3.0);
      world.enemyBullets.push({ x: e.x, y: e.y, vx: ux * 230, vy: uy * 230, life: 3.2 });
      world.events.push({ type: 'enemyShoot' });
    }
  } else if (e.kind === 'sniper') {
    const want = 340;
    const radial = dist > want + 30 ? 1 : dist < want - 30 ? -1 : 0;
    e.vx += (ux * radial * e.speed - e.vx) * Math.min(1, dt * 1.6);
    e.vy += (uy * radial * e.speed - e.vy) * Math.min(1, dt * 1.6);
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && p.alive) {
      e.fireTimer = range(world.rng, 2.6, 3.6);
      const lead = 0.45;
      const tx = p.x + p.vx * lead - e.x;
      const ty = p.y + p.vy * lead - e.y;
      const tl = Math.hypot(tx, ty) || 1;
      world.enemyBullets.push({ x: e.x, y: e.y, vx: (tx / tl) * 330, vy: (ty / tl) * 330, life: 3.4 });
      world.events.push({ type: 'enemyShoot' });
    }
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  const m = ARENA.wall + e.radius;
  e.x = Math.max(m, Math.min(ARENA.width - m, e.x));
  e.y = Math.max(m, Math.min(ARENA.height - m, e.y));
}

function collide(world) {
  const p = world.player;
  for (const b of world.bullets) {
    if (b.life <= 0) continue;
    for (const e of world.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(b.x - e.x, b.y - e.y);
      if (d < e.radius + 4) {
        b.life = 0;
        e.hp--;
        e.flash = 1;
        burst(world, b.x, b.y, '#ffe66d', 3, 140);
        world.events.push({ type: 'hit', combo: world.combo });
        if (e.hp <= 0) killEnemy(world, e);
        break;
      }
    }
  }
  world.enemies = world.enemies.filter((e) => e.hp > 0);
  if (!p.alive) return;
  for (const e of world.enemies) {
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < p.radius + e.radius) {
      e.hp = 0;
      burst(world, e.x, e.y, '#ffffff', 12, 240);
      hurtPlayer(world);
    } else if (d < p.radius + e.radius + 26 && !e.grazed) {
      e.grazed = true;
      world.grazes++;
      addScore(world, SCORE.graze, p.x, p.y - 22, 'GRAZE +' + Math.round(SCORE.graze * world.combo));
      world.events.push({ type: 'graze' });
    }
  }
  world.enemies = world.enemies.filter((e) => e.hp > 0);
  for (const b of world.enemyBullets) {
    if (b.life <= 0) continue;
    if (Math.hypot(b.x - p.x, b.y - p.y) < p.radius + 4) {
      b.life = 0;
      hurtPlayer(world);
    }
  }
  for (const s of world.shards) {
    if (s.life <= 0) continue;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < 90) { s.vx += ((p.x - s.x) / (d || 1)) * 900 * 0.016; s.vy += ((p.y - s.y) / (d || 1)) * 900 * 0.016; }
    if (d < p.radius + 10) {
      s.life = 0;
      addScore(world, SCORE.shard, s.x, s.y - 10);
      world.events.push({ type: 'pickup' });
    }
  }
  for (const pw of world.powers) {
    if (pw.life <= 0) continue;
    if (Math.hypot(pw.x - p.x, pw.y - p.y) < p.radius + 16) {
      pw.life = 0;
      applyPower(world, pw.kind);
    }
  }
}

function applyPower(world, kind) {
  const p = world.player;
  world.events.push({ type: 'power', kind });
  if (kind === 'triple') p.tripleTimer = POWER_TIME.triple;
  else if (kind === 'rapid') p.rapidTimer = POWER_TIME.rapid;
  else if (kind === 'shield') p.shield = true;
  else if (kind === 'life') world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
  else if (kind === 'bomb') {
    for (const e of [...world.enemies]) { e.hp = 0; killEnemy(world, e); }
    world.enemies = [];
    world.enemyBullets = [];
    world.shake = 14;
    world.flash = 0.6;
  }
  floater(world, p.x, p.y - 30, kind.toUpperCase(), '#ffffff');
}

export function stepWorld(world, input, dt) {
  world.events = [];
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt * 22);
  world.flash = Math.max(0, world.flash - dt * 1.4);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (world.waveState === 'fighting') {
    if (world.spawnQueue.length > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        world.spawnTimer = waveSpawnGap(world.wave);
        spawnEnemy(world, world.spawnQueue.shift());
      }
    } else if (world.enemies.length === 0 && !world.over) {
      world.score += SCORE.waveClear * world.wave;
      world.waveState = 'banner';
      world.bannerTimer = 2.2;
      world.events.push({ type: 'waveClear', wave: world.wave });
    }
  } else if (world.waveState === 'banner') {
    world.bannerTimer -= dt;
    if (world.bannerTimer <= 0 && !world.over) startWave(world, world.wave + 1);
  }
  stepPlayer(world, input, dt);
  for (const e of world.enemies) stepEnemy(world, e, dt);
  for (const b of world.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  for (const b of world.enemyBullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  for (const s of world.shards) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.96; s.vy *= 0.96; s.life -= dt; s.spin += dt * 3; }
  for (const pw of world.powers) { pw.life -= dt; pw.spin += dt * 2; }
  for (const pt of world.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.94; pt.vy *= 0.94; pt.life -= dt; }
  for (const f of world.floaters) { f.y -= 34 * dt; f.life -= dt; }
  collide(world);
  world.bullets = world.bullets.filter((b) => b.life > 0);
  world.enemyBullets = world.enemyBullets.filter((b) => b.life > 0);
  world.shards = world.shards.filter((s) => s.life > 0);
  world.powers = world.powers.filter((pw) => pw.life > 0);
  world.particles = world.particles.filter((pt) => pt.life > 0);
  world.floaters = world.floaters.filter((f) => f.life > 0);
  return world.events;
}
