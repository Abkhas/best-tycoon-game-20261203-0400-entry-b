// The top strip (day, till, rush chain, reputation, licence, the critic's sailing day), the critic
// card that floats over the sky, and the bottom bar where the next order is priced out: two ways to
// spend the rest of the day, each with what it does to the walk-aways, the critic and tomorrow's
// crowd. Nothing here is decoration — every number is read from the world.

import { CAMPAIGN, CROWD, HUD, RUSH, SCENE, STRIP } from './config.js';
import { PALETTE as P } from './palette.js';
import { daysToCritic } from './ferry.js';
import { criticScore } from './critic.js';
import { forecast, priceGapAt, projection, wheelhouse } from './world.js';
import { clamp, clock, measure, money, panel, roundRect, text, textFit } from './draw.js';

const STRIP_H = STRIP.height;

export function drawStrip(ctx, world) {
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, 0, 1280, STRIP_H);
  ctx.fillStyle = P.gold;
  ctx.fillRect(0, STRIP_H - 3, 1280, 3);

  // day
  text(ctx, 'DAY', 18, 17, { size: 10, weight: '700', fill: P.gold, letterSpacing: 2 });
  text(ctx, `${world.day}`, 18, 48, { size: 29, weight: '700', fill: P.cream, family: 'Arial Black' });
  const dayWidth = measure(ctx, `${world.day}`, 29, '700', 'Arial Black');
  text(ctx, `/ ${CAMPAIGN.days}`, 22 + dayWidth, 47, { size: 14, weight: '700', fill: 'rgba(255,249,234,0.6)' });

  divider(ctx, 128);

  // the till: money leaving a counter arcs here
  roundRect(ctx, 142, 8, 176, 42, 7);
  ctx.fillStyle = P.gold;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'CASH', 230, 21, { size: 9, weight: '700', fill: 'rgba(15,42,63,0.65)', align: 'center', letterSpacing: 2 });
  text(ctx, money(world.cash), 230, 44, { size: 24, weight: '700', fill: P.ink, align: 'center', family: 'Arial Black' });

  divider(ctx, 336);

  // the rush chain — the lever that multiplies every counter on the pier
  const speed = RUSH.speed[clamp(world.chain, 0, 3)];
  text(ctx, 'RUSH CHAIN', 352, 17, { size: 10, weight: '700', fill: P.gold, letterSpacing: 1.5 });
  text(ctx, `×${speed}`, 352, 47, { size: 27, weight: '700', fill: world.chain >= 2 ? P.gold : P.cream, family: 'Arial Black' });
  for (let i = 0; i < 3; i += 1) {
    roundRect(ctx, 402 + i * 17, 22, 13, 22, 3);
    ctx.fillStyle = i < world.chain ? P.gold : 'rgba(255,249,234,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,249,234,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  text(ctx, world.chain >= 3 ? 'TRIPLES ALL' : '3 CLEAN WAVES', 402, 52, { size: 8.5, weight: '700', fill: 'rgba(255,249,234,0.6)', letterSpacing: 0.5 });

  divider(ctx, 488);

  // reputation → tomorrow's crowd
  text(ctx, 'REPUTATION', 504, 17, { size: 10, weight: '700', fill: P.gold, letterSpacing: 1.5 });
  text(ctx, `${world.reputation}`, 504, 47, { size: 22, weight: '700', fill: P.cream, family: 'Arial Black' });
  const shift = Math.round((world.reputation - 50) / CROWD.reputationDivisor);
  text(ctx, `${shift >= 0 ? '+' : '−'}${Math.abs(shift)} A FERRY`, 540, 45, { size: 10, weight: '700', fill: shift >= 0 ? '#7BE0A4' : '#FF9C90' });
  bar(ctx, 504, 51, 118, 5, clamp(world.reputation / 100, 0, 1), P.green);

  divider(ctx, 640);

  // the licence: the campaign's first gate
  const goal = CAMPAIGN.licenceGoal;
  text(ctx, `LICENCE ${money(goal)} BY DAY ${CAMPAIGN.licenceDay}`, 656, 17, { size: 10, weight: '700', fill: P.gold, letterSpacing: 1 });
  text(ctx, `${money(world.cash)}`, 656, 41, { size: 18, weight: '700', fill: P.cream, family: 'Arial Black' });
  text(ctx, `of ${money(goal)}`, 656 + measure(ctx, money(world.cash), 18, '700', 'Arial Black') + 6, 40, { size: 11, weight: '700', fill: 'rgba(255,249,234,0.65)' });
  bar(ctx, 656, 48, 208, 6, clamp(world.cash / goal, 0, 1), P.gold);

  // the critic's sailing day
  const inDays = daysToCritic(world.day, world.wave);
  const criticHere = inDays === 0;
  roundRect(ctx, 884, 9, 176, 40, 6);
  ctx.fillStyle = criticHere ? P.gold : P.red;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'CRITIC FERRY', 972, 23, { size: 9, weight: '700', fill: criticHere ? 'rgba(15,42,63,0.75)' : '#FFE2DD', align: 'center', letterSpacing: 2 });
  text(ctx, criticHere ? 'TODAY — WAVE 2' : `IN ${inDays} DAYS · DAY ${world.day + inDays}`, 972, 42, { size: 15, weight: '700', fill: criticHere ? P.ink : '#FFF9EA', align: 'center', family: 'Arial Black' });

  // the day's clock: which ferry is next
  const phase = world.phase;
  const label = phase === 'rush' ? 'DISEMBARKING' : phase === 'clearing' ? 'GANGWAY UP' : 'NEXT FERRY';
  text(ctx, `${label} · FERRY ${Math.min(world.wave + 1, 4)}/4`, 1184, 20, { size: 9, weight: '700', fill: P.gold, align: 'right', letterSpacing: 1.5 });
  text(ctx, clock(world.timer), 1184, 45, { size: 20, weight: '700', fill: P.cream, align: 'right', family: 'Arial Black' });
  return HUD;
}

