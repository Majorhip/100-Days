// The rules of the last ten days (src/game/ending.js): the cyclone's weather, the jobs, what the stories change, the card.
import { describe, it, expect } from 'vitest';
import * as E from '../../src/game/ending.js';
import { newStory, cupPlace, cupTie, rivalHas } from '../../src/game/story.js';
import { COMPS, STORIES } from '../../src/data/stories.js';
import { STORM, JOBS, JUNK_AT, BROWN } from '../../src/data/ending.js';
import { SPOTS } from '../../src/data/fish.js';
import { NAMES } from '../../src/data/names.js';
import { ISLANDS } from '../../src/data/coast.js';
import { LAST_WORDS } from '../../src/data/story-words-end.js';

describe('the cyclone', () => {
  it('has its own weather from day 90 to 95, and leaves every other day alone', () => {
    for (let d = 1; d < 120; d++) for (const h of [2, 8, 14, 20]) { const w = E.stormSky(d, h), g = E.gale(d, h); expect(g, d + ' ' + h).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); if (d < 90 || d > 95 && d !== 100) expect([w, g]).toEqual([null, 0]); }
    expect([[92, 9], [92, 15], [93, 12], [94, 8.6], [100, 9]].map(q => E.stormSky(...q))).toEqual(['rain', 'storm', 'storm', 'cloudy', 'clear']); expect(E.gale(93, 12)).toBe(1);
  });
  it('the creeks go quiet after the flood and the river mouth gets busy, for four days', () => {
    expect(E.brown(93, 'creek')).toBe(1); expect(E.brown(98, 'creek')).toBe(1); for (let d = 94; d <= 97; d++) { expect(E.brown(d, 'creek')).toBeLessThan(0.5); expect(E.brown(d, 'beach')).toBeGreaterThan(1.3); expect(E.brown(d, 'outer')).toBe(1); } for (const k in BROWN.bites) expect(SPOTS[k], k).toBeTruthy();
  });
});
describe('the jobs', () => {
  it('nine of them, and the boat if you have one', () => { const t = E.newStorm(); expect(E.jobKeys.length).toBe(9); expect(E.jobsLeft(t, false).length).toBe(9); expect(E.jobsLeft(t, true)).toContain('boat'); t.tied = 91; expect(E.jobsLeft(t, true).length).toBe(9); for (const k in JOBS) expect(JOBS[k].at.length).toBe(3); expect(JUNK_AT.length).toBe(6); });
  it('Kai does half of what is left, and never your boat', () => { const t = E.newStorm(); t.jobs.sand0 = 91; expect(E.kaiHelps(t, 92).length).toBe(4); expect(E.jobsLeft(t, true).length).toBe(5); expect(E.jobsLeft(t, true)).toContain('boat'); });
});
describe('what your stories change', () => {
  it('nothing done: Jo talks him home. The bell and the bend are for those who found them', () => {
    const s = newStory(); expect(Object.values(E.helps(s)).some(Boolean)).toBe(false); expect(E.mickHome(s)).toBe('radio'); s.is.jeanwon = 87; expect(E.mickHome(s)).toBe('bend'); s.is.pudding = 84; expect(E.mickHome(s)).toBe('bell'); s.at.ranger = [4, 63]; s.is.launched = 66; s.is.done_c4 = 79; expect(Object.values(E.helps(s)).every(Boolean)).toBe(true);
  });
});
describe('the last comp', () => {
  it('two points either way is a tie, and nobody loses a tie', () => {
    const c = COMPS.c5, k = rivalHas(c, 'normal'); expect([k - 3, k - 2, k, k + 2, k + 3].map(p => [cupPlace(p, 'normal', c), cupTie(p, 'normal', c)])).toEqual([[2, false], [1, true], [1, true], [1, true], [1, false]]); expect(cupPlace(0, 'normal', c)).toBe(3); expect(cupTie(COMPS.c4.kai.normal, 'normal', COMPS.c4)).toBe(false);
  });
});
describe('the season card', () => {
  const g = (o = {}) => ({ day: 100, fish: {}, stats: { fish: 0 }, story: newStory(), ...o });
  it('works for somebody who did nothing at all', () => { const c = E.seasonCard(g()); expect(c).toMatchObject({ kinds: 0, caught: 0, freed: 0, line: 0, done: [], turtle: '', boat: '', days: 100 }); expect(c.all).toBeGreaterThan(25); });
  it('puts your biggest first, leaves out the boot, and names the finished stories', () => {
    const s = newStory(); for (const k in STORIES) s.at[k] = [STORIES[k].length, 90]; const c = E.seasonCard(g({ day: 140, story: s, fish: { barra: { best: 104, n: 3 }, bream: { best: 30, n: 9 }, boot: { best: 0, n: 1 } } })); expect(c.kinds).toBe(2); expect(c.big.map(q => q.id)).toEqual(['barra', 'bream']); expect(c.done.length).toBe(4);   /* the comps went by without you: not your story... */ s.is.done_c3 = 58; expect(E.seasonCard(g({ story: s })).done.length).toBe(5);   /* ...until you fish in one */ expect(c.days).toBe(100);
  });
  it('has a line from all eight; every island has a name; Tess comes on a barge day', () => { expect(Object.keys(LAST_WORDS).length).toBe(8); expect(NAMES.towns.length).toBe(3); expect(NAMES.islands.length).toBe(ISLANDS.length); expect(STORM.tess % 7).toBe(0); });
});
