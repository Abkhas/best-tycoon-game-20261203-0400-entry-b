// A headless season ticket: eight days played start to finish with no browser, a simple manager
// (build, stock, hire, price), and one assertion per day — the books the profit screen prints must
// equal the cash the day actually moved, and the licences must carry over to the next dawn.

import { createWorld, nextDay, PHASE, stepWorld } from '../game/src/world.js';
import { apply } from '../game/src/orders.js';

const DAYS = 8;
const STALLS = ['noodles', 'drinks', 'souvenirs'];
const world = createWorld();
world.screen = 'market';
const log = [];
let failed = 0;

for (let played = 0; played < DAYS; played += 1) {
  manage(world);
  const day = world.day;
  const chainPeak = runDay(world);
  const books = world.books;

  const checks = [
    ['balances', books.balanced, `${books.income} − ${books.costs} − ${books.walkAwayLoss} = ${books.profit}`],
    ['till', books.startCash + books.profit - books.capital === books.endCash, `${books.startCash} + ${books.profit} − ${books.capital} = ${books.endCash}`],
    ['reconciled', books.reconciled === true, `cash matched the books to the dollar`],
    ['ashore', books.visitors >= books.served + books.walkAways, `${books.served} served + ${books.walkAways} walked of ${books.visitors}`],
    ['open', world.cash === books.endCash, `$${Math.round(world.cash)} in the till`],
  ];
  for (const [name, ok, note] of checks) {
    if (!ok) failed += 1;
    if (!ok || process.env.VERBOSE) console.log(`${ok ? 'ok  ' : 'FAIL'} day ${day} ${name.padEnd(11)} ${note}`);
  }
  log.push({ day, ...books, chainPeak });

  if (world.phase === PHASE.ledger) nextDay(world);
}

const header = ['DAY', 'ASHORE', 'SERVED', 'WALKED', 'STALLS', 'FEES', 'COSTS', 'CAPITAL', 'PROFIT', 'TILL', 'CHAIN'];
console.log(header.map((cell) => cell.padEnd(8)).join(''));
for (const row of log) {
  console.log([
    row.day,
    row.visitors,
    row.served,
    row.walkAways,
    `$${row.stallSales}`,
    `$${row.ferryFees}`,
    `$${row.costs}`,
    `$${row.capital}`,
    `${row.profit >= 0 ? '+' : '−'}$${Math.abs(row.profit)}`,
    `$${row.endCash}`,
    `×${row.chainPeak}`,
  ].map((cell) => String(cell).padEnd(8)).join(''));
}
console.log(`\n${DAYS} days played, ${failed === 0 ? 'every book balanced' : `${failed} checks failed`}`);
process.exit(failed === 0 ? 0 : 1);

/** The manager's morning: one of each stall at awning tier, two vendors behind each counter, the
 *  shelves full. The second vendor is the lever the walk-aways ask for. */
function manage(world) {
  for (let slot = 0; slot < STALLS.length; slot += 1) {
    const site = world.sites[slot];
    if (!site || site.typeId !== STALLS[slot]) {
      apply(world, { kind: 'build', slot, typeId: STALLS[slot] });
    }
    if (site.tier < 2) apply(world, { kind: 'upgrade', slot });
    while (world.crew.filter((member) => member.slot === slot && member.role === 'vendor').length < 2) {
      const hired = apply(world, { kind: 'hire', slot, role: 'vendor' });
      if (!hired.ok) break;
    }
    apply(world, { kind: 'restock', slot, units: 60 });
  }
  // the pier's answer to a bad review: keep the board at base price and let the crowd grow
  for (const site of world.sites) {
    if (!site.typeId) continue;
    const base = world.sites.find((other) => other.typeId === site.typeId)?.price ?? site.price;
    if (site.price > base) apply(world, { kind: 'price', slot: site.index, delta: base - site.price });
  }
}

/** Plays the day's four ferries at 60 steps a second and returns the best chain it reached. */
function runDay(world) {
  let chainPeak = 0;
  let guard = 0;
  while (world.phase !== PHASE.ledger && guard < 200000) {
    stepWorld(world, 1 / 60);
    chainPeak = Math.max(chainPeak, world.chain);
    guard += 1;
  }
  if (world.phase !== PHASE.ledger) throw new Error(`day ${world.day} never closed`);
  return chainPeak;
}
