// STARFORGE DRIFT — boot, fixed-timestep loop and screen state machine.
// Owns the canvas, the input, the audio and the world; render.js owns pixels.
import { FIELD, STEP } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { EVENT_OVER, createWorld, startWave, stepWorld } from './world.js';
import { SCREEN_HELP, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, drawGame } from './render.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const query = new URLSearchParams(window.location.search);

let state = createWorld(makeRng((Math.random() * 0xffffffff) >>> 0));
let screen = SCREEN_TITLE;
let isNewBest = false;
let accumulator = 0;
let lastTime = performance.now();
let shotMode = false;

function startGame() {
  state = createWorld(makeRng((Math.random() * 0xffffffff) >>> 0));
  isNewBest = false;
  startWave(state);
  screen = SCREEN_PLAY;
}

function toTitle() {
  state = createWorld(makeRng((Math.random() * 0xffffffff) >>> 0));
  screen = SCREEN_TITLE;
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (screen === SCREEN_PLAY) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const event = stepWorld(state, input, audio, STEP);
      if (event === EVENT_OVER) {
        isNewBest = state.score > 0 && state.score >= state.best;
        screen = SCREEN_OVER;
        break;
      }
    }
  } else if (screen === SCREEN_TITLE) {
    state.time += elapsed;
  }

  // --- global keys, handled on every screen ---
  if (input.wasPressed('KeyM')) audio.toggleMute();
  if (input.wasPressed('KeyH')) {
    if (screen === SCREEN_HELP) screen = SCREEN_PAUSE;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_HELP;
    else if (screen === SCREEN_PLAY) screen = SCREEN_HELP;
  }
  if (input.wasPressed('Escape')) {
    if (screen === SCREEN_HELP) screen = SCREEN_PLAY;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
    else if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
  }
  if (input.wasPressed('KeyP')) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  }
  if (input.wasPressed('KeyR')) {
    if (screen !== SCREEN_TITLE) startGame();
  }

  if (screen === SCREEN_TITLE) {
    if (input.wasPressed('Enter') || input.mouse.clicked) {
      audio.unlock();
      startGame();
    }
  } else if (screen === SCREEN_OVER) {
    if (input.wasPressed('Enter') || input.wasPressed('KeyR') || input.mouse.clicked) {
      audio.unlock();
      startGame();
    }
  }

  drawGame(ctx, state, screen, audio.isMuted(), isNewBest);
  input.endFrame();
  if (!shotMode) requestAnimationFrame(frame);
}

// Deterministic screenshot scenes: ?shot=start|play|powerup|end.
// Paint exactly one frame and stop — the screenshot tool takes it from there.
if (query.has('shot')) {
  shotMode = true;
  const scene = buildShotScene(query);
  state = scene.state;
  screen = scene.screen;
  if (screen === SCREEN_OVER) isNewBest = state.score > 0 && state.score >= state.best;
  drawGame(ctx, state, screen, true, isNewBest);
  document.title = `STARFORGE DRIFT — shot ${query.get('shot')}`;
} else {
  requestAnimationFrame(frame);
}
