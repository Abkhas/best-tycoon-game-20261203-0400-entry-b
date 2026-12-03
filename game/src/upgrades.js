// Twenty-four pier-wide upgrades, bought with cash between ferries. Each one moves a different
// number that the other levers already move — so a tip jar and a higher board price stack, and a
// sign board and the critic's reputation stack on the same crowd size.

export const UPGRADES = [
  { id: 'tipjar', name: 'TIP JAR', cost: 220, blurb: '+8% on every till ring', effect: { pricePct: 0.08 } },
  { id: 'chalkboard', name: 'CHALK PRICE BOARD', cost: 160, blurb: '+4% on every till ring', effect: { pricePct: 0.04 } },
  { id: 'bunting', name: 'PENNANT BUNTING', cost: 140, blurb: '+3 heads a ferry', effect: { crowdAdd: 3 } },
  { id: 'signboard', name: 'PIER SIGN BOARD', cost: 300, blurb: '+6 heads a ferry', effect: { crowdAdd: 6 } },
  { id: 'airstrip', name: 'ROAD-END FLAGS', cost: 220, blurb: '+4 heads a ferry', effect: { crowdAdd: 4 } },
  { id: 'shade', name: 'AWNING SHADE', cost: 180, blurb: 'queues wait 2s longer', effect: { patienceAdd: 2 } },
  { id: 'benches', name: 'QUEUE BENCHES', cost: 240, blurb: 'queues wait 3s longer', effect: { patienceAdd: 3 } },
  { id: 'waterjug', name: 'WATER JUG', cost: 120, blurb: 'queues wait 1s longer', effect: { patienceAdd: 1 } },
  { id: 'prep', name: 'PREP BENCH', cost: 380, blurb: '+10% serving speed', effect: { servePct: 0.1 } },
  { id: 'grinder', name: 'SHARP KNIFE SET', cost: 260, blurb: '+6% serving speed', effect: { servePct: 0.06 } },
  { id: 'twotill', name: 'SECOND TILL', cost: 420, blurb: '+12% serving speed', effect: { servePct: 0.12 } },
  { id: 'coldstore', name: 'COLD STORE', cost: 320, blurb: '+40 stock held at every stall', effect: { stockCapAdd: 40 } },
  { id: 'icebox', name: 'ICE BOX', cost: 200, blurb: '+20 stock held at every stall', effect: { stockCapAdd: 20 } },
  { id: 'crates', name: 'STACKED CRATES', cost: 150, blurb: '+12 stock held at every stall', effect: { stockCapAdd: 12 } },
  { id: 'bulk', name: 'BULK BUYING', cost: 280, blurb: 'stock costs $0.85 a unit', effect: { stockCostMult: 0.85 } },
  { id: 'contract', name: 'FERRY CONTRACT', cost: 340, blurb: 'ferry fee +$15 a docking', effect: { feeAdd: 15 } },
  { id: 'harbour', name: 'HARBOUR DEAL', cost: 260, blurb: 'ferry fee +$8 a docking', effect: { feeAdd: 8 } },
  { id: 'rentdeal', name: 'RENT BARGAIN', cost: 300, blurb: 'pier rent drops to $50', effect: { rentSet: 50 } },
  { id: 'roster', name: 'TIGHT ROSTER', cost: 320, blurb: 'crew wages −15%', effect: { wageMult: 0.85 } },
  { id: 'apprentice', name: 'APPRENTICE SCHEME', cost: 240, blurb: 'crew wages −8%', effect: { wageMult: 0.92 } },
  { id: 'greeter', name: 'QUEUE GREETER', cost: 260, blurb: 'the chain forgives $8 more a wave', effect: { cleanLossAdd: 8 } },
  { id: 'charm', name: 'OFF-DUTY CHARM', cost: 300, blurb: 'the chain forgives $10 more a wave', effect: { cleanLossAdd: 10 } },
  { id: 'review', name: 'FREE TEAKETTLE', cost: 190, blurb: 'the critic scores 6 higher', effect: { criticAdd: 6 } },
  { id: 'poster', name: 'PIER POSTER', cost: 210, blurb: 'the critic scores 4 higher, reputation +2', effect: { criticAdd: 4, reputationAdd: 2 } },
];

export function upgradeById(id) {
  return UPGRADES.find((upgrade) => upgrade.id === id) ?? null;
}

/** The sum of one effect key over everything bought — the pier's current standing bonus. */
export function upgradeBonus(bought, key) {
  let total = 0;
  for (const id of bought) {
    const upgrade = upgradeById(id);
    if (upgrade && typeof upgrade.effect[key] === 'number') total += upgrade.effect[key];
  }
  return total;
}
