// The people's days (../ALIVE-PLAN.md, step 3): every stop can be reached, every hour has a place, and the shops are never left alone for good.
import { describe, it, expect } from 'vitest';
import { STOPS, PATHS, DAYS, WORK, HABITS, JOB, FREE } from '../../src/data/routines.js';
import { PLACES, CHAT } from '../../src/data/town.js';
import { comes, stopAt, way, plan, upAt, nearest, LINKS, jobOn, flagAt } from '../../src/game/routines.js';
import { shopOpen, dayName } from '../../src/game/money.js';

const HOURS = Array.from({ length: 24 * 12 }, (_, i) => i / 12), WHO = Object.keys(DAYS), SHOPS = WHO.filter(id => PLACES[id]), WEEK = [1, 2, 3, 4, 5, 6, 7];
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
  it('in rain and storms nobody walks about', () => { for (const id of WHO) for (const day of WEEK) for (const w of ['rain', 'storm']) for (const h of HOURS) { const p = plan(id, day + 20, h, w); expect([DAYS[id].home, DAYS[id].rain]).toContain(p.at); if (id === 'kai' && w === 'storm') expect(p.act).toBe('home'); } });
  it('they are at their counter for most of the time the shop is open', () => {
    for (const id of SHOPS) { const p = PLACES[id], open = HOURS.filter(h => p.sun ? h >= p.hours[0] && h < p.hours[1] : shopOpen(5, h).open), at = open.filter(h => plan(id, 5, h, 'clear').at === id); expect(at.length / open.length, id).toBeGreaterThan(id === 'ranger' ? 0.4 : 0.5); }
  });
  it('not too many places a day (a round counts each stop): they walk slowly, and a day is only 12 minutes', () => { for (const id of WHO) for (const day of WEEK) { let n = 0, was = null; for (const h of HOURS) { const a = plan(id, day, h, 'clear').at; if (a !== was) n++; was = a; } expect(n, id).toBeLessThan(20); } });
  it('while a shop is open, whoever runs it is there, every hour of every day and in any weather', () => {
    const bad = []; for (const id of SHOPS) { const p = PLACES[id], ok = [id, { ranger: 'flag', shed: 'shedbow' }[id]]; for (let day = 1; day <= 100; day++) for (const w of ['clear', 'rain', 'storm']) for (const h of HOURS) { if (!(p.sun ? h >= p.hours[0] && h < p.hours[1] : shopOpen(day, h, p.sunTo).open)) continue; const q = plan(id, day, h, w); if (!(ok.includes(q.at) || w !== 'clear' && q.at === DAYS[id].rain)) bad.push([id, day, h, w, q.at]); } } expect(bad.slice(0, 5)).toEqual([]);
  });
  it('Bo, Pam and Lil come only now and then, so the street is not full: often one of them, or nobody', () => {
    const n = []; for (let day = 9; day <= 100; day++) n.push(['bo', 'pam', 'lil'].filter(id => comes(id, day)).length); const mean = n.reduce((a, b) => a + b) / n.length; expect(mean).toBeGreaterThan(0.8); expect(mean).toBeLessThan(1.6); expect(n.filter(k => k === 3).length).toBeLessThan(15); expect(n.filter(k => k === 0).length).toBeGreaterThan(10);
    for (const id of ['bo', 'pam', 'lil']) expect(comes(id, FREE[id].day)).toBe(true); for (let day = 4; day <= 100; day++) if (dayName(day) === 'Thursday') expect(comes('bo', day)).toBe(true);   // (the barge)
  });
  it('on Sunday the co-op has Jo until ten, and the other shops nobody', () => { expect(dayName(3)).toBe('Sunday'); expect(plan('coop', 3, 7, 'clear').at).toBe('coop'); expect(plan('coop', 3, 10.5, 'clear').at).not.toBe('coop'); for (const id of ['bait', 'shed']) for (const h of HOURS) expect(plan(id, 3, h, 'clear').at).not.toBe(id); });
  it('everybody has a word for you when they are out, short enough to read', () => { for (const id of SHOPS) { const l = CHAT[PLACES[id].who]; expect(l && l.length, id).toBeGreaterThan(2); } });
  it('Kai is out from day 14, from 8 until 17.7, as he always was', () => { for (const h of HOURS) { expect(plan('kai', 13, h, 'clear').act).toBe('home'); if (h < 8 || h >= 17.7) expect(plan('kai', 20, h, 'clear').act).toBe('home'); } expect(plan('kai', 14, 8, 'clear')).toEqual({ at: 'kai', act: 'rod' }); });
  it('another day, another round', () => { for (const id of ['museum', 'kai']) { const seen = new Set(); for (let d = 14; d < 35; d++) seen.add(HOURS.map(h => plan(id, d, h, 'clear').at).join('')); expect(seen.size, id).toBeGreaterThan(1); } });
});
describe('their work', () => {
  it('every kind of work and every habit is a movement they have, and seats are where a chair is', async () => {
    const { rig, open } = await import('../../tools/wildlife/feet.mjs').then(async m => ({ rig: m.rig, open: m.open })), { MODELS } = await import('../../tools/wildlife/feet.mjs'), has = Object.keys(rig(await open(MODELS.People.file)).clips);
    for (const k of Object.values(WORK)) for (const n of [k.still, k.walk, ...(k.now || [])].filter(Boolean)) expect(has).toContain(n); for (const l of Object.values(HABITS)) for (const n of l) expect(has).toContain(n);
    for (const id of WHO) for (const l of [DAYS[id].day, DAYS[id].sunday || []]) for (const [, at, act] of l) { expect(['serve', 'look', 'home', 'mayor']).toEqual(expect.arrayContaining(WORK[act] ? [] : [act])); if ((WORK[act] || {}).seat) expect(STOPS[at].look, at).not.toBe(undefined); }
  });
  it('Nev builds a boat in 3 to 6 days: ribs, then planks, then paint, and then the next one', () => {
    let was = jobOn(1), start = 1; const ORDER = ['ribs', 'planks', 'paint']; for (let d = 2; d <= 130; d++) { const j = jobOn(d); if (j.n !== was.n) { expect(j.n).toBe(was.n + 1); expect(was.work).toBe('paint'); expect(j.work).toBe('ribs'); expect(d - start).toBeGreaterThanOrEqual(JOB.days[0]); expect(d - start).toBeLessThanOrEqual(JOB.days[1]); start = d; } else { expect(j.k).toBeGreaterThan(was.k); expect(ORDER.indexOf(j.work)).toBeGreaterThanOrEqual(ORDER.indexOf(was.work)); } was = j; }
  });
  it('the flag is down at night, up in the day, and down in a storm', () => { expect(flagAt(3, 'clear')).toBe(0); expect(flagAt(12, 'clear')).toBe(1); expect(flagAt(22, 'clear')).toBe(0); expect(flagAt(12, 'storm')).toBe(0); });
});
