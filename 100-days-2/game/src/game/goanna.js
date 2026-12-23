// What the goanna means to do. Pure rules: plain values in, results out (no three.js, page or R).
import { GOANNA_DAY as D, GOANNA_FAR as F, GOANNA_LONG } from '../data/goanna.js';
import { chance } from './money.js';

/** where it is now: 'tree', 'sun' or 'round'. spell: walk, spot, full; cool: the dry, cool months */
function goannaDay(hour, weather, spell, cool = false) {
  if (weather === 'rain' || weather === 'storm') return 'tree'; const [up, sun, walk, bed] = D[spell] || D.walk, late = cool ? D.cool : 0;
  return hour < up + late || hour > bed ? 'tree' : hour < sun + late * 0.5 ? 'sun' : hour < walk ? 'round' : 'sun';
}
/** what it does when it gets somewhere on its round: mostly its nose down a hole */
const goannaDoes = (day, n) => { const k = chance(day * 13 + n, 'goanna'); return n % 3 === 1 || k < 0.3 ? 'nose' : k < 0.55 ? 'dig' : k < 0.8 ? 'tall' : 'look'; };
const goannaLong = (day, what, n) => { const [a, b] = GOANNA_LONG[what]; return a + (b - a) * chance(day * 29 + n, 'goanna' + what); };
/** how it takes you: 0 not at all, 1 it watches you, 2 it puffs up, 3 gone */
const goannaFear = far => far < F.run ? 3 : far < F.puff ? 2 : far < F.care ? 1 : 0;
export { goannaDay, goannaDoes, goannaLong, goannaFear };
