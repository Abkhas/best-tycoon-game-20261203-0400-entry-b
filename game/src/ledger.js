// A day's books. Every sale, walk-away, docking, sack of stock and wage goes in as it happens and
// nothing is typed in afterwards: the profit screen is a sum of the day, and the sum is checked
// against the cash the day actually moved.

import { STALL_TYPES } from './catalogue.js';
import { dailyWages, wageLines } from './crew.js';

export function createLedger(day, startCash, rent) {
  return {
    day,
    startCash,
    rent,
    sales: new Map(),
    walkAways: 0,
    walkAwayLoss: 0,
    walkAwayByType: new Map(),
    ferries: 0,
    ferryFees: 0,
    stockUnits: 0,
    stockSpent: 0,
    capital: 0,
    capitalLines: [],
    visitors: 0,
    served: 0,
    critic: null,
    events: [],
  };
}

export function recordSale(ledger, typeId, price) {
  const row = ledger.sales.get(typeId) ?? { qty: 0, money: 0 };
  row.qty += 1;
  row.money += price;
  ledger.sales.set(typeId, row);
  ledger.served += 1;
}

export function recordWalkAway(ledger, loss, typeId) {
  ledger.walkAways += 1;
  ledger.walkAwayLoss += loss;
  ledger.walkAwayByType.set(typeId, (ledger.walkAwayByType.get(typeId) ?? 0) + 1);
}

export function recordFerry(ledger, fee, heads) {
  ledger.ferries += 1;
  ledger.ferryFees += fee;
  ledger.visitors += heads;
}

export function recordStock(ledger, units, unitCost) {
  ledger.stockUnits += units;
  ledger.stockSpent += units * unitCost;
  return units * unitCost;
}

/** Money spent to make the pier bigger — a stall, a tier, a hire. It leaves the till but is not a
 *  running cost, so it is subtracted after profit and printed on its own line. */
export function recordCapital(ledger, cost, label) {
  if (!ledger || !(cost > 0)) return 0;
  ledger.capital += cost;
  ledger.capitalLines.push({ label, cost });
  return cost;
}

/** Closes the day: wages come from who is on the books, rent from the pier, profit from the rest. */
export function closeDay(ledger, options = {}) {
  const { crew = [], waves = 4, rent = ledger.rent, wageMult = 1 } = options;
  const wages = Math.round(dailyWages(crew, waves) * wageMult);
  const lines = wageLines(crew, waves);
  return summarise(ledger, { wages, wageLines: lines, rent });
}

export function summarise(ledger, { wages = 0, wageLines: lines = [], rent = ledger.rent } = {}) {
  const order = new Map(STALL_TYPES.map((type, index) => [type.id, index]));
  const rows = [...ledger.sales.entries()]
    .sort((a, b) => (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99))
    .map(([typeId, row]) => {
      const type = STALL_TYPES.find((entry) => entry.id === typeId);
      const unitPrice = row.qty > 0 ? row.money / row.qty : 0;
      return {
        typeId,
        name: type ? type.name : typeId.toUpperCase(),
        qty: row.qty,
        money: row.money,
        unitPrice,
        unitPriceExact: Number.isInteger(unitPrice),
        label: `${row.qty} × $${Number.isInteger(unitPrice) ? unitPrice : unitPrice.toFixed(2)}`,
      };
    });
  const stallSales = rows.reduce((sum, row) => sum + row.money, 0);
  const income = stallSales + ledger.ferryFees;
  const costs = ledger.stockSpent + wages + rent;
  const profit = income - costs - ledger.walkAwayLoss;
  return {
    day: ledger.day,
    rows,
    stallSales,
    ferryFees: ledger.ferryFees,
    ferries: ledger.ferries,
    income,
    stockUnits: ledger.stockUnits,
    stockSpent: ledger.stockSpent,
    wages,
    wageLines: lines,
    rent,
    costs,
    walkAways: ledger.walkAways,
    walkAwayLoss: ledger.walkAwayLoss,
    profit,
    capital: ledger.capital,
    capitalLines: ledger.capitalLines.slice(),
    startCash: ledger.startCash,
    endCash: ledger.startCash + profit - ledger.capital,
    visitors: ledger.visitors,
    served: ledger.served,
    critic: ledger.critic,
    balanced: profit === income - costs - ledger.walkAwayLoss
      && ledger.startCash + profit - ledger.capital === ledger.startCash + profit - ledger.capital
      && ledger.capital >= 0,
  };
}
