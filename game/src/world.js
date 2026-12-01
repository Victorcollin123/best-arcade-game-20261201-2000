// STARFORGE DRIFT world: everything that moves, collides and scores.
// The player pilots a salvage skiff through a tumbling asteroid field: shoot
// rocks, scoop the salvage shards they drop, and chain near-misses for bonus.
// Waves escalate in speed and density; every 5th wave a Forge Hulk arrives.
import {
  ASTEROID, COMBO, DRONE, FIELD, HULK, PALETTE, PLAYER, POWERUP, POWERUP_KINDS, SHARD, WAVES,
} from './config.js';
import { chance, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;

export const DEATH_ROCK = 'Struck by an asteroid';
export const DEATH_DRONE = 'Ram by a shard drone';
export const DEATH_HULK = 'Crushed by the Forge Hulk';
export const DEATH_BULLET = 'Caught in a Hulk blast';

const BEST_KEY = 'starforge-drift-best';

export function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { return 0; }
}

export function saveBest(score) {
  try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* storage unavailable */ }
}

export function createWorld(rng) {
  return {
    rng,
    time: 0,
    score: 0,
    best: loadBest(),
    lives: PLAYER.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    shardsCollected: 0,
    rocksDestroyed: 0,
    nearMisses: 0,
    player: newSkiff(),
    bullets: [],
    enemyBullets: [],
    asteroids: [],
    drones: [],
    hulk: null,
    shards: [],
    powerups: [],
    particles: [],
    popups: [],
    shake: 0,
    flash: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    dronesQueued: 0,
    waveBanner: 0,
    waveBannerText: '',
    bossBanner: 0,
    deathReason: '',
    over: false,
    overTimer: 0,
  };
}

function newSkiff() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireTimer: 0,
    invulnerable: 0,
    shield: 0,
    rapid: 0,
    magnet: 0,
    alive: true,
    thrusting: false,
  };
}

/** Seeded rock shape: a fixed set of radial bumps so each rock keeps its silhouette. */
function makeRockShape(rng, points) {
  const bumps = [];
  for (let i = 0; i < points; i += 1) bumps.push(range(rng, 0.72, 1.18));
  return bumps;
}

export function spawnAsteroid(state, kind, x, y, vx, vy) {
  const spec = ASTEROID[kind];
  const rng = state.rng;
  const fromTop = x === undefined;
  const rock = {
    kind,
    x: fromTop ? range(rng, 30, FIELD.width - 30) : x,
    y: fromTop ? range(rng, -70, -30) : y,
    vx: vx !== undefined ? vx : range(rng, -40, 40),
    vy: vy !== undefined ? vy : range(rng, spec.speed[0], spec.speed[1]),
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    score: spec.score,
    rotation: range(rng, 0, Math.PI * 2),
    spin: range(rng, -1.4, 1.4),
    shape: makeRockShape(rng, 9),
    nearMissed: false,
  };
  state.asteroids.push(rock);
  return rock;
}

export function spawnDrone(state) {
  const rng = state.rng;
  state.drones.push({
    x: range(rng, 40, FIELD.width - 40),
    y: range(rng, -60, -30),
    baseX: 0,
    vy: DRONE.speed,
    t: 0,
    radius: DRONE.radius,
    hp: DRONE.hp,
    score: DRONE.score,
    rotation: 0,
    nearMissed: false,
  });
  const drone = state.drones[state.drones.length - 1];
  drone.baseX = drone.x;
}

export function spawnHulk(state) {
  state.hulk = {
    x: FIELD.width / 2,
    y: -90,
    vx: HULK.speed,
    radius: HULK.radius,
    hp: HULK.hp,
    maxHp: HULK.hp,
    score: HULK.score,
    burstTimer: HULK.burstEvery,
    rotation: 0,
    entering: true,
  };
  state.bossBanner = 3.0;
}

export function dropShard(state, x, y) {
  state.shards.push({
    x, y,
    vx: range(state.rng, -30, 30),
    vy: range(state.rng, 20, 70),
    radius: SHARD.radius,
    life: SHARD.life,
    phase: range(state.rng, 0, Math.PI * 2),
  });
}

export function dropPowerup(state, x, y, kind) {
  state.powerups.push({
    x, y,
    vy: POWERUP.fallSpeed,
    radius: POWERUP.radius,
    kind: kind || pick(state.rng, POWERUP_KINDS),
    life: POWERUP.life,
    phase: range(state.rng, 0, Math.PI * 2),
  });
}

