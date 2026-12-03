// Day 9, the state every screenshot is taken from: three stalls at awning tier, three vendors,
// a pier that has just served its fourth ferry of the day, and the books that close at $214.
// The same numbers are printed on the cover and on the profit screen, so the two shots agree.

import { CROWD, DAY, SAVE } from './config.js';
import { boardPrice } from './catalogue.js';
import { closeDay, createLedger, recordFerry, recordSale, recordStock, recordWalkAway } from './ledger.js';
import { capacityOf, createSites, queueSpot, siteX } from './pier.js';
import { createWorld, PHASE } from './world.js';
import { HAIRS, SHIRTS, SKINS } from './palette.js';
import { seeded } from './draw.js';

export const CANONICAL = {
  day: 9,
  start: 3000,
  cash: 3214,
  rows: [
    { name: 'NOODLES', qty: 40, unit: 6, money: 240 },
    { name: 'DRINKS', qty: 55, unit: 4, money: 220 },
    { name: 'SOUVENIRS', qty: 12, unit: 5, money: 60 },
  ],
  served: 107,
  visitors: 124,
  walked: 17,
  walkPrice: 8,
  stallSales: 520,
  ferryFees: 180,
  income: 700,
  stockUnits: 150,
  stockUnit: 1,
  stockSpent: 150,
  crew: 3,
  wage: 10,
  waves: DAY.waves,
  wages: 120,
  rent: 80,
  costs: 350,
  walkLoss: 136,
  profit: 214,
  reputation: 50,
  chain: 3,
};

const STALLS = [
  { index: 0, typeId: 'noodles', tier: 2, stock: 62, sold: 40, ring: 240, walked: 7 },
  { index: 1, typeId: 'drinks', tier: 2, stock: 55, sold: 55, ring: 220, walked: 6 },
  { index: 2, typeId: 'souvenirs', tier: 2, stock: 33, sold: 12, ring: 60, walked: 4 },
];

const CREW = [
  { name: 'NILA', role: 'vendor', slot: 0 },
  { name: 'ARJUN', role: 'vendor', slot: 1 },
  { name: 'MIRA', role: 'vendor', slot: 2 },
];

// The pier's last seven days, D3–D9: the first two are red (building the pier cost more than
// it earned), then the run turns and Day 9 is the best day yet. They net to +$214, the Day 9
// profit, so the week's bars add up to the till.
export const WEEK = [
  { day: 3, profit: -48 },
  { day: 4, profit: -22 },
  { day: 5, profit: 18 },
  { day: 6, profit: 26 },
  { day: 7, profit: 14 },
  { day: 8, profit: 12 },
  { day: 9, profit: 214 },
];

// Five pier upgrades that only change patience and stock — they never move a price, a wage or
// the ferry fee, so the canonical books stay exact.
const UPGRADES = ['waterjug', 'benches', 'coldstore', 'icebox', 'crates'];

function stageStalls(world) {
  world.sites = createSites();
  for (const spec of STALLS) {
    const site = world.sites[spec.index];
    site.typeId = spec.typeId;
    site.tier = spec.tier;
    site.price = boardPrice(spec.typeId, spec.tier);
    site.open = true;
    site.cap = capacityOf(site, 92);
    site.stock = spec.stock;
    site.servedToday = spec.sold;
    site.ringToday = spec.ring;
    site.walkedToday = spec.walked;
  }
}

function stageLedger(world) {
  const ledger = createLedger(CANONICAL.day, CANONICAL.start, CANONICAL.rent);
  for (const row of CANONICAL.rows) {
    const typeId = row.name.toLowerCase();
    for (let i = 0; i < row.qty; i += 1) recordSale(ledger, typeId, row.unit);
  }
  for (let wave = 0; wave < DAY.waves; wave += 1) recordFerry(ledger, DAY.ferryFee, 31);
  recordStock(ledger, CANONICAL.stockUnits, CANONICAL.stockUnit);
  for (let i = 0; i < CANONICAL.walked; i += 1) recordWalkAway(ledger, CANONICAL.walkPrice, 'noodles');
  ledger.visitors = CANONICAL.visitors;
  world.ledger = ledger;
  world.books = closeDay(ledger, { crew: world.crew, waves: DAY.waves, rent: CANONICAL.rent });
  return world.books;
}

