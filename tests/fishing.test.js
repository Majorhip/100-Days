// Fishing (src/game/fishing.js, src/data/fish.js): the cast, which fish bites where and when, the
// fight, and the fish book. The rules are pure, so they are tested straight, with no stand-ins.
import { describe, it, expect } from 'vitest';
import { FISH, FIGHT } from '../src/data/fish.js';
import { castPower, castDistance, CAST_TIME, partOfDay, biting, pickFish, fishLength, waitTime, nibbles, newFight, stepFight, recordCatch, FISH_KINDS, LEGENDS, caughtAll, caughtLegend } from '../src/game/fishing.js';

/** the same luck every run */
const dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ids = (water, hour, rain) => biting({ water, hour, rain }).map(p => p[0]).sort();

/** a player who reels below the middle of the green and lets go when the fish runs, `late` seconds late */
function play(id, level, late, seed) {
  const rand = dice(seed), f = newFight(), seen = [];
  while (!f.end && f.time < 90) {
    seen.push([f.tension, f.mode]); const [t, mode] = seen[Math.max(0, seen.length - 1 - Math.round(late * 30))];
    stepFight(f, id, mode === 'run' ? t < 0.35 : t < 0.58, level, 1 / 30, rand);
  }
  return f;
}
const landed = (id, level, late) => { let n = 0, time = 0; for (let s = 1; s <= 60; s++) { const f = play(id, level, late, s * 977); if (f.end === 'land') { n++; time += f.time; } } return { share: n / 60, time: time / (n || 1) }; };

describe('the cast', () => {
  it('4 m at a tap, 18 m after holding for 1.3 s, and no further', () => {
    expect([0, CAST_TIME / 2, CAST_TIME, 9].map(t => castDistance(castPower(t)))).toEqual([4, 11, 18, 18]);
  });
  it('near a school bites come sooner; on top of it, later', () => {
    const w = s => waitTime(s, () => 0.5);
    expect(w({ near: true })).toBeLessThan(w({})); expect(w({ scared: true })).toBeGreaterThan(w({}));
    for (let s = 1; s < 50; s++) expect(nibbles(dice(s)).length).toBeGreaterThanOrEqual(1), expect(nibbles(dice(s)).length).toBeLessThanOrEqual(3);
  });
});

describe('which fish bites', () => {
  it('the parts of the day', () => {
    expect([4.9, 5, 8, 17, 20, 23].map(partOfDay)).toEqual(['night', 'dawn', 'day', 'dusk', 'night', 'night']);
  });
  it('depends on the water, the time and the rain', () => {
    expect(ids('mirror', 12)).toEqual(['boot', 'minnow', 'perch']);
    expect(ids('mirror', 18)).toEqual(['boot', 'minnow', 'trout', 'whiskers']);
    expect(ids('pond', 12)).toEqual(['boot', 'minnow', 'perch']);
    expect(ids('pond', 12, true)).toContain('catfish'); expect(ids('pond', 22)).toContain('catfish');
    expect(ids('oasis', 12)).toContain('carp');
    expect(ids('sea', 12)).toEqual(['boot', 'mackerel']); expect(ids('sea', 22)).toContain('bass');
    expect(ids('ice', 12)).toEqual(['boot', 'char']); expect(ids('ice', 22)).toContain('ghost');
  });
  it('something bites in every water at every hour', () => {
    for (const water of ['mirror', 'pond', 'oasis', 'sea', 'ice']) for (let h = 0; h < 24; h++) expect(ids(water, h).length).toBeGreaterThan(1);
  });
  it('a legend is about 1 in 15 where and when it bites, and never elsewhere', () => {
    const rand = dice(7), count = (s, id) => { let n = 0; for (let i = 0; i < 4000; i++) if (pickFish(s, rand) === id) n++; return n / 4000; };
    for (const [s, id] of [[{ water: 'mirror', hour: 18 }, 'whiskers'], [{ water: 'ice', hour: 22 }, 'ghost']]) { expect(count(s, id)).toBeGreaterThan(0.04); expect(count(s, id)).toBeLessThan(0.1); }
    expect(count({ water: 'mirror', hour: 12 }, 'whiskers')).toBe(0);
  });
  it('lengths stay between the smallest and the biggest', () => {
    const rand = dice(3);
    for (const id of FISH_KINDS) for (let i = 0; i < 100; i++) { const cm = fishLength(id, rand); expect(cm).toBeGreaterThanOrEqual(FISH[id].cm[0]); expect(cm).toBeLessThanOrEqual(FISH[id].cm[1]); }
    expect(fishLength('boot', rand)).toBe(0);
  });
});

