// The stories' rules (src/game/story.js): the speed-run, the slow player, the player who isn't interested, and the words.
import { describe, it, expect } from 'vitest';
import { STORIES, NOTES, CUP, COMPS, TANGLES, AT } from '../../src/data/stories.js';
import * as W from '../../src/data/story-words.js';
import * as S from '../../src/game/story.js';
import { cupDay } from './cup-player.js';

const IDS = Object.keys(STORIES), last = id => STORIES[id][STORIES[id].length - 1];
/** 100 days; go(id, chapter, day) says whether the player does it */
const play = go => { const s = S.newStory(), done = {}, days = []; for (let day = 1; day <= 100; day++) { S.newDay(s, day); for (const id of IDS) { let n = 0; for (let i = 0; i < 9; i++) { const c = S.nextIn(s, id); if (!c || !go(id, c, day) || !S.finish(s, id, c.id, day, true)) break; n++; done[c.id] = day; } days.push(n); } } return { s, done, days }; };

describe('the speed-run', () => {
  it('a perfect player finishes no story early, and does one step of each a day at most', () => {
    const { done, days } = play(() => true); for (const id of IDS) for (const c of STORIES[id]) expect(done[c.id], c.id).toBeGreaterThanOrEqual(c.day);
    expect(IDS.map(id => done[last(id).id])).toEqual([89, 86, 83, 70, 100]); expect(Math.max(...days)).toBe(1);
    expect(Object.values(STORIES).every(l => l[l.length - 1].end && l.every((c, i) => !i || c.day > l[i - 1].day))).toBe(true);
  });
  it('a slow player, a week late every time, still finishes them all', () => {
    const seen = {}; const { s } = play((id, c, day) => { if (c.on) return true; if (day < c.day) return false; seen[c.id] = seen[c.id] || day; return day >= seen[c.id] + 7; }); for (const id of IDS) expect(S.nextIn(s, id), id).toBeNull();
  });
  it('a player who never touches a story loses nothing, and can start any of them on day 90', () => {
    const { s } = play(() => false); for (const id of IDS.filter(i => i !== 'comps')) expect(S.open(s, id, STORIES[id][0].id, 90), id).toBe(true); expect(s.missed.length).toBe(4);   // (the last comp is on day 100 itself)
  });
  it('nothing new starts while the cyclone is here, and the Grand Final is on day 100', () => { const s = S.newStory(); for (const d of [91, 93, 95]) expect(S.open(s, 'legend', 'log', d)).toBe(false); expect(S.open(s, 'legend', 'log', 90)).toBe(true); expect(S.open(s, 'legend', 'log', 96)).toBe(true); s.at.comps = [4, 79]; expect(S.open(s, 'comps', 'c5', 99)).toBe(false); expect(S.open(s, 'comps', 'c5', 100)).toBe(true); });
  it('a missed comp lets the story go on', () => { const s = S.newStory(); expect(S.newDay(s, 16)).toEqual([]); expect(S.open(s, 'comps', 'creekcup', 16)).toBe(true); expect(S.newDay(s, 17)).toEqual(['creekcup']); expect(S.open(s, 'comps', 'c2', 37, true)).toBe(true); });
});
describe('nobody nags', () => {
  it('a hint comes only after trying, two days later, then every third day', () => {
    const s = S.newStory(); expect(S.hintDue(s, 'log', 50)).toBe(false); S.tried(s, 'log', 6); S.tried(s, 'log', 7); expect([6, 7, 8, 9, 10, 11].map(d => S.hintDue(s, 'log', d))).toEqual([false, false, true, false, false, true]);
  });
  it('Mick says each thing once, the biggest news first', () => {
    const s = S.newStory(), see = b => { const k = S.mickSees(s, b); if (k) S.mark(s, 'mick_' + k, 9); return k; }; expect(see({})).toBeNull(); expect(see({ barra: { best: 60 } })).toBe('barra'); expect(see({ barra: { best: 60 } })).toBeNull(); expect(see({ barra: { best: 104 }, jack: { best: 30 } })).toBe('metre'); expect(see({ barra: { best: 104 }, jack: { best: 30 } })).toBe('jack'); expect(see({ barra: { best: 104 }, jack: { best: 30 } })).toBeNull();
  });
  it('three days of fishing with no fish count, days without fishing do not', () => { const s = S.newStory(); for (const t of [[4, 0], [0, 0], [3, 0], [6, 0]]) { s.today = t; S.newDay(s, 5); } expect(s.dry).toBe(3); expect(S.mickSees(s, {})).toBe('dry'); s.today = [5, 1]; S.newDay(s, 6); expect(s.dry).toBe(0); });
});
describe('the Creek Cup', () => {
  it('counts six fish, their kinds, and the ones let go', () => {
    expect(S.cupScore([])).toEqual({ points: 0, used: [], kinds: 0 }); expect(S.cupScore([{ id: 'barra', cm: 50, free: 1 }]).points).toBe(50 / CUP.per + CUP.free + CUP.kind);
    const eight = Array.from({ length: 8 }, () => ({ id: 'bream', cm: 30, free: 0 })); expect(S.cupScore(eight).points).toBe(6 * 6 + CUP.kind); expect([0, 10, 999].map(p => S.cupPlace(p, 'normal'))).toEqual([3, 2, 1]);
  });
  it('only in the river and the creeks, from six to four; no size limit for one let go', () => {
    expect(S.counts('barra', 40, 'river', 9, true)).toBe(true); expect(S.counts('barra', 40, 'river', 9, false)).toBe(false); expect(S.counts('barra', 60, 'beach', 9, true)).toBe(false); expect(S.counts('barra', 60, 'river', 16, true)).toBe(false);
  });
});
describe('Kai', () => {
  const wins = (level, how) => { let n = 0; for (let i = 1; i <= 300; i++) if (S.cupPlace(cupDay({ ...how, seed: i }), level) === 1) n++; return n / 300; };
  it('can be beaten, but not always', () => {
    const day = wins('normal', {}), learner = wins('easy', { busy: 0.25, skill: 0.5 }), good = wins('hard', { spots: ['river', 'mangrove', 'creek'], busy: 0.6, skill: 0.9 }), plain = wins('hard', {});
    expect(day).toBeGreaterThan(0.38); expect(day).toBeLessThan(0.65); expect(learner).toBeGreaterThan(0.22); expect(learner).toBeLessThan(0.55); expect(good).toBeGreaterThan(0.6); expect(plain).toBeLessThan(0.2);
  });
  it('so can he in the later comps, and Reef Day\'s other pair', () => {
    const how = { c2: { spots: ['mangrove'] }, c3: { spots: ['river', 'mangrove'], with: ['minnow', 'popper', 'bait'] }, c4: { spots: ['reef'], with: ['bait', 'plastic'] }, c5: { spots: ['river', 'mangrove'] } };
    for (const cup in how) {
      const wins = (level, q) => { let n = 0; for (let i = 1; i <= 300; i++) if (S.cupPlace(cupDay({ cup, ...how[cup], ...q, seed: i }), level, COMPS[cup]) === 1) n++; return n / 300; };
      const day = wins('normal', {}), learner = wins('easy', { busy: 0.25, skill: 0.5 }), good = wins('hard', { busy: 0.6, skill: 0.9 }), plain = wins('hard', {});
      expect(day, cup).toBeGreaterThan(0.38); expect(day, cup).toBeLessThan(0.65); expect(learner, cup).toBeGreaterThan(0.22); expect(learner, cup).toBeLessThan(0.6); expect(good, cup).toBeGreaterThan(0.55); expect(plain, cup).toBeLessThan(0.25);
    }
  });
  it('each comp counts its own fish, in its own water, and those bite harder that day', () => {
    expect(S.counts('barra', 70, 'river', 9, true, COMPS.c2)).toBe(false); expect(S.counts('jack', 40, 'mangrove', 9, true, COMPS.c2)).toBe(true); expect(S.counts('barra', 70, 'beach', 9, true, COMPS.c3)).toBe(true); expect(S.counts('coraltrout', 50, 'river', 9, true, COMPS.c4)).toBe(false); expect(S.counts('coraltrout', 50, 'reef', 9, true, COMPS.c4)).toBe(true);
    for (const c of Object.values(COMPS)) expect(Object.values(STORIES.comps).find(q => q.day === c.day), c.n).toBeTruthy(); const s = () => ({ barra: { bite: 1 }, jack: { bite: 1 } }); expect(S.compBites(s(), 58)).toEqual({ barra: { bite: 3 }, jack: { bite: 1 } }); expect(S.compBites(s(), 59)).toEqual(s());
  });
});
describe('old line', () => {
  it('six bundles, up to three of them yours, then a little now and then', () => {
    const s = S.newStory(); expect(S.tanglesOn(s, 30)).toEqual([]); S.mark(s, 'turtle', 20); expect(S.tanglesOn(s, 20).length).toBe(6); s.tangles[2] = 20; expect(S.tanglesOn(s, 20)).not.toContain(2); S.mark(s, 'line', 20); expect(S.tanglesOn(s, 20)).toEqual([]);
    const n = Array.from({ length: 79 }, (_, i) => S.tanglesOn(s, 21 + i).length).reduce((a, b) => a + b) / 79; expect(n).toBeGreaterThan(0.8); expect(n).toBeLessThan(2.6); expect(TANGLES.length).toBe(8); expect([0, 2, 9].map(S.yours)).toEqual([0, 2, 3]);
  });
});
describe('the words', () => {
  const scenes = Object.entries(W.SCENES).filter(([, v]) => typeof v !== 'string').map(([k, v]) => [k, Array.isArray(v) ? { say: v } : v]), all = scenes.flatMap(([, q]) => [...q.say, ...(q.end || []), ...(q.ask || []).flatMap(a => a[1])]).concat(Object.values(W.MICK_SEES).flat(), W.KAI_SAYS, Object.values(W.KAI_MORE).flat(), W.TORCH);
  it('are short: one box is 125 letters at most, and a scene is five boxes at most', () => {
    for (const l of all) expect(l.length, l).toBeLessThanOrEqual(125); for (const [k, q] of scenes) expect(q.say.length + (q.end || []).length + (q.ask ? 1 : 0), k).toBeLessThanOrEqual(6);
    for (const k in W.GOALS) expect(W.GOALS[k].length, k).toBeLessThanOrEqual(48); /* one line on the screen */ for (const k in NOTES) expect(NOTES[k][1].length, k).toBeLessThanOrEqual(110);
  });
  it('twelve names, short cards, and boat names that fit on her back', () => { expect(new Set(W.CREW).size).toBe(12); for (const l of [...W.CARDS, ...W.BOATS_CALLED]) expect(l.length, l).toBeLessThanOrEqual(80); for (const k in AT) if (AT[k].x !== undefined) expect(Math.abs(AT[k].x) + Math.abs(AT[k].z), k).toBeLessThan(2400); });
  it('every question has two answers, short enough for a button', () => { for (const [k, q] of scenes) if (q.ask) { expect(q.ask.length, k).toBe(2); for (const a of q.ask) expect(a[0].length, a[0]).toBeLessThanOrEqual(30); } });
  it('names in the words are ones the game can fill in', () => { const v = { name: 'Zed', turtle: 'Turbo', low: '9:00', points: 3, kai: 4, boat: 'Gull', rival: 'Kai', storm: 'Nigel', town: 'Soggy Point', left: 3 }; for (const l of all.concat(Object.values(W.GOALS))) expect(W.fill(l, v), l).not.toMatch(/[{}]|undefined/); });
});
