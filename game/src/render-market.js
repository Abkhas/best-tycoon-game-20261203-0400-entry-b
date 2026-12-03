// The pier in daylight: sky, sun, a docked ferry with its gangway down, the deck, eight sites
// (three built stalls, five lease boards), and the crowd streaming in. Each stall type draws its
// own silhouette — a round pot, horizontal barrels, a thin hanging rack, a chimney grill — so the
// row reads as a market at a glance, not as boxes in different colours.

import { CROWD, HUD, SCENE } from './config.js';
import { PALETTE as P, STALL_PAINT } from './palette.js';
import { STALL_TYPES, typeById, tierOf } from './catalogue.js';
import { queueSpot, siteX, isBuilt, isBerth, BERTH_START } from './pier.js';
import { clamp, coin, gradient, money, panel, roundRect, text, textFit } from './draw.js';

const SLOT_W = SCENE.slotWidth;
const SLOT_TOP = SCENE.stallTop;
const SLOT_BOTTOM = SCENE.stallBottom;

export function drawMarket(ctx, world, time = 0) {
  drawSky(ctx, time);
  drawSea(ctx, world, time);
  drawHeadland(ctx);
  drawFerry(ctx, world, time);
  drawDeck(ctx, time);
  drawGangway(ctx, world);
  drawSites(ctx, world, time);
  drawQueueRails(ctx, world);
  drawCrowd(ctx, world, time);
  drawCoins(ctx, world);
  drawFloats(ctx, world);
}

// ---------------------------------------------------------------- sky

function drawSky(ctx, time) {
  gradient(ctx, 0, SCENE.skyTop, 1280, SCENE.seaTop - SCENE.skyTop, P.skyTop, P.skyLow);
  const sunX = 1092;
  const sunY = 128;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,246,196,0.95)');
  glow.addColorStop(0.35, 'rgba(255,236,160,0.42)');
  glow.addColorStop(1, 'rgba(255,236,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(time * 0.05);
  ctx.strokeStyle = 'rgba(255,244,180,0.42)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 46, Math.sin(a) * 46);
    ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fillStyle = P.sun;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
  ctx.fillStyle = P.sunCore;
  ctx.fill();

  cloud(ctx, 150, 96, 1.05, 0.9);
  cloud(ctx, 470, 78, 0.8, 0.75);
  cloud(ctx, 830, 118, 0.62, 0.6);
  cloud(ctx, 1210, 88, 0.5, 0.5);
  gulls(ctx, time);
}

