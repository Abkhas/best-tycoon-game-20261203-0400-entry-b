// The pier itself: the day's clock, the ferry timetable, the till, the rush chain, the critic's
// ride and the books. Everything the player changes (orders.js) and everything the screen draws
// (render-*.js) reads this one object, and it runs headless so the same rules can be played out
// without a browser.

import { CRITIC, CROWD, DAY, HUD, REPUTATION, RUSH, SAVE, STOCK } from './config.js';
import { typeById } from './catalogue.js';
import { closeDay, createLedger, recordCapital, recordFerry, recordSale, recordStock, recordWalkAway } from './ledger.js';
import { dailyWages } from './crew.js';
import { addStock, build, capacityOf, createSites, isBuilt, serveRate, siteCentre, tillPrice, upgrade } from './pier.js';
import { crowdFor, ferryName, isCriticFerry } from './ferry.js';
import { criticScore, reputationAfter } from './critic.js';
import { chooseStall, createVisitor, joinQueue, leaveQueue, pickWant, queueTargets, resetVisitorIds, sendOff, stepCrowd } from './crowd.js';
import { upgradeBonus } from './upgrades.js';
import { clamp, seeded } from './draw.js';

export const PHASE = {
  idle: 'idle',
  window: 'window',
  docking: 'docking',
  rush: 'rush',
  clearing: 'clearing',
  ledger: 'ledger',
};

export function createWorld(seed = 20261203) {
  const world = {
    seed,
    rand: seeded(seed),
    screen: 'title',
    phase: PHASE.idle,
    clock: 0,
    day: SAVE.day,
    cash: SAVE.cash,
    reputation: SAVE.reputation,
    sites: createSites(),
    crew: [],
    upgrades: [],
    visitors: new Map(),
    coins: [],
    floats: [],
    ledger: null,
    books: null,
    wave: 0,
    chain: 0,
    timer: 0,
    dock: 0,
    pending: 0,
    spawnTimer: 0,
    waveHeads: 0,
    waveArrived: 0,
    waveServed: 0,
    waveWalked: 0,
    waveLoss: 0,
    today: { arrived: 0, served: 0, walked: 0, ring: 0, walkedLoss: 0 },
    lastWave: null,
    critic: null,
    visiting: false,
    toast: { text: '', ttl: 0, tone: 'ink', sub: '' },
    shake: 0,
    frozen: false,
  };
  world.onWalkAway = (visitor, reason) => walkAway(world, visitor, reason);
  world.barkersAt = (index) => world.crew.filter((member) => member.slot === index && member.role === 'barker').length;
  resetVisitorIds();
  startDay(world, SAVE.day);
  return world;
}

export function say(world, text, tone = 'ink', sub = '') {
  world.toast = { text, tone, sub, ttl: 2.8 };
}

export const pricePct = (world) => upgradeBonus(world.upgrades, 'pricePct');
export const stockUnitCost = (world) => Math.max(0.5, STOCK.unitCost * (1 - upgradeBonus(world.upgrades, 'stockCostMult')));
export const stockCapAdd = (world) => upgradeBonus(world.upgrades, 'stockCapAdd');
export const rentFor = (world) => upgradeBonus(world.upgrades, 'rentSet') || DAY.rent;
export const wageMult = (world) => 1 + upgradeBonus(world.upgrades, 'wageMult');
export const patienceBonus = (world) => upgradeBonus(world.upgrades, 'patienceAdd');
export const crowdAdd = (world) => upgradeBonus(world.upgrades, 'crowdAdd');
export const ferryFee = (world) => DAY.ferryFee + upgradeBonus(world.upgrades, 'feeAdd');

/** The chain's speed multiplier and the pier's prep bonus — what makes a counter faster. */
export function wheelhouse(world) {
  return {
    rushSpeed: RUSH.speed[clamp(world.chain, 0, 3)],
    servePct: upgradeBonus(world.upgrades, 'servePct'),
  };
}

export function headsToday(world) {
  let total = 0;
  for (let wave = 0; wave < DAY.waves; wave += 1) {
    total += crowdFor({ day: world.day, wave, reputation: world.reputation, crowdAdd: crowdAdd(world), critic: isCriticFerry(world.day, wave) });
  }
  return total;
}

