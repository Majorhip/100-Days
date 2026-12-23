// Getting used to you (../ALIVE-PLAN.md, section 6): be calm near the same animal on different days, and it lets you a little closer. Kangaroos got used to
// harmless people quickly [56]; the amounts are play numbers. Never for crocs, the cassowary, jellyfish or stingrays, and never for fish you can spear.
// Pure rules. q: { n: calm days, d: the last one, s: days it is still cross } or undefined.
const USED = { step: 0.1, least: 0.6, cross: 3, forgets: 7, calm: 20 };   // calm: seconds near it, going softly, that make a calm day
/** how big its rings are: 1 as made, down to 0.6. After a week away it slowly forgets */
function ringOf(q, day) { if (!q || q.s > 0) return 1; const lost = Math.max(0, day - (q.d || 0) - USED.forgets); return Math.max(USED.least, Math.min(1, 1 - USED.step * Math.max(0, (q.n || 0) - lost))); }
/** you were calm near it today */
function calmDay(q, day) {
  const o = { n: 0, d: 0, s: 0, ...q }; if (o.d === day) return o; if (o.s > 0) return { ...o, s: o.s - 1, d: day };
  return { n: Math.min(Math.round((1 - USED.least) / USED.step), Math.round((1 - ringOf(o, day)) / USED.step) + 1), d: day, s: 0 };
}
/** you chased it: it takes three calm days to forgive you */
const chased = (q, day) => ({ n: 0, ...q, d: day, s: USED.cross });
export { USED, ringOf, calmDay, chased };
