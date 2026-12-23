// The animals' weeks (src/game/alive.js): spells that end, weather that changes them, and nothing that can be stuck.
import { describe, it, expect } from 'vitest';
import { SPELLS, ACTS } from '../../src/data/alive.js';
import { CROCS } from '../../src/data/estuary.js';
import { packWeek, openWeek, moveOn, planned, noteSky, skyWords, usualSky, spellsOf, nextAct, EARLY } from '../../src/game/alive.js';
import { crocAt } from '../../src/game/estuary.js';
import { seasonAt } from '../../src/game/season.js';
import { tideAt } from '../../src/game/tide.js';

const dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const WHOLE = { croc: CROCS.map(c => c.id), mayor: ['mayor'], scout: ['scout'], hens: ['hens'], wallaby: ['mob1', 'mob2'], goanna: ['goanna'], cassowary: ['cassowary'], crab: ['crabs'], ray: ['ray'], eagle: ['eagles'], gull: ['gulls'], turtle: ['turtle'], dolphins: ['dolphins'], whale: ['whale'], jelly: ['jelly'], trevally: ['trevally'], whitetip: ['whitetip'], blacktip: ['blacktip'], hermit: ['hermits'], goby: ['gobies'] };
/** one animal's 100 days: [{ s, d, n }] for days 1 to 100, with this weather: (day) => 'clear', 'rain' ... */
function year(kind, id, weather, from = EARLY) { let q = null; const sky = [], out = []; for (let d = from; d <= 100; d++) { q = moveOn(kind, id, d, sky, q); noteSky(sky, d, d < 1 ? 'clear' : weather(d)); if (d >= 1) out.push(q); } return out; }
const rolled = seed => { const r = dice(seed), all = {}; return d => all[d] = all[d] || (k => { const s = seasonAt(d); return k < s.storm * 0.4 ? 'storm' : k < s.storm * 0.4 + s.rain * 1.5 ? 'rain' : 'clear'; })(r()); };

describe('spells', () => {
  it('100 days, 200 times over with different weather: never stuck, never too short or long, never the same twice, and back within about two weeks', () => {
    for (const kind in SPELLS) for (const id of WHOLE[kind]) {
      const all = spellsOf(kind, id), late = []; for (let w = 1; w <= 200; w++) {
        const days = year(kind, id, rolled(w * 977)), seen = {}; let from = 0;
        days.forEach((q, i) => { const day = i + 1, end = i === 99 || days[i + 1].d !== q.d; expect(all[q.s], id).toBeDefined(); if (q.d === day || i === 0) { if (i) expect(days[i - 1].s).not.toBe(q.s); from = q.d; if (seen[q.s] !== undefined && !all[q.s].once) late.push(q.d - seen[q.s]); } if (end) { const n = day - from + 1; expect(n, id + ' ' + q.s).toBeLessThanOrEqual(all[q.s].days[1]); if (i < 99) expect(n, id + ' ' + q.s).toBeGreaterThanOrEqual(all[q.s].days[0]); seen[q.s] = day; } });
        for (const n in all) if (!all[n].once) expect(seen[n], id + ' ' + n).toBeDefined();
      }
      late.sort((a, b) => a - b); if (id !== 'doris') { expect(late[Math.floor(late.length / 2)], id).toBeLessThanOrEqual(14); expect(late[late.length - 1], id).toBeLessThanOrEqual(20); }
    }
  });
  it('a wet, a dry and a stormy month give different weeks', () => {
    const line = w => CROCS.map(c => year('croc', c.id, w).map(q => q.s[0]).join('')).join(' '), dry = line(() => 'clear'), wet = line(() => 'rain'), some = line(d => d % 9 < 3 ? 'storm' : 'clear'); expect(wet).not.toBe(dry); expect(some).not.toBe(dry); expect(some).not.toBe(wet);
    const hungry = l => l.split('h').length; expect(hungry(wet)).toBeGreaterThan(hungry(dry));   // (they feed most in the wet)
  });
  it('not everybody does the same at once', () => { let same = 0; for (let d = 1; d <= 100; d++) if (new Set(CROCS.map(c => planned('croc', c.id, d).s)).size === 1) same++; expect(same).toBeLessThan(5); });
  it('the same day is the same every time it is asked', () => { for (const d of [1, 33, 70, 100, 4]) for (const c of CROCS) expect(planned('croc', c.id, d)).toEqual(year('croc', c.id, () => 'clear')[d - 1]); });
  it('an old save, on day 45, wakes up in the middle of everyone\'s week', () => { let began = 0; for (const c of CROCS) { let q = planned('croc', c.id, 35); const sky = []; for (let d = 36; d <= 45; d++) { noteSky(sky, d - 1, usualSky(d - 1)); q = moveOn('croc', c.id, d, sky, q); } if (q.d === 45) began++; expect(q.d).toBeGreaterThan(38); } expect(began).toBeLessThan(4); });
  it('copes with a spell it doesn\'t know, and with nothing at all', () => { expect(SPELLS.croc[moveOn('croc', 'kevin', 9, undefined, { s: 'holiday', d: 3, n: 5 }).s]).toBeDefined(); expect(moveOn('croc', 'kevin', 9, [], null).d).toBe(9); });
});

