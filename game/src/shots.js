// Deterministic screenshot scenes behind ?shot=start|play|powerup|end.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed, steered by a simple autopilot (dodge the nearest rock, chase the
// nearest shard, fire when a rock is roughly above the skiff), so the frame
// is what a short game really looks like and the same seed gives the same
// frame every run. The end scene's pilot looks only a moment ahead, so it
// gets caught once the rocks speed up — as a hurried player is.
import { FIELD, PLAYER, STEP } from './config.js';
import { makeRng } from './random.js';
import { createWorld, dropPowerup, dropShard, spawnAsteroid, startWave, stepWorld } from './world.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const POWERUP_SECONDS = 9;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const DIRECTIONS = [-1, 0, 1];

function makeInput(firing) {
  return {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, inside: false },
    isDown() { return false; },
    wasPressed() { return false; },
    steerAxis() { return this._steer || 0; },
    thrustAxis() { return 0; },
    firing() { return firing; },
    endFrame() {},
    _steer: 0,
  };
}

function makeSilentAudio() {
  const silent = () => {};
  return {
    unlock: silent, isMuted: () => true, toggleMute: () => true,
    shoot: silent, boom: silent, smallPop: silent, shard: silent, nearMiss: silent,
    powerup: silent, shieldHit: silent, waveClear: silent, bossAlarm: silent, gameOver: silent,
  };
}

/** Seconds until moving in `direction` runs the skiff into a rock or drone. */
function timeToHit(state, direction, horizon) {
  const p = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + direction * PLAYER.maxSpeed * t));
    for (const rock of state.asteroids) {
      const y = rock.y + rock.vy * t;
      const dx = rock.x + rock.vx * t - x;
      if (Math.abs(dx) < rock.radius + PLAYER.radius + 8 && y + rock.radius > p.y - PLAYER.radius && y - rock.radius < p.y + PLAYER.radius) return t;
    }
    for (const drone of state.drones) {
      const y = drone.y + drone.vy * t;
      if (Math.abs(drone.x - x) < drone.radius + PLAYER.radius + 8 && y + drone.radius > p.y - PLAYER.radius && y - drone.radius < p.y + PLAYER.radius) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the nearest shard; else the one hit last. */
function autopilot(state, horizon) {
  const p = state.player;
  let shard = null;
  for (const s of state.shards) {
    if (shard === null || s.y > shard.y) shard = s;
  }
  const target = shard === null ? FIELD.width / 2 : shard.x;
  const centre = p.x;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const dir of DIRECTIONS) {
    if (dir === wanted) continue;
    const time = timeToHit(state, dir, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = dir;
    }
  }
  return best;
}

function runScene(seed, seconds, horizon, setup, reckless) {
  const rng = makeRng(seed);
  const state = createWorld(rng);
  const input = makeInput(!reckless);
  const audio = makeSilentAudio();
  startWave(state);
  if (setup) setup(state);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    input._steer = reckless ? recklessSteer(state) : autopilot(state, horizon);
    stepWorld(state, input, audio, STEP);
    if (state.over) break;
  }
  return state;
}

/** The reckless pilot steers straight at the nearest rock — it always dies. */
function recklessSteer(state) {
  const p = state.player;
  let nearest = null;
  for (const rock of state.asteroids) {
    if (nearest === null || rock.y > nearest.y) nearest = rock;
  }
  if (nearest === null) return 0;
  return nearest.x > p.x + 10 ? 1 : nearest.x < p.x - 10 ? -1 : 0;
}

/**
 * Build the world a screenshot query wants. Returns { state, screen } where
 * screen is 'title' | 'play' | 'over'. Called by main.js before the first
 * painted frame when the URL carries ?shot=.
 */
export function buildShotScene(query) {
  const shot = query.get('shot') || 'start';
  const seed = Number(query.get('seed') || 7);
  if (shot === 'start') {
    const state = createWorld(makeRng(seed));
    return { state, screen: 'title' };
  }
  if (shot === 'powerup') {
    const state = runScene(seed, POWERUP_SECONDS, HORIZON_PLAY, (s) => {
      dropPowerup(s, FIELD.width / 2 + 60, 220, 'shield');
      spawnAsteroid(s, 'large', FIELD.width / 2, 100, 0, 70);
      spawnAsteroid(s, 'medium', FIELD.width / 2 + 200, 200);
      dropShard(s, FIELD.width / 2 - 40, 420);
      dropShard(s, FIELD.width / 2 + 30, 460);
      dropShard(s, FIELD.width / 2, 380);
    });
    // Put the shield on the skiff so the shot shows the power-up in effect.
    state.player.shield = 8;
    state.player.magnet = 6;
    return { state, screen: 'play' };
  }
  if (shot === 'end') {
    const state = runScene(seed, END_LIMIT_SECONDS, HORIZON_END, null, true);
    return { state, screen: state.over ? 'over' : 'play' };
  }
  // Default: play — a busy mid-game frame with score, combo and a live field.
  const state = runScene(seed, PLAY_SECONDS, HORIZON_PLAY);
  return { state, screen: 'play' };
}
