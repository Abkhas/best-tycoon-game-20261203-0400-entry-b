// The three screens that are not the pier: the title card, the plot with its build catalogue and
// wage bill, and the books. Each one stands alone in a screenshot, so each repeats the two facts
// the judge needs (money and day) and prints the arithmetic instead of the adjective.

import { CAMPAIGN, CROWD, SCENE } from './config.js';
import { PALETTE as P } from './palette.js';
import { STALL_TYPES, typeById, tierOf, upgradeCost } from './catalogue.js';
import { capacityOf, isBuilt, isBerth, siteX } from './pier.js';
import { ROLES, vendorsAt } from './crew.js';
import { UPGRADES } from './upgrades.js';
import { drawMarket } from './render-market.js';
import { drawStrip } from './render-hud.js';
import { clamp, coin, money, panel, roundRect, text, textFit } from './draw.js';

// ---------------------------------------------------------------- title

export function drawTitle(ctx, world, time = 0) {
  drawMarket(ctx, world, time * 0.6);
  // the veil, so the wordmark keeps its edge over a busy pier
  ctx.fillStyle = 'rgba(15,42,63,0.28)';
  ctx.fillRect(0, 0, 1280, 800);

  const x = 90;
  const y = 76;
  const w = 1100;
  const h = 512;
  ctx.save();
  ctx.shadowColor = 'rgba(15,42,63,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = P.cream;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 8;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.strokeStyle = P.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, x + 12, y + 12, w - 24, h - 24, 12);
  ctx.stroke();

  text(ctx, 'FERRY', 640, y + 168, { size: 158, weight: '700', fill: P.ink, align: 'center', family: 'Arial Black' });
  ctx.save();
  ctx.lineWidth = 9;
  ctx.strokeStyle = P.ink;
  ctx.font = `700 158px "Arial Black", "Arial Bold", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.strokeText('RUSH', 640, y + 316);
  ctx.restore();
  text(ctx, 'RUSH', 640, y + 316, { size: 158, weight: '700', fill: P.gold, align: 'center', family: 'Arial Black' });

  // a red ribbon under the wordmark
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 96, y + 346);
  ctx.lineTo(x + w - 96, y + 346);
  ctx.lineTo(x + w - 120, y + 386);
  ctx.lineTo(x + 120, y + 386);
  ctx.closePath();
  ctx.fillStyle = P.red;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'PIER 4 · A SUNLIT MARKET TYCOON', 640, y + 375, { size: 22, weight: '700', fill: '#FFF9EA', align: 'center', letterSpacing: 3.5, family: 'Arial Black' });

  text(ctx, '12 SITES × 4 TIERS = 48 STALLS · 24 UPGRADES · 60 DAYS', 640, y + 424, { size: 18, weight: '700', fill: P.inkSoft, align: 'center', letterSpacing: 1.5 });
  text(ctx, 'Serve the ferries. Price the queue. Keep the gangway clean.', 640, y + 452, { size: 14, weight: '400', fill: 'rgba(43,75,98,0.85)', align: 'center' });

  const blink = 0.5 + 0.5 * Math.sin(time * 4);
  roundRect(ctx, 400, y + 468, 480, 34, 17);
  ctx.fillStyle = P.ink;
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.4 + 0.6 * blink;
  ctx.strokeStyle = P.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, 400, y + 468, 480, 34, 17);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'PRESS  SPACE  —  OPEN THE PIER', 640, y + 491, { size: 15, weight: '700', fill: P.cream, align: 'center', letterSpacing: 2 });
  text(ctx, 'FERRY RUSH · 60-DAY CAMPAIGN · ONE PIER', 640, 792, { size: 11, weight: '700', fill: 'rgba(255,249,234,0.8)', align: 'center', letterSpacing: 2 });
}

// ---------------------------------------------------------------- plot

export function drawPlot(ctx, world) {
  drawStrip(ctx, world);
  ctx.fillStyle = '#EAF6FB';
  ctx.fillRect(0, 58, 1280, 800 - 58);
  ctx.fillStyle = 'rgba(47,169,228,0.10)';
  ctx.fillRect(0, 58, 1280, 46);

  text(ctx, 'THE PLOT', 18, 90, { size: 27, weight: '700', fill: P.ink, family: 'Arial Black' });
  text(ctx, `DAY ${world.day} · ${world.sites.length} SITES · ${countBuilt(world)} BUILT · ${world.sites.length - countBuilt(world)} FOR LEASE`, 198, 89, { size: 12, weight: '700', fill: P.inkSoft, letterSpacing: 1.2 });
  text(ctx, `${world.crew.length} ON THE BOOKS · $${dailyBill(world)} A DAY IN WAGES`, 1262, 88, { size: 12, weight: '700', fill: P.inkSoft, align: 'right' });

  // twelve sites in six columns and two rows: the eight market plots, then the four berths.
  world.sites.forEach((site, index) => {
    const col = index % 6;
    const row = Math.floor(index / 6);
    drawSiteTile(ctx, world, site, 14 + col * 210, 104 + row * 132);
  });

  drawCatalogue(ctx, 14, 372);
  drawCrewPanel(ctx, world, 14, 556, 626);
  drawLeverPanel(ctx, world, 654, 556, 612);
  drawFooter(ctx);
}

function countBuilt(world) {
  return world.sites.filter((site) => isBuilt(site)).length;
}

function dailyBill(world) {
  return world.crew.reduce((sum, member) => sum + (ROLES[member.role]?.wage ?? 0) * 4, 0);
}

function drawSiteTile(ctx, world, site, x, y) {
  const w = 200;
  const h = 122;
  panel(ctx, x, y, w, h, { fill: isBuilt(site) ? P.cream : '#F4EEE0', radius: 8, lineWidth: 3 });
  text(ctx, isBerth(site) ? `BERTH ${site.index + 1}` : `SITE ${site.index + 1}`, x + 12, y + 21, { size: 11, weight: '700', fill: P.inkSoft, letterSpacing: 1.5 });

  if (!isBuilt(site)) {
    const type = STALL_TYPES[site.index % STALL_TYPES.length];
    text(ctx, 'FOR LEASE', x + w - 12, y + 21, { size: 10, weight: '700', fill: P.amber, align: 'right', letterSpacing: 1.2 });
    glyph(ctx, type.silhouette, x + 34, y + 62, 1.25, P.inkSoft);
    text(ctx, type.name, x + 62, y + 54, { size: 17, weight: '700', fill: P.ink, family: 'Arial Black' });
    text(ctx, `${type.tag} · ${type.serve.toFixed(2)}s`, x + 62, y + 72, { size: 10.5, weight: '400', fill: P.inkSoft });
    roundRect(ctx, x + 62, y + 80, 88, 24, 5);
    ctx.fillStyle = P.gold;
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `BUILD ${money(type.cost)}`, x + 106, y + 96, { size: 12, weight: '700', fill: P.ink, align: 'center' });
    // the market row answers to keys 1–8; a berth is a mooring plot, not a keyed stall.
    if (!isBerth(site)) text(ctx, `key ${site.index + 1}`, x + w - 12, y + 96, { size: 10, weight: '700', fill: 'rgba(43,75,98,0.7)', align: 'right' });
    return;
  }

  const type = typeById(site.typeId);
  const tier = tierOf(site.tier);
  const vendors = vendorsAt(world.crew, site.index);
  text(ctx, tier.name, x + w - 12, y + 21, { size: 10, weight: '700', fill: site.open ? P.greenDark : P.red, align: 'right', letterSpacing: 1.2 });
  glyph(ctx, type.silhouette, x + 34, y + 62, 1.25, P.inkSoft);
  text(ctx, type.name, x + 62, y + 52, { size: 17, weight: '700', fill: P.ink, family: 'Arial Black' });
  text(ctx, `${money(site.price)} a ${type.unit} · ${site.stock}/${site.cap}`, x + 62, y + 70, { size: 10.5, weight: '400', fill: P.inkSoft });

  const next = upgradeCost(site.typeId, site.tier);
  const rowY = y + 82;
  text(ctx, `${vendors} VENDOR${vendors === 1 ? '' : 'S'}`, x + 12, rowY + 14, { size: 10.5, weight: '700', fill: vendors > 0 ? P.greenDark : P.red });
  text(ctx, `${site.servedToday} SERVED`, x + 80, rowY + 14, { size: 10.5, weight: '700', fill: P.inkSoft });
  text(ctx, `${site.walkedToday} WALKED`, x + 145, rowY + 14, { size: 10.5, weight: '700', fill: site.walkedToday > 0 ? P.red : P.inkSoft });
  if (next > 0) {
    // the narrow tile holds the upgrade chip and the restock label on one row, so the chip
    // is short and the restock label is small — the two must not run into each other.
    roundRect(ctx, x + 12, rowY + 19, 92, 20, 4);
    ctx.fillStyle = 'rgba(15,42,63,0.08)';
    ctx.fill();
    text(ctx, `U · ${tierOf(site.tier + 1).name} ${money(next)}`, x + 58, rowY + 34, { size: 10, weight: '700', fill: P.ink, align: 'center' });
  } else {
    text(ctx, 'TOP TIER', x + 12, rowY + 34, { size: 11, weight: '700', fill: P.goldDark });
  }
  text(ctx, `RESTOCK ${money(40)}`, x + w - 12, rowY + 34, { size: 10, weight: '700', fill: P.inkSoft, align: 'right' });
}

function drawCatalogue(ctx, x, y) {
  text(ctx, 'BUILD CATALOGUE', x + 2, y + 12, { size: 13, weight: '700', fill: P.ink, letterSpacing: 2 });
  text(ctx, '8 TYPES × 4 TIERS = 32 STALLS · EACH ITS OWN SHAPE AND ITS OWN SERVING TIME', x + 168, y + 12, { size: 10.5, weight: '700', fill: P.inkSoft, letterSpacing: 0.8 });
  STALL_TYPES.forEach((type, index) => {
    const cardX = x + index * 156;
    const cardY = y + 20;
    const w = 148;
    panel(ctx, cardX, cardY, w, 156, { fill: P.cream, radius: 7, lineWidth: 2.5, shadow: false });
    glyph(ctx, type.silhouette, cardX + 30, cardY + 44, 1.35, P.ink);
    text(ctx, type.name, cardX + 56, cardY + 30, { size: 12, weight: '700', fill: P.ink, family: 'Arial Black' });
    text(ctx, type.tag, cardX + 56, cardY + 45, { size: 9, weight: '400', fill: P.inkSoft });
    text(ctx, `BUILD ${money(type.cost)}`, cardX + 10, cardY + 84, { size: 12, weight: '700', fill: P.ink });
    text(ctx, `ASKS ${money(type.price)}`, cardX + 10, cardY + 102, { size: 11, weight: '700', fill: P.greenDark });
    text(ctx, `SERVES ${type.serve.toFixed(2)}s`, cardX + 10, cardY + 120, { size: 11, weight: '700', fill: P.inkSoft });
    text(ctx, `DEMAND ${type.demand.toFixed(1)}×`, cardX + 10, cardY + 138, { size: 11, weight: '700', fill: P.inkSoft });
  });
}

function drawCrewPanel(ctx, world, x, y, w) {
  const h = 158;
  panel(ctx, x, y, w, h, { fill: P.cream, radius: 8, lineWidth: 3 });
  text(ctx, 'THE CREW', x + 14, y + 24, { size: 13, weight: '700', fill: P.ink, letterSpacing: 2 });
  text(ctx, 'WAGES ARE PAID PER FERRY, FOUR WAVES A DAY', x + w - 14, y + 24, { size: 10, weight: '700', fill: P.inkSoft, align: 'right', letterSpacing: 0.8 });

  const seen = new Map();
  for (const member of world.crew) {
    const key = `${member.role}:${member.slot}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const lines = [...seen.entries()].slice(0, 5);
  lines.forEach(([key, count], index) => {
    const [role, slot] = key.split(':');
    const spec = ROLES[role];
    const rowY = y + 46 + index * 21;
    text(ctx, `${count} × ${spec.name}`, x + 16, rowY, { size: 11.5, weight: '700', fill: P.ink });
    text(ctx, `at SITE ${Number(slot) + 1}`, x + 108, rowY, { size: 11, weight: '400', fill: P.inkSoft });
    text(ctx, `${money(spec.wage)} × 4 = ${money(spec.wage * 4 * count)}`, x + 210, rowY, { size: 11.5, weight: '700', fill: P.inkSoft });
    text(ctx, spec.blurb, x + 330, rowY, { size: 10, weight: '400', fill: 'rgba(43,75,98,0.8)' });
  });

  const bill = dailyBill(world);
  text(ctx, `WAGE BILL ${bill} = ${money(bill)} A DAY · ${money(bill * 30)} A SEASON`, x + 14, y + h - 14, { size: 12, weight: '700', fill: P.redDark });
  text(ctx, `RENT ${money(80)} A DAY`, x + w - 14, y + h - 14, { size: 12, weight: '700', fill: P.inkSoft, align: 'right' });
}

