// STARFORGE DRIFT — tuning, palette and field geometry.
// One place for every number the rest of the game reads, so balancing a wave
// never means hunting through update code.
export const FIELD = {
  width: 960,
  height: 640,
  hudHeight: 54,
};

export const PALETTE = {
  space: '#070b1e',
  nebulaA: '#1b0f3d',
  nebulaB: '#0d2b4d',
  grid: 'rgba(90, 140, 255, 0.10)',
  hudText: '#eaf6ff',
  hudDim: '#8fb3d9',
  gold: '#ffd23f',
  cyan: '#37e6ff',
  magenta: '#ff4fd8',
  green: '#5cff8d',
  red: '#ff4d5e',
  orange: '#ff9a3d',
  white: '#ffffff',
};

export const PLAYER = {
  radius: 16,
  accel: 2400,
  maxSpeed: 340,
  drag: 3.2,
  fireCooldown: 0.16,
  rapidCooldown: 0.07,
  bulletSpeed: 640,
  startLives: 3,
  invulnerableSeconds: 2.0,
  shieldSeconds: 12,
  magnetSeconds: 10,
  rapidSeconds: 10,
};

export const ASTEROID = {
  // radius, hit points, score, split children
  large: { radius: 34, hp: 3, score: 100, children: 2, childKind: 'medium', speed: [55, 95] },
  medium: { radius: 20, hp: 2, score: 60, children: 2, childKind: 'small', speed: [85, 140] },
  small: { radius: 11, hp: 1, score: 30, children: 0, childKind: null, speed: [130, 200] },
};

export const DRONE = {
  radius: 15,
  hp: 2,
  score: 150,
  speed: 120,
  sineAmp: 60,
  sineFreq: 2.2,
};

export const HULK = {
  radius: 64,
  hp: 60,
  score: 1500,
  speed: 42,
  burstEvery: 2.4,
  burstCount: 10,
  bulletSpeed: 170,
};

export const SHARD = { radius: 7, score: 25, magnetRadius: 170, life: 9 };
export const POWERUP = { radius: 13, fallSpeed: 70, life: 11 };
export const POWERUP_KINDS = ['shield', 'rapid', 'magnet'];

export const COMBO = {
  windowSeconds: 3.0,
  maxMultiplier: 8,
  nearMissRadius: 46,
  nearMissScore: 25,
};

export const WAVES = {
  baseAsteroids: 4,
  asteroidsPerWave: 2,
  maxAsteroids: 16,
  dronesFromWave: 2,
  dronesPerWave: 1,
  waveClearBonus: 250,
  hulkEvery: 5,
};

export const STEP = 1 / 60;
