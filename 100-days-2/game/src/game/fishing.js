// The rules of fishing: the cast, which fish bites, how big it is, and the fish book. The fight is in fight.js,
// working a lure in lure.js, and the law in limits.js. Pure rules: plain values in, results out (no three.js, page
// or R). Anything that needs luck takes `rand`, a function like Math.random. src/player/fishing.js connects them.
import { FISH, SPOTS } from '../data/fish.js';
import { LINES, RIGS, isBait } from '../data/lures.js';

const CAST_MIN = 4, CAST_MAX = 22, CAST_TIME = 1.3;   // metres; seconds of holding for the longest throw
/** how full the power bar is after holding for t seconds (0-1): it fills and stays full */
const castPower = t => Math.max(0, Math.min(1, t / CAST_TIME));
const lineOf = id => LINES[id] || LINES.medium;
/** more: how much further a practised thrower gets, 1 is a beginner (castMore, in camp.js) */
const castDistance = (power, line, more = 1) => CAST_MIN + (CAST_MAX * lineOf(line).cast * more - CAST_MIN) * power;

/** 'dawn' 5-8, 'day' 8-17, 'dusk' 17-20, 'night' 20-5 */
const partOfDay = hour => hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';

/** how warm the water is there, in degrees. mean: the river, all day long; the sun makes it warmest at three */
const waterAt = (mean, spot, hour) => { const [off, sun] = SPOTS[spot] && SPOTS[spot].water || [0, 1]; return mean + off + sun * Math.cos((hour - 15) / 12 * Math.PI); };
/** how hungry the water makes it, 0.06 (much too cold) to 1 */
function keenAt(id, deg) {
  const f = FISH[id]; if (!f.warm) return 1; const k = Math.max(0, Math.min(1, (deg - f.warm[0]) / (f.warm[1] - f.warm[0])));
  return Math.max(0.06, Math.pow(k, 1.5) * (f.hot && deg > f.hot ? Math.max(0.4, 1 - (deg - f.hot) * 0.3) : 1));
}
const keenNow = (id, s) => { const q = s.season && s.season[id]; return q && q.water ? keenAt(id, waterAt(q.water, s.spot, s.hour)) : 1; };
/** a sleepy fish often only looks: the chance that one swims off, even from a lure worked well */
const onlyLooks = keen => Math.max(0, 0.6 * (1 - keen / 0.7));
/** which part of the tide it is, when nobody says: from how fast it is moving */
const partOf = s => s.part || (s.tide > 0.05 ? 'up' : s.tide < -0.05 ? 'down' : null);

/** the fish that would bite now: [id, weight].
 *  s: { spot, hour, tide: metres an hour (below zero: going out), part: tidePart() from src/game/tide.js, lure, line, rig: with bait only (RIGS in src/data/lures.js), good: a better lure than most, or berley: 1 is ordinary, season: from src/game/season.js,
 *  pace: a towed lure's speed, metres a second,
 *  hold: how good this very place is, 1 is ordinary (src/world/spots.js) } */
function biting(s) {
  const part = partOfDay(s.hour), line = lineOf(s.line), out = [], fresh = SPOTS[s.spot] && SPOTS[s.spot].fresh, tide = partOf(s), rig = isBait(s.lure) && RIGS[s.rig] || RIGS.float;
  for (const id in FISH) {
    const f = FISH[id]; let w = (f.spots[s.spot] || 0) * (f.lures[s.lure || 'bait'] || 0) / 2;
    if (f.when) w *= f.when[part];
    if (s.pace && f.troll) w *= s.pace >= f.troll[0] && s.pace <= f.troll[1] ? 1.3 : 0.4;   // (towed: each likes its own speed)
    if (f.tide && !fresh) w *= tide ? (f.tideIn && f.tideIn[s.spot] || f.tide)[tide] : 0.8;
    w *= (1 - f.shy * line.thick * 0.85) * (rig.for[id] || rig.others);
    if (s.season && s.season[id]) w *= s.season[id].bite * keenNow(id, s);
    if (w > 0) out.push([id, w]);
  }
  return out;
}
/** how lively it is altogether, about 0.2 (dead) to 1.8: more fish that like what you offer, and moving water */
function activity(s) {
  const all = biting(s).reduce((n, p) => n + p[1], 0), moving = SPOTS[s.spot] && SPOTS[s.spot].fresh ? 0.95 : 0.65 + 0.5 * Math.min(1, Math.abs(s.tide || 0) / 0.45);
  return Math.max(0.2, Math.min(1.6, Math.pow(all / 7, 0.6))) * moving * (s.hold || 1) * (s.good || 1);
}
/** which one takes the hook (null: nothing here wants it) */
function pickFish(s, rand) {
  const pool = biting(s), all = pool.reduce((n, p) => n + p[1], 0); let r = rand() * all;
  for (const [id, w] of pool) if ((r -= w) < 0) return id;
  return pool.length ? pool[pool.length - 1][0] : null;
}
/** its length in cm (0 for the boot): most are the usual size, a real whopper is rare.
 *  season: { size: how much bigger or smaller the usual one is now (1 is normal), top: the biggest now } */
function fishLength(id, rand, season = {}) {
  const cm = FISH[id].cm; if (!cm) return 0; const r = (rand() + rand()) / 2, mid = cm[1] * (season.size || 1), top = season.top || cm[2];
  return Math.round(r < 0.5 ? cm[0] + (mid - cm[0]) * r * 2 : mid + (top - mid) * Math.pow(r * 2 - 1, 1.4));
}
const weightOf = (id, cm) => cm ? FISH[id].a * cm * cm * cm / 100000 : 0.6;
/** how much raw fish it gives */
const rawFrom = kg => Math.max(1, Math.min(6, Math.round(0.6 + Math.pow(kg, 0.6))));

/** seconds until the first nibble, with bait */
const waitTime = (act, rand) => (2 + rand() * 4) / Math.max(0.3, act);
/** the gaps between nibbles; the bite follows the last (one to three nibbles) */
function nibbles(rand) { return Array.from({ length: 1 + Math.floor(rand() * 3) }, () => 0.7 + rand() * 0.7); }
const BITE_TIME = 1.3;   // seconds to set the hook, as in the original

/* ---------- the records ---------- */
/** write a catch into the fish book ({ id: { n, best } }, or undefined before the first).
 *  Returns { book, first, record }: first: never caught before; record: beats your biggest */
function recordCatch(book, id, cm) {
  const was = book && book[id], b = { ...book, [id]: { n: (was ? was.n : 0) + 1, best: Math.max(was ? was.best : 0, cm) } };
  return { book: b, first: !was, record: !!was && cm > was.best };
}
const WORDS = { dawn: 'sunrise', day: 'daytime', dusk: 'sunset', night: 'after dark', up: 'rising tide', high: 'high tide', down: 'falling tide', low: 'low tide' };
/** its favourite time and tide, in words, for the fish book: 'sunset, low tide' */
function bestTimes(id) { const f = FISH[id], top = o => WORDS[Object.keys(o).reduce((a, b) => o[b] > o[a] ? b : a)]; return top(f.when) + (f.tide ? ', ' + top(f.tide) : ''); }
const FISH_KINDS = Object.keys(FISH).filter(id => FISH[id].cm);

export { waterAt, keenAt, keenNow, onlyLooks, bestTimes, CAST_MIN, CAST_MAX, CAST_TIME, castPower, castDistance, lineOf, partOfDay, biting, activity, pickFish, fishLength, weightOf, rawFrom, waitTime, nibbles, BITE_TIME, recordCatch, FISH_KINDS };
