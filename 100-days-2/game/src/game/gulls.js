// What the gulls do. Pure rules: plain values in, results out (no three.js, page or R).
import { GULLS as N, GULL_FAR as F } from '../data/gulls.js';
import { chance } from './money.js';

/** how many of them there are, and how many of those are this year's */
const gullCount = day => day >= N.back ? { all: N.all, young: N.young } : { all: N.few, young: 0 };
/** where they are now: town, beach, bar or dune */
const gullPlace = ({ hour, weather, spell }) => weather === 'storm' ? 'dune' : hour < 5.8 || hour >= 18.4 ? 'bar' : spell || 'town';
/** what one does next, standing about. wet: on wet sand; k: how windy it is. Mostly nothing, on one leg */
function gullDoes(i, n, day, { wet = false, young = false, night = false } = {}) {
  const k = chance(day * 100 + n, 'gull' + i); if (night) return k < 0.9 ? 'leg' : 'preen'; if (young && k < 0.30) return 'beg';
  if (wet && k < 0.42) return k < 0.30 ? 'paddle' : 'peck'; if (k < 0.60) return 'leg'; if (k < 0.72) return 'stand'; if (k < 0.82) return 'preen'; if (k < 0.92) return 'walk'; return k < 0.96 ? 'shout' : 'cross';
}
/** how it takes somebody this near: '' not at all, 'aside' or 'fly' */
const gullMinds = (far, speed) => far < F.fly || speed > 4 && far < F.run ? 'fly' : far < F.aside ? 'aside' : '';
export { gullCount, gullPlace, gullDoes, gullMinds };