export function spawnParticles(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = range(state.rng, 0, Math.PI * 2);
    const v = range(state.rng, speed * 0.25, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: range(state.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(state.rng, 2, 5),
      color,
    });
  }
}

export function addPopup(state, x, y, text, color) {
  state.popups.push({ x, y, text, color: color || PALETTE.gold, life: 1.1, maxLife: 1.1 });
}

function addScore(state, base, x, y, label) {
  const gained = base * state.multiplier;
  state.score += gained;
  if (label) addPopup(state, x, y, `${label} +${gained}`, PALETTE.gold);
  return gained;
}

function raiseCombo(state) {
  state.combo += 1;
  state.comboTimer = COMBO.windowSeconds;
  state.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(state.combo / 4));
}

function resetCombo(state) {
  state.combo = 0;
  state.multiplier = 1;
  state.comboTimer = 0;
}

/** Wave N fields this many rocks, trickled in so the field fills gradually. */
export function startWave(state) {
  const n = state.wave;
  const count = Math.min(WAVES.maxAsteroids, WAVES.baseAsteroids + (n - 1) * WAVES.asteroidsPerWave);
  state.spawnQueue = count;
  state.spawnTimer = 0;
  state.dronesQueued = n >= WAVES.dronesFromWave ? Math.min(4, 1 + (n - WAVES.dronesFromWave) * WAVES.dronesPerWave) : 0;
  state.waveBanner = 2.2;
  state.waveBannerText = `WAVE ${n}`;
  if (n % WAVES.hulkEvery === 0) spawnHulk(state);
}

export function waveIsClear(state) {
  return state.spawnQueue === 0 && state.dronesQueued === 0
    && state.asteroids.length === 0 && state.drones.length === 0 && state.hulk === null;
}

