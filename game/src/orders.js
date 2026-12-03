// The player's verbs, and nothing else. Every order is one edit to the world — a build, an
// upgrade, a board price, a hire, a shut shutter — and every refusal comes back with the reason
// and the number that stopped it, so the screen can print why.

import { DAY, STOCK } from './config.js';
import { LEASE_ORDER, STALL_TYPES, typeById } from './catalogue.js';
import { isBuilt } from './pier.js';
import { ROLES } from './crew.js';
import { UPGRADES, upgradeById } from './upgrades.js';
import { buildAt, nextDay, restock, say, shutStall, upgradeAt } from './world.js';
import { recordCapital } from './ledger.js';

export const PRICE_FLOOR = 1;
export const PRICE_CEILING = 24;

/** The type a lease advertises — the cheapest one not yet on the pier, else the cheapest. */
export function suggestedType(world, slot) {
  const built = new Set(world.sites.filter((site) => isBuilt(site)).map((site) => site.typeId));
  const order = LEASE_ORDER.filter((id) => !built.has(id));
  const list = order.length > 0 ? order : LEASE_ORDER;
  return list[slot % list.length];
}

export function availableType(world, slot) {
  const site = world.sites[slot];
  if (!site) return null;
  return isBuilt(site) ? site.typeId : suggestedType(world, slot);
}

function refuse(world, text) {
  say(world, text, 'red');
  return { ok: false, text };
}

