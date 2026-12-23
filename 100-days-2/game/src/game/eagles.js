// What the sea eagles do. Pure rules: plain values in, results out (no three.js, page or R).
import { EAGLE_YEAR as Y, EAGLE_WINS as W, EAGLE_LONG as L } from '../data/eagles.js';
import { chance } from './money.js';

/** what the nest is like: 'sticks', 'eggs', 'chick' or 'young' (it flies) */
const eagleStage = day => day >= Y.young ? 'young' : day >= Y.chick ? 'chick' : day >= Y.eggs ? 'eggs' : 'sticks';
/** which tree this one sits in now. who: a or b, or y, the young one, which goes where a goes. At night they are all at home, and one of the two stays with
 *  the eggs or the chick. muddy: the river is brown, so they hunt the bay */
function eagleTree(who, { day, hour, spell, muddy }) {
  if (hour < 6.8 || hour >= 17.2 || spell !== 'river' || muddy) return 'home'; if (sitter(day) === who) return 'home'; return 'river';
}
/** whose turn it is on the nest today: a, b or nobody */
const sitter = day => { const s = eagleStage(day); return s === 'eggs' || s === 'chick' ? (day % 2 ? 'b' : 'a') : ''; };
/** what it means to do next. n: how many things it has done today. 'sleep', 'call', 'nest' (sits on it), 'rest', 'ruffle', 'soar', 'hunt' or 'stick' */
function eagleDoes(who, n, { day, hour, spell, weather, wind = 0.4 }) {
  if (hour < 5.4 || hour >= 18.6) return 'sleep'; if (hour < 6.8) return who !== 'y' && n % 2 ? 'call' : 'rest'; if (sitter(day) === who) return eagleStage(day) === 'eggs' || n % 3 ? 'nest' : 'call';
  if (weather === 'storm' || weather === 'rain') return n % 3 === 1 ? 'ruffle' : 'rest'; if (hour >= 17.2) return n % 4 === 1 ? 'call' : 'rest';
  const k = chance(day * 40 + n, 'eagle' + who); if (n % 2 === 0) return k < 0.25 ? 'ruffle' : k < 0.33 ? 'call' : 'rest'; if (spell === 'nest' && who !== 'y') return k < 0.6 ? 'stick' : k < 0.8 ? 'hunt' : 'soar'; const up = (hour > 9.5 && hour < 15 ? 0.28 : 0.1) + (wind > 0.8 ? 0.25 : 0); return k < up ? 'soar' : 'hunt';
}
/** does this try get a fish? */
const eagleGets = (who, day, n) => chance(day * 60 + n, 'snatch' + who) < (who === 'y' ? W.young : W.old);
const eagleLong = (who, what, day, n) => { const [a, b] = L[what] || L.rest; return a + (b - a) * chance(day * 50 + n, 'long' + who); };
export { eagleStage, eagleTree, eagleDoes, eagleGets, eagleLong, sitter };
