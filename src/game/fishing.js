// The rules of fishing (FISHING-PLAN.md), added after the migration: the cast, which fish bites,
// and the fight. Pure rules: plain values in, results out (no three.js, page or R). Anything that
// needs luck takes `rand`, a function like Math.random.
// src/player/fishing.js connects them to the game.
import { FISH, FIGHT } from '../data/fish.js';

const CAST_MIN = 4, CAST_MAX = 18, CAST_TIME = 1.3;   // metres; seconds of holding for the longest throw
/** how full the power bar is after holding for t seconds (0-1): it fills and stays full */
const castPower = t => Math.max(0, Math.min(1, t / CAST_TIME));
const castDistance = power => CAST_MIN + (CAST_MAX - CAST_MIN) * power;

/** 'dawn' 5-8, 'day' 8-17, 'dusk' 17-20, 'night' 20-5 */
const partOfDay = hour => hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';

/** the fish that bite in this water now: [id, weight]. s: { water, hour, rain } */
function biting(s) {
  const part = partOfDay(s.hour);
  return Object.keys(FISH).filter(id => {
    const f = FISH[id];
    return f.water.includes(s.water) && (f.when === 'any' || f.when.includes(part) || (f.rain && s.rain));
  }).map(id => [id, FISH[id].w]);
}
/** which one takes the hook */
function pickFish(s, rand) {
  const pool = biting(s), all = pool.reduce((n, p) => n + p[1], 0); let r = rand() * all;
  for (const [id, w] of pool) if ((r -= w) < 0) return id;
  return pool.length ? pool[pool.length - 1][0] : null;
}
/** its length in cm (0 for the boot): most are middling, a real whopper is rare */
function fishLength(id, rand) {
  const cm = FISH[id].cm; if (!cm) return 0;
  return Math.round(cm[0] + (cm[1] - cm[0]) * (rand() + rand()) / 2);
}
/** seconds until the first nibble. near: there's a school by the float; scared: it landed on top of one */
function waitTime(s, rand) { return (2 + rand() * 3.5) * (s.scared ? 1.7 : s.near ? 0.55 : 1); }
/** the gaps between nibbles; the bite follows the last (one to three nibbles) */
function nibbles(rand) { return Array.from({ length: 1 + Math.floor(rand() * 3) }, () => 0.7 + rand() * 0.7); }
const BITE_TIME = 1.3;   // seconds to set the hook, as in the original

/* ---------- the fight ---------- */
// Hold to reel: the line gets tighter. Let go: it gets slacker. The fish does its own pulling: it
// swims, then runs (let go!), then rests (reel hard!). While the tension is in the green it comes closer.
function newFight() { return { tension: 0.5, left: 1, mode: 'swim', modeT: 0.9, over: 0, slack: 0, time: 0, end: null, leap: false }; }
/**
 * One small step of the fight. Changes and returns f.
 *   f.tension  0-1     f.left  how far the fish still has to come (1 at the start, 0: landed)
 *   f.mode     'swim', 'run' or 'rest'        f.leap  true on the step it jumps
 *   f.end      null, 'land', 'snap' (the line broke) or 'spit' (it got off the hook)
 */
function stepFight(f, id, reeling, level, dt, rand) {
  if (f.end) return f;
  const fish = FISH[id], k = FIGHT[level] || FIGHT.normal, tired = 0.6 + 0.4 * f.left;
  f.time += dt; f.leap = false; f.modeT -= dt;
  if (f.modeT <= 0) {
    if (f.mode === 'swim' && fish.run) { f.mode = 'run'; f.modeT = fish.run * (0.75 + rand() * 0.5); f.leap = !!fish.leaps && rand() < 0.7; }
    else if (f.mode === 'run') { f.mode = 'rest'; f.modeT = 0.9 + rand() * 0.8; }
    else { f.mode = 'swim'; f.modeT = 0.8 + rand() * 1.1; }
  }
  const tug = f.mode === 'run' ? fish.pull * tired * 0.55 : f.mode === 'rest' ? -0.12 : fish.pull * 0.1;
  f.tension = Math.max(0, Math.min(1, f.tension + ((reeling ? 0.28 + 0.12 * fish.pull : -0.5) + tug) * dt));
  const green = f.tension >= k.lo && f.tension <= k.hi;
  let pace = green ? (reeling ? 1 : 0.35) : reeling ? 0.4 : 0;
  if (f.mode === 'run') pace = reeling ? pace * 0.3 : -0.3; else if (f.mode === 'rest') pace *= 1.35;
  f.left = Math.max(0, Math.min(1, f.left - pace * dt / fish.work));
  f.over = f.tension > k.hi ? f.over + dt : Math.max(0, f.over - dt * 1.5);
  f.slack = f.tension < k.lo ? f.slack + dt : Math.max(0, f.slack - dt * 1.5);
  if (f.left <= 0) f.end = 'land'; else if (f.over >= k.snap) f.end = 'snap'; else if (f.slack >= k.spit) f.end = 'spit';
  return f;
}

/* ---------- the records ---------- */
/** write a catch into the fish book ({ id: { n, best } }, or undefined before the first).
 *  Returns { book, first, record }: first: never caught before; record: beats your biggest */
function recordCatch(book, id, cm) {
  const was = book && book[id], b = { ...book, [id]: { n: (was ? was.n : 0) + 1, best: Math.max(was ? was.best : 0, cm) } };
  return { book: b, first: !was, record: !!was && cm > was.best };
}
const FISH_KINDS = Object.keys(FISH).filter(id => FISH[id].cm), LEGENDS = FISH_KINDS.filter(id => FISH[id].legend);
const caughtAll = book => !!book && FISH_KINDS.every(id => book[id]);
const caughtLegend = book => !!book && LEGENDS.some(id => book[id]);

export { CAST_MIN, CAST_MAX, CAST_TIME, castPower, castDistance, partOfDay, biting, pickFish, fishLength, waitTime, nibbles, BITE_TIME, newFight, stepFight, recordCatch, FISH_KINDS, LEGENDS, caughtAll, caughtLegend };
