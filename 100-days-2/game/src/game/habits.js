// What a reef fish does next, and when. Pure rules: plain values in, results out (no three.js, page or R).
import { HABITS, LAST, SWEEP, TREVALLY, STORM, GATHER, NIGHT, CLAM } from '../data/habits.js';
import { tideAt } from './tide.js';

const isNight = hour => hour >= NIGHT.from || hour < NIGHT.to;
/** the next thing this kind does. can: what the place has { ledge, coral, sand, station }; r: 0 to 1 */
function nextHabit(kind, hour, can, r) {
  if (NIGHT.bed.includes(kind) && isNight(hour)) return can.coral ? 'sleep' : 'go';
  const w = HABITS[kind] || { go: 1 }, ok = { ledge: can.ledge, bite: can.coral, dig: can.sand, clean: can.station && !isNight(hour), gang: true, go: true }, all = Object.keys(w).filter(k => ok[k]); let q = r * all.reduce((s, k) => s + w[k], 0);
  for (const k of all) if ((q -= w[k]) < 0) return k; return 'go';
}
/** how long, in seconds. r: 0 to 1 */
const howLong = (what, r) => LAST[what][0] + (LAST[what][1] - LAST[what][0]) * r;
/** do the trevally sweep through now? */
const sweeps = (hour, spell) => spell === 'here' && SWEEP.hours.some(([a, b]) => hour >= a && hour < b);
/** how likely this kind is to come, against the others: 1 is as always */
const often = (kind, spell) => kind === 'gt' ? TREVALLY[spell] || 1 : 1;
/** how many fish there are, from how many there could be */
const howMany = (most, storm) => storm ? Math.max(4, Math.round(most * STORM)) : most;
/** do the coral trout come together today? When the tides are at their biggest [55] */
const span = day => { let a = 99, b = -99; for (let h = 0; h < 24; h += 0.5) { const t = tideAt(day, h); a = Math.min(a, t); b = Math.max(b, t); } return b - a; };
const gathers = day => day >= GATHER.from && day <= GATHER.to && span(day) > 0.93 * Math.max(...Array.from({ length: 15 }, (_, i) => span(day - 7 + i)));
/** is your shadow on the clam? d: metres from its middle, to the side; above: how far over it you are; s: how big it is */
const shadowOn = (d, above, s) => above > 0 && d < s * 0.5 + CLAM.shadow;
export { nextHabit, howLong, sweeps, often, howMany, gathers, shadowOn, isNight };