/** Applies one order. Returns { ok, text } and leaves the world saying what happened. */
export function apply(world, order) {
  if (!order || world.frozen) return { ok: false, text: 'the pier is frozen' };
  const site = Number.isInteger(order.slot) ? world.sites[order.slot] : null;

  switch (order.kind) {
    case 'build': {
      if (!site) return refuse(world, 'NO SUCH SITE');
      if (isBuilt(site)) return refuse(world, 'THAT SITE IS TAKEN');
      const typeId = order.typeId ?? suggestedType(world, site.index);
      const type = typeById(typeId);
      if (!type) return refuse(world, 'NO SUCH STALL');
      if (world.cash < type.cost) return refuse(world, `${type.name} COSTS $${type.cost} — TILL HAS $${Math.round(world.cash)}`);
      const cost = buildAt(world, site, typeId);
      return { ok: cost > 0, text: `${type.name} OPEN AT SITE ${site.index + 1} — $${cost}` };
    }
    case 'upgrade': {
      if (!site || !isBuilt(site)) return refuse(world, 'BUILD FIRST');
      if (site.tier >= 4) return refuse(world, 'ALREADY A PAVILION');
      const cost = upgradeAt(world, site);
      if (cost === 0 && site.tier < 4) return refuse(world, 'NOT ENOUGH CASH TO UPGRADE');
      return { ok: cost > 0, text: `SITE ${site.index + 1} NOW ${site.tier === 4 ? 'PAVILION' : 'TIER ' + site.tier} — $${cost}` };
    }
    case 'price': {
      if (!site || !isBuilt(site)) return refuse(world, 'BUILD FIRST');
      const before = site.price;
      site.price = Math.max(PRICE_FLOOR, Math.min(PRICE_CEILING, site.price + order.delta));
      if (site.price === before) return refuse(world, `THE BOARD STOPS AT $${before}`);
      say(world, `${typeById(site.typeId).name} NOW $${site.price}`, site.price > before ? 'gold' : 'green', site.price > before ? 'a dearer board empties the queue faster' : 'a cheaper board holds the queue longer');
      return { ok: true, text: `${before} → ${site.price}` };
    }
    case 'restock': {
      if (!site || !isBuilt(site)) return refuse(world, 'BUILD FIRST');
      const units = order.units ?? STOCK.restockUnits;
      const cost = units * (order.unitCost ?? STOCK.unitCost);
      if (world.cash < cost) return refuse(world, `THAT RESTOCK COSTS $${cost}`);
      const { taken, spent } = restock(world, site, units);
      if (taken === 0) return refuse(world, 'THE STORE IS FULL');
      return { ok: true, text: `+${taken} STOCK FOR $${Math.round(spent)}` };
    }
    case 'toggle': {
      if (!site || !isBuilt(site)) return refuse(world, 'BUILD FIRST');
      if (site.open) {
        const before = site.queue.length;
        shutStall(world, site);
        return { ok: true, text: `SITE ${site.index + 1} SHUT — ${before} HEAD${before === 1 ? '' : 'S'} REROUTED` };
      }
      site.open = true;
      say(world, `SITE ${site.index + 1} OPEN`, 'green');
      return { ok: true, text: 'OPEN' };
    }
    case 'hire': {
      if (!site) return refuse(world, 'PICK A SITE FIRST');
      const role = ROLES[order.role];
      if (!role) return refuse(world, 'NO SUCH ROLE');
      const already = world.crew.filter((member) => member.role === role.id && member.slot === site.index).length;
      const limit = role.id === 'vendor' ? 2 : 1;
      if (already >= limit) return refuse(world, `${role.name} ${already} ALREADY AT SITE ${site.index + 1}`);
      const fee = role.wage * 4;
      if (world.cash < fee) return refuse(world, `A ${role.name} ASKS $${fee} TO SIGN`);
      world.cash -= fee;
      recordCapital(world.ledger, fee, `${role.name} AT SITE ${site.index + 1}`);
      world.crew.push({ name: pickName(world), role: role.id, slot: site.index });
      say(world, `${role.name} HIRED AT SITE ${site.index + 1}`, 'green', `$${fee} to sign · $${role.wage} a ferry`);
      return { ok: true, text: `${role.name} — $${fee} TO SIGN`, cost: fee };
    }
    case 'fire': {
      const index = world.crew.findIndex((member) => member.role === order.role && member.slot === order.slot);
      if (index < 0) return refuse(world, 'NOBODY THERE TO LET GO');
      const [gone] = world.crew.splice(index, 1);
      say(world, `${ROLES[gone.role].name} PAID OFF`, 'ink', `wages down $${ROLES[gone.role].wage * 4} a day`);
      return { ok: true, text: 'LET GO' };
    }
    case 'buyUpgrade': {
      const upgrade = upgradeById(order.id) ?? UPGRADES.find((entry) => entry.name === order.name);
      if (!upgrade) return refuse(world, 'NO SUCH UPGRADE');
      if (world.upgrades.includes(upgrade.id)) return refuse(world, 'ALREADY BOUGHT');
      if (world.cash < upgrade.cost) return refuse(world, `${upgrade.name} COSTS $${upgrade.cost}`);
      world.cash -= upgrade.cost;
      world.upgrades.push(upgrade.id);
      if (upgrade.effect.reputationAdd) world.reputation = Math.min(100, world.reputation + upgrade.effect.reputationAdd);
      say(world, upgrade.name, 'gold', upgrade.blurb);
      return { ok: true, text: `${upgrade.name} — $${upgrade.cost}` };
    }
    case 'closeDay':
      return { ok: true, text: 'BOOKS' };
    case 'nextDay':
      if (world.phase !== 'ledger') return refuse(world, 'THE DAY IS STILL RUNNING');
      nextDay(world);
      return { ok: true, text: `DAY ${world.day}` };
    case 'rent':
      return { ok: false, text: `RENT ${DAY.rent} A DAY IS TAKEN AT DAWN` };
    default:
      return { ok: false, text: 'NOT AN ORDER' };
  }
}

function pickName(world) {
  const names = ['KOBI', 'NILA', 'ARJUN', 'MIRA', 'TEO', 'SOL', 'RIN', 'BEK', 'HANA', 'ODA', 'PIRI', 'YUS'];
  const taken = new Set(world.crew.map((member) => member.name));
  return names.find((name) => !taken.has(name)) ?? names[world.crew.length % names.length];
}

export { STALL_TYPES };