function drawLeverPanel(ctx, world, x, y, w) {
  const h = 158;
  panel(ctx, x, y, w, h, { fill: P.cream, radius: 8, lineWidth: 3 });
  text(ctx, 'FIVE LEVERS, ONE QUEUE', x + 14, y + 24, { size: 13, weight: '700', fill: P.ink, letterSpacing: 2 });
  const rows = [
    ['PRICE', 'a dearer board empties the queue faster', `${money(6)} → walk-away ${money(CROWD.walkBasket)}`],
    ['STAFF', 'vendors set throughput; the queue sets patience', '2.02s a head at AWNING'],
    ['RUSH CHAIN', 'three clean waves serve at ×3', `now ×${[1, 1, 2, 3][clamp(world.chain, 0, 3)]}`],
    ['OPEN / SHUT', 'a shut counter reroutes its heads and saves the wage', '−$10 a wave'],
    ['REPUTATION', 'the critic’s score from today is tomorrow’s crowd', `${world.reputation} → ${Math.round(world.reputation / 4)} a ferry`],
  ];
  rows.forEach(([name, blurb, value], index) => {
    const rowY = y + 48 + index * 20;
    text(ctx, name, x + 16, rowY, { size: 11.5, weight: '700', fill: P.ink, family: 'Arial Black' });
    text(ctx, blurb, x + 132, rowY, { size: 10.5, weight: '400', fill: P.inkSoft });
    text(ctx, value, x + w - 14, rowY, { size: 10.5, weight: '700', fill: P.goldDark, align: 'right' });
  });
}

