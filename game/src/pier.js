// The twelve sites on Pier 4: eight stall plots in the market row, and four mooring berths
// on the upper deck. A site is empty, or a stall with a tier, a board price, stock, a queue
// and whoever is standing behind the counter. Build, upgrade, restock, staff, price and shut are all
// edits to these objects — the simulation reads nothing else. The berths (sites 8–11) are
// mooring plots: they show on the pier and in the plot view, but the market row is where a
// stall is built, so no order builds on a berth.

import { SCENE, STOCK, SERVING } from './config.js';
import { boardPrice, serveSeconds, tierOf, typeById, upgradeCost } from './catalogue.js';
import { vendorsAt } from './crew.js';

export const SITE_COUNT = 12;

/** The four mooring berths on the upper deck: sites 8–11, drawn as berth boards, not stalls. */
export const BERTH_START = 8;
export const isBerth = (site) => site.index >= BERTH_START;

export function createSites() {
  return Array.from({ length: SITE_COUNT }, (_, index) => ({
    index,
    typeId: null,
    tier: 0,
    open: false,
    price: 0,
    stock: 0,
    cap: 0,
    queue: [],
    servedToday: 0,
    ringToday: 0,
    walkedToday: 0,
    serveTimer: 0,
    busy: 0,
  }));
}

export const siteX = (index) => SCENE.slotLeft + index * SCENE.slotPitch;
export const siteCentre = (index) => siteX(index) + SCENE.slotWidth / 2;
export const isBuilt = (site) => site.typeId !== null;

/** Price actually rung up at the till, after the tip-jar style upgrades. */
export function tillPrice(site, pricePct = 0) {
  return Math.round(site.price * (1 + pricePct));
}

export function buildCost(typeId) {
  const type = typeById(typeId);
  return type ? type.cost : 0;
}

export function capacityOf(site, stockCapAdd = 0) {
  if (!isBuilt(site)) return 0;
  return STOCK.baseCap + STOCK.capPerTier * (site.tier - 1) + stockCapAdd;
}

export function build(site, typeId, stockCapAdd = 0) {
  const type = typeById(typeId);
  if (!type || isBuilt(site)) return 0;
  site.typeId = typeId;
  site.tier = 1;
  site.price = boardPrice(typeId, 1);
  site.open = true;
  site.stock = 0;
  site.cap = capacityOf(site, stockCapAdd);
  return type.cost;
}

export function upgrade(site, stockCapAdd = 0) {
  if (!isBuilt(site) || site.tier >= 4) return 0;
  const cost = upgradeCost(site.typeId, site.tier);
  site.tier += 1;
  site.price = boardPrice(site.typeId, site.tier);
  site.cap = capacityOf(site, stockCapAdd);
  return cost;
}

/** Heads served per second at this counter: vendors × tier × rush chain × the pier's prep bonus. */
export function serveRate(site, crew, context = {}) {
  const { rushSpeed = 1, servePct = 0 } = context;
  if (!isBuilt(site) || !site.open) return 0;
  const vendors = vendorsAt(crew, site.index);
  if (vendors === 0 || site.stock <= 0) return 0;
  const perHead = serveSeconds(site.typeId, site.tier) / (1 + servePct);
  return (vendors / perHead) * rushSpeed;
}

export function addStock(site, units, stockCapAdd = 0) {
  site.cap = capacityOf(site, stockCapAdd);
  const taken = Math.min(units, Math.max(0, site.cap - site.stock));
  site.stock += taken;
  return taken;
}

/** Where a queued head stands: five abreast in front of the counter, then rows behind them. */
export function queueSpot(index, place) {
  const row = Math.min(2, Math.floor(place / 5));
  const across = place % 5;
  const x = siteX(index) + 22 + across * 22 + (row === 2 ? (place % 3) * 6 - 6 : 0);
  return { x, y: 690 - row * 26 };
}

export function tierLabel(site) {
  return isBuilt(site) ? tierOf(site.tier).name : 'FOR LEASE';
}

export function serveSecondsAt(site) {
  return isBuilt(site) ? serveSeconds(site.typeId, site.tier) : Infinity;
}

export { SERVING };
