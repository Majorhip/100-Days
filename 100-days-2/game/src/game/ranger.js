// Ranger checks: Uncle Ray looks in your esky now and then. Pure rules: plain values in, results out.
import { mayKeep } from './limits.js';
import { chance } from './money.js';

const APART = 2, OFTEN = 0.4;   // days between checks at least, and the chance on a day when one could come
/** is today a day for a check? last: the day of the last one (0: never) */
const checkDue = (day, last) => day >= 2 && day - last >= APART && chance(day, 'ranger') < OFTEN;
/** what he finds: { bad: [fish], fine, first }. fines: how many you have had; level: the difficulty */
function look(esky, fines, level) {
  const bad = esky.filter(q => mayKeep(q.id, q.cm, []).why); if (!bad.length) return { bad, fine: 0 };
  return { bad, fine: (fines ? 100 : 50) * ({ easy: 0.5, hard: 2 }[level] || 1), first: !fines };
}
/** what he thinks of you after it, -5 to 20 */
const trustAfter = (trust, bad) => Math.max(-5, Math.min(20, trust + (bad ? -3 : 1)));

export { checkDue, look, trustAfter };