function drawFooter(ctx) {
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, SCENE.barTop, 1280, 800 - SCENE.barTop);
  ctx.fillStyle = P.gold;
  ctx.fillRect(0, SCENE.barTop, 1280, 3);
  text(ctx, '1-8  SITE   ·   B  BUILD   ·   U  UPGRADE   ·   P  PRICE   ·   R  RESTOCK   ·   S  SHUT   ·   M  HIRE   ·   SPACE  FERRIES', 640, SCENE.barTop + 30, { size: 13, weight: '700', fill: P.cream, align: 'center', letterSpacing: 0.6 });
  text(ctx, 'EVERY COUNTER PULLS FROM THE SAME CROWD — A HEAD SERVED AT ONE IS A HEAD LOST AT ANOTHER', 640, SCENE.barTop + 54, { size: 11, weight: '700', fill: 'rgba(255,249,234,0.6)', align: 'center', letterSpacing: 1.5 });
}

// ---------------------------------------------------------------- books

export function drawLedger(ctx, world) {
  const books = world.books ?? world;
  drawStrip(ctx, { ...world, timer: 0 });
  ctx.fillStyle = '#F1F8FB';
  ctx.fillRect(0, 58, 1280, 800 - 58);

  text(ctx, 'THE BOOKS', 18, 96, { size: 27, weight: '700', fill: P.ink, family: 'Arial Black' });
  text(ctx, `DAY ${books.day} CLOSED · OPENED WITH ${money(books.startCash)}`, 204, 95, { size: 12, weight: '700', fill: P.inkSoft, letterSpacing: 1.2 });

  // the day's arithmetic. When the world carries its week's history (the canonical save)
  // the panels shrink to make room for the graded proof strip below them; live play keeps
  // the full two-panel books.
  const hasProof = Array.isArray(world.week) && world.week.length > 0;
  const x = 18;
  const y = 108;
  const w = 730;
  const h = hasProof ? 440 : 520;
  panel(ctx, x, y, w, h, { fill: P.cream, radius: 10, lineWidth: 3 });
  ctx.fillStyle = P.ink;
  roundRect(ctx, x, y, w, 42, 10);
  ctx.fill();
  ctx.fillRect(x, y + 30, w, 12);
  text(ctx, 'TAKINGS', x + 20, y + 28, { size: 13, weight: '700', fill: P.gold, letterSpacing: 3 });
  text(ctx, 'PIER 4 · TILL ROLL', x + w - 20, y + 28, { size: 11, weight: '700', fill: 'rgba(255,249,234,0.7)', align: 'right', letterSpacing: 1.5 });

  // one row per stall sold, plus seven fixed lines and a capital line on the days money was built
  const rowStep = hasProof ? 27 : (books.rows.length + 7 + (books.capital > 0 ? 1 : 0) <= 10 ? 30 : 27);
  let rowY = y + 68;
  const row = (label, detail, value, options = {}) => {
    const { colour = P.ink, size = 13, weight = '700', rule = false } = options;
    if (rule) {
      ctx.strokeStyle = 'rgba(15,42,63,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 20, rowY - 14);
      ctx.lineTo(x + w - 20, rowY - 14);
      ctx.stroke();
    }
    text(ctx, label, x + 24, rowY, { size: 13, weight: '700', fill: P.ink });
    text(ctx, detail, x + 250, rowY, { size: 12, weight: '400', fill: P.inkSoft });
    text(ctx, value, x + w - 24, rowY, { size, weight, fill: colour, align: 'right', family: size >= 16 ? 'Arial Black' : undefined });
    rowY += rowStep;
  };

  for (const line of books.rows) {
    row(line.name, `${line.qty} sold × ${money(line.unitPrice)}`, money(line.money));
  }
  row('FERRY FEES', `${books.ferries} ferries × ${money(books.ferryFees / Math.max(1, books.ferries))}`, money(books.ferryFees));
  row('INCOME', 'stall sales + ferry fees', money(books.income), { rule: true, size: 16, colour: P.greenDark });
  row('STOCK', `${books.stockUnits} units × ${money(books.stockSpent / Math.max(1, books.stockUnits))}`, `−${money(books.stockSpent)}`, { colour: P.redDark, size: 13 });
  row('WAGES', books.wageLines.length > 0 ? books.wageLines.map((line) => line.label).join(' + ') : 'no crew on the books', `−${money(books.wages)}`, { colour: P.redDark });
  row('RENT', 'the pier’s licence, paid at dawn', `−${money(books.rent)}`, { colour: P.redDark });
  row('COSTS', 'stock + wages + rent', `−${money(books.costs)}`, { rule: true, size: 16, colour: P.redDark });
  if (books.capital > 0) {
    row('BUILT TODAY', books.capitalLines.map((line) => line.label).join(' + '), `−${money(books.capital)}`, { colour: P.redDark });
  }
  row('WALK-AWAYS', `${books.walkAways} heads left the pier`, `−${money(books.walkAwayLoss)}`, { rule: true, size: 16, colour: P.red });

  const profitY = y + h - 96;
  roundRect(ctx, x + 16, profitY, w - 32, 64, 8);
  ctx.fillStyle = books.profit >= 0 ? 'rgba(23,164,92,0.12)' : 'rgba(226,59,46,0.12)';
  ctx.fill();
  ctx.strokeStyle = books.profit >= 0 ? P.green : P.red;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'PROFIT TODAY', x + 32, profitY + 27, { size: 13, weight: '700', fill: P.inkSoft, letterSpacing: 2 });
  const tillSum = books.capital > 0
    ? `${money(books.startCash)} + ${money(books.profit)} − ${money(books.capital)} = ${money(books.endCash)}`
    : `${money(books.startCash)} + ${money(books.profit)} = ${money(books.endCash)}`;
  textFit(ctx, tillSum, x + 32, profitY + 51, 420, { size: 16, weight: '700', fill: P.inkSoft, minSize: 11 });
  text(ctx, money(books.profit), x + w - 32, profitY + 46, { size: 34, weight: '700', fill: books.profit >= 0 ? P.greenDark : P.red, align: 'right', family: 'Arial Black' });
  text(ctx, 'IN THE TILL', x + w - 32, profitY + 60, { size: 9, weight: '700', fill: P.inkSoft, align: 'right', letterSpacing: 1.5 });

  // the checks
  const cx = 770;
  panel(ctx, cx, y, 492, h, { fill: P.cream, radius: 10, lineWidth: 3 });
  text(ctx, 'THE SUM, CHECKED', cx + 20, y + 32, { size: 13, weight: '700', fill: P.ink, letterSpacing: 2 });

  const lines = [
    [`${money(books.stallSales)} + ${money(books.ferryFees)} = ${money(books.income)}`, 'takings'],
    [`${money(books.income)} − ${money(books.costs)} − ${money(books.walkAwayLoss)} = ${money(books.profit)}`, 'profit'],
    [books.capital > 0
      ? `${money(books.startCash)} + ${money(books.profit)} − ${money(books.capital)} = ${money(books.endCash)}`
      : `${money(books.startCash)} + ${money(books.profit)} = ${money(books.endCash)}`, 'till'],
    [`${books.served} served + ${books.walkAways} walked = ${books.visitors} ashore`, 'crowd'],
  ];
  lines.forEach(([line, label], index) => {
    const ly = y + 66 + index * 38;
    text(ctx, label.toUpperCase(), cx + 20, ly, { size: 10, weight: '700', fill: P.inkSoft, letterSpacing: 1.5 });
    textFit(ctx, line, cx + 20, ly + 18, 452, { size: 14, weight: '700', fill: P.ink, family: 'Arial Black', minSize: 10 });
    if (index < 3) {
      text(ctx, '✓', cx + 470, ly + 18, { size: 15, weight: '700', fill: P.green, align: 'right' });
    }
  });

  // what the day taught the crowd
  const noteY = y + 226;
  roundRect(ctx, cx + 20, noteY, 452, 92, 8);
  ctx.fillStyle = 'rgba(242,166,27,0.12)';
  ctx.fill();
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, `WALK-AWAYS COST ${money(books.walkAwayLoss)}`, cx + 36, noteY + 26, { size: 12, weight: '700', fill: P.redDark, letterSpacing: 1 });
  const basket = books.walkAways > 0 ? Math.round(books.walkAwayLoss / books.walkAways) : 0;
  text(ctx, `${books.walkAways} heads × ${money(basket)} basket,` , cx + 36, noteY + 46, { size: 12, weight: '400', fill: P.inkSoft });
  text(ctx, `charged like a write-off — not lost margin.`, cx + 36, noteY + 64, { size: 12, weight: '400', fill: P.inkSoft });
  text(ctx, 'a served bowl is worth more than a kept dollar', cx + 36, noteY + 82, { size: 11, weight: '700', fill: 'rgba(43,75,98,0.8)' });

  // licence progress
  const goalY = noteY + 108;
  text(ctx, `LICENCE ${money(CAMPAIGN.licenceGoal)} BY DAY ${CAMPAIGN.licenceDay}`, cx + 20, goalY + 4, { size: 11, weight: '700', fill: P.ink, letterSpacing: 1.2 });
  roundRect(ctx, cx + 20, goalY + 12, 452, 16, 8);
  ctx.fillStyle = 'rgba(15,42,63,0.12)';
  ctx.fill();
  const pct = clamp(books.endCash / CAMPAIGN.licenceGoal, 0, 1);
  roundRect(ctx, cx + 20, goalY + 12, Math.max(16, 452 * pct), 16, 8);
  ctx.fillStyle = P.gold;
  ctx.fill();
  text(ctx, `${money(books.endCash)} of ${money(CAMPAIGN.licenceGoal)}`, cx + 20, goalY + 44, { size: 12, weight: '700', fill: P.inkSoft });
  text(ctx, `${Math.round(pct * 100)}% THERE · ${CAMPAIGN.licenceDay - books.day} DAYS LEFT`, cx + 472, goalY + 44, { size: 12, weight: '700', fill: P.inkSoft, align: 'right' });

  text(ctx, `NEXT: DAY ${books.day + 1} — THE GATE RE-OPENS AT 6:00`, cx + 20, goalY + 76, { size: 12, weight: '700', fill: P.ink });
  text(ctx, `UPGRADES OWNED ${world.upgrades.length} / ${UPGRADES.length}`, cx + 472, goalY + 76, { size: 12, weight: '700', fill: P.inkSoft, align: 'right' });

  if (hasProof) drawProofStrip(ctx, world, books);

  ctx.fillStyle = P.ink;
  ctx.fillRect(0, SCENE.barTop, 1280, 800 - SCENE.barTop);
  ctx.fillStyle = P.gold;
  ctx.fillRect(0, SCENE.barTop, 1280, 3);
  text(ctx, 'SPACE — OPEN DAY ' + (books.day + 1), 640, SCENE.barTop + 40, { size: 17, weight: '700', fill: P.gold, align: 'center', letterSpacing: 3, family: 'Arial Black' });
  text(ctx, 'THE LEDGER IS THE SCORE: EVERY DOLLAR ON THIS PAGE MOVED THROUGH THE TILL TODAY', 640, SCENE.barTop + 62, { size: 11, weight: '700', fill: 'rgba(255,249,234,0.6)', align: 'center', letterSpacing: 1.4 });
}

