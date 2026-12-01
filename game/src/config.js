// Vortex Harvest — shared tuning: arena size, palette, wave recipes, scoring.
// Every other module reads its numbers from here so the whole game can be
// rebalanced in one place.

export const ARENA = { width: 1280, height: 720, wall: 26 };

export const PALETTE = {
  void: '#070b1a',
  deep: '#0d1530',
  grid: 'rgba(64, 110, 200, 0.16)',
  player: '#3ff2d8',
  playerCore: '#e8fff9',
  bullet: '#ffe66d',
  enemyBullet: '#ff5d8f',
  chaser: '#ff4d6d',
  spinner: '#c77dff',
  splitter: '#ff9e4d',
  mini: '#ffd166',
  sniper: '#4dc9ff',
  shard: '#7dff6a',
  power: '#ffffff',
  hud: '#dfe9ff',
  hudDim: '#8fa3cc',
  danger: '#ff3355',
};

export const PLAYER = {
  radius: 14,
  accel: 2400,
  friction: 3.2,
  maxSpeed: 360,
  fireRate: 7.5,
  bulletSpeed: 640,
  bulletLife: 0.85,
  dashSpeed: 820,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnTime: 2.2,
  startLives: 3,
  maxLives: 6,
};

export const SCORE = {
  chaser: 100,
  spinner: 220,
  splitter: 180,
  mini: 60,
  sniper: 320,
  shard: 40,
  waveClear: 500,
  graze: 15,
  comboStep: 0.25,
  comboMax: 5,
  comboWindow: 3.2,
};

// Wave recipes: counts grow and new hulls join as the number climbs.
// waveRecipe(n) builds the spawn queue for wave n (1-based).
export function waveRecipe(n) {
  const queue = [];
  const add = (kind, count) => { for (let i = 0; i < count; i++) queue.push(kind); };
  add('chaser', 4 + n * 2);
  if (n >= 2) add('spinner', 1 + Math.floor(n / 2));
  if (n >= 3) add('splitter', 1 + Math.floor(n / 3));
  if (n >= 4) add('sniper', Math.floor(n / 4));
  if (n % 5 === 0) add('spinner', 3);
  return queue;
}

export function waveSpeedScale(n) {
  return 1 + Math.min(0.9, (n - 1) * 0.07);
}

export function waveSpawnGap(n) {
  return Math.max(0.45, 1.15 - n * 0.06);
}

export const POWER_KINDS = ['triple', 'rapid', 'shield', 'bomb', 'life'];

export const POWER_LABEL = {
  triple: 'TRIPLE SHOT',
  rapid: 'RAPID FIRE',
  shield: 'AEGIS SHIELD',
  bomb: 'NOVA BOMB',
  life: 'EXTRA HULL',
};

export const POWER_TIME = { triple: 12, rapid: 10, shield: 0, bomb: 0, life: 0 };

// Hi-score shown by the deterministic screenshot presets (?shot=...).
export const SHOT_HIGH = 96420;
