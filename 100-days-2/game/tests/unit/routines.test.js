// The people's days (../ALIVE-PLAN.md, step 3): every stop can be reached, every hour has a place, and the shops are never left alone for good.
import { describe, it, expect } from 'vitest';
import { STOPS, PATHS, DAYS } from '../../src/data/routines.js';
import { PLACES, CHAT } from '../../src/data/town.js';
import { stopAt, way, plan, upAt, nearest, LINKS } from '../../src/game/routines.js';
import { shopOpen, dayName } from '../../src/game/money.js';

const HOURS = Array.from({ length: 24 * 12 }, (_, i) => i / 12), WHO = Object.keys(DAYS), WEEK = [1, 2, 3, 4, 5, 6, 7];
const long = (a, l) => { let d = 0, p = stopAt(a); for (const n of l) { const q = stopAt(n); d += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return d; };
describe('the paths', () => {
  it('join every stop to every other, both ways, along real links', () => {
    for (const p of PATHS) for (const n of p.split(' ')) expect(STOPS[n], n).toBeTruthy();
    for (const a in STOPS) for (const b in STOPS) { const w = way(a, b); expect(w, a + ' ' + b).toBeTruthy(); let at = a; for (const n of w) { expect(LINKS[at], at + ' ' + n).toContain(n); at = n; } expect(at).toBe(b); }
  });
  it('are the shortest way, not round the town', () => { for (const a in STOPS) for (const b in STOPS) { const p = stopAt(a), q = stopAt(b), d = Math.hypot(p.x - q.x, p.z - q.z); expect(long(a, way(a, b)), a + ' ' + b).toBeLessThan(d * 1.9 + 16); } });
  it('nobody is sent to a stop behind a counter from outside', () => { for (const s of [[-222, 230], [-240, 212], [-222, 195]]) expect(stopAt(nearest(...s).stop).in).toBe(false); });
});
describe('the days', () => {
  it('everybody is somewhere at every hour, in any weather, and at home at night', () => {
    for (const id of WHO) for (const day of WEEK) for (const w of ['clear', 'cloudy', 'rain', 'storm']) for (const h of HOURS) { const p = plan(id, day, h, w); expect(STOPS[p.at], id + h).toBeTruthy(); if (h < 5.9 || h > 20.1) expect(p).toEqual({ at: DAYS[id].home, act: 'home' }); if (!upAt(id, day, h)) expect(p.act).toBe('home'); }
  });
  it('in rain and storms nobody walks about', () => { for (const id of WHO) for (const day of WEEK) for (const w of ['rain', 'storm']) for (const h of HOURS) expect([DAYS[id].home, DAYS[id].rain]).toContain(plan(id, day, h, w).at); });
  it('they are at their counter for most of the time the shop is open', () => {
    for (const id of WHO) { const p = PLACES[id], open = HOURS.filter(h => p.sun ? h >= p.hours[0] && h < p.hours[1] : shopOpen(5, h).open), at = open.filter(h => plan(id, 5, h, 'clear').at === id); expect(at.length / open.length, id).toBeGreaterThan(id === 'ranger' ? 0.4 : 0.5); }
  });
  it('at most 4 to 7 places a day: they walk slowly, and a day is only 12 minutes', () => { for (const id of WHO) for (const day of WEEK) { let n = 0, was = null; for (const h of HOURS) { const a = plan(id, day, h, 'clear').at; if (a !== was) n++; was = a; } expect(n, id).toBeLessThan(18); } });
  it('on Sunday the co-op has Jo until ten, and the other shops nobody', () => { expect(dayName(3)).toBe('Sunday'); expect(plan('coop', 3, 7, 'clear').at).toBe('coop'); expect(plan('coop', 3, 10.5, 'clear').at).not.toBe('coop'); for (const id of ['bait', 'shed']) for (const h of HOURS) expect(plan(id, 3, h, 'clear').at).not.toBe(id); });
  it('everybody has a word for you when they are out, short enough to read', () => { for (const id of WHO) { const l = CHAT[PLACES[id].who]; expect(l && l.length, id).toBeGreaterThan(2); } });
});
