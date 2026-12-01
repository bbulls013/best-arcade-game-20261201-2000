// Canvas rendering: starfield, arena grid, ships, drones, HUD and screens.
// The HUD always shows the score across the top, hulls (lives) counted in
// the top-left corner, and the wave number in the top-right corner.

import { ARENA, PALETTE, PLAYER, POWER_LABEL } from './config.js';

const ENEMY_COLOR = {
  chaser: PALETTE.chaser,
  spinner: PALETTE.spinner,
  splitter: PALETTE.splitter,
  mini: PALETTE.mini,
  sniper: PALETTE.sniper,
};

export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({ x: rng() * ARENA.width, y: rng() * ARENA.height, s: 0.6 + rng() * 1.8, tw: rng() * Math.PI * 2 });
  }
  return stars;
}

function drawBackground(ctx, world, stars) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  g.addColorStop(0, PALETTE.deep);
  g.addColorStop(1, PALETTE.void);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.fillStyle = '#cfe4ff';
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(world.time * 1.4 + s.tw);
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.wall; x <= ARENA.width - ARENA.wall; x += 64) { ctx.moveTo(x, ARENA.wall); ctx.lineTo(x, ARENA.height - ARENA.wall); }
  for (let y = ARENA.wall; y <= ARENA.height - ARENA.wall; y += 64) { ctx.moveTo(ARENA.wall, y); ctx.lineTo(ARENA.width - ARENA.wall, y); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(63, 242, 216, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.wall, ARENA.wall, ARENA.width - ARENA.wall * 2, ARENA.height - ARENA.wall * 2);
}

function shipPath(ctx, x, y, angle, r) {
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * r * 1.5, y + Math.sin(angle) * r * 1.5);
  ctx.lineTo(x + Math.cos(angle + 2.5) * r, y + Math.sin(angle + 2.5) * r);
  ctx.lineTo(x + Math.cos(angle - 2.5) * r, y + Math.sin(angle - 2.5) * r);
  ctx.closePath();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  if (p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // engine flame
  const back = p.angle + Math.PI;
  const flame = 10 + Math.sin(world.time * 30) * 4 + Math.hypot(p.vx, p.vy) * 0.03;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(back) * (p.radius + flame), p.y + Math.sin(back) * (p.radius + flame));
  ctx.lineTo(p.x + Math.cos(back + 0.5) * p.radius * 0.7, p.y + Math.sin(back + 0.5) * p.radius * 0.7);
  ctx.lineTo(p.x + Math.cos(back - 0.5) * p.radius * 0.7, p.y + Math.sin(back - 0.5) * p.radius * 0.7);
  ctx.closePath();
  ctx.fill();
  shipPath(ctx, p.x, p.y, p.angle, p.radius);
  ctx.fillStyle = PALETTE.player;
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerCore;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (p.shield) {
    ctx.strokeStyle = 'rgba(155, 231, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9 + Math.sin(world.time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // aim reticle
  ctx.strokeStyle = 'rgba(255, 230, 109, 0.8)';
  ctx.lineWidth = 1.5;
  const ax = p.x + Math.cos(p.angle) * 46;
  const ay = p.y + Math.sin(p.angle) * 46;
  ctx.beginPath();
  ctx.arc(ax, ay, 7, 0, Math.PI * 2);
  ctx.moveTo(ax - 11, ay); ctx.lineTo(ax - 4, ay);
  ctx.moveTo(ax + 4, ay); ctx.lineTo(ax + 11, ay);
  ctx.moveTo(ax, ay - 11); ctx.lineTo(ax, ay - 4);
  ctx.moveTo(ax, ay + 4); ctx.lineTo(ax, ay + 11);
  ctx.stroke();
}

