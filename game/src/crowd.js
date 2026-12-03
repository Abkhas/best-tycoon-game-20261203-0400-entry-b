// The heads themselves: who wants what, how they get from the ramp to a counter, how long they
// will stand there, and what they do when the queue does not move. Patience is measured from the
// moment they step onto the deck, so a slow gangway and a long queue are the same loss.

import { CROWD } from './config.js';
import { STALL_TYPES } from './catalogue.js';
import { queueSpot } from './pier.js';
import { HAIRS, SHIRTS, SKINS } from './palette.js';

let nextVisitorId = 1;

export function resetVisitorIds() {
  nextVisitorId = 1;
}

export function createVisitor(wantId, rand, extraPatience = 0) {
  return {
    id: nextVisitorId++,
    want: wantId,
    x: 930 + rand() * 26,
    y: 330 + rand() * 16,
    targetX: 1230,
    targetY: 492,
    path: [
      { x: 1244 + rand() * 8, y: 560 },
      { x: 1246 + rand() * 8, y: 660 },
      { x: 1236 + rand() * 16, y: 706 },
    ],
    state: 'arriving',
    stall: -1,
    place: -1,
    patience: CROWD.patience + extraPatience + rand() * CROWD.patienceSpread,
    waited: 0,
    speed: 64 + rand() * 22,
    bob: rand() * Math.PI * 2,
    scale: 0.9 + rand() * 0.2,
    shirt: SHIRTS[Math.floor(rand() * SHIRTS.length)],
    skin: SKINS[Math.floor(rand() * SKINS.length)],
    hair: HAIRS[Math.floor(rand() * HAIRS.length)],
    hat: rand() < 0.18,
    carried: false,
    gone: false,
    lane: rand() < 0.5 ? 0 : 1,
  };
}

/** The stall a head will queue for: their want, weighted up by a barker and by crowd pressure. */
export function chooseStall(world, wantId) {
  const sites = world.sites;
  let best = null;
  let bestScore = -1;
  for (const site of sites) {
    if (!site.open || site.typeId !== wantId) continue;
    const queuePressure = 1 / (1 + site.queue.length * 0.12);
    const barked = world.barkersAt(site.index) > 0 ? 1.3 : 1;
    const score = queuePressure * barked;
    if (score > bestScore) {
      bestScore = score;
      best = site;
    }
  }
  return best;
}

/** Which of the pier's open counters this head would go for, drawn from the catalogue's demand. */
export function pickWant(world, rand) {
  const open = new Map();
  for (const site of world.sites) {
    if (!site.open || !site.typeId) continue;
    open.set(site.typeId, (open.get(site.typeId) ?? 0) + 1);
  }
  if (open.size === 0) {
    const type = STALL_TYPES[Math.floor(rand() * STALL_TYPES.length)];
    return type.id;
  }
  const pool = [];
  let total = 0;
  for (const [typeId, count] of open) {
    const type = STALL_TYPES.find((entry) => entry.id === typeId);
    const weight = type.demand * count;
    total += weight;
    pool.push({ typeId, weight });
  }
  let roll = rand() * total;
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry.typeId;
  }
  return pool[pool.length - 1].typeId;
}

export function queueTargets(site, visitors) {
  site.queue.forEach((id, place) => {
    const visitor = visitors.get(id);
    if (!visitor || visitor.state !== 'queued') return;
    visitor.place = place;
    const spot = queueSpot(site.index, place);
    visitor.targetX = spot.x;
    visitor.targetY = spot.y;
  });
}

export function joinQueue(world, visitor, site) {
  visitor.stall = site.index;
  visitor.state = 'queued';
  visitor.path = [];
  site.queue.push(visitor.id);
  queueTargets(site, world.visitors);
}

export function leaveQueue(site, visitor, visitorsMap) {
  const at = site.queue.indexOf(visitor.id);
  if (at >= 0) site.queue.splice(at, 1);
  queueTargets(site, visitorsMap);
}

/** Walking-away and served heads both leave along the front lane and off the left edge. */
export function sendOff(world, visitor, mood) {
  visitor.state = mood;
  visitor.path = [
    { x: visitor.x, y: 710 + (visitor.lane === 0 ? 0 : 6) },
    { x: 60, y: 712 + (visitor.lane === 0 ? 0 : 6) },
    { x: -40, y: 708 },
  ];
  const next = visitor.path[0];
  visitor.targetX = next.x;
  visitor.targetY = next.y;
}

export function stepCrowd(world, dt) {
  const { visitors, sites } = world;
  for (const visitor of visitors.values()) {
    if (visitor.gone) continue;

    if (visitor.state === 'queued') {
      visitor.waited += dt;
      if (visitor.waited > visitor.patience) {
        const site = sites[visitor.stall];
        if (site) leaveQueue(site, visitor, visitors);
        world.onWalkAway(visitor, 'patience');
        if (visitor.gone) continue;
      }
    } else if (visitor.state === 'browsing') {
      visitor.waited += dt;
      if (visitor.waited > 2.6) world.onWalkAway(visitor, 'no-stall');
      if (visitor.gone) continue;
    }

    const dx = visitor.targetX - visitor.x;
    const dy = visitor.targetY - visitor.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 1.5) {
      const step = Math.min(distance, visitor.speed * dt);
      visitor.x += (dx / distance) * step;
      visitor.y += (dy / distance) * step;
      visitor.bob += dt * 9;
    } else if (visitor.path.length > 0) {
      const next = visitor.path.shift();
      visitor.targetX = next.x;
      visitor.targetY = next.y;
    } else if (visitor.state === 'walked' || visitor.state === 'served') {
      visitor.gone = true;
    }
    if (visitor.x < -30) visitor.gone = true;
  }
  for (const [id, visitor] of visitors) {
    if (visitor.gone) visitors.delete(id);
  }
}
