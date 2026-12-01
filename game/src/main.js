// VOID HARVEST — main: the loop and the state machine.
// Title -> playing (waves) -> waveclear -> playing ... -> game over -> R.
// P pauses. The loop is fixed-timestep so the game plays the same on any
// machine; rendering is decoupled from the tick.

import { VIEW } from './config.js';
import { installInput, pressed, endFrame } from './input.js';
import { ensureAudio } from './audio.js';
import { newWorld, updateWorld, startWave } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  // The canvas is the game's own 960x640, scaled by CSS to the window.
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;
}
fitCanvas();

installInput();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const world = newWorld(20261201);
window.__vh = world; // debug hook for playtests: read state, never written by the page
let paused = false;

if (shot) {
  applyShot(world, shot);
  // Freeze the staged moment: screenshots want a still frame, not a run.
  world.frozen = true;
}

let last = performance.now();
const STEP = 1 / 60;
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

  // Pause toggle.
  if (pressed('KeyP') && world.state === 'playing') paused = !paused;

  if (!paused && !world.frozen) {
    while (acc >= STEP) {
      acc -= STEP;
      tick(STEP);
    }
  } else {
    acc = 0;
  }

  render(ctx, world);
  endFrame();
}

function tick(dt) {
  // State transitions driven by single key presses.
  if (world.state === 'title') {
    if (pressed('Enter')) {
      ensureAudio();
      world.state = 'playing';
      startWave(world, 1);
    }
    return;
  }
  if (world.state === 'gameover') {
    if (pressed('KeyR')) {
      ensureAudio();
      const fresh = newWorld((Math.random() * 1e9) | 0);
      Object.assign(world, fresh);
      world.state = 'playing';
      startWave(world, 1);
    }
    return;
  }
  if (pressed('Enter')) ensureAudio();
  updateWorld(world, dt);
}

requestAnimationFrame(frame);