function divider(ctx, x) {
  ctx.fillStyle = 'rgba(255,249,234,0.16)';
  ctx.fillRect(x, 12, 1, 36);
}

function bar(ctx, x, y, w, h, pct, colour) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(255,249,234,0.18)';
  ctx.fill();
  if (pct > 0.01) {
    roundRect(ctx, x, y, Math.max(h, w * pct), h, h / 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
}

/**
 * The critic card: the scheduled dilemma, in the sky over the pier. It prints the score the pier is
 * heading for, the arithmetic behind it, and what that score does to reputation and tomorrow's
 * ferries — before the critic has even boarded.
 */
export function drawCriticCard(ctx, world) {
  const card = { x: 14, y: 70, w: 336, h: 152 };
  const inDays = daysToCritic(world.day, world.wave);
  const proj = projection(world);
  panel(ctx, card.x, card.y, card.w, card.h, { fill: P.cream, radius: 9, lineWidth: 3 });

  const right = card.x + card.w - 16;
  text(ctx, `CRITIC SAILS IN ${inDays} DAY${inDays === 1 ? '' : 'S'}`, card.x + 14, card.y + 21, { size: 12, weight: '700', fill: P.redDark, letterSpacing: 1.2 });
  text(ctx, 'IF SHE RODE THIS FERRY NOW:', card.x + 14, card.y + 38, { size: 10.5, weight: '700', fill: P.inkSoft, letterSpacing: 0.6 });

  // left column: the score she would give the ferry that just docked
  const score = proj.score;
  const tone = score >= 55 ? P.greenDark : score >= 45 ? P.amber : P.red;
  text(ctx, `${score}`, card.x + 16, card.y + 86, { size: 40, weight: '700', fill: tone, family: 'Arial Black' });
  text(ctx, '/ 100', card.x + 16 + measure(ctx, `${score}`, 40, '700', 'Arial Black') + 5, card.y + 86, { size: 13, weight: '700', fill: P.inkSoft });

  // right column: what that score does downstream — reputation, tomorrow's ferries, the ticket gap
  const move = Math.round((score - 50) / 2);
  const rep = clamp(world.reputation + clamp(move, -18, 22), 0, 100);
  const crowdShift = Math.round((rep - world.reputation) / CROWD.reputationDivisor);
  text(ctx, `REP ${world.reputation} → ${rep}`, right, card.y + 58, { size: 13, weight: '700', fill: P.ink, align: 'right' });
  text(ctx, `TOMORROW ${crowdShift >= 0 ? '+' : '−'}${Math.abs(crowdShift)} A FERRY`, right, card.y + 76, { size: 12.5, weight: '700', fill: crowdShift >= 0 ? P.greenDark : P.red, align: 'right' });
  text(ctx, `BOARD $${priceGapAt(world)} DEARER`, right, card.y + 93, { size: 10.5, weight: '700', fill: P.inkSoft, align: 'right' });

  // the arithmetic, printed along the bottom of the card so the score can be checked by hand
  const line = `34 + ${proj.servePoints} served − ${proj.walkLoss} walked${proj.priceLoss ? ` − ${proj.priceLoss} dear` : ''} = ${score}`;
  textFit(ctx, line, card.x + 14, card.y + 116, card.w - 28, { size: 11, weight: '700', fill: P.inkSoft, minSize: 8.5 });
  text(ctx, `SHE SCORES THE FERRY, NOT THE DAY`, card.x + 14, card.y + 134, { size: 8.5, weight: '700', fill: 'rgba(43,75,98,0.65)', letterSpacing: 0.5 });
}

/** A tot of the day's news, pinned above the ferry. */
export function drawToast(ctx, world) {
  if (!world.toast || world.toast.ttl <= 0) return;
  const { text: line, sub, tone } = world.toast;
  const w = 470;
  const x = 640 - w / 2 + 60;
  const y = 76;
  const colours = { gold: [P.gold, P.ink], red: [P.red, '#FFF9EA'], green: [P.green, '#FFF9EA'], ink: [P.ink, '#FFF9EA'] };
  const [fill, ink] = colours[tone] ?? colours.ink;
  roundRect(ctx, x, y, w, 54, 8);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  textFit(ctx, line, x + w / 2, y + 24, w - 24, { size: 19, weight: '700', fill: ink, align: 'center', family: 'Arial Black', minSize: 12 });
  if (sub) textFit(ctx, sub, x + w / 2, y + 44, w - 24, { size: 12.5, weight: '700', fill: ink, align: 'center', alpha: 0.85, minSize: 9 });
}

/**
 * The decision bar: two orders, both priced in cash and in the numbers they move. This is the
 * stack — a vendor changes throughput, which changes the walk-aways, which changes the critic's
 * score, which changes tomorrow's crowd — printed as one trade against the chain.
 */
export function drawDecisionBar(ctx, world) {
  const top = SCENE.barTop;
  const height = 800 - top;
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, top, 1280, height);
  ctx.fillStyle = P.gold;
  ctx.fillRect(0, top, 1280, 3);

  const ribbon = 'THE NEXT ORDER — PRESS  F  OR  G';
  const ribbonW = measure(ctx, ribbon, 10.5, '700') + ribbon.length * 1.2 + 30;
  roundRect(ctx, 640 - ribbonW / 2, top - 9, ribbonW, 18, 9);
  ctx.fillStyle = P.gold;
  ctx.fill();
  text(ctx, ribbon, 640, top + 4, { size: 10.5, weight: '700', fill: P.ink, align: 'center', letterSpacing: 1.2 });

  const hire = forecast(world, { extraVendors: 1 });
  const dear = forecast(world, { priceDelta: 2 });
  const walked = world.today.walked;
  const heads = Math.max(1, world.today.arrived);

  option(ctx, {
    x: 14,
    y: top + 8,
    key: 'F',
    title: 'HIRE A 2nd NOODLE VENDOR',
    price: '−$40 WAGES − $60 STOCK',
    tone: P.green,
    from: walked,
    to: hire.walked,
    score: hire.score,
    rep: hire.reputation,
    crowd: hire.crowdDelta,
    note: `serves ${((1.0 * 3) / 2).toFixed(1)}/s at ×${RUSH.speed[clamp(world.chain, 0, 3)]} chain`,
  });
  option(ctx, {
    x: 648,
    y: top + 8,
    key: 'G',
    title: 'PUT NOODLES UP TO $8',
    price: '+$80 ON TODAY’S BOWLS',
    tone: P.red,
    from: walked,
    to: dear.walked,
    score: dear.score,
    rep: dear.reputation,
    crowd: dear.crowdDelta,
    note: 'a dearer counter empties its queue sooner',
  });
  text(ctx, `TODAY ${heads} ASHORE · ${walked} WALKED`, 640, 800 - 6, { size: 10, weight: '700', fill: 'rgba(255,249,234,0.55)', align: 'center', letterSpacing: 1 });
}