describe('the weather they remember', () => {
  it('a wet run, a dry run, a hot day and after a storm', () => {
    const sky = []; for (let d = 50; d <= 60; d++) noteSky(sky, d, d === 57 ? 'storm' : d === 58 ? 'rain' : 'clear'); expect(sky.length).toBe(7); expect(skyWords(sky, 58)).toMatchObject({ wetrun: true, dryrun: false, storm: true, hot: true }); expect(skyWords(sky, 60)).toMatchObject({ wetrun: false, storm: false }); expect(skyWords([], 5)).toMatchObject({ wetrun: false, dryrun: true, storm: false });
  });
});

describe('the crocs', () => {
  it('are away as much as they always were: 20% of the days, give or take 3, whatever the weather', () => {
    for (let w = 0; w < 200; w++) { let away = 0; for (const c of CROCS) for (const q of w ? year('croc', c.id, rolled(w * 31)) : year('croc', c.id, () => 'clear')) if (q.s === 'roam') away++; expect(away / 600).toBeGreaterThanOrEqual(0.17); expect(away / 600).toBeLessThanOrEqual(0.23); }
  });
  it('Trevor and Gary roam the most; Doris guards her nest once, for two weeks or more, from day 61', () => {
    const n = id => year('croc', id, () => 'clear').filter(q => q.s === 'roam').length; for (const id of ['beryl', 'kevin', 'doris', 'princess']) expect(Math.min(n('trevor'), n('gary'))).toBeGreaterThan(n(id));
    for (let w = 1; w < 40; w++) { const d = year('croc', 'doris', rolled(w)).map((q, i) => q.s === 'nest' ? i + 1 : 0).filter(Boolean); expect(d[0]).toBeGreaterThanOrEqual(61); expect(d[0]).toBeLessThanOrEqual(70); expect(d.length).toBeGreaterThanOrEqual(14); expect(d[d.length - 1] - d[0] + 1).toBe(d.length); } for (const c of CROCS) if (c.id !== 'doris') expect(spellsOf('croc', c.id).nest).toBeUndefined();
  });
  it('the same day and hour, the same place', () => { for (const c of CROCS) for (let d = 1; d < 100; d += 7) for (const h of [2, 8, 9.5, 13, 16]) { const t = tideAt(d, h), s = seasonAt(d).dry; expect(crocAt(c, d, h, t, s)).toBe(crocAt(c, d, h, t, s)); } for (const c of CROCS) expect(crocAt(c, 9, 9, -1, 1, 'roam')).toBe('away'); });
  it('a hungry one only warms up in the morning; the others lie in the sun as they always did', () => { const c = CROCS[0]; expect(crocAt(c, 5, 9, -1, 1, 'hungry')).toBe('bank'); expect(crocAt(c, 5, 12, -1, 1, 'hungry')).toBe('water'); for (const s of ['warm', 'full', 'nest']) { expect(crocAt(c, 5, 12, -1, 1, s)).toBe('bank'); expect(crocAt(c, 5, 12, -1, 0.1, s)).toBe('water'); expect(crocAt(c, 5, 12, 0.5, 1, s)).toBe('water'); expect(crocAt(c, 5, 20, -1, 1, s)).toBe('water'); } });
});

describe('in a save', () => {
  it('a week is a few letters, and comes back as it was; an older save, or a broken one, is fine too', () => {
    for (const kind in SPELLS) for (const id of WHOLE[kind]) for (const day of [1, 7, 45, 99, 140]) { const q = planned(kind, id, day), t = packWeek(kind, q); expect(openWeek(kind, id, t)).toEqual({ s: q.s, d: q.d, n: q.n, l: q.l }); expect(t.length, t).toBeLessThan(45); expect(openWeek(kind, id, q)).toBe(q); }
    for (const bad of ['', 'x', 'nowhere 3 4', 'x 1 1 2,3', 7, {}, { s: 'nowhere', d: 1 }]) expect(openWeek('croc', 'kevin', bad)).toBe(null);
  });
});
describe('activities', () => {
  it('every one ends, and has a next one that leads back to an everyday one', () => {
    for (const kind in ACTS) for (const a in ACTS[kind]) { const q = ACTS[kind][a]; expect(q.most, a).toBeGreaterThan(0); expect(ACTS[kind][q.next], a).toBeDefined(); expect(q.next).not.toBe(a); expect(nextAct(kind, a, 0)).toBe(a); expect(nextAct(kind, a, q.most)).toBe(q.next); } expect(nextAct('croc', 'dancing', 0)).toBe('bank');
  });
  it('a croc that is on land after an attack is back in the water within 15 seconds, by its own clock', () => { let a = 'hold', t = 0; while (!['water', 'sink'].includes(a)) { t += ACTS.croc[a].most; a = ACTS.croc[a].next; } expect(t).toBeLessThan(15); for (const n in ACTS.croc) { let k = n, land = 0; for (let i = 0; i < 6 && ACTS.croc[k].land; i++) { k = ACTS.croc[k].next; land++; } expect(land, n).toBeLessThan(6); } });
});