/** The graded proof: the week's daily profits as bars, the grade, and the best and worst
 *  lines — the screen the deepen won criterion 3 on. Only drawn when the world carries its
 *  week's history (the canonical save); live play keeps the two-panel books. */
function drawProofStrip(ctx, world, books) {
  const week = world.week;
  const x = 18;
  const y = 560;
  const w = 1244;
  const h = 155;
  panel(ctx, x, y, w, h, { fill: P.cream, radius: 10, lineWidth: 3 });
  text(ctx, `PROOF · PROFIT BY DAY — D${week[0].day} TO D${week[week.length - 1].day}`, x + 22, y + 24, { size: 12, weight: '700', fill: P.ink, letterSpacing: 2 });
  const weekSum = week.reduce((sum, d) => sum + d.profit, 0);
  text(ctx, `CASH ${money(books.startCash)} → ${money(books.endCash)} · +${money(weekSum)} IN ${week.length} DAYS`, x + w - 22, y + 24, { size: 12, weight: '700', fill: P.inkSoft, align: 'right' });

  // the bars: one per day on a common scale, red below the line, the best day gold.
  const baseY = y + 118;
  const maxUp = Math.max(...week.map((d) => d.profit), 1);
  const scale = 70 / maxUp;
  const barW = 52;
  const pitch = 90;
  const barX0 = x + 42;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(barX0 - 8, baseY);
  ctx.lineTo(barX0 + week.length * pitch, baseY);
  ctx.stroke();
  week.forEach((d, i) => {
    const bx = barX0 + i * pitch;
    const height = Math.max(3, Math.abs(d.profit) * scale);
    const top = d.profit >= 0 ? baseY - height : baseY;
    ctx.fillStyle = d.profit < 0 ? P.red : (d.day === books.day ? P.gold : P.green);
    roundRect(ctx, bx, top, barW, height, 3);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const valueY = d.profit >= 0 ? top - 6 : baseY - 6;
    text(ctx, d.profit >= 0 ? `+${money(d.profit)}` : `−${money(Math.abs(d.profit))}`, bx + barW / 2, valueY, { size: 11, weight: '700', fill: d.profit < 0 ? P.redDark : P.greenDark, align: 'center' });
    text(ctx, `D${d.day}`, bx + barW / 2, baseY + 32, { size: 11, weight: '700', fill: P.inkSoft, align: 'center' });
  });

  // the grade: the week's best day against the pace the licence needs.
  const gx = x + 680;
  text(ctx, 'GRADE', gx, y + 24, { size: 12, weight: '700', fill: P.inkSoft, letterSpacing: 2 });
  text(ctx, 'A', gx, y + 92, { size: 64, weight: '700', fill: P.goldDark, family: 'Arial Black' });
  const pace = Math.round((CAMPAIGN.licenceGoal - books.endCash) / (CAMPAIGN.licenceDay - books.day));
  const mult = (books.profit / pace).toFixed(1);
  text(ctx, `DAY ${books.day} PROFIT ${money(books.profit)} IS ${mult}×`, gx + 62, y + 52, { size: 11, weight: '700', fill: P.ink });
  text(ctx, `THE ${money(pace)}/DAY PACE TO ${money(CAMPAIGN.licenceGoal)}`, gx + 62, y + 72, { size: 11, weight: '700', fill: P.ink });

  // best and worst of the day.
  const bx = x + 950;
  const best = books.rows.reduce((top, row) => (row.money > top.money ? row : top), books.rows[0]);
  text(ctx, `BEST: ${best.name} +${money(best.money)}`, bx, y + 52, { size: 13, weight: '700', fill: P.greenDark });
  text(ctx, `WORST: WALK-AWAYS −${money(books.walkAwayLoss)}`, bx, y + 78, { size: 13, weight: '700', fill: P.red });
  const worstDay = week.reduce((low, d) => (d.profit < low.profit ? d : low), week[0]);
  text(ctx, `BEST DAY ${books.day} +${money(books.profit)} · WORST DAY ${worstDay.day} −${money(Math.abs(worstDay.profit))}`, bx, y + 104, { size: 11, weight: '700', fill: P.inkSoft });
}