function option(ctx, spec) {
  const w = 618;
  const h = 46;
  roundRect(ctx, spec.x, spec.y, w, h, 7);
  ctx.fillStyle = P.cream;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // key badge
  roundRect(ctx, spec.x + 8, spec.y + 10, 26, 26, 5);
  ctx.fillStyle = spec.tone;
  ctx.fill();
  text(ctx, spec.key, spec.x + 21, spec.y + 29, { size: 17, weight: '700', fill: '#FFF9EA', align: 'center', family: 'Arial Black' });

  text(ctx, spec.title, spec.x + 44, spec.y + 20, { size: 15, weight: '700', fill: P.ink, family: 'Arial Black' });
  text(ctx, spec.price, spec.x + 44 + measure(ctx, spec.title, 15, '700', 'Arial Black') + 10, spec.y + 20, { size: 12, weight: '700', fill: spec.tone === P.red ? P.redDark : P.greenDark });

  const parts = [
    [`walked ${spec.from}→${spec.to}`, P.inkSoft],
    [`critic ${spec.score}`, spec.score >= 55 ? P.greenDark : spec.score >= 45 ? P.amber : P.red],
    [`rep ${spec.rep}`, P.inkSoft],
    [`crowd ${spec.crowd >= 0 ? '+' : '−'}${Math.abs(spec.crowd)}/ferry`, spec.crowd >= 0 ? P.greenDark : P.red],
  ];
  let x = spec.x + 44;
  for (const [label, colour] of parts) {
    text(ctx, label, x, spec.y + 38, { size: 12.5, weight: '700', fill: colour });
    x += measure(ctx, label, 12.5, '700') + 12;
  }
  text(ctx, spec.note, spec.x + w - 10, spec.y + 38, { size: 10.5, weight: '400', fill: 'rgba(43,75,98,0.8)', align: 'right' });
}

export { criticScore, wheelhouse };
