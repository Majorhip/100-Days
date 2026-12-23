// The rules of diving: breath, the spear, what you may take with it, and the stingers. Plain values in, results out.
// The numbers are in src/data/reef.js.
import { BREATH, SPEAR, SWIMMERS, LIFE, STING } from '../data/reef.js';
import { FISH } from '../data/fish.js';
import { mayKeep } from './limits.js';
import { skillLevel } from './camp.js';

/** how many seconds you can stay down */
const breathFor = skill => BREATH.secs + BREATH.more * skillLevel('breath', skill && skill.breath);
/** the breath you have left, 0 to 1, after dt seconds. down: under water */
const breathe = (left, dt, down, secs) => Math.max(0, Math.min(1, down ? left - dt / secs : left + dt / BREATH.back));

/** does the spear hit something this far away (metres), this far to the side of where you aim, and this long (metres)? */
const spearHits = (d, off, len) => d <= SPEAR.reach && off <= SPEAR.miss + len * 0.3;
/** may you spear it? { ok, why }: 'safe' (protected), 'look' (nobody eats those), 'fresh' (never in fresh water),
 *  'night' (never a barra from six to six), or what the measuring mat would say: 'small', 'big' or 'limit' */
function maySpear(id, cm, { spot, hour, esky }) {
  if (spot === 'creek' || spot === 'falls') return { ok: false, why: 'fresh' };
  if (LIFE[id]) return { ok: false, why: LIFE[id].safe ? 'safe' : 'look' };
  if (id === 'barra' && (hour >= 18 || hour < 6)) return { ok: false, why: 'night' };
  const m = mayKeep(id, cm, esky); return { ok: m.ok, why: m.why };
}
/** which kind swims past next. rand: 0 to 1. only: leave the rest out; likely: how much more or less than always */
function whoSwims(rand, only = () => true, likely = () => 1) {
  const all = Object.keys(SWIMMERS).filter(only); let r = rand * all.reduce((s, k) => s + SWIMMERS[k].w * likely(k), 0);
  for (const k of all) if ((r -= SWIMMERS[k].w * likely(k)) < 0) return k; return all[all.length - 1];
}

/* ---------- stingers ---------- */
const stingers = day => day >= STING.day;
/** seconds in this water until the next one drifts by (Infinity: never) */
function nextStinger(day, spot, level, rand) {
  const w = stingers(day) ? STING.where[spot] || 0 : 0; if (!w) return Infinity;
  return (STING.every[0] + (STING.every[1] - STING.every[0]) * rand) / w * STING.calm[level];
}
/** where one comes in, and the straight line it swims: along the beach, from the end you are not looking at, past the place where you are now. It never
 *  follows you, so if you move out of its way it goes by. beach, view: directions; r: 0 to 1. Returns { yaw, back, side } in metres from you */
const jellyLine = (beach, view, r) => { const yaw = Math.cos(beach - view) >= 0 ? beach : beach + Math.PI; return { yaw, back: STING.from, side: (r * 2 - 1) * STING.past }; };
/** at night they rest on the bottom [41] */
const jellyRests = hour => hour >= STING.night[0] || hour < STING.night[1];
/** what touching one does. 'suit': nothing at all; 'vinegar': you have some; 'bad': you have none */
const stung = (suit, vinegar) => suit ? 'suit' : vinegar > 0 ? 'vinegar' : 'bad';

export { breathFor, breathe, spearHits, maySpear, whoSwims, stingers, nextStinger, jellyLine, jellyRests, stung };