function person(rand, x, y, extra = {}) {
  return {
    id: 900 + Math.round(rand() * 100000),
    want: 'noodles',
    x,
    y,
    targetX: x,
    targetY: y,
    path: [],
    state: 'queued',
    stall: -1,
    place: 0,
    patience: 20,
    waited: 0,
    speed: 0,
    bob: rand() * Math.PI * 2,
    scale: 0.9 + rand() * 0.2,
    shirt: SHIRTS[Math.floor(rand() * SHIRTS.length)],
    skin: SKINS[Math.floor(rand() * SKINS.length)],
    hair: HAIRS[Math.floor(rand() * HAIRS.length)],
    hat: rand() < 0.2,
    carried: rand() < 0.35,
    lane: rand() < 0.5 ? 0 : 1,
    gone: false,
    ...extra,
  };
}

/** The crowd standing on the pier at the moment of the shot: queues, browsers, ramp traffic. */
function stageCrowd(world) {
  const rand = seeded(90909);
  const visitors = new Map();
  const add = (visitor) => visitors.set(visitor.id, visitor);
  const queues = [
    { site: 0, depth: 7 },
    { site: 1, depth: 5 },
    { site: 2, depth: 3 },
  ];
  for (const row of queues) {
    for (let place = 0; place < row.depth; place += 1) {
      const spot = queueSpot(row.site, place);
      add(person(rand, spot.x + (rand() - 0.5) * 6, spot.y, { stall: row.site, place, want: world.sites[row.site].typeId }));
    }
  }
  for (let i = 0; i < 13; i += 1) {
    const x = 60 + (i / 13) * 1080 + rand() * 40;
    const y = 690 + rand() * 22;
    add(person(rand, x, y, { state: 'arriving', stall: -1 }));
  }
  for (let i = 0; i < 7; i += 1) {
    const t = (i + 1) / 9;
    const x = 930 + (1244 - 930) * t + rand() * 12;
    const y = 330 + (500 - 330) * t + rand() * 8;
    add(person(rand, x, y, { state: 'arriving', stall: -1 }));
  }
  for (let i = 0; i < 4; i += 1) {
    add(person(rand, 1242 + rand() * 6, 556 + i * 34, { state: 'arriving', stall: -1 }));
  }
  world.visitors = visitors;
}

/** Coins in flight and +$ pops over the three tills, staged mid-arc the way a sale leaves
 *  them in live play (world.js pushes the same shapes at y 604 / y 592 with t 0). The cover
 *  is a frozen frame, so each one is staged part-way along its arc: the low coin just above
 *  the counter, the high one out over the sea, the float rising off the till. */
function stageCoins(world) {
  const floats = [];
  const coins = [];
  for (const spec of STALLS) {
    const site = world.sites[spec.index];
    const tillX = siteX(spec.index) + 114;
    floats.push({ x: tillX, y: 592, text: `+$${site.price}`, tone: 'green', ttl: 1.1, t: 0.35 });
    coins.push({ x: tillX, y: 604, t: 0.12, spin: 0.5 + spec.index * 1.1 });
    coins.push({ x: tillX, y: 604, t: 0.32, spin: 2.1 + spec.index * 1.4 });
  }
  world.floats = floats;
  world.coins = coins;
}

export function canonicalWorld() {
  const world = createWorld(20261203);
  world.frozen = true;
  world.screen = 'market';
  world.phase = PHASE.rush;
  world.timer = 13.4;
  world.day = CANONICAL.day;
  world.wave = 3;
  world.chain = CANONICAL.chain;
  world.cash = CANONICAL.cash;
  world.reputation = CANONICAL.reputation;
  world.upgrades = UPGRADES.slice();
  world.crew = CREW.map((member) => ({ ...member }));
  stageStalls(world);
  stageLedger(world);
  stageCrowd(world);
  world.today = {
    arrived: CANONICAL.visitors,
    served: CANONICAL.served,
    walked: CANONICAL.walked,
    ring: CANONICAL.stallSales,
    walkedLoss: CANONICAL.walkLoss,
  };
  // the fourth ferry is still working its way down the gangway: half served, half already walked
  world.waveHeads = 34;
  world.waveArrived = 34;
  world.waveServed = 17;
  world.waveWalked = 17;
  world.waveLoss = CANONICAL.walkLoss;
  stageCoins(world);
  world.week = WEEK;
  world.toast = { text: '34 ABOARD — 17 WALKED', ttl: 2.2, tone: 'red', sub: '−$136 this ferry · one more walk-away breaks the ×3 chain' };
  world.visiting = false;
  return world;
}

