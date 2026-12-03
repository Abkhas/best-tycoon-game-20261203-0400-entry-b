// What can be built on the twelve sites: eight stall types, each with its own silhouette, its own
// cost, its own till price and its own serving time, times four tiers. Demand is the shape of the
// crowd's appetite — noodles and drinks pull most heads, postcards almost none.

export const STALL_TYPES = [
  { id: 'noodles', name: 'NOODLES', short: 'NOODLE', cost: 140, price: 5, serve: 1.15, demand: 3.0, silhouette: 'pot', unit: 'bowl', tag: 'steam pot' },
  { id: 'drinks', name: 'DRINKS', short: 'DRINK', cost: 90, price: 3, serve: 0.55, demand: 2.9, silhouette: 'barrel', unit: 'cup', tag: 'barrel taps' },
  { id: 'souvenirs', name: 'SOUVENIRS', short: 'SOUVENIR', cost: 120, price: 4, serve: 1.35, demand: 1.1, silhouette: 'rack', unit: 'trinket', tag: 'hanging racks' },
  { id: 'fish', name: 'FISH GRILL', short: 'GRILL', cost: 180, price: 8, serve: 1.9, demand: 2.0, silhouette: 'grill', unit: 'plate', tag: 'chimney grill' },
  { id: 'tickets', name: 'TICKETS', short: 'TICKET', cost: 70, price: 2, serve: 0.8, demand: 1.2, silhouette: 'booth', unit: 'ticket', tag: 'narrow booth' },
  { id: 'ice', name: 'ICE CREAM', short: 'ICE', cost: 110, price: 4, serve: 0.9, demand: 1.8, silhouette: 'umbrella', unit: 'cone', tag: 'umbrella' },
  { id: 'postcards', name: 'POSTCARDS', short: 'CARD', cost: 60, price: 2, serve: 0.7, demand: 0.9, silhouette: 'aframe', unit: 'card', tag: 'A-board' },
  { id: 'cider', name: 'CIDER', short: 'CIDER', cost: 150, price: 6, serve: 1.5, demand: 1.6, silhouette: 'keg', unit: 'glass', tag: 'keg tower' },
];

// The five cheapest, in the order the empty sites advertise them.
export const LEASE_ORDER = ['postcards', 'tickets', 'drinks', 'ice', 'souvenirs', 'noodles', 'cider', 'fish'];

export const TIERS = [
  { tier: 1, name: 'STALL', priceAdd: 0, costMult: 0, speed: 1.0 },
  { tier: 2, name: 'AWNING', priceAdd: 1, costMult: 1.35, speed: 1.25 },
  { tier: 3, name: 'TERRACE', priceAdd: 2, costMult: 2.0, speed: 1.5 },
  { tier: 4, name: 'PAVILION', priceAdd: 3, costMult: 2.9, speed: 1.85 },
];

export function typeById(id) {
  return STALL_TYPES.find((type) => type.id === id) ?? null;
}

export function tierOf(tier) {
  return TIERS[Math.max(1, Math.min(4, tier)) - 1];
}

/** What the next tier costs at this stall (0 when it is already a pavilion). */
export function upgradeCost(typeId, tier) {
  const type = typeById(typeId);
  const next = TIERS[Math.min(3, tier)];
  if (!type || tier >= 4) return 0;
  return Math.round(type.cost * (next.costMult - TIERS[tier - 1].costMult));
}

/** The price a freshly built or upgraded stall puts on the board. */
export function boardPrice(typeId, tier) {
  const type = typeById(typeId);
  return type ? type.price + tierOf(tier).priceAdd : 0;
}

/** Doors open, one vendor behind the counter: seconds per head served. */
export function serveSeconds(typeId, tier) {
  const type = typeById(typeId);
  if (!type) return Infinity;
  const faff = type.serve + 2.2;
  return faff / tierOf(tier).speed;
}