function drawEnemy(ctx, e, time) {
  const color = e.flash > 0.4 ? '#ffffff' : ENEMY_COLOR[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.5;
  if (e.kind === 'chaser') {
    ctx.beginPath();
    ctx.moveTo(e.radius, 0); ctx.lineTo(-e.radius * 0.8, e.radius * 0.8); ctx.lineTo(-e.radius * 0.4, 0); ctx.lineTo(-e.radius * 0.8, -e.radius * 0.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (e.kind === 'spinner') {
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillRect(0, -3, e.radius, 6);
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (e.kind === 'splitter') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a3b00';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'sniper') {
    ctx.beginPath();
    ctx.moveTo(e.radius * 1.3, 0); ctx.lineTo(0, e.radius * 0.7); ctx.lineTo(-e.radius, 0); ctx.lineTo(0, -e.radius * 0.7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(e.x - e.radius, e.y - e.radius - 9, e.radius * 2, 4);
    ctx.fillStyle = '#7dff6a';
    ctx.fillRect(e.x - e.radius, e.y - e.radius - 9, (e.radius * 2 * e.hp) / e.maxHp, 4);
  }
}

function drawPickups(ctx, world) {
  for (const s of world.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin);
    ctx.fillStyle = PALETTE.shard;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#eaffea';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
  for (const pw of world.powers) {
    const pulse = 1 + Math.sin(world.time * 5) * 0.12;
    ctx.save();
    ctx.translate(pw.x, pw.y);
    ctx.scale(pulse, pulse);
    ctx.rotate(pw.spin);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.fillStyle = '#ffe66d';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pw.kind[0].toUpperCase(), 0, 1);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(POWER_LABEL[pw.kind], pw.x, pw.y + 24);
  }
}

function drawProjectiles(ctx, world) {
  ctx.fillStyle = PALETTE.bullet;
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.enemyBullet;
  for (const b of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd3e2';
    ctx.stroke();
  }
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world, high) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, 52);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HULLS', 16, 16);
  for (let i = 0; i < world.lives; i++) {
    shipPath(ctx, 28 + i * 26, 36, -Math.PI / 2, 9);
    ctx.fillStyle = PALETTE.player;
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', ARENA.width / 2, 16);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(world.score).padStart(7, '0'), ARENA.width / 2, 42);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('HI ' + String(Math.max(high, world.score)).padStart(7, '0'), ARENA.width / 2, 66);
  ctx.textAlign = 'right';
  ctx.fillText('WAVE', ARENA.width - 16, 16);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(Math.max(1, world.wave)), ARENA.width - 16, 42);
  if (world.combo > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe66d';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('COMBO x' + world.combo.toFixed(2).replace(/0$/, ''), ARENA.width / 2, 92);
    ctx.fillStyle = 'rgba(255, 230, 109, 0.35)';
    ctx.fillRect(ARENA.width / 2 - 70, 98, 140, 5);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(ARENA.width / 2 - 70, 98, 140 * Math.max(0, world.comboTimer / 3.2), 5);
  }
  const p = world.player;
  ctx.textAlign = 'left';
  ctx.font = 'bold 11px monospace';
  let y = 78;
  if (p.tripleTimer > 0) { ctx.fillStyle = '#ffe66d'; ctx.fillText('TRIPLE ' + p.tripleTimer.toFixed(0) + 's', 16, y); y += 16; }
  if (p.rapidTimer > 0) { ctx.fillStyle = '#ff9e4d'; ctx.fillText('RAPID ' + p.rapidTimer.toFixed(0) + 's', 16, y); y += 16; }
  if (p.shield) { ctx.fillStyle = '#9be7ff'; ctx.fillText('SHIELD UP', 16, y); y += 16; }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('DASH ' + (p.dashCooldown <= 0 ? 'READY' : '...'), 16, ARENA.height - 12);
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · MOUSE aim · CLICK fire · SHIFT dash · P pause', ARENA.width - 16, ARENA.height - 12);
}

function centerText(ctx, text, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, ARENA.width / 2, y);
}

export function drawTitle(ctx, world, high) {
  centerText(ctx, 'VORTEX HARVEST', 210, 64, PALETTE.player);
  centerText(ctx, 'harvest flux shards · outrun the vortex drones', 248, 17, PALETTE.hudDim);
  centerText(ctx, 'WASD / ARROWS — move        MOUSE — aim', 330, 18, PALETTE.hud);
  centerText(ctx, 'CLICK / SPACE — fire        SHIFT — dash through danger', 360, 18, PALETTE.hud);
  centerText(ctx, 'graze drones and chain kills to raise the combo — risk pays', 392, 15, '#ffe66d');
  centerText(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', 470, 22, '#ffffff');
  centerText(ctx, 'HI-SCORE ' + String(high).padStart(7, '0'), 520, 16, PALETTE.hudDim);
  centerText(ctx, '3 hulls · waves escalate · power-ups drop from wreckage', 560, 14, PALETTE.hudDim);
}

export function drawWaveBanner(ctx, world) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, ARENA.height / 2 - 70, ARENA.width, 120);
  centerText(ctx, 'WAVE ' + (world.wave + 1) + ' INCOMING', ARENA.height / 2 - 6, 40, '#ffffff');
  centerText(ctx, 'wave ' + world.wave + ' cleared · bonus banked', ARENA.height / 2 + 30, 16, PALETTE.hudDim);
}

export function drawGameOver(ctx, world, high) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  centerText(ctx, 'GAME OVER', 220, 62, PALETTE.danger);
  centerText(ctx, 'FINAL SCORE', 300, 18, PALETTE.hudDim);
  centerText(ctx, String(world.score).padStart(7, '0'), 352, 54, '#ffffff');
  centerText(ctx, 'wave reached ' + world.wave + ' · drones scrapped ' + world.kills + ' · grazes ' + world.grazes, 396, 17, PALETTE.hud);
  centerText(ctx, world.score >= high && world.score > 0 ? 'NEW HI-SCORE!' : 'HI-SCORE ' + String(high).padStart(7, '0'), 436, 18, '#ffe66d');
  centerText(ctx, 'PRESS R OR ENTER TO FLY AGAIN', 510, 20, '#ffffff');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  centerText(ctx, 'PAUSED', ARENA.height / 2 - 10, 44, '#ffffff');
  centerText(ctx, 'press P to resume', ARENA.height / 2 + 28, 16, PALETTE.hudDim);
}

export function renderFrame(ctx, world, stars, view) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world, stars);
  drawPickups(ctx, world);
  for (const e of world.enemies) drawEnemy(ctx, e, world.time);
  drawPlayer(ctx, world);
  drawProjectiles(ctx, world);
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = 'rgba(255, 51, 85, ' + (world.flash * 0.35).toFixed(3) + ')';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
  // Last-hull warning: a slow red pulse on the arena border.
  if (world.lives === 1 && world.player.alive && view.screen === 'play') {
    const pulse = 0.25 + 0.2 * Math.sin(world.time * 5);
    ctx.strokeStyle = 'rgba(255, 51, 85, ' + pulse.toFixed(3) + ')';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, ARENA.width - 4, ARENA.height - 4);
  }
  drawHud(ctx, world, view.high);
  if (view.screen === 'title') drawTitle(ctx, world, view.high);
  else if (view.screen === 'over') drawGameOver(ctx, world, view.high);
  else if (view.screen === 'paused') drawPaused(ctx);
  else if (world.waveState === 'banner' && world.wave > 0) drawWaveBanner(ctx, world);
}