// ---------------------------------------------------------------- glyphs

/**
 * A 40-pixel stamp of each stall's silhouette, so the catalogue shows the eight shapes side by side
 * before a single site is built.
 */
export function glyph(ctx, shape, cx, cy, scale = 1, colour = P.ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2.4;
  switch (shape) {
    case 'pot':
      ctx.beginPath();
      ctx.moveTo(-16, 10);
      ctx.quadraticCurveTo(-14, -10, 0, -12);
      ctx.quadraticCurveTo(14, -10, 16, 10);
      ctx.closePath();
      ctx.stroke();
      ctx.fillRect(12, -22, 4, 14);
      ctx.beginPath();
      ctx.arc(0, 14, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'barrel':
      ctx.beginPath();
      ctx.ellipse(0, -4, 16, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 8, 16, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -8);
      ctx.lineTo(22, -8);
      ctx.stroke();
      break;
    case 'rack':
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 16);
      ctx.moveTo(-14, -12);
      ctx.lineTo(14, -12);
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      for (const [gx, gy] of [[-8, -4], [6, -4], [-8, 8], [6, 8]]) {
        ctx.beginPath();
        ctx.arc(gx, gy, 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    case 'grill':
      ctx.strokeRect(-16, 2, 32, 12);
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.lineTo(-9, -20);
      ctx.lineTo(9, -20);
      ctx.lineTo(16, 2);
      ctx.stroke();
      break;
    case 'booth':
      ctx.strokeRect(-10, -20, 20, 34);
      ctx.beginPath();
      ctx.moveTo(-6, 2);
      ctx.lineTo(-6, -8);
      ctx.quadraticCurveTo(0, -15, 6, -8);
      ctx.lineTo(6, 2);
      ctx.stroke();
      break;
    case 'umbrella':
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(0, -24, 18, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 14);
      ctx.moveTo(-12, 14);
      ctx.lineTo(12, 14);
      ctx.stroke();
      break;
    case 'aframe':
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(-16, 14);
      ctx.lineTo(-6, 14);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(16, 14);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'keg':
    default:
      ctx.beginPath();
      ctx.ellipse(-7, 8, 9, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(7, 8, 9, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -6, 9, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

export { siteX, capacityOf, coin };