function cloud(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = P.cloud;
  for (const [cx, cy, r] of [[0, 0, 30], [34, 6, 24], [-32, 8, 22], [12, -14, 22], [-10, -10, 18]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = P.cloudShade;
  ctx.beginPath();
  ctx.ellipse(0, 18, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function gulls(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(15,42,63,0.55)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  const flock = [[236, 150, 1], [268, 138, 0.8], [206, 128, 0.7], [962, 92, 0.9], [998, 104, 0.7], [1010, 196, 0.6]];
  flock.forEach(([x, y, s], i) => {
    const flap = Math.sin(time * 3 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y + flap * 0.4);
    ctx.quadraticCurveTo(x - 4 * s, y - 4 * s + flap, x, y);
    ctx.quadraticCurveTo(x + 4 * s, y - 4 * s + flap, x + 8 * s, y + flap * 0.4);
    ctx.stroke();
  });
  ctx.restore();
}

// ---------------------------------------------------------------- sea

function drawSea(ctx, world, time) {
  const top = SCENE.seaTop;
  const height = SCENE.deckTop - top;
  gradient(ctx, 0, top, 1280, height, P.seaLight, P.sea);
  ctx.save();
  const horizon = ctx.createLinearGradient(0, top, 0, top + 44);
  horizon.addColorStop(0, P.seaDeep);
  horizon.addColorStop(1, 'rgba(10,109,166,0)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, top, 1280, 44);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = P.foam;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = top + 30 + i * 20;
    const drift = Math.sin(time * 0.7 + i) * 14;
    ctx.beginPath();
    for (let x = -40; x < 1320; x += 40) {
      const wobble = Math.sin((x + drift) * 0.02 + i * 1.7) * 3;
      ctx.lineTo(x + drift, y + wobble);
    }
    ctx.stroke();
  }
  ctx.restore();
  // the ferry's wake, and its reflection
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = P.seaDeep;
  ctx.beginPath();
  ctx.ellipse(760, 388, 300, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, '', 0, 0);
}

function drawHeadland(ctx) {
  ctx.save();
  ctx.fillStyle = '#8FD0B4';
  ctx.beginPath();
  ctx.moveTo(0, SCENE.seaTop + 4);
  ctx.quadraticCurveTo(60, SCENE.seaTop - 46, 150, SCENE.seaTop - 22);
  ctx.quadraticCurveTo(196, SCENE.seaTop - 10, 232, SCENE.seaTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6FBB9C';
  ctx.beginPath();
  ctx.moveTo(0, SCENE.seaTop + 6);
  ctx.quadraticCurveTo(70, SCENE.seaTop - 30, 150, SCENE.seaTop - 10);
  ctx.quadraticCurveTo(110, SCENE.seaTop + 8, 0, SCENE.seaTop + 8);
  ctx.closePath();
  ctx.fill();
  // lighthouse
  ctx.fillStyle = '#FFF9EA';
  ctx.beginPath();
  ctx.moveTo(126, SCENE.seaTop - 12);
  ctx.lineTo(136, SCENE.seaTop - 12);
  ctx.lineTo(139, SCENE.seaTop - 52);
  ctx.lineTo(123, SCENE.seaTop - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.red;
  ctx.fillRect(123, SCENE.seaTop - 40, 17, 7);
  ctx.fillStyle = P.ink;
  ctx.fillRect(121, SCENE.seaTop - 58, 21, 7);
  ctx.fillStyle = P.gold;
  ctx.fillRect(124, SCENE.seaTop - 51, 15, 6);
  ctx.restore();
}

// ---------------------------------------------------------------- ferry

function drawFerry(ctx, world, time) {
  const bob = Math.sin(time * 0.9) * 2;
  ctx.save();
  ctx.translate(0, bob);
  const x = 606;
  const y = 246;
  const w = 470;
  const h = 132;
  // hull
  ctx.beginPath();
  ctx.moveTo(x, y + 46);
  ctx.lineTo(x + w, y + 46);
  ctx.lineTo(x + w - 46, y + h);
  ctx.lineTo(x + 44, y + h);
  ctx.closePath();
  ctx.fillStyle = '#F4F8FB';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = P.ink;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + 46);
  ctx.lineTo(x + w, y + 46);
  ctx.lineTo(x + w - 46, y + h);
  ctx.lineTo(x + 44, y + h);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = P.ink;
  ctx.fillRect(x, y + 78, w, 17);
  ctx.fillStyle = P.red;
  ctx.fillRect(x, y + 95, w, 10);
  ctx.restore();
  // superstructure
  roundRect(ctx, x + 86, y, w - 190, 52, 10);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    roundRect(ctx, x + 102 + i * 42, y + 12, 28, 22, 5);
    ctx.fillStyle = '#2E6E92';
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,42,63,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // funnel
  roundRect(ctx, x + w - 154, y - 34, 44, 40, 7);
  ctx.fillStyle = P.red;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = P.ink;
  ctx.fillRect(x + w - 154, y - 22, 44, 9);
  // name board
  panel(ctx, x + 118, y + 26, 172, 30, { fill: P.cream, radius: 6, lineWidth: 2, shadow: false });
  textFit(ctx, 'M.V. GANNET · PIER 4', x + 204, y + 46, 160, { size: 15, weight: '700', align: 'center', fill: P.ink, minSize: 9 });
  // rails
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 24);
  ctx.lineTo(x + w - 22, y + 24);
  ctx.stroke();
  for (let i = 0; i < 14; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 20 + i * 31, y + 24);
    ctx.lineTo(x + 20 + i * 31, y + 40);
    ctx.stroke();
  }
  // life rings
  for (const rx of [x + 70, x + w - 84]) {
    ctx.beginPath();
    ctx.arc(rx, y + 100, 9, 0, Math.PI * 2);
    ctx.fillStyle = P.cream;
    ctx.fill();
    ctx.strokeStyle = P.red;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // flag
  ctx.beginPath();
  ctx.moveTo(x + 34, y - 6);
  ctx.lineTo(x + 34, y - 44);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 34, y - 44);
  ctx.lineTo(x + 34 + 28 + Math.sin(time * 3) * 3, y - 36);
  ctx.lineTo(x + 34, y - 26);
  ctx.closePath();
  ctx.fillStyle = P.gold;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- deck

function drawDeck(ctx, time) {
  const top = SCENE.deckTop;
  // the promenade carries on under the stalls and the queue, all the way to the decision bar:
  // nothing below the sea is ever left unpainted, so the pier never shows a transparent hole.
  const height = SCENE.barTop - top;
  gradient(ctx, 0, top, 1280, height, P.deck, P.deckEdge);
  ctx.save();
  ctx.strokeStyle = P.deckLine;
  ctx.lineWidth = 2;
  for (let y = top + 14; y < SCENE.barTop; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y);
    ctx.stroke();
  }
  ctx.restore();
  // the band under the awnings sits in its own shade, so the market has a floor and a back row
  ctx.fillStyle = 'rgba(15,42,63,0.07)';
  ctx.fillRect(0, SCENE.stallTop + 6, 1280, SCENE.stallBottom - SCENE.stallTop - 6);
  ctx.fillStyle = 'rgba(15,42,63,0.10)';
  ctx.fillRect(0, SCENE.stallBottom, 1280, SCENE.barTop - SCENE.stallBottom);
  // the pier's lip: rope, mooring posts, crates. The posts sit in the gaps between the
  // four berth boards on the upper deck, so the rope runs between them, not through them.
  ctx.fillStyle = P.deckDeep;
  ctx.fillRect(0, top - 6, 1280, 8);
  for (const bx of [56, 380, 590, 800, 1180]) {
    ctx.fillStyle = P.cream;
    roundRect(ctx, bx, top - 4, 16, 34, 6);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(bx + 8, top - 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = P.ink;
    ctx.fill();
  }
  ctx.strokeStyle = '#B98455';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, top + 30);
  ctx.quadraticCurveTo(220, top + 54, 380, top + 28);
  ctx.quadraticCurveTo(485, top + 8, 590, top + 28);
  ctx.quadraticCurveTo(695, top + 54, 800, top + 28);
  ctx.stroke();
  // crates by the ramp
  crate(ctx, 1010, top + 44);
  crate(ctx, 1044, top + 52, 0.8);
  // a service barrow
  ctx.fillStyle = P.red;
  roundRect(ctx, 250, top + 62, 62, 24, 5);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(266, top + 90, 7, 0, Math.PI * 2);
  ctx.fillStyle = P.inkSoft;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(300, top + 90, 7, 0, Math.PI * 2);
  ctx.fill();
  // gull on the rail
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(660, top + 6, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(672, top + 1, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.moveTo(677, top + 1);
  ctx.lineTo(686, top + 3);
  ctx.lineTo(677, top + 5);
  ctx.closePath();
  ctx.fill();
  // pier sign, carrying the game's name onto the deck itself. It hangs above the stall boards, so
  // the first site's sign never cuts it in half.
  panel(ctx, 26, top + 4, 136, 46, { fill: P.cream, radius: 6, lineWidth: 3, shadow: true });
  text(ctx, 'FERRY RUSH', 94, top + 18, { size: 9, weight: '700', fill: P.redDark, align: 'center', letterSpacing: 2.5 });
  text(ctx, 'PIER 4', 94, top + 37, { size: 19, weight: '700', fill: P.ink, align: 'center', family: 'Arial Black' });
  text(ctx, 'MARKET DECK', 94, top + 47, { size: 9, weight: '700', fill: P.inkSoft, align: 'center', letterSpacing: 1.4 });
}

function crate(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#D9A560';
  roundRect(ctx, 0, 0, 34, 26, 4);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(34, 8);
  ctx.moveTo(0, 18);
  ctx.lineTo(34, 18);
  ctx.stroke();
  ctx.restore();
}

function drawGangway(ctx, world) {
  const from = { x: 1074, y: 318 };
  const to = { x: 1244, y: 468 };
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(from.x, from.y);
  ctx.rotate(angle);
  ctx.fillStyle = '#EFD7A8';
  ctx.fillRect(0, -18, length, 36);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, -18, length, 36);
  ctx.strokeStyle = 'rgba(15,42,63,0.3)';
  ctx.lineWidth = 2;
  for (let i = 6; i < length; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, -18);
    ctx.lineTo(i, 18);
    ctx.stroke();
  }
  // rails
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.5;
  for (const side of [-18, 18]) {
    ctx.beginPath();
    ctx.moveTo(0, side);
    ctx.lineTo(length, side);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- sites

function drawSites(ctx, world, time) {
  for (const site of world.sites) {
    if (isBerth(site)) {
      drawBerth(ctx, world, site);
      continue;
    }
    if (isBuilt(site)) drawStall(ctx, world, site, time);
    else drawLease(ctx, world, site);
  }
}

/** A mooring berth on the upper deck: one of the four plots that take the pier from eight
 *  to twelve. A berth board is a lease board in miniature — its number, the type it would
 *  hold, and the price to build it — so the cover counts twelve plots at a glance. */
function drawBerth(ctx, world, site) {
  const b = site.index - BERTH_START;
  const x = 200 + b * 210;
  const y = SCENE.deckTop + 6;
  const w = 150;
  const h = 50;
  const type = isBuilt(site) ? typeById(site.typeId) : STALL_TYPES[site.index % STALL_TYPES.length];
  ctx.save();
  panel(ctx, x, y, w, h, { fill: P.cream, radius: 6, lineWidth: 3, shadow: true });
  roundRect(ctx, x + 3, y + 3, w - 6, 16, 4);
  ctx.fillStyle = P.ink;
  ctx.fill();
  text(ctx, `BERTH ${site.index + 1} · ${isBuilt(site) ? 'BUILT' : 'FOR LEASE'}`, x + w / 2, y + 15, { size: 10, weight: '700', fill: P.gold, align: 'center', letterSpacing: 1 });
  textFit(ctx, type.name, x + 10, y + 38, w - 58, { size: 14, weight: '700', fill: P.ink, family: 'Arial Black', minSize: 10 });
  roundRect(ctx, x + w - 44, y + 26, 36, 18, 4);
  ctx.fillStyle = P.gold;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, money(type.cost), x + w - 26, y + 39, { size: 11, weight: '700', fill: P.ink, align: 'center' });
  ctx.restore();
}

function drawStall(ctx, world, site, time) {
  const x = siteX(site.index);
  const type = typeById(site.typeId);
  const paint = STALL_PAINT[site.typeId];
  const tier = tierOf(site.tier);
  const closed = !site.open;
  ctx.save();
  if (closed) ctx.globalAlpha = 0.55;

  // under-stall shadow
  ctx.fillStyle = 'rgba(15,42,63,0.16)';
  ctx.beginPath();
  ctx.ellipse(x + SLOT_W / 2, SLOT_BOTTOM + 6, SLOT_W * 0.46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // back wall of the stall
  ctx.fillStyle = '#FFF7E6';
  roundRect(ctx, x + 6, SLOT_TOP + 16, SLOT_W - 12, SLOT_BOTTOM - SLOT_TOP, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // the silhouette, drawn behind the counter
  drawSilhouette(ctx, site, x, time, paint, type);

  // counter
  const counterY = SLOT_BOTTOM - 56;
  roundRect(ctx, x + 4, counterY, SLOT_W - 8, 56, 5);
  ctx.fillStyle = paint.front;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, x + 4, counterY, SLOT_W - 8, 56, 5);
  ctx.clip();
  ctx.fillStyle = 'rgba(15,42,63,0.12)';
  ctx.fillRect(x + 4, counterY + 40, SLOT_W - 8, 16);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = 'rgba(15,42,63,0.14)';
    ctx.fillRect(x + 12 + i * 46, counterY + 8, 30, 22);
  }
  ctx.restore();
  // till
  roundRect(ctx, x + SLOT_W - 44, counterY - 14, 34, 16, 3);
  ctx.fillStyle = P.cream;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // awning
  drawAwning(ctx, x, paint, type);

  // sign board over the awning: name and price on the first line, tier and stock on the second.
  // Both lines sit above the awning, clear of the queue that crowds the counter below.
  const signY = SLOT_TOP - 44;
  panel(ctx, x + 8, signY, SLOT_W - 16, 40, { fill: P.cream, radius: 5, lineWidth: 3, shadow: true });
  textFit(ctx, type.name, x + 14, signY + 18, SLOT_W - 66, { size: 17, weight: '700', fill: P.ink, family: 'Arial Black' });
  roundRect(ctx, x + SLOT_W - 46, signY + 4, 36, 19, 4);
  ctx.fillStyle = P.gold;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, money(site.price), x + SLOT_W - 28, signY + 18, { size: 13, weight: '700', fill: P.ink, align: 'center' });
  text(ctx, `${tier.name} · ${site.stock}`, x + 14, signY + 33, { size: 9, weight: '700', fill: P.inkSoft });
  const tally = site.walkedToday > 0 ? `${site.walkedToday} WALKED` : `${site.servedToday} SERVED`;
  text(ctx, tally, x + SLOT_W - 14, signY + 33, { size: 9, weight: '700', fill: site.walkedToday > 0 ? P.red : P.greenDark, align: 'right' });
  if (site.stock <= 0) {
    panel(ctx, x + 12, counterY + 6, SLOT_W - 24, 22, { fill: P.red, radius: 4, lineWidth: 2, shadow: false });
    text(ctx, 'SOLD OUT', x + SLOT_W / 2, counterY + 22, { size: 13, weight: '700', fill: '#FFF9EA', align: 'center' });
  }
  if (closed) {
    panel(ctx, x + 12, counterY + 6, SLOT_W - 24, 22, { fill: P.ink, radius: 4, lineWidth: 2, shadow: false });
    text(ctx, 'SHUT', x + SLOT_W / 2, counterY + 22, { size: 13, weight: '700', fill: '#FFF9EA', align: 'center' });
  }

  ctx.restore();
}

function drawAwning(ctx, x, paint, type) {
  const y = SLOT_TOP + 8;
  const w = SLOT_W - 4;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 2, y);
  ctx.lineTo(x + 2 + (w - 8) * 0.12, y - 6);
  ctx.lineTo(x + 2 + (w - 8) * 0.88, y - 6);
  ctx.lineTo(x + 2 + w - 8, y);
  ctx.closePath();
  ctx.fillStyle = paint.main;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  // striped canopy
  const stripes = type.silhouette === 'umbrella' ? 6 : 8;
  const span = (w - 8) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    if (i % 2 === 1) continue;
    ctx.fillStyle = paint.alt;
    ctx.beginPath();
    ctx.moveTo(x + 2 + i * span, y);
    ctx.lineTo(x + 2 + i * span + span * 0.55, y - 5);
    ctx.lineTo(x + 2 + (i + 1) * span + span * 0.55, y - 5);
    ctx.lineTo(x + 2 + (i + 1) * span, y);
    ctx.closePath();
    ctx.fill();
  }
  // scalloped valance
  ctx.fillStyle = paint.main;
  const scallops = 10;
  const width = (w - 8) / scallops;
  ctx.beginPath();
  ctx.moveTo(x + 2, y);
  for (let i = 0; i < scallops; i += 1) {
    ctx.quadraticCurveTo(x + 2 + i * width + width / 2, y + 12, x + 2 + (i + 1) * width, y);
  }
  ctx.lineTo(x + 2 + w - 8, y - 8);
  ctx.lineTo(x + 2, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 2, y);
  for (let i = 0; i < scallops; i += 1) {
    ctx.quadraticCurveTo(x + 2 + i * width + width / 2, y + 12, x + 2 + (i + 1) * width, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** One silhouette per stall type, drawn between the awning and the counter. */
function drawSilhouette(ctx, site, x, time, paint, type) {
  const midX = x + SLOT_W / 2;
  const baseY = SLOT_BOTTOM - 56;
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = P.ink;
  const steam = (sx, sy, scale) => {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * scale;
    for (let i = 0; i < 3; i += 1) {
      const t = (time * 0.6 + i * 0.33) % 1;
      ctx.beginPath();
      ctx.arc(sx + Math.sin(t * 6 + i) * 4, sy - t * 34, 5 + t * 8, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  };

  switch (type.silhouette) {
    case 'pot': {
      // a wide cauldron on a burner, a tall vent pipe, bowls stacked beside it
      ctx.fillStyle = '#3C4A55';
      roundRect(ctx, midX - 34, baseY - 10, 68, 10, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(midX - 30, baseY - 12);
      ctx.quadraticCurveTo(midX - 26, baseY - 46, midX, baseY - 48);
      ctx.quadraticCurveTo(midX + 26, baseY - 46, midX + 30, baseY - 12);
      ctx.closePath();
      ctx.fillStyle = '#D8DEE4';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(midX, baseY - 48, 30, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#B9C3CC';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = paint.accent;
      ctx.beginPath();
      ctx.ellipse(midX, baseY - 48, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9AA6B2';
      ctx.fillRect(midX + 24, baseY - 74, 8, 28);
      ctx.strokeRect(midX + 24, baseY - 74, 8, 28);
      steam(midX, baseY - 56, 1);
      // bowls
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 16, baseY - 6 - i * 9);
        ctx.lineTo(x + 44, baseY - 6 - i * 9);
        ctx.lineTo(x + 38, baseY - 16 - i * 9);
        ctx.lineTo(x + 22, baseY - 16 - i * 9);
        ctx.closePath();
        ctx.fillStyle = i === 2 ? paint.accent : '#FFF9EA';
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'barrel': {
      // two horizontal casks with taps, cups stacked in front
      for (let i = 0; i < 2; i += 1) {
        const by = baseY - 24 - i * 29;
        ctx.beginPath();
        ctx.ellipse(midX - 6, by, 32, 15, 0, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#B9762F' : '#A6631F';
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#7A4A16';
        ctx.lineWidth = 2;
        for (const off of [-16, 0, 16]) {
          ctx.beginPath();
          ctx.ellipse(midX - 6, by, Math.abs(off) + 4, 15, 0, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 3;
        ctx.fillStyle = paint.accent;
        roundRect(ctx, midX + 22, by - 3, 16, 7, 2);
        ctx.fill();
        ctx.stroke();
      }
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 18, baseY - 4 - i * 10);
        ctx.lineTo(x + 34, baseY - 4 - i * 10);
        ctx.lineTo(x + 31, baseY - 13 - i * 10);
        ctx.lineTo(x + 21, baseY - 13 - i * 10);
        ctx.closePath();
        ctx.fillStyle = '#FFF9EA';
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'rack': {
      // a thin revolving rack with three rows of hanging trinkets
      ctx.fillStyle = '#8A6A45';
      ctx.fillRect(midX - 2, baseY - 78, 5, 78);
      ctx.strokeRect(midX - 2, baseY - 78, 5, 78);
      for (let row = 0; row < 3; row += 1) {
        const ry = baseY - 66 + row * 24;
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(midX - 30, ry);
        ctx.lineTo(midX + 30, ry);
        ctx.stroke();
        for (let i = 0; i < 4; i += 1) {
          const cx = midX - 24 + i * 16;
          ctx.fillStyle = [paint.accent, P.gold, '#7FD8F0', '#FFF9EA'][(i + row) % 4];
          roundRect(ctx, cx - 6, ry + 3, 12, 15, 2);
          ctx.fill();
          ctx.strokeStyle = P.ink;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(midX, baseY - 80, 5, 0, Math.PI * 2);
      ctx.fillStyle = paint.main;
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
    case 'grill': {
      // a long grill pan with a chimney hood above the awning line
      ctx.fillStyle = '#4A4A52';
      roundRect(ctx, midX - 40, baseY - 22, 80, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2F2F36';
      ctx.fillRect(midX - 36, baseY - 18, 72, 12);
      ctx.fillStyle = '#FF7A2F';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.ellipse(midX - 26 + i * 18, baseY - 12, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(midX - 40, baseY - 22);
      ctx.lineTo(midX - 28, baseY - 92);
      ctx.lineTo(midX + 28, baseY - 92);
      ctx.lineTo(midX + 40, baseY - 22);
      ctx.closePath();
      ctx.fillStyle = '#9AA6B2';
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(midX - 22 + i * 6, baseY - 26);
        ctx.lineTo(midX - 22 + i * 6, baseY - 84);
        ctx.strokeStyle = 'rgba(15,42,63,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // hanging fish
      for (let i = 0; i < 2; i += 1) {
        const fx = midX - 12 + i * 24;
        ctx.beginPath();
        ctx.ellipse(fx, baseY - 40, 9, 4, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#C6D6DF';
        ctx.fill();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }
    case 'booth': {
      // a narrow ticket booth with an arched window, taller than the awning
      roundRect(ctx, midX - 22, baseY - 96, 44, 96, 4);
      ctx.fillStyle = paint.front;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(midX - 16, baseY - 34);
      ctx.lineTo(midX - 16, baseY - 66);
      ctx.quadraticCurveTo(midX, baseY - 82, midX + 16, baseY - 66);
      ctx.lineTo(midX + 16, baseY - 34);
      ctx.closePath();
      ctx.fillStyle = '#2E6E92';
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = P.gold;
      ctx.fillRect(midX - 16, baseY - 16, 32, 8);
      ctx.strokeRect(midX - 16, baseY - 16, 32, 8);
      break;
    }
    case 'umbrella': {
      // a broad canopy over a low chest freezer
      ctx.beginPath();
      ctx.moveTo(midX - 46, baseY - 22);
      ctx.quadraticCurveTo(midX, baseY - 74, midX + 46, baseY - 22);
      ctx.closePath();
      ctx.fillStyle = paint.main;
      ctx.fill();
      ctx.stroke();
      for (let i = 1; i < 5; i += 1) {
        const t = i / 5;
        ctx.beginPath();
        ctx.moveTo(midX - 46 + 92 * t, baseY - 22 - Math.sin(Math.PI * t) * 30);
        ctx.lineTo(midX, baseY - 24);
        ctx.strokeStyle = 'rgba(255,249,234,0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#FFF9EA';
      roundRect(ctx, midX - 34, baseY - 20, 68, 20, 3);
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(midX - 24 + i * 20, baseY - 22);
        ctx.lineTo(midX - 20 + i * 20, baseY - 42);
        ctx.lineTo(midX - 16 + i * 20, baseY - 22);
        ctx.closePath();
        ctx.fillStyle = paint.accent;
        ctx.fill();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }
    case 'aframe': {
      // an A-board easel of postcards, legs on the deck in front of the counter
      ctx.beginPath();
      ctx.moveTo(midX - 4, baseY - 78);
      ctx.lineTo(midX - 34, baseY + 2);
      ctx.lineTo(midX - 8, baseY + 2);
      ctx.closePath();
      ctx.fillStyle = '#D9C39B';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(midX + 4, baseY - 78);
      ctx.lineTo(midX + 34, baseY + 2);
      ctx.lineTo(midX + 8, baseY + 2);
      ctx.closePath();
      ctx.fillStyle = '#C8AF83';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF9EA';
      roundRect(ctx, midX - 26, baseY - 72, 52, 44, 3);
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = [paint.accent, P.gold, '#7FD8F0'][i];
        ctx.fillRect(midX - 20, baseY - 66 + i * 12, 40, 8);
      }
      break;
    }
    case 'keg':
    default: {
      // three stacked casks
      const stack = [[0, -16], [-17, -44], [17, -44]];
      stack.forEach(([ox, oy], i) => {
        ctx.beginPath();
        ctx.ellipse(midX + ox, baseY + oy, 20, 16, 0, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#C98B2E' : '#B9762F';
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(122,74,22,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(midX + ox, baseY + oy, 12, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = paint.accent;
      roundRect(ctx, midX - 8, baseY - 82, 16, 8, 2);
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawLease(ctx, world, site) {
  const x = siteX(site.index);
  const type = STALL_TYPES[site.index % STALL_TYPES.length];
  ctx.save();
  // the empty slot, stencilled on the deck
  ctx.fillStyle = 'rgba(15,42,63,0.07)';
  roundRect(ctx, x + 6, SLOT_TOP + 16, SLOT_W - 12, SLOT_BOTTOM - SLOT_TOP, 6);
  ctx.fill();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = 'rgba(15,42,63,0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 6, SLOT_TOP + 16, SLOT_W - 12, SLOT_BOTTOM - SLOT_TOP);
  ctx.setLineDash([]);
  // A-board in the middle of the slot
  ctx.translate(x + SLOT_W / 2, SLOT_TOP + 66);
  ctx.fillStyle = P.paper;
  roundRect(ctx, -46, -34, 92, 74, 5);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = P.ink;
  ctx.fillRect(-46, -34, 92, 20);
  text(ctx, 'FOR LEASE', 0, -20, { size: 14, weight: '700', fill: P.gold, align: 'center', family: 'Arial Black' });
  text(ctx, 'BUILD', 0, 2, { size: 10, weight: '700', fill: P.inkSoft, align: 'center', letterSpacing: 1.5 });
  text(ctx, type.name, 0, 20, { size: 15, weight: '700', fill: P.ink, align: 'center', family: 'Arial Black' });
  roundRect(ctx, -32, 24, 64, 18, 4);
  ctx.fillStyle = P.gold;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, money(type.cost), 0, 37, { size: 13, weight: '700', fill: P.ink, align: 'center' });
  ctx.restore();
}

// ---------------------------------------------------------------- people

function drawCrowd(ctx, world, time) {
  const people = [...world.visitors.values()].sort((a, b) => a.y - b.y);
  for (const person of people) drawPerson(ctx, person, time);
}

export function drawPerson(ctx, person, time) {
  const walk = Math.hypot(person.targetX - person.x, person.targetY - person.y) > 2 || (person.path && person.path.length > 0);
  const depth = clamp(0.82 + (person.y - 600) / 420, 0.82, 1.12);
  const scale = person.scale * depth;
  const bob = walk ? Math.abs(Math.sin(person.bob + time * 6)) * 2 : 0;
  const x = person.x;
  const y = person.y - bob;
  const height = 46 * scale;
  const width = 20 * scale;

  ctx.save();
  // shadow
  ctx.fillStyle = 'rgba(15,42,63,0.16)';
  ctx.beginPath();
  ctx.ellipse(x, person.y + 3, width * 0.85, 4.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs
  ctx.strokeStyle = '#28455C';
  ctx.lineWidth = Math.max(2, 3.4 * scale);
  ctx.lineCap = 'round';
  const swing = walk ? Math.sin(person.bob + time * 9) * 4 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 3 * scale, y - height * 0.42);
  ctx.lineTo(x - 3 * scale + swing, y - 1);
  ctx.moveTo(x + 3 * scale, y - height * 0.42);
  ctx.lineTo(x + 3 * scale - swing, y - 1);
  ctx.stroke();

  // body
  const bodyH = height * 0.38;
  const bodyY = y - height * 0.78;
  ctx.fillStyle = person.shirt;
  roundRect(ctx, x - width / 2, bodyY, width, bodyH, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // arms
  ctx.strokeStyle = person.skin;
  ctx.lineWidth = Math.max(2, 3 * scale);
  ctx.beginPath();
  ctx.moveTo(x - width / 2 + 1, bodyY + 5);
  ctx.lineTo(x - width / 2 - 3 * scale, bodyY + bodyH - 4);
  ctx.moveTo(x + width / 2 - 1, bodyY + 5);
  ctx.lineTo(x + width / 2 + 3 * scale, bodyY + bodyH - 4);
  ctx.stroke();

  // head
  const headR = 7 * scale;
  const headY = bodyY - headR - 1;
  ctx.beginPath();
  ctx.arc(x, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = person.skin;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,42,63,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // hair or hat
  if (person.hat) {
    ctx.fillStyle = person.shirt;
    ctx.beginPath();
    ctx.ellipse(x, headY - headR * 0.5, headR * 1.5, headR * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,42,63,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.fillStyle = person.hair;
    ctx.beginPath();
    ctx.arc(x, headY - headR * 0.28, headR * 0.92, Math.PI, 0);
    ctx.fill();
  }
  // the bag, once served
  if (person.carried) {
    ctx.fillStyle = '#FFF9EA';
    roundRect(ctx, x + width * 0.5 + 1, bodyY + bodyH - 12, 9, 11, 2);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // angry puff for a head that walked
  if (person.state === 'walked') {
    ctx.fillStyle = P.red;
    ctx.beginPath();
    ctx.arc(x + width * 0.45, headY - headR * 1.6, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(226,59,46,0.35)';
    ctx.beginPath();
    ctx.arc(x + width * 0.45, headY - headR * 1.6, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawQueueRails(ctx, world) {
  for (const site of world.sites) {
    if (!isBuilt(site) || site.queue.length === 0) continue;
    const x = siteX(site.index);
    ctx.save();
    ctx.strokeStyle = 'rgba(15,42,63,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, 700);
    ctx.lineTo(x + SLOT_W - 10, 700);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- effects

function drawCoins(ctx, world) {
  for (const c of world.coins) {
    const t = clamp(c.t / 0.8, 0, 1);
    const ease = t * t * (3 - 2 * t);
    const x = c.x + (HUD.tillX - c.x) * ease;
    const y = c.y + (HUD.tillY - c.y) * ease - Math.sin(Math.PI * t) * 90;
    coin(ctx, x, y, 7 * (1 - t * 0.35), c.spin + t * 9);
  }
}

function drawFloats(ctx, world) {
  for (const f of world.floats) {
    const t = clamp(f.t / f.ttl, 0, 1);
    const rise = t * 46;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    text(ctx, f.text, f.x, f.y - rise, {
      size: 20,
      weight: '700',
      align: 'center',
      fill: f.tone === 'green' ? P.greenDark : P.redDark,
      shadowColor: 'rgba(255,249,234,0.95)',
      shadowBlur: 4,
    });
    ctx.restore();
  }
}

export { drawQueueRails };
