// Who stands behind the counters. Every role is paid per ferry (four ferries a day), so a hire
// is a daily cost against the wave it serves, and the same hire changes queues, walk-aways and the
// critic's score. One vendor at a stall is the baseline; a second vendor nearly halves its queue.

export const ROLES = {
  vendor: { id: 'vendor', name: 'VENDOR', wage: 10, colour: '#E5307A', blurb: 'serves one counter' },
  runner: { id: 'runner', name: 'RUNNER', wage: 8, colour: '#3D8BFF', blurb: '+18 stock a wave' },
  barker: { id: 'barker', name: 'BARKER', wage: 14, colour: '#17A45C', blurb: 'pulls heads to their counter' },
};

export const CREW_NAMES = ['KOBI', 'NILA', 'ARJUN', 'MIRA', 'TEO', 'SOL', 'RIN', 'BEK', 'HANA', 'ODA', 'PIRI', 'YUS'];

export function roleOf(id) {
  return ROLES[id] ?? null;
}

/** Vendors on this stall: the multiplier on its serving speed. */
export function vendorsAt(crew, slotIndex) {
  let count = 0;
  for (const member of crew) {
    if (member.slot === slotIndex && member.role === 'vendor') count += 1;
  }
  return count;
}

export function crewAt(crew, slotIndex) {
  return crew.filter((member) => member.slot === slotIndex);
}

/** A day's wage bill for the crew on the books, one ferry's wage times the ferries that ran. */
export function dailyWages(crew, waves = 4) {
  let total = 0;
  for (const member of crew) total += roleOf(member.role).wage * waves;
  return total;
}

/** Wages grouped for print: "3 VENDORS × $10 × 4 FERRIES". */
export function wageLines(crew, waves = 4) {
  const groups = new Map();
  for (const member of crew) {
    const role = roleOf(member.role);
    const row = groups.get(role.id) ?? { role, count: 0 };
    row.count += 1;
    groups.set(role.id, row);
  }
  return [...groups.values()].map((row) => ({
    label: `${row.count} ${row.role.name}${row.count === 1 ? '' : 'S'} × $${row.role.wage} × ${waves}`,
    total: row.count * row.role.wage * waves,
  }));
}
