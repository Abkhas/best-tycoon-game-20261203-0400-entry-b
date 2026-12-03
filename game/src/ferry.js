// The timetable: four ferries a day, each landing a wave of heads that has to be served before
// their patience runs out. The critic rides the second ferry on the days it sails, and that ferry
// carries the crowd a reputation of its own would draw.

import { CROWD, CRITIC, DAY, REPUTATION } from './config.js';

export const FERRY_NAMES = ['M.V. GANNET', 'M.V. SKUA', 'M.V. TERN', 'M.V. CURLEW', 'M.V. SHEARWATER', 'M.V. PETREL', 'M.V. KITTIWAKE', 'M.V. FULMAR'];

export function ferryName(day, wave) {
  return FERRY_NAMES[(day + wave) % FERRY_NAMES.length];
}

export function isCriticFerry(day, wave) {
  return CRITIC.days.includes(day) && wave === 1;
}

/** Heads on one ferry: the pier's base draw, the day, the wave, reputation and the sign boards. */
export function crowdFor({ day, wave, reputation = REPUTATION.neutral, crowdAdd = 0, critic = false }) {
  const reputationShift = Math.round((reputation - REPUTATION.neutral) / CROWD.reputationDivisor);
  const base = CROWD.base + day * CROWD.perDay + wave * CROWD.perWave + reputationShift + crowdAdd;
  const heads = Math.max(6, base);
  return critic ? Math.round(heads * (1 + CRITIC.crowdBonus)) : heads;
}

/** The next few ferries, for the timetable strip: what is coming and when. */
export function upcoming(day, { reputation, crowdAdd, from = 0, count = 5 }) {
  const out = [];
  let d = day;
  let w = from;
  while (out.length < count) {
    const critic = isCriticFerry(d, w);
    out.push({ day: d, wave: w, heads: crowdFor({ day: d, wave: w, reputation, crowdAdd, critic }), critic, name: ferryName(d, w) });
    w += 1;
    if (w >= DAY.waves) {
      w = 0;
      d += 1;
    }
  }
  return out;
}

/** Days until the critic next sails (0 when the critic is riding today). */
export function daysToCritic(day, wave = 0) {
  let best = Infinity;
  for (const criticDay of CRITIC.days) {
    const delta = criticDay - day;
    if (delta > 0 || (delta === 0 && wave <= 1)) best = Math.min(best, Math.max(0, delta));
  }
  return Number.isFinite(best) ? best : null;
}