export function startDay(world, day) {
  world.day = day;
  world.wave = 0;
  world.chain = 0;
  world.phase = PHASE.window;
  world.timer = DAY.windowSeconds;
  world.dock = 0;
  world.visiting = false;
  world.ledger = createLedger(day, world.cash, rentFor(world));
  world.visitors.clear();
  world.coins.length = 0;
  world.floats.length = 0;
  world.today = { arrived: 0, served: 0, walked: 0, ring: 0, walkedLoss: 0 };
  world.critic = null;
  world.books = null;
  world.lastWave = null;
  world.cash -= rentFor(world);
  say(world, `DAY ${day} — RENT $${rentFor(world)}`, 'ink', `${DAY.waves} ferries on the timetable`);
}

export function beginDock(world) {
  if (world.phase !== PHASE.window) return;
  world.dock = 0;
  world.phase = PHASE.docking;
  world.timer = DAY.dockSeconds;
}

export function beginRush(world) {
  const critic = isCriticFerry(world.day, world.wave);
  const heads = crowdFor({ day: world.day, wave: world.wave, reputation: world.reputation, crowdAdd: crowdAdd(world), critic });
  world.phase = PHASE.rush;
  world.timer = DAY.rushSeconds;
  world.pending = heads;
  world.spawnTimer = 0;
  world.waveHeads = heads;
  world.waveArrived = 0;
  world.waveServed = 0;
  world.waveWalked = 0;
  world.waveLoss = 0;
  world.visiting = critic;
  const fee = ferryFee(world);
  world.cash += fee;
  if (world.ledger) recordFerry(world.ledger, fee, heads);
  if (!world.frozen) {
    for (const site of world.sites) {
      if (!isBuilt(site) || !site.open) continue;
      const runner = world.crew.filter((member) => member.slot === site.index && member.role === 'runner').length;
      if (runner > 0) {
        const taken = addStock(site, STOCK.runnerUnits * runner, stockCapAdd(world));
        if (taken > 0) {
          const spent = recordStock(world.ledger, taken, stockUnitCost(world));
          world.cash -= spent;
        }
      }
    }
  }
  say(
    world,
    `${ferryName(world.day, world.wave)} IN — ${heads} ABOARD`,
    critic ? 'red' : 'green',
    critic ? 'THE CRITIC IS RIDING THIS ONE' : `FERRY ${world.wave + 1} OF ${DAY.waves}`,
  );
}

export function spawnHeads(world, dt) {
  if (world.pending <= 0) return;
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0) return;
  world.spawnTimer = 4.6 / Math.max(1, world.waveHeads);
  const want = pickWant(world, world.rand);
  const visitor = createVisitor(want, world.rand, patienceBonus(world));
  world.visitors.set(visitor.id, visitor);
  world.pending -= 1;
  world.waveArrived += 1;
  world.today.arrived += 1;
  const site = chooseStall(world, want);
  if (site) {
    visitor.path.push({ x: 1146, y: 704 });
    joinQueue(world, visitor, site);
  } else {
    visitor.state = 'browsing';
    visitor.waited = 0;
    visitor.path = [{ x: 1120 + world.rand() * 60, y: 708 }];
    visitor.targetX = 1080 + world.rand() * 80;
    visitor.targetY = 706;
  }
}

export function serveStep(world, dt) {
  const context = wheelhouse(world);
  for (const site of world.sites) {
    if (!isBuilt(site) || !site.open) {
      site.serveTimer = 0;
      site.busy = 0;
      continue;
    }
    const rate = serveRate(site, world.crew, context);
    site.busy = rate > 0 ? clamp(site.serveTimer, 0, 1) : 0;
    if (rate <= 0) continue;
    site.serveTimer += dt * rate;
    while (site.serveTimer >= 1 && site.queue.length > 0) {
      site.serveTimer -= 1;
      serveHead(world, site);
    }
    if (site.queue.length === 0) site.serveTimer = Math.min(site.serveTimer, 0.98);
  }
}

export function serveHead(world, site) {
  const id = site.queue.shift();
  const visitor = world.visitors.get(id);
  const price = tillPrice(site, pricePct(world));
  world.cash += price;
  site.ringToday += price;
  site.servedToday += 1;
  site.stock = Math.max(0, site.stock - 1);
  world.today.served += 1;
  world.today.ring += price;
  world.waveServed += 1;
  if (world.ledger) recordSale(world.ledger, site.typeId, price);
  if (visitor) {
    visitor.carried = true;
    sendOff(world, visitor, 'served');
  }
  queueTargets(site, world.visitors);
  const x = siteCentre(site.index);
  world.coins.push({ x, y: 604, t: 0, spin: world.rand() * 6.28 });
  world.floats.push({ x, y: 592, text: `+$${price}`, tone: 'green', ttl: 1.1, t: 0 });
}

