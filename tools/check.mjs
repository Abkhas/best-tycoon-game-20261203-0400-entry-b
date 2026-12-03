// Headless self-check: the canonical day must balance to the last dollar, and the critic panel must
// print the spread the cover shows (27 now, 42 with a second vendor, 6 at an $8 board).

import { canonicalWorld, checkCanonical } from '../game/src/canonical-day.js';
import { forecast, projection } from '../game/src/world.js';
import { reputationAfter } from '../game/src/critic.js';
import { apply } from '../game/src/orders.js';

const world = canonicalWorld();
const check = checkCanonical(world);
const now = projection(world);
const vendor = forecast(world, { extraVendors: 1 });
const dearer = forecast(world, { priceDelta: 2 });
const idle = reputationAfter(world.reputation, now.score).after;

const rows = [
  ['balance', check.ok, check.problems.join('; ') || 'income − costs − loss = profit, start + profit = till'],
  ['books', check.books.profit === 214 && check.books.endCash === 3214, `$${check.books.endCash} after $${check.books.profit} profit`],
  ['basis', now.basis === 'ferry' && now.arrived === 34, `${now.arrived} aboard this ferry`],
  ['critic now', now.score === 27, `${now.score}`],
  ['critic +vendor', vendor.score === 42 && vendor.walked === 11 && vendor.reputation === 46 && idle === 39, `${vendor.score} (was ${now.score}), ${vendor.walked} walk (was 17), rep 50 → 46 (idle 39)`],
  ['critic dearer', dearer.score === 6 && dearer.walked === 22 && dearer.reputation === 32, `${dearer.score} (was ${now.score}), ${dearer.walked} walk, rep → ${dearer.reputation}`],
  ['orders', orderCheck(world), 'build / upgrade / price / restock / hire all move the world'],
];

let failed = 0;
for (const [name, ok, note] of rows) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(14)} ${note}`);
}
console.log(`\n${rows.length - failed}/${rows.length} checks passed`);
process.exit(failed === 0 ? 0 : 1);

function orderCheck(source) {
  const world = canonicalWorld();
  world.frozen = false;
  world.cash = 5000;
  const built = apply(world, { kind: 'build', slot: 4, typeId: 'tickets' });
  const up = apply(world, { kind: 'upgrade', slot: 4 });
  const price = apply(world, { kind: 'price', slot: 0, delta: 2 });
  const stock = apply(world, { kind: 'restock', slot: 0, units: 40 });
  const hire = apply(world, { kind: 'hire', role: 'vendor', slot: 0 });
  const crew = world.crew.length === source.crew.length + 1;
  const dearer = world.sites[0].price === source.sites[0].price + 2;
  return built.ok && up.ok && price.ok && stock.ok && hire.ok && crew && dearer;
}
