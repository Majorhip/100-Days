// Where everybody in town is, and the way there. Pure rules: plain values in, results out (no three.js, page or R).
// src/data/routines.js holds the days and the paths; src/world/folk.js moves them.
import { PLACES } from '../data/town.js';
import { STOPS, PATHS, DAYS, JOB, FREE, CRAZE, POTS } from '../data/routines.js';
import { shopOpen, dayName, chance } from './money.js';

const AT_STOP = {};
/** a stop in the world: { x, z, yaw (null: whichever way they came), in } */
function stopAt(name) {
  if (AT_STOP[name]) return AT_STOP[name]; const s = STOPS[name], p = s.at && PLACES[s.at], deg = Math.PI / 180;
  return AT_STOP[name] = p ? { x: p.x + p.face * s.to[1], z: p.z - p.face * s.to[0], yaw: p.face * Math.PI / 2 + (s.look || 0) * deg, in: !!s.in } : { x: s.p[0], z: s.p[1], yaw: s.look === undefined ? null : s.look * deg, in: false };
}
const LINKS = {}; for (const l of PATHS) { const [a, b] = l.split(' '); (LINKS[a] = LINKS[a] || []).push(b); (LINKS[b] = LINKS[b] || []).push(a); }
const gap = (a, b) => { const p = stopAt(a), q = stopAt(b); return Math.hypot(p.x - q.x, p.z - q.z); };
/** the shortest way from one stop to another: the stops after the first one. ([] if they are the same) */
function way(from, to) {
  if (from === to) return []; const best = { [from]: 0 }, via = {}, todo = new Set([from]);
  while (todo.size) { let n = null; for (const q of todo) if (n === null || best[q] < best[n]) n = q; todo.delete(n); if (n === to) break; for (const m of LINKS[n] || []) { const d = best[n] + gap(n, m); if (best[m] === undefined || d < best[m]) { best[m] = d; via[m] = n; todo.add(m); } } }
  if (!via[to]) return null; const out = []; for (let n = to; n !== from; n = via[n]) out.unshift(n); return out;
}
const sunday = day => dayName(day) === 'Sunday';
const openAt = (p, day, hour) => p.sun ? hour >= p.hours[0] && hour < p.hours[1] : shopOpen(day, hour, p.sunTo).open;
/** do they come to town today? Bo, Pam and Lil only now and then, so the street isn't full of people: always on their first day, and Bo when the barge is in */
const comes = (id, day) => { const o = FREE[id]; return day >= o.day && (!o.often || day === o.day || !!DAYS[id].thursday && dayName(day) === 'Thursday' || chance(day, id + 'comes') < o.often); };
/** are they up and about? Otherwise they are at home, behind the shop */
const upAt = (id, day, hour) => { const p = PLACES[id], o = FREE[id]; if (o) return comes(id, day) && hour >= o.hours[0] && hour < o.hours[1]; const [a, b] = p.hours; if (DAYS[id].till && hour >= b && hour < DAYS[id].till) return true; return p.sun ? hour >= Math.min(6.5, a) && hour < Math.max(18.4, b) : sunday(day) ? hour >= DAYS[id].sunday[0][0] && hour < 18 : openAt(p, day, hour); };
/** where they mean to be now: { at: a stop, act: 'serve', 'home', or one of WORK } */
function plan(id, day, hour, weather) {
  const d = DAYS[id], p = PLACES[id], open = !!p && openAt(p, day, hour), home = { at: d.home, act: 'home' }; if (!upAt(id, day, hour)) return home;
  if (d.rain && !p && weather === 'rain') return { at: d.rain, act: 'rod' };   // (rain is when they bite)
  if (weather === 'storm' || weather === 'rain') return open ? { at: d.rain, act: 'serve' } : home;
  const list = d.sunday && sunday(day) ? d.sunday : d.thursday && dayName(day) === 'Thursday' ? d.thursday : d.day; let i = -1; while (i + 1 < list.length && list[i + 1][0] <= hour) i++; if (i < 0) return home;
  let [from, where, act] = list[i]; if (where.any) where = where.any[Math.floor(chance(day, id + from) * where.any.length)]; const till = i + 1 < list.length ? list[i + 1][0] : from + 2; if (!Array.isArray(where)) return { at: where, act };
  return { at: where[Math.min(where.length - 1, Math.max(0, Math.floor((hour - from) / (till - from) * where.length)))], act };
}
/** Nev's boat today: { n: which one, k: 0 to 1, how far along, work: 'ribs', 'planks' or 'paint', colour } */
function jobOn(day) { let d = 1, n = 0; for (;;) { const l = JOB.days[0] + Math.floor(chance(n, 'nevboat') * (JOB.days[1] - JOB.days[0] + 1)); if (day < d + l) { const k = (day - d + 1) / l; return { n, k, work: k <= 0.34 ? 'ribs' : k < 0.99 ? 'planks' : 'paint', colour: JOB.paint[n % JOB.paint.length] }; } d += l; n++; } }
/** what Lil is mad about this week */
const crazeOn = day => CRAZE[Math.floor((day - 1) / 7) % CRAZE.length];
/** how big Pam's plants are: 0 to 1 */
const grownAt = day => Math.min(1, 0.12 + 0.88 * Math.max(0, day - 1) / (POTS.grown - 1));
/** how far up the flag should be, 0 to 1 */
const flagAt = (hour, weather) => { if (weather === 'storm') return 0; const s = (a, b) => { const t = Math.min(1, Math.max(0, (hour - a) / (b - a))); return t * t * (3 - 2 * t); }; return s(6.15, 6.45) - s(18.8, 19.1); };
/** the stop nearest to a place, of those in the open */
function nearest(x, z) { let n = null, d = 1e9; for (const s in STOPS) { const q = stopAt(s); if (q.in) continue; const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; n = s; } } return { stop: n, far: d }; }
export { comes, jobOn, flagAt, crazeOn, grownAt, stopAt, way, plan, upAt, nearest, LINKS };
