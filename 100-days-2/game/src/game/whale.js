// Where the whales are, and what they do. It all comes from the day and the hour, so nothing about it has to be saved but the day you came too close.
// Pure rules: plain values in, results out (no three.js, page or R).
import { TRACK, WHALE as W } from '../data/whale.js';
import { chance } from './money.js';

const HOUR = 50;   // real seconds in a game hour
const mid = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/* the track, every metre or so: [x, z, how far along] */
const LINE = (() => { const out = [], n = TRACK.length, at = i => TRACK[Math.max(0, Math.min(n - 1, i))]; let l = 0; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 60; k++) { const q = [0, 1].map(j => mid(at(i - 1)[j], at(i)[j], at(i + 1)[j], at(i + 2)[j], k / 60)); if (out.length) l += Math.hypot(q[0] - out[out.length - 1][0], q[1] - out[out.length - 1][1]); out.push([...q, l]); } return out; })();
const LONG = LINE[LINE.length - 1][2];
/** the place s metres along: { x, z, yaw } */
function along(s, back) { const w = back ? LONG - s : s; let a = 0, b = LINE.length - 1; while (b - a > 1) { const m = a + b >> 1; if (LINE[m][2] <= w) a = m; else b = m; } const p = LINE[a], q = LINE[b], t = (w - p[2]) / (q[2] - p[2] || 1), yaw = Math.atan2(q[0] - p[0], q[1] - p[1]) + (back ? Math.PI : 0); return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, yaw }; }
/** does one come past today? spell: 'pass' or not; gone: the day you frightened it away. After the hundred days, once in a while */
const whaleToday = (day, spell, gone) => gone !== day && (day <= W.last ? spell === 'pass' : day > 100 && chance(day, 'latewhale') < 0.15);
const calfToday = day => day >= W.calf && day <= W.last;
/** where it is at this hour, or null: before it comes, and after it has gone. t: seconds since it came */
function whaleAt(day, hour) { const t = (hour - W.start) * HOUR, s = t * W.speed; return t < 0 || s > LONG ? null : { ...along(s, day >= W.back), t, s }; }
/** what it does in one round, from one deep dive to the next: [[seconds into it, movement]]. near: it is close to the headland; deep: there is water enough to jump */
function whaleRound(day, n, { near = false, deep = false, windy = false } = {}) {
  const k = chance(day * 40 + n, 'whale'), l = [[2, 'Blow']]; if (near) l.push([12, 'Wave'], [23, 'Blow']); else if (deep && k < (windy ? 0.6 : 0.35)) l.push([14, 'Breach'], [25, 'Blow']); else l.push([15, 'Blow'], [28, 'Blow']); l.push([40, 'Dive']); return l;
}
export { LINE, LONG, along, whaleToday, calfToday, whaleAt, whaleRound };
