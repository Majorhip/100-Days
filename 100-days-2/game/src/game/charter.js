// Taking visitors fishing: which days they come, who they are, what they would love to catch, how often they catch something and what
// they pay. The numbers and the words are in src/data/charter.js; src/world/charter.js shows it. Pure rules: no three.js, page or R.
import { FISH } from '../data/fish.js';
import { WORTH } from '../data/shop.js';
import { VISITORS, SEATS, PAY, WISH, TRIP } from '../data/charter.js';
import { chance, dayName } from './money.js';
import { activity, biting, pickFish } from './fishing.js';

/** how many this boat has room for: none in a kayak */
const seatsIn = kind => SEATS[kind] || 0;
/** do visitors wait at the jetty today? About every third day, never on a Sunday, and never two days running */
const luck = day => dayName(day) !== 'Sunday' && chance(day, 'charter') < TRIP.often;
const visitorsOn = day => day >= TRIP.from && luck(day) && !(day > TRIP.from && visitorsOn(day - 1));
/** who comes today: `n` different people, always the same ones on the same day */
function whoComes(day, n) {
  const all = VISITORS.map((v, i) => [chance(day * 31 + i, 'who'), v.id]).sort((a, b) => a[0] - b[0]); return all.slice(0, n).map(q => q[1]);
}
/** the fish somebody would love to catch, or null: only some people have one, and only a kind this boat can get to.
 *  catchable(id): does it bite in this season? */
function wishOf(day, i, kind, catchable = () => true) {
  if (chance(day * 7 + i, 'wants') >= TRIP.wishes) return null;
  const can = (WISH[kind] || []).filter(id => FISH[id] && catchable(id)); return can.length ? can[Math.floor(chance(day * 13 + i, 'wish') * can.length)] : null;
}
/** what they pay on top for the fish they wished for: what it sells for at Jo's */
const extraFor = id => WORTH[id] || 0;
/** what one person pays: nothing for no fish, more for more fish. wished: the kind they asked for, if they caught it */
function pays(fish, wished) { let out = 0; for (const [n, pay] of PAY) if (fish >= n) out = pay; return fish && wished ? out + extraFor(wished) : out; }
/** how much nearer their next fish comes in dt seconds of fishing here (s: as in biting()). At 1 or so there is one */
const nearer = (s, dt) => biting(s).length ? dt * activity(s) / TRIP.wait : 0;
/** what takes their hook. In a place where the fish they wished for bites, they catch it more often: finding that place is your job */
function takes(s, wished, rand) { return wished && rand() < TRIP.luck && biting(s).some(q => q[0] === wished) ? wished : pickFish(s, rand); }
/** how far they have to get for the next one: sometimes quick, sometimes slow, 1 in the middle */
const howLong = rand => 0.2 + 1.6 * rand();

export { seatsIn, visitorsOn, whoComes, wishOf, pays, nearer, howLong, extraFor, takes };
