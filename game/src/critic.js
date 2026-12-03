// The critic ferry: a scheduled, double-size wave that scores the pier on what it actually got —
// how many heads were served, how many walked off, what the board was charging and whether the
// pier's upgrades show. The score moves reputation, reputation moves tomorrow's crowd, and the
// crowd is what every other lever is fighting over. All of it is printed as arithmetic.

import { CRITIC, REPUTATION } from './config.js';
import { clamp } from './draw.js';

/**
 * Score from three measured rates, one price gap and the pier's show-piece upgrades.
 * servedRate and walkRate are fractions of the ferry's heads; priceGap is dollars over base.
 */
export function criticScore({ servedRate, walkRate, priceGap = 0, criticAdd = 0 }) {
  const servePoints = Math.round(clamp(servedRate, 0, 1) * 40);
  const walkLoss = Math.round(clamp(walkRate, 0, 1) * 45);
  const priceLoss = Math.round(clamp(priceGap, 0, 4) * 4);
  const score = Math.round(clamp(34 + servePoints - walkLoss - priceLoss + criticAdd, CRITIC.scoreFloor, CRITIC.scoreCeiling));
  return {
    score,
    servePoints,
    walkLoss,
    priceLoss,
    criticAdd,
    line: `34 + ${servePoints} served − ${walkLoss} walked${priceLoss > 0 ? ` − ${priceLoss} dear` : ''}${criticAdd > 0 ? ` + ${criticAdd} polish` : ''} = ${score}`,
  };
}

/** Reputation moves half the distance from the neutral 50, between −18 and +22 a review. */
export function reputationAfter(reputation, score) {
  const move = clamp(Math.round((score - 50) / 2), -18, 22);
  return { move, after: Math.round(clamp(reputation + move, REPUTATION.min, REPUTATION.max)) };
}

/** What a covered pier shows in the window between ferries: the score it is heading for, and why. */
export function watch({ arrived, served, walked, priceGap, criticAdd }) {
  const servedRate = arrived > 0 ? served / arrived : 0;
  const walkRate = arrived > 0 ? walked / arrived : 0;
  const scored = criticScore({ servedRate, walkRate, priceGap, criticAdd });
  return { ...scored, servedRate, walkRate };
}