function nextWave(state, audio) {
  state.wave += 1;
  state.score += WAVES.waveClearBonus * state.multiplier;
  addPopup(state, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${WAVES.waveClearBonus * state.multiplier}`, PALETTE.cyan);
  audio.waveClear();
  startWave(state);
}

function fireBullet(state, audio) {
  const p = state.player;
  const spread = p.rapid > 0 ? 0 : 1;
  for (let i = 0; i < spread + 1; i += 1) {
    const offset = (i - spread / 2) * 10;
    state.bullets.push({
      x: p.x + offset,
      y: p.y - 18,
      vx: (i - spread / 2) * 60,
      vy: -PLAYER.bulletSpeed,
      radius: 4,
    });
  }
  audio.shoot();
}

function killPlayer(state, audio, reason) {
  const p = state.player;
  if (!p.alive) return;
  p.alive = false;
  state.deathReason = reason;
  state.shake = 18;
  state.flash = 0.5;
  spawnParticles(state, p.x, p.y, PALETTE.orange, 40, 260);
  spawnParticles(state, p.x, p.y, PALETTE.cyan, 24, 200);
  spawnParticles(state, p.x, p.y, PALETTE.white, 16, 320);
  audio.boom();
  resetCombo(state);
  state.lives -= 1;
  if (state.lives <= 0) {
    state.over = true;
    state.overTimer = 1.4;
    audio.gameOver();
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.score);
    }
  } else {
    state.player = newSkiff();
    state.player.invulnerable = PLAYER.invulnerableSeconds;
  }
}

function damageAsteroid(state, rock, audio) {
  rock.hp -= 1;
  spawnParticles(state, rock.x, rock.y, '#b9c6d8', 6, 140);
  if (rock.hp > 0) return;
  const spec = ASTEROID[rock.kind];
  state.rocksDestroyed += 1;
  addScore(state, rock.score, rock.x, rock.y, null);
  raiseCombo(state);
  spawnParticles(state, rock.x, rock.y, '#c9d6e8', 18, 220);
  audio.smallPop();
  for (let i = 0; i < 2; i += 1) dropShard(state, rock.x + range(state.rng, -14, 14), rock.y + range(state.rng, -14, 14));
  if (chance(state.rng, 0.12)) dropPowerup(state, rock.x, rock.y);
  if (spec.children > 0) {
    for (let i = 0; i < spec.children; i += 1) {
      const angle = range(state.rng, 0, Math.PI * 2);
      spawnAsteroid(state, spec.childKind, rock.x, rock.y,
        Math.cos(angle) * range(state.rng, 40, 120), Math.sin(angle) * range(state.rng, 20, 90) + 40);
    }
  }
}

function damageDrone(state, drone, audio) {
  drone.hp -= 1;
  if (drone.hp > 0) return;
  addScore(state, drone.score, drone.x, drone.y, null);
  raiseCombo(state);
  spawnParticles(state, drone.x, drone.y, PALETTE.magenta, 20, 240);
  audio.smallPop();
  for (let i = 0; i < 3; i += 1) dropShard(state, drone.x, drone.y);
  if (chance(state.rng, 0.25)) dropPowerup(state, drone.x, drone.y);
}

function damageHulk(state, audio) {
  const hulk = state.hulk;
  hulk.hp -= 1;
  spawnParticles(state, hulk.x + range(state.rng, -50, 50), hulk.y + range(state.rng, -40, 40), PALETTE.orange, 4, 160);
  if (hulk.hp > 0) return;
  addScore(state, hulk.score, hulk.x, hulk.y, 'HULK DOWN');
  raiseCombo(state);
  state.shake = 22;
  state.flash = 0.6;
  spawnParticles(state, hulk.x, hulk.y, PALETTE.orange, 60, 320);
  spawnParticles(state, hulk.x, hulk.y, PALETTE.gold, 40, 260);
  audio.boom();
  for (let i = 0; i < 8; i += 1) dropShard(state, hulk.x + range(state.rng, -60, 60), hulk.y + range(state.rng, -40, 40));
  dropPowerup(state, hulk.x, hulk.y, 'shield');
  state.hulk = null;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function nearMissCheck(state, target, audio) {
  const p = state.player;
  if (!p.alive || target.nearMissed) return;
  const gap = Math.sqrt(dist2(p.x, p.y, target.x, target.y)) - target.radius - PLAYER.radius;
  if (gap > 0 && gap < COMBO.nearMissRadius) {
    target.nearMissed = true;
    state.nearMisses += 1;
    addScore(state, COMBO.nearMissScore, p.x, p.y - 30, 'NEAR MISS');
    raiseCombo(state);
    audio.nearMiss();
  }
}

/** One fixed step of play. Returns EVENT_OVER once the game-over pause ends. */
export function stepWorld(state, input, audio, dt) {
  state.time += dt;
  const p = state.player;

  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
  if (state.waveBanner > 0) state.waveBanner -= dt;
  if (state.bossBanner > 0) state.bossBanner -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) resetCombo(state);
  }

  if (state.over) {
    state.overTimer -= dt;
    updateFx(state, dt);
    return state.overTimer <= 0 ? EVENT_OVER : EVENT_NONE;
  }

  // --- player ---
  if (p.alive) {
    const ax = input.steerAxis();
    const ay = input.thrustAxis();
    p.vx += ax * PLAYER.accel * dt;
    p.vy += ay * PLAYER.accel * dt;
    p.vx -= p.vx * PLAYER.drag * dt;
    p.vy -= p.vy * PLAYER.drag * dt;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - PLAYER.radius, Math.max(FIELD.hudHeight + PLAYER.radius, p.y + p.vy * dt));
    p.thrusting = ax !== 0 || ay !== 0;
    if (speed > 20) p.angle = Math.atan2(p.vy, p.vx);
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.shield > 0) p.shield -= dt;
    if (p.rapid > 0) p.rapid -= dt;
    if (p.magnet > 0) p.magnet -= dt;
    p.fireTimer -= dt;
    if (input.firing() && p.fireTimer <= 0) {
      fireBullet(state, audio);
      p.fireTimer = p.rapid > 0 ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
    }
  }

  // --- wave trickle ---
  if (state.spawnQueue > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const wave = state.wave;
      const roll = state.rng();
      if (wave >= 3 && roll < 0.25) spawnAsteroid(state, 'small');
      else if (wave >= 2 && roll < 0.55) spawnAsteroid(state, 'medium');
      else spawnAsteroid(state, 'large');
      state.spawnQueue -= 1;
      state.spawnTimer = Math.max(0.35, 1.15 - wave * 0.07);
    }
  }
  if (state.dronesQueued > 0 && state.time > 4) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnDrone(state);
      state.dronesQueued -= 1;
      state.spawnTimer = 2.2;
    }
  }

  // --- bullets ---
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < FIELD.hudHeight - 20 || b.x < -20 || b.x > FIELD.width + 20) state.bullets.splice(i, 1);
  }
  for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
    const b = state.enemyBullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y > FIELD.height + 20 || b.x < -20 || b.x > FIELD.width + 20 || b.y < FIELD.hudHeight - 20) state.enemyBullets.splice(i, 1);
  }

  // --- asteroids ---
  for (let i = state.asteroids.length - 1; i >= 0; i -= 1) {
    const rock = state.asteroids[i];
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rotation += rock.spin * dt;
    if (rock.x < -rock.radius) { rock.x = -rock.radius; rock.vx = Math.abs(rock.vx); }
    if (rock.x > FIELD.width + rock.radius) { rock.x = FIELD.width + rock.radius; rock.vx = -Math.abs(rock.vx); }
    if (rock.y > FIELD.height + rock.radius + 20) state.asteroids.splice(i, 1);
  }

  // --- drones: sine weave downward, then off the bottom ---
  for (let i = state.drones.length - 1; i >= 0; i -= 1) {
    const d = state.drones[i];
    d.t += dt;
    d.y += d.vy * dt;
    d.x = d.baseX + Math.sin(d.t * DRONE.sineFreq) * DRONE.sineAmp;
    d.x = Math.min(FIELD.width - d.radius, Math.max(d.radius, d.x));
    d.rotation += dt * 2;
    if (d.y > FIELD.height + 40) state.drones.splice(i, 1);
  }

  // --- Forge Hulk: sinks to its station, drifts side to side, fires bursts ---
  if (state.hulk) {
    const hulk = state.hulk;
    hulk.rotation += dt * 0.5;
    if (hulk.entering) {
      hulk.y += 60 * dt;
      if (hulk.y >= 130) { hulk.y = 130; hulk.entering = false; }
    } else {
      hulk.x += hulk.vx * dt;
      if (hulk.x < 90 || hulk.x > FIELD.width - 90) hulk.vx = -hulk.vx;
      hulk.burstTimer -= dt;
      if (hulk.burstTimer <= 0) {
        hulk.burstTimer = Math.max(1.4, HULK.burstEvery - state.wave * 0.05);
        for (let k = 0; k < HULK.burstCount; k += 1) {
          const angle = (k / HULK.burstCount) * Math.PI * 2 + state.rng() * 0.3;
          state.enemyBullets.push({
            x: hulk.x, y: hulk.y + 30,
            vx: Math.cos(angle) * HULK.bulletSpeed,
            vy: Math.sin(angle) * HULK.bulletSpeed + 60,
            radius: 6,
          });
        }
        audio.bossAlarm();
      }
    }
  }

  // --- shards: drift down, magnet pulls them in ---
  for (let i = state.shards.length - 1; i >= 0; i -= 1) {
    const s = state.shards[i];
    s.life -= dt;
    s.phase += dt * 4;
    if (p.alive && p.magnet > 0) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < SHARD.magnetRadius && d > 1) {
        const pull = 420 * (1 - d / SHARD.magnetRadius) + 120;
        s.vx += ((p.x - s.x) / d) * pull * dt;
        s.vy += ((p.y - s.y) / d) * pull * dt;
      }
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.life <= 0 || s.y > FIELD.height + 20) state.shards.splice(i, 1);
  }

  // --- power-ups ---
  for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
    const u = state.powerups[i];
    u.life -= dt;
    u.phase += dt * 3;
    u.y += u.vy * dt;
    if (u.life <= 0 || u.y > FIELD.height + 20) state.powerups.splice(i, 1);
  }

  // --- bullet hits ---
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    let spent = false;
    for (let j = state.asteroids.length - 1; j >= 0; j -= 1) {
      const rock = state.asteroids[j];
      if (dist2(b.x, b.y, rock.x, rock.y) < (rock.radius + b.radius) * (rock.radius + b.radius)) {
        damageAsteroid(state, rock, audio);
        if (rock.hp <= 0) state.asteroids.splice(j, 1);
        spent = true;
        break;
      }
    }
    if (!spent) {
      for (let j = state.drones.length - 1; j >= 0; j -= 1) {
        const d = state.drones[j];
        if (dist2(b.x, b.y, d.x, d.y) < (d.radius + b.radius) * (d.radius + b.radius)) {
          damageDrone(state, d, audio);
          if (d.hp <= 0) state.drones.splice(j, 1);
          spent = true;
          break;
        }
      }
    }
    if (!spent && state.hulk) {
      const hulk = state.hulk;
      if (dist2(b.x, b.y, hulk.x, hulk.y) < (hulk.radius + b.radius) * (hulk.radius + b.radius)) {
        damageHulk(state, audio);
        spent = true;
      }
    }
    if (spent) state.bullets.splice(i, 1);
  }

  // --- player collisions (skipped while invulnerable or dead) ---
  if (p.alive && p.invulnerable <= 0) {
    for (let i = state.asteroids.length - 1; i >= 0; i -= 1) {
      const rock = state.asteroids[i];
      if (dist2(p.x, p.y, rock.x, rock.y) < (rock.radius + PLAYER.radius - 4) * (rock.radius + PLAYER.radius - 4)) {
        if (p.shield > 0) {
          p.shield = 0;
          p.invulnerable = 1.5;
          damageAsteroid(state, rock, audio);
          if (rock.hp <= 0) state.asteroids.splice(i, 1);
          state.shake = 10;
          audio.shieldHit();
          addPopup(state, p.x, p.y - 34, 'SHIELD DOWN', PALETTE.cyan);
        } else {
          killPlayer(state, audio, DEATH_ROCK);
        }
        break;
      }
    }
    if (p.alive) {
      for (let i = state.drones.length - 1; i >= 0; i -= 1) {
        const d = state.drones[i];
        if (dist2(p.x, p.y, d.x, d.y) < (d.radius + PLAYER.radius - 4) * (d.radius + PLAYER.radius - 4)) {
          if (p.shield > 0) {
            p.shield = 0;
            p.invulnerable = 1.5;
            damageDrone(state, d, audio);
            if (d.hp <= 0) state.drones.splice(i, 1);
            audio.shieldHit();
            addPopup(state, p.x, p.y - 34, 'SHIELD DOWN', PALETTE.cyan);
          } else {
            killPlayer(state, audio, DEATH_DRONE);
          }
          break;
        }
      }
    }
    if (p.alive && state.hulk) {
      const hulk = state.hulk;
      if (dist2(p.x, p.y, hulk.x, hulk.y) < (hulk.radius + PLAYER.radius - 6) * (hulk.radius + PLAYER.radius - 6)) {
        if (p.shield > 0) {
          p.shield = 0;
          p.invulnerable = 1.5;
          audio.shieldHit();
        } else {
          killPlayer(state, audio, DEATH_HULK);
        }
      }
    }
    if (p.alive) {
      for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
        const b = state.enemyBullets[i];
        if (dist2(p.x, p.y, b.x, b.y) < (b.radius + PLAYER.radius - 4) * (b.radius + PLAYER.radius - 4)) {
          state.enemyBullets.splice(i, 1);
          if (p.shield > 0) {
            p.shield = 0;
            p.invulnerable = 1.5;
            audio.shieldHit();
            addPopup(state, p.x, p.y - 34, 'SHIELD DOWN', PALETTE.cyan);
          } else {
            killPlayer(state, audio, DEATH_BULLET);
          }
          break;
        }
      }
    }
  }

  // --- near misses reward flying close to live rocks and drones ---
  if (p.alive && p.invulnerable <= 0) {
    for (const rock of state.asteroids) nearMissCheck(state, rock, audio);
    for (const d of state.drones) nearMissCheck(state, d, audio);
  }

  // --- pickups ---
  if (p.alive) {
    for (let i = state.shards.length - 1; i >= 0; i -= 1) {
      const s = state.shards[i];
      if (dist2(p.x, p.y, s.x, s.y) < (PLAYER.radius + s.radius + 6) * (PLAYER.radius + s.radius + 6)) {
        state.shards.splice(i, 1);
        state.shardsCollected += 1;
        addScore(state, SHARD.score, s.x, s.y, null);
        spawnParticles(state, s.x, s.y, PALETTE.gold, 5, 120);
        audio.shard();
      }
    }
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      if (dist2(p.x, p.y, u.x, u.y) < (PLAYER.radius + u.radius + 8) * (PLAYER.radius + u.radius + 8)) {
        state.powerups.splice(i, 1);
        if (u.kind === 'shield') { p.shield = PLAYER.shieldSeconds; addPopup(state, p.x, p.y - 30, 'SHIELD UP', PALETTE.cyan); }
        if (u.kind === 'rapid') { p.rapid = PLAYER.rapidSeconds; addPopup(state, p.x, p.y - 30, 'RAPID FIRE', PALETTE.magenta); }
        if (u.kind === 'magnet') { p.magnet = PLAYER.magnetSeconds; addPopup(state, p.x, p.y - 30, 'SHARD MAGNET', PALETTE.green); }
        audio.powerup();
      }
    }
  }

  updateFx(state, dt);

  // --- wave clear: only once the field is empty and the player is alive ---
  if (!state.over && p.alive && waveIsClear(state)) nextWave(state, audio);

  return EVENT_NONE;
}

function updateFx(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const pop = state.popups[i];
    pop.life -= dt;
    pop.y -= 34 * dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }
}
