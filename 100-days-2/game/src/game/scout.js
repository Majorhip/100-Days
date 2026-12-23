// What Scout means to do. Pure rules: plain values in, results out (no three.js, page or R).
import { SCOUT_DAY, SCOUT_SPELL, SCOUT_LONG, SCOUT_FAR } from '../data/scout.js';
import { chance } from './money.js';

/** what he does at home now, the n-th thing today: one of the words in SCOUT_DAY, or 'hole' or 'edge'. spell: digging, shadow, guarding, lazy */
function scoutDay(day, hour, weather, spell, n = 0, fire = true) {
  let list = SCOUT_DAY[0][1]; for (const [h, l] of SCOUT_DAY) if (hour >= h) list = l; let what = list[n % list.length]; what = (SCOUT_SPELL[spell] || {})[what] || what;
  if ((weather === 'rain' || weather === 'storm') && what !== 'sleep') return 'bed'; return what === 'fire' && !fire ? 'bed' : what;
}
/** for how many seconds */
const scoutLong = (day, what, n) => { const [a, b] = SCOUT_LONG[what]; return a + (b - a) * chance(day * 31 + n, 'scout' + what); };
/** a place on the way round the camp: [x, z] from his bed */
const roundAt = (day, n, i) => { const a = (i / 5 + chance(day, 'round' + n)) * Math.PI * 2 * (n % 2 ? -1 : 1), r = 2 + (SCOUT_FAR.roam - 2) * chance(day * 7 + i, 'far' + n); return [Math.cos(a) * r, Math.sin(a) * r]; };
/** does he come along when you walk away? spell; patted: seconds since you patted him; home: how far you are from his bed */
const comesAlong = (spell, patted, home) => home < SCOUT_FAR.known && (spell === 'shadow' || patted < (spell === 'lazy' ? 20 : 60));
export { scoutDay, scoutLong, roundAt, comesAlong };
