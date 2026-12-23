// What the wallabies mean to do. Pure rules: plain values in, results out (no three.js, page or R).
import { WALLABY_FAR as F, WALLABY_DAY as D, WALLABY_LONG } from '../data/wallabies.js';
import { chance } from './money.js';

/** what wallaby i does now, its n-th thing today: graze, move, look, lick, lie (in the shade) or sit (under a tree, in a storm) */
function wallabyDay(day, hour, weather, i, n = 0, hot = false) {
  if (weather === 'storm') return 'sit'; const [a, b] = hot ? D.hot : D.rest, off = i * 0.25;
  if (weather !== 'rain' && hour > a + off && hour < b + off) return hot && n % 3 === 1 ? 'lick' : n % 4 === 3 ? 'sit' : 'lie'; return D.graze[(n + i * 3) % D.graze.length];
}
const wallabyLong = (day, what, i, n) => { const [a, b] = WALLABY_LONG[what]; return a + (b - a) * chance(day * 23 + n, 'wallaby' + i + what); };
/** how they take it: 0 not at all, 1 heads up, 2 tap, tap, 3 gone. far: how far away you are; still: for how many seconds you haven't moved */
function wallabyFear(far, still, jumpy = false) { const k = (still > F.still ? F.calm : 1) * (jumpy ? F.jumpy : 1); return far < F.bolt * k ? 3 : far < F.tap * k ? 2 : far < F.see * k ? 1 : 0; }
export { wallabyDay, wallabyLong, wallabyFear };
