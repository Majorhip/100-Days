// What the hermit crabs and the gobies do. Pure rules: plain values in, results out (no three.js, page or R).
import { HERMIT as H, POOL_FAR as F } from '../data/poolfolk.js';
import { chance } from './money.js';

/** how many hermit crabs are out in one pool: more at the very big tides, fewer after a storm; never none */
const hermitsOut = (pool, day, range, stormy) => Math.max(1, Math.min(H.most, H.usual + (chance(day * 8 + pool, 'pool') < 0.4 ? 1 : 0) + (range >= H.bigTide ? 1 : 0) - (stormy ? 1 : 0)));
/** seconds this crab stays inside: the bold one 4, the shy one 15, and each of them the same every time */
const hermitHides = (pool, i) => H.hid[0] + (H.hid[1] - H.hid[0]) * chance(pool * 10 + i, 'bold');
/** round shell or long shell (0 or 1), for as long as this week of theirs goes on */
const hermitShell = (pool, i, since) => chance(since * 40 + pool * 5 + i, 'shell') < 0.5 ? 0 : 1;
/** what it does next. shop: these are the days when they try on shells */
function hermitDoes(pool, i, n, day, shop) { const k = chance(day * 1000 + n * 40 + pool * 5 + i, 'hermit'); if (shop && k < 0.30) return 'shop'; return k < 0.62 ? 'walk' : k < 0.85 ? 'feel' : 'idle'; }
/** is it frightened? far: metres; speed: how fast you go; shade: your shadow has just slid over it */
const hermitMinds = (far, speed, shade) => shade || far < F.near && speed > 0.2 || far < F.quick && speed > 2.2;
/** the pool a goby lives in, from the day this stretch of its life began: no two in one pool. pools: how many there are */
const gobyPool = (i, since, pools) => (Math.floor(chance(since, 'goby') * pools) + i * 3) % pools;
export { hermitsOut, hermitHides, hermitShell, hermitDoes, hermitMinds, gobyPool };
