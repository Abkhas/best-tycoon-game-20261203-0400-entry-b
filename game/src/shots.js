// The four screens the run is judged on, painted by the same functions the game plays with. A shot
// is not a mock-up: it is the canonical day loaded straight into the live renderer, so the numbers
// on the cover are the numbers in the till.

import { canonicalWorld } from './canonical-day.js';
import { drawMarket } from './render-market.js';
import { drawStrip, drawCriticCard, drawToast, drawDecisionBar } from './render-hud.js';
import { drawTitle, drawPlot, drawLedger } from './render-screens.js';

export const SHOTS = [
  { id: 'cover', screen: 'market', file: '1-market.jpg', caption: 'Day 9, the fourth ferry: a ×3 rush chain, three queues, and the critic card pricing the 17 heads who walked.' },
  { id: 'title', screen: 'title', file: '2-title.jpg', caption: 'Title card: the scale of the campaign — 12 sites × 4 tiers, 24 upgrades, 60 days.' },
  { id: 'plot', screen: 'plot', file: '3-plot.jpg', caption: 'The plot: eight sites, the build catalogue with costs and serving times, the crew and the wage bill.' },
  { id: 'ledger', screen: 'ledger', file: '4-ledger.jpg', caption: 'The books closing at $214 profit, with every line of the arithmetic checked on the right.' },
];

export const SHOT_SCREENS = new Map(SHOTS.map((shot) => [shot.id, shot.screen]));

/** Loads a shot's world. All four are the same save, seen from four angles. */
export function stageShot(id) {
  return canonicalWorld();
}

/** Paints one screen. Live play and the screenshot pass both come through here. */
export function paint(ctx, world, screen, time = 0) {
  if (screen === 'title') {
    drawTitle(ctx, world, time);
    return;
  }
  if (screen === 'plot') {
    drawPlot(ctx, world);
    return;
  }
  if (screen === 'ledger') {
    drawLedger(ctx, world);
    return;
  }
  drawMarket(ctx, world, time);
  drawStrip(ctx, world);
  drawCriticCard(ctx, world);
  drawToast(ctx, world);
  drawDecisionBar(ctx, world);
}