export function walkAway(world, visitor, reason) {
  const site = visitor.stall >= 0 ? world.sites[visitor.stall] : null;
  const type = typeById(visitor.want);
  const price = site && isBuilt(site) && site.open ? tillPrice(site, pricePct(world)) : type.price;
  const loss = price + CROWD.walkAwayExtra;
  world.cash -= loss;
  world.today.walked += 1;
  world.today.walkedLoss += loss;
  world.waveWalked += 1;
  world.waveLoss += loss;
  if (site) {
    site.walkedToday += 1;
    if (site.queue.includes(visitor.id)) leaveQueue(site, visitor, world.visitors);
  }
  if (world.ledger) recordWalkAway(world.ledger, loss, visitor.want);
  sendOff(world, visitor, 'walked');
  world.floats.push({ x: visitor.x, y: visitor.y - 54, text: `−$${loss}`, tone: 'red', ttl: 1.5, t: 0 });
  if (reason === 'no-stall') say(world, `NO ${type.short} COUNTER — −$${loss}`, 'red', 'that head left the pier');
}

export function endRush(world) {
  world.phase = PHASE.clearing;
  world.timer = DAY.clearingSeconds;
  world.pending = 0;
  // a half-spawned head left on the ramp would hold the clearing phase open for ever
  world.spawnTimer = 0;
  const clean = world.waveLoss <= RUSH.cleanLoss + upgradeBonus(world.upgrades, 'cleanLossAdd');
  const before = world.chain;
  world.chain = clean ? Math.min(RUSH.maxChain, world.chain + 1) : 0;
  world.lastWave = {
    wave: world.wave,
    heads: world.waveHeads,
    served: world.waveServed,
    walked: world.waveWalked,
    loss: world.waveLoss,
    clean,
    chainBefore: before,
    chainAfter: world.chain,
  };
  if (world.frozen) return;
  if (clean) say(world, `CLEAN WAVE — CHAIN ×${RUSH.speed[world.chain]}`, 'gold', `counters serve ×${RUSH.speed[world.chain]} on the next ferry`);
  else say(world, `CHAIN BROKEN — ${world.waveWalked} WALKED`, 'red', `−$${world.waveLoss} this wave · back to ×1`);
  if (isCriticFerry(world.day, world.wave)) reviewPier(world);
}

export function priceGapAt(world) {
  let gap = 0;
  for (const site of world.sites) {
    if (!isBuilt(site) || !site.open) continue;
    gap = Math.max(gap, tillPrice(site, pricePct(world)) - typeById(site.typeId).price);
  }
  return gap;
}

export function reviewPier(world) {
  const scored = criticScore({
    servedRate: world.waveHeads > 0 ? world.waveServed / world.waveHeads : 0,
    walkRate: world.waveHeads > 0 ? world.waveWalked / world.waveHeads : 0,
    priceGap: priceGapAt(world),
    criticAdd: upgradeBonus(world.upgrades, 'criticAdd'),
  });
  const moved = reputationAfter(world.reputation, scored.score);
  world.reputation = moved.after;
  world.critic = { score: scored.score, line: scored.line, move: moved.move, after: moved.after, day: world.day };
  if (world.ledger) world.ledger.critic = world.critic;
  say(world, `CRITIC SCORES ${scored.score}`, scored.score >= 50 ? 'green' : 'red', `reputation ${moved.move >= 0 ? '+' : '−'}${Math.abs(moved.move)} → ${moved.after}`);
}

/**
 * What the critic would score if she were riding right now. She scores a ferry, not a day, so while
 * a wave is running the wave is the basis; between ferries the day's numbers stand in for it.
 */
function scoringBasis(world) {
  const waveLive = world.waveHeads > 0 && (world.phase === PHASE.rush || world.phase === PHASE.clearing);
  if (waveLive) {
    return { heads: Math.max(1, world.waveHeads), served: world.waveServed, walked: world.waveWalked, basis: 'ferry' };
  }
  return { heads: Math.max(1, world.today.arrived), served: world.today.served, walked: world.today.walked, basis: 'day' };
}

/** The score the pier is heading for right now — the number the critic panel prints. */
export function projection(world) {
  const basis = scoringBasis(world);
  const servedRate = basis.served / basis.heads;
  const walkRate = basis.walked / basis.heads;
  const scored = criticScore({ servedRate, walkRate, priceGap: priceGapAt(world), criticAdd: upgradeBonus(world.upgrades, 'criticAdd') });
  return { ...scored, servedRate, walkRate, arrived: basis.heads, basis: basis.basis };
}

/**
 * What one order would do to the rest of the day: a second vendor cuts the walk-away rate, a
 * higher board price raises it, and both feed the same critic score and the same crowd tomorrow.
 */
