// How the animals live: weeks that differ, and never a moment with nothing to do next. Pure rules: plain values in, results
// out (no three.js, page or R). src/world/alive.js connects them. All the luck comes from the day and the animal's name (chance),
// so the same day is the same after loading.
import { SPELLS, WHO, ACTS } from '../data/alive.js';
import { chance } from './money.js';
import { seasonAt } from './season.js';

/* ---------- the weather of the last days ---------- */
/* sky: the last seven days, oldest first: { d: day, r: rain or storm, s: storm, h: 30 degrees or more } */
const KEEP = 7, HOT = 30;
/** words for the weather up to and with this day: { wetrun, dryrun, hot, storm } */
function skyWords(sky, day) {
  const get = n => (sky || []).find(q => q.d === day - n), wet = n => { const q = get(n); return !!(q && q.r); }; let rain = 0, dry = true; for (let i = 0; i < 3; i++) if (wet(i)) rain++; for (let i = 0; i < 5; i++) if (wet(i)) dry = false;
  return { wetrun: rain >= 2, dryrun: dry, hot: !!(get(0) || {}).h, storm: [0, 1, 2].some(n => (get(n) || {}).s) };
}
/** note the weather of today (changes sky) */
function noteSky(sky, day, weather) {
  let q = sky.find(q => q.d === day); if (!q) { q = { d: day }; sky.push(q); if (seasonAt(day).day >= HOT) q.h = 1; } if (weather === 'rain' || weather === 'storm') q.r = 1; if (weather === 'storm') q.s = 1;
  for (let i = sky.length - 1; i >= 0; i--) if (sky[i].d <= day - KEEP || sky[i].d > day) sky.splice(i, 1); return sky;
}
/** weather for days nobody saw: what is usual for the season */
function usualSky(day) { const s = seasonAt(day), k = chance(day, 'usual'), rain = Math.min(0.8, s.rain * 1.6); return k < s.storm * 0.35 ? 'storm' : k < s.storm * 0.35 + rain ? 'rain' : 'clear'; }

/* ---------- spells ---------- */
const spellsOf = (kind, id) => { const out = {}, own = WHO[id] || {}; for (const n in SPELLS[kind]) { const q = SPELLS[kind][n]; if (!q.only || q.only.includes(id)) out[n] = { ...q, ...own[n] }; } return out; };
/** the next spell for this animal. was: its last one ({ s, l }, or null) */
function pick(kind, id, day, words, was) {
  const all = spellsOf(kind, id), seen = (was && was.l) || {}; let best = null, sum = 0; const list = [];
  for (const n in all) {
    const q = all[n]; if (was && was.s === n || q.from > day || q.to < day || q.once && seen[n]) continue; if (q.once) return n;
    const gap = day - (seen[n] === undefined ? EARLY - 5 : seen[n]); if (gap >= q.seen && (!best || gap / q.seen > best.over)) best = { n, over: gap / q.seen };
    const w = q.w * (q.after && words[q.after] ? q.more : 1) * (0.4 + gap / q.seen); list.push([n, w]); sum += w;
  }
  if (best) return best.n; let k = chance(day, 'spell' + id) * sum; for (const [n, w] of list) if ((k -= w) <= 0) return n; return list[list.length - 1][0];
}
/** one midnight for one animal. was: { s: spell, d: the day it began, n: how many days, l: { spell: the last day of it } } or null.
 *  Returns the same shape (a new one if it changed) */
function moveOn(kind, id, day, sky, was) {
  const all = spellsOf(kind, id), words = skyWords(sky, day - 1), now = was && all[was.s];
  if (now) { const been = day - was.d, called = Object.keys(all).some(n => all[n].once && !(was.l || {})[n] && day >= all[n].from && day <= all[n].to && was.s !== n); if (been < was.n && !(now.ends && words[now.ends] && been >= now.days[0]) && !(called && been >= now.days[0])) return was; }
  const l = { ...(was && was.l) }; if (now) l[was.s] = day - 1; const s = pick(kind, id, day, words, was ? { ...was, l } : null), [a, b] = all[s].days; return { s, d: day, n: a + Math.floor(chance(day, 'long' + id) ** 1.4 * (b - a + 1)), l };
}
const EARLY = -13;   // everyone's weeks began long before you came, so day 1 is in the middle of one
const PLAN = new Map();
/** the spell on this day if the sky had stayed clear all the time: the same every time it is asked */
function planned(kind, id, day) {
  let p = PLAN.get(id); if (!p) PLAN.set(id, p = []); const i = Math.max(0, day - EARLY);
  while (p.length <= i) { const d = EARLY + p.length; p.push(moveOn(kind, id, d, [], p.length ? p[p.length - 1] : null)); } return p[i];
}

/* ---------- in a save ---------- */
/** one animal's week as a few letters, because a save must stay small: 'home 41 4 12,,30' is its spell, the day it began, how many days, and the last day of
 *  each other spell, in the order of SPELLS */
function packWeek(kind, q) { const l = Object.keys(SPELLS[kind]).map(n => (q.l || {})[n] === undefined ? '' : q.l[n]).join(',').replace(/,+$/, ''); return q.s + ' ' + q.d + ' ' + q.n + (l ? ' ' + l : ''); }
/** and back again; null if it is not one */
function openWeek(kind, id, text) {
  if (text && typeof text === 'object') return spellsOf(kind, id)[text.s] && text.d <= 1e6 ? text : null; const [s, d, n, l = ''] = String(text).split(' '), out = { s, d: +d, n: +n, l: {} }; if (!spellsOf(kind, id)[s] || !(out.d <= 1e6) || !(out.n > 0)) return null;
  const names = Object.keys(SPELLS[kind]); l.split(',').forEach((v, i) => { if (v !== '' && names[i] && Number.isFinite(+v)) out.l[names[i]] = +v; }); return out;
}

/* ---------- activities ---------- */
/** what comes next once this has lasted t seconds: the same one, or its `next` when its time is up */
const nextAct = (kind, act, t) => { const a = ACTS[kind][act]; return !a ? Object.keys(ACTS[kind])[0] : t >= a.most ? a.next : act; };

export { packWeek, openWeek, skyWords, noteSky, usualSky, moveOn, planned, spellsOf, nextAct, EARLY };
