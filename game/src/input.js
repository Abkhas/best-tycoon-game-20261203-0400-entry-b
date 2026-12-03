// Keyboard and mouse, translated into orders. The pier is played with the number row and a dozen
// letters; there is no menu system, because a tycoon game should let you price a stall while the
// gangway is still down.

import { beginDock, PHASE } from './world.js';
import { apply } from './orders.js';
import { SCENE } from './config.js';

const DECISIONS = {
  f: { kind: 'hire', role: 'vendor', slot: 0, then: { kind: 'restock', slot: 0, units: 60 } },
  g: { kind: 'price', slot: 0, delta: 2 },
};

export function attachInput(world, ui) {
  const state = { slot: 0 };

  const run = (order) => {
    const result = apply(world, order);
    if (result.ok && order.then) apply(world, order.then);
    return result;
  };

  const onKey = (event) => {
    const key = event.key.toLowerCase();
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const screen = ui.screen();

    if (key === 'tab') {
      event.preventDefault();
      ui.setScreen(screen === 'plot' ? 'market' : screen === 'title' ? 'market' : 'plot');
      return;
    }
    if (key === 'escape') {
      ui.setScreen(screen === 'title' ? 'title' : 'market');
      return;
    }
    if (key === 'l' && world.books) {
      ui.setScreen('ledger');
      return;
    }

    if (screen === 'title') {
      if (key === ' ' || key === 'enter') ui.start();
      return;
    }
    if (screen === 'ledger') {
      if (key === ' ' || key === 'enter') {
        apply(world, { kind: 'nextDay' });
        ui.setScreen('market');
      }
      return;
    }

    const digit = Number(key);
    if (Number.isInteger(digit) && digit >= 1 && digit <= 8) {
      state.slot = digit - 1;
      world.selected = state.slot;
      ui.setScreen('market');
      return;
    }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (world.phase === PHASE.window) beginDock(world);
      else if (world.phase === PHASE.ledger) {
        apply(world, { kind: 'nextDay' });
        ui.setScreen('market');
      } else {
        apply(world, { kind: 'closeDay' });
      }
      return;
    }
    if (DECISIONS[key] && screen === 'market') {
      event.preventDefault();
      run(DECISIONS[key]);
      return;
    }

    const orders = {
      b: { kind: 'build', slot: state.slot },
      u: { kind: 'upgrade', slot: state.slot },
      r: { kind: 'restock', slot: state.slot, units: 40 },
      s: { kind: 'toggle', slot: state.slot },
      m: { kind: 'hire', role: 'vendor', slot: state.slot },
      n: { kind: 'hire', role: 'runner', slot: state.slot },
      k: { kind: 'hire', role: 'barker', slot: state.slot },
      '=': { kind: 'price', slot: state.slot, delta: 1 },
      '+': { kind: 'price', slot: state.slot, delta: 1 },
      '-': { kind: 'price', slot: state.slot, delta: -1 },
      _: { kind: 'price', slot: state.slot, delta: -1 },
    };
    if (orders[key]) {
      event.preventDefault();
      run(orders[key]);
    }
  };

  const onClick = (event) => {
    const screen = ui.screen();
    if (screen === 'title') {
      ui.start();
      return;
    }
    if (screen !== 'market') return;
    const rect = event.target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    if (y < SCENE.stallTop - 40 || y > SCENE.queueFeet + 20) return;
    const slot = Math.floor((x - SCENE.slotLeft) / SCENE.slotPitch);
    if (slot >= 0 && slot < 8) {
      state.slot = slot;
      world.selected = slot;
    }
  };

  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onClick);
  return () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointerdown', onClick);
  };
}

export { DECISIONS };