export function forecast(world, { extraVendors = 0, priceDelta = 0 } = {}) {
  const basis = scoringBasis(world);
  const baseWalk = basis.walked / basis.heads;
  const walkRate = clamp(baseWalk * (1 - 0.34 * extraVendors) * (1 + 0.16 * Math.max(0, priceDelta)), 0, 1);
  const scored = criticScore({
    servedRate: 1 - walkRate,
    walkRate,
    priceGap: priceGapAt(world) + Math.max(0, priceDelta),
    criticAdd: upgradeBonus(world.upgrades, 'criticAdd'),
  });
  const moved = reputationAfter(world.reputation, scored.score);
  return {
    score: scored.score,
    walked: Math.round(walkRate * basis.heads),
    reputation: moved.after,
    move: moved.move,
    crowdDelta: Math.round((moved.after - world.reputation) / CROWD.reputationDivisor),
  };
}

export function finishWave(world) {
  world.dock = 0;
  if (world.wave >= DAY.waves - 1) {
    closeBooks(world);
    return;
  }
  world.wave += 1;
  world.phase = PHASE.window;
  world.timer = DAY.windowSeconds;
  world.visiting = false;
}

export function closeBooks(world) {
  world.phase = PHASE.ledger;
  world.screen = 'ledger';
  world.books = closeDay(world.ledger, { crew: world.crew, waves: DAY.waves, rent: rentFor(world), wageMult: wageMult(world) });
  // wages are settled out of the till as the books close, so the till before that payment is the
  // books plus the wage bill; any other gap means a coin moved without the ledger seeing it
  world.books.reconciled = Math.abs(world.cash - world.books.wages - world.books.endCash) < 0.001;
  world.cash = world.books.endCash;
  world.books.licence = world.day >= 30 ? world.cash >= 5000 : null;
  world.chain = 0;
}

export function nextDay(world) {
  startDay(world, world.day + 1);
  world.screen = 'market';
}

export function stepWorld(world, dt) {
  world.clock += dt;
  if (world.toast.ttl > 0) world.toast.ttl -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);
  for (const coin of world.coins) coin.t += dt;
  if (world.coins.length > 0) world.coins = world.coins.filter((coin) => coin.t < 0.8);
  for (const float of world.floats) float.t += dt;
  if (world.floats.length > 0) world.floats = world.floats.filter((float) => float.t < float.ttl);

  if (world.phase === PHASE.window) {
    world.timer -= dt;
    if (world.timer <= 0) beginDock(world);
  } else if (world.phase === PHASE.docking) {
    world.dock = Math.min(1, world.dock + dt / DAY.dockSeconds);
    world.timer -= dt;
    if (world.dock >= 1) beginRush(world);
  } else if (world.phase === PHASE.rush) {
    world.timer -= dt;
    spawnHeads(world, dt);
    if (world.timer <= 0) endRush(world);
  } else if (world.phase === PHASE.clearing) {
    world.timer -= dt;
    if (world.timer <= 0 && world.spawnTimer <= 0) finishWave(world);
  }

  if (world.phase === PHASE.rush || world.phase === PHASE.clearing) {
    serveStep(world, dt);
    stepCrowd(world, dt);
  }
}

export function buildAt(world, site, typeId) {
  const cost = build(site, typeId, stockCapAdd(world));
  if (cost > 0) {
    world.cash -= cost;
    recordCapital(world.ledger, cost, `${typeById(typeId).name} AT SITE ${site.index + 1}`);
    say(world, `${typeById(typeId).name} BUILT — $${cost}`, 'ink', 'stock it before the next ferry');
  }
  return cost;
}

export function upgradeAt(world, site) {
  const cost = upgrade(site, stockCapAdd(world));
  if (cost > 0) {
    world.cash -= cost;
    recordCapital(world.ledger, cost, `SITE ${site.index + 1} TIER ${site.tier}`);
  }
  return cost;
}

export function restock(world, site, units) {
  const taken = addStock(site, units, stockCapAdd(world));
  const spent = recordStock(world.ledger, taken, stockUnitCost(world));
  world.cash -= spent;
  return { taken, spent };
}

export function shutStall(world, site) {
  site.open = false;
  const ids = site.queue.slice();
  site.queue.length = 0;
  for (const id of ids) {
    const visitor = world.visitors.get(id);
    if (visitor && visitor.state === 'queued') walkAway(world, visitor, 'closed');
  }
}

export { capacityOf, crowdFor, CRITIC, HUD, REPUTATION, typeById };