/** Re-adds the day from its records and checks every printed line, for the headless run. */
export function checkCanonical(world = canonicalWorld()) {
  const books = world.books;
  const problems = [];
  if (books.stallSales !== CANONICAL.stallSales) problems.push(`stall sales ${books.stallSales} ≠ ${CANONICAL.stallSales}`);
  if (books.ferryFees !== CANONICAL.ferryFees) problems.push(`ferry fees ${books.ferryFees} ≠ ${CANONICAL.ferryFees}`);
  if (books.income !== CANONICAL.income) problems.push(`income ${books.income} ≠ ${CANONICAL.income}`);
  if (books.stockSpent !== CANONICAL.stockSpent) problems.push(`stock ${books.stockSpent} ≠ ${CANONICAL.stockSpent}`);
  if (books.wages !== CANONICAL.wages) problems.push(`wages ${books.wages} ≠ ${CANONICAL.wages}`);
  if (books.costs !== CANONICAL.costs) problems.push(`costs ${books.costs} ≠ ${CANONICAL.costs}`);
  if (books.walkAwayLoss !== CANONICAL.walkLoss) problems.push(`walk-away ${books.walkAwayLoss} ≠ ${CANONICAL.walkLoss}`);
  if (books.profit !== CANONICAL.profit) problems.push(`profit ${books.profit} ≠ ${CANONICAL.profit}`);
  if (books.endCash !== CANONICAL.cash) problems.push(`end cash ${books.endCash} ≠ ${CANONICAL.cash}`);
  if (books.served !== CANONICAL.served) problems.push(`served ${books.served} ≠ ${CANONICAL.served}`);
  if (books.visitors !== CANONICAL.visitors) problems.push(`visitors ${books.visitors} ≠ ${CANONICAL.visitors}`);
  if (books.served + books.walkAways !== books.visitors) problems.push(`served + walked ${books.served + books.walkAways} ≠ ${books.visitors}`);
  if (world.cash !== books.endCash) problems.push(`till ${world.cash} ≠ books ${books.endCash}`);
  if (world.waveServed + world.waveWalked !== world.waveHeads) problems.push(`wave ${world.waveServed}+${world.waveWalked} ≠ ${world.waveHeads} aboard`);
  if (world.today.arrived !== books.visitors) problems.push(`day arrivals ${world.today.arrived} ≠ books ${books.visitors}`);
  if (world.today.served + world.today.walked !== world.today.arrived) problems.push('day arrivals do not split into served + walked');
  if (world.today.walked !== books.walkAways) problems.push(`day walk-aways ${world.today.walked} ≠ books ${books.walkAways}`);
  const tops = world.sites.reduce((sum, site) => sum + site.walkedToday, 0);
  if (tops !== CANONICAL.walked) problems.push(`stall walk-aways ${tops} ≠ ${CANONICAL.walked}`);
  if (CROWD.walkBasket !== CANONICAL.walkPrice) problems.push(`walk basket ${CROWD.walkBasket} ≠ ${CANONICAL.walkPrice}`);
  if (SAVE.cash !== CANONICAL.cash) problems.push(`save cash ${SAVE.cash} ≠ ${CANONICAL.cash}`);
  if (WEEK.reduce((sum, d) => sum + d.profit, 0) !== CANONICAL.profit) problems.push(`week ${WEEK.reduce((sum, d) => sum + d.profit, 0)} ≠ day profit ${CANONICAL.profit}`);
  if (WEEK[WEEK.length - 1].profit !== CANONICAL.profit) problems.push(`week last day ${WEEK[WEEK.length - 1].profit} ≠ day profit ${CANONICAL.profit}`);
  if (world.floats.length !== 3 || world.coins.length !== 6) problems.push(`coin feedback ${world.floats.length} floats + ${world.coins.length} coins, expected 3 + 6`);
  return { ok: problems.length === 0, problems, books };
}
