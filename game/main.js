// The shell: one canvas, a fixed clock, and one paint call per frame. Everything a player can do
// lives in orders.js; everything on screen lives in shots.js. Add ?shot=cover|title|plot|ledger to the
// URL and the same renderer draws one still frame of the canonical day instead.

import { FIELD, STEP } from './src/config.js';
import { createWorld, PHASE, stepWorld } from './src/world.js';
import { attachInput } from './src/input.js';
import { paint, SHOT_SCREENS, stageShot } from './src/shots.js';

const canvas = document.getElementById('pier');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function mount(world, screen) {
  ctx.imageSmoothingEnabled = true;
  if (screen) {
    paint(ctx, world, screen, 0.4);
    document.body.dataset.shot = shot;
    document.body.dataset.ready = '1';
    return;
  }

  const ui = {
    screen: () => world.screen,
    setScreen: (name) => {
      world.screen = name;
    },
    start: () => {
      world.screen = 'market';
    },
  };
  attachInput(world, ui);

  let last = performance.now();
  let carry = 0;
  const frame = (now) => {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (world.screen !== 'title') {
      carry += dt;
      while (carry >= STEP) {
        stepWorld(world, STEP);
        carry -= STEP;
      }
    }
    paint(ctx, world, world.screen, world.clock);
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}

if (shot && SHOT_SCREENS.has(shot)) {
  mount(stageShot(shot), SHOT_SCREENS.get(shot));
} else {
  const world = createWorld();
  mount(world, null);
  if (world.phase === PHASE.window) world.screen = 'title';
  window.__ferryRush = world;
}