describe('the fight', () => {
  it('holding all the time snaps the line, and doing nothing loses the hook, for every fish', () => {
    for (const id of FISH_KINDS) for (const [reel, end] of [[true, 'snap'], [false, 'spit']]) { const f = newFight(), r = dice(5); while (!f.end && f.time < 60) stepFight(f, id, reel, 'normal', 1 / 30, r); expect([id, f.end]).toEqual([id, end]); }
  });
  it('someone who takes half a second to react lands every ordinary fish, in 3 to 16 seconds', () => {
    for (const id of FISH_KINDS.filter(k => !FISH[k].legend)) { const r = landed(id, 'normal', 0.5); expect(r.share, id).toBeGreaterThan(0.95); expect(r.time, id).toBeGreaterThan(2.5); expect(r.time, id).toBeLessThan(17); }
  });
  it('a legend takes 20 to 30 seconds and quick hands', () => {
    for (const id of LEGENDS) { const r = landed(id, 'normal', 0.3); expect(r.share, id).toBeGreaterThan(0.8); expect(r.time, id).toBeGreaterThan(19); expect(r.time, id).toBeLessThan(30); expect(landed(id, 'normal', 0.9).share, id).toBeLessThan(0.5); }
  });
  it('Easy forgives more than Normal, and Normal more than Hard', () => {
    const [e, n, h] = [FIGHT.easy, FIGHT.normal, FIGHT.hard], wide = k => k.hi - k.lo;
    expect(wide(e)).toBeGreaterThan(wide(n)); expect(wide(n)).toBeGreaterThan(wide(h));
    expect([e.snap > n.snap, n.snap > h.snap, e.spit > n.spit, n.spit > h.spit]).toEqual([true, true, true, true]);
  });
  it('is the same at 20 and at 60 frames a second, near enough', () => {
    const run = fps => { let t = 0; for (let s = 1; s <= 40; s++) { const f = newFight(), r = dice(s); while (!f.end) stepFight(f, 'trout', f.mode === 'run' ? f.tension < 0.35 : f.tension < 0.58, 'normal', 1 / fps, r); t += f.time; } return t / 40; };
    expect(Math.abs(run(20) - run(60))).toBeLessThan(1);
  });
});

describe('food', () => {
  it('about 4 to 7 raw fish a minute, where the original gave about 10', () => {
    const rand = dice(11);
    for (const [water, hour] of [['mirror', 12], ['mirror', 18], ['pond', 22], ['oasis', 12], ['sea', 12], ['sea', 22], ['ice', 12]]) {
      let raw = 0, t = 0;
      for (let i = 0; i < 400; i++) { const id = pickFish({ water, hour }, rand), f = play(id, 'normal', 0.4, i + 1); t += 4.5 + waitTime({}, rand) + nibbles(rand).reduce((a, b) => a + b, 0) + f.time; if (f.end === 'land') raw += FISH[id].raw; }
      expect(raw / t * 60, water + ' at ' + hour).toBeGreaterThan(3); expect(raw / t * 60, water + ' at ' + hour).toBeLessThan(7);
    }
  });
  it('raw fish and XP per catch', () => {
    expect(Object.fromEntries(Object.keys(FISH).map(k => [k, [FISH[k].raw, FISH[k].xp]]))).toEqual({ minnow: [1, 6], perch: [1, 7], trout: [2, 9], catfish: [3, 12], carp: [2, 10], mackerel: [1, 8], bass: [2, 11], char: [2, 11], boot: [0, 2], whiskers: [5, 40], ghost: [5, 40] });
  });
});

describe('the fish book', () => {
  it('counts catches and keeps the biggest', () => {
    let r = recordCatch(undefined, 'trout', 40); expect([r.first, r.record, r.book]).toEqual([true, false, { trout: { n: 1, best: 40 } }]);
    r = recordCatch(r.book, 'trout', 35); expect([r.first, r.record, r.book.trout]).toEqual([false, false, { n: 2, best: 40 }]);
    r = recordCatch(r.book, 'trout', 52); expect([r.record, r.book.trout]).toEqual([true, { n: 3, best: 52 }]);
  });
  it('the badges: one legend, and every kind (the boot does not count)', () => {
    const all = Object.fromEntries(FISH_KINDS.map(k => [k, { n: 1, best: 1 }]));
    expect(FISH_KINDS).toHaveLength(10); expect(caughtAll(all)).toBe(true); expect(caughtLegend(all)).toBe(true);
    const { ghost, whiskers, ...rest } = all; expect(caughtAll(rest)).toBe(false); expect(caughtLegend(rest)).toBe(false); expect(caughtLegend({ ghost })).toBe(true);
    expect([caughtAll(undefined), caughtLegend(undefined)]).toEqual([false, false]);
  });
});
