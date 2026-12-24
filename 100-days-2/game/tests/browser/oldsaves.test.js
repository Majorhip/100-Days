// Saves from before the animals had weeks of their own (../ALIVE-PLAN.md, section 10): they open, everything you had is still there, everybody
// is in the middle of something, and it saves and opens again. The saves are real ones: the game as it was at 2a398c2 (23 Dec 2026) wrote them.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { player, ROOT, CLEAN } from './browser.js';
import { lives } from '../../tools/wildlife/diary.mjs';
import { spellsOf, openWeek } from '../../src/game/alive.js';
import { inWay } from '../../src/game/museum.js';

const SAVES = JSON.parse(readFileSync(join(ROOT, 'tests', 'fixtures', 'before-alive.json'), 'utf8')), KEY = 'days100two_v1', WHO = lives();
const copy = o => JSON.parse(JSON.stringify(o));
let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); });
afterAll(() => q && q.close());

/** put this save in the browser as the only one there is, and press Continue */
let told = false;   // did it say that your camp had moved?
async function open(save) {
  await page.evaluate(([k, t]) => { window.__days2.R.started = false; for (const n of Object.keys(localStorage)) if (n === k || n.startsWith(k + '_bak') || n === k + '_broken') localStorage.removeItem(n); localStorage.setItem(k, t); }, [KEY, typeof save === 'string' ? save : JSON.stringify(save)]);
  await q.reload(); expect(await page.$eval('#tContinue', e => e.textContent)).toContain('Day '); await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started, { timeout: 20000 }); await page.evaluate(() => new Promise(r => setTimeout(r, 900)));
  told = await page.evaluate(() => { const S = window.__days2, yes = S.R.panel === 'msg' && /carry your camp/.test(document.getElementById('panel').textContent); if (yes) S.closePanel(); return yes; });
  // the message stops the clock, and today's weather is only written down once it runs
  await page.waitForFunction(() => { const S = window.__days2, a = S.G.alive; return a && a.sky && a.sky.some(q => q.d === S.G.day); }, { timeout: 15000, polling: 100 });
}
/** what you would miss if it was gone. (Hours, hunger and how fresh the fish are go on while the game runs) */
const things = G => ({ day: G.day, inv: G.inv, money: G.money, own: G.own, boat: G.boat && G.boat.kind, box: G.box, tackle: G.tackle, skill: G.skill, camp: G.camp, stats: G.stats && { fish: G.stats.fish, built: G.stats.built, cooked: G.stats.cooked }, ticket: G.ticket, ranger: G.ranger, story: G.story, wild: G.wild, reef: G.reef,
  xp: [G.p.level, G.p.xp], esky: G.esky.map(f => [f.id, f.cm]), camps: G.structures.map(s => [s.k, +s.x.toFixed(1), +s.z.toFixed(1)]), nodes: Object.keys(G.nodeState).length });
const now = () => run(`(S, G) => (${things})(JSON.parse(JSON.stringify(G, (k, v) => k[0] === '_' ? undefined : v)))`);
const weeks = () => run((S, G) => { S.catchUp(); return { day: G.alive.day, who: JSON.parse(JSON.stringify(G.alive.who)), sky: G.alive.sky, met: G.alive.met, photos: G.alive.photos, helped: G.alive.helped }; });
/** everybody has a week, it is one of theirs, it has begun, and it isn't over */
function alright(w, day) {
  expect(w.day).toBe(day); expect(Object.keys(w.who).sort()).toEqual(WHO.map(q => q[1]).sort());
  for (const [kind, id] of WHO) { const s = openWeek(kind, id, w.who[id]); expect(s, id + ': ' + w.who[id]).toBeTruthy(); expect(spellsOf(kind, id)[s.s], id).toBeTruthy(); expect(s.d, id).toBeLessThanOrEqual(day); expect(s.d + s.n, id + ' ' + w.who[id]).toBeGreaterThan(day); }
  expect(w.sky.length).toBeGreaterThan(0); for (const d of w.sky) { expect(d.d).toBeLessThanOrEqual(day); expect(d.d).toBeGreaterThan(day - 8); }
}
/** open it, look, save, open that one, look again; then a night */
async function through(save, had = save) {
  await open(save); const a = await now(), want = things(copy(had));
  // the shelter in these saves stands where the museum's big room is now: it has been carried away, a few steps. Everything else is where it was
  const old = want.camps; delete want.camps; expect(told).toBe(old.some(([, x, z]) => inWay(x, z))); expect(a.camps.length).toBe(old.length); old.forEach(([k, x, z], i) => { const [K, X, Z] = a.camps[i]; expect(K).toBe(k); expect(inWay(X, Z), K).toBe(false); if (inWay(x, z)) expect(Math.hypot(X - x, Z - z)).toBeLessThan(15); else expect([X, Z]).toEqual([x, z]); });
  for (const k in want) if (want[k] !== undefined) expect(a[k], k).toEqual(want[k]);
  const w = await weeks(); alright(w, save.day); const text = await run(S => { S.saveGame(); return localStorage.getItem('days100two_v1'); }), s = JSON.parse(text);
  for (const [, id] of WHO) expect(typeof s.alive.who[id], id).toBe('string'); expect(JSON.stringify(s.alive.who).length).toBeLessThan(1400);
  await open(text); expect(told, 'only once').toBe(false); expect(await now()).toEqual(a); const v = await weeks(); alright(v, save.day); expect(v.who).toEqual(w.who); expect(v.sky).toEqual(w.sky);
  await run((S, G) => { G.day++; G.hour = 6; S.R.newDay(true); }); const n = await weeks(); alright(n, save.day + 1); return { ...w, next: n };
}

describe('saves from before', () => {
  it('they are what they say: none has anybody\'s weeks in it', () => { expect(Object.keys(SAVES)).toEqual(['day12', 'day36', 'day72']); for (const k in SAVES) { expect(SAVES[k].alive, k).toBeUndefined(); expect(SAVES[k].structures.length, k).toBeGreaterThan(1); expect(SAVES[k].esky.length, k).toBeGreaterThan(0); } });
  it('day 12: everything is there, and everybody has been busy for days', async () => {
    const w = await through(SAVES.day12); expect(WHO.filter(([kind, id]) => openWeek(kind, id, w.who[id]).d < 12).length).toBeGreaterThan(WHO.length / 3); expect(w.met).toBeTruthy(); expect(w.photos).toEqual({});
  }, 240000);
  it('past day 30: the same, and the whales are far away', async () => { const w = await through(SAVES.day36); expect(['south', 'ice']).toContain(openWeek('whale', 'whale', w.who.whale).s); }, 240000);
  it('past day 60: the same, and Doris still gets her nest', async () => {
    const w = await through(SAVES.day72), nest = spellsOf('croc', 'doris').nest, d = openWeek('croc', 'doris', w.who.doris); expect(nest.from, 'her nest has begun by day 72').toBeLessThan(72); expect(d.s === 'nest' || d.l.nest !== undefined, w.who.doris).toBe(true);
  }, 240000);
});
describe('saves with only a part of it', () => {
  it('only what you have seen, and two weeks in the old long form: they are kept, and the others are made', async () => {
    const s = copy(SAVES.day12); s.alive = { v: 1, met: { croc: 3 }, day: 12, who: { trevor: { s: 'warm', d: 10, n: 5, l: { hungry: 9 } }, scout: { s: 'digging', d: 11, n: 3, l: {} } } };
    const w = await through(s); expect(openWeek('croc', 'trevor', w.who.trevor)).toEqual({ s: 'warm', d: 10, n: 5, l: { hungry: 9 } }); expect(w.who.scout).toMatch(/^digging 11 3/); expect(w.met.croc).toBe(3); expect(w.next.who.trevor).toBe(w.who.trevor);
  }, 240000);
  it('saved days ago by a game with fewer animals: they go on from there', async () => {
    const s = copy(SAVES.day36); s.alive = { v: 1, day: 33, met: {}, photos: {}, helped: {}, who: { beryl: 'full 31 7', gary: 'roam 33 2' }, sky: [{ d: 32, r: 1 }, { d: 33, r: 1, s: 1, h: 1 }] }; const w = await through(s); expect(w.who.beryl).toMatch(/^full 31 7/); expect(openWeek('croc', 'gary', w.who.gary).d).toBeGreaterThan(33);
  }, 240000);
  it('nonsense in it is thrown away, and the game still opens', async () => {
    for (const alive of [null, [], { who: 5, sky: 'rain', met: [], photos: 3 }, { day: 12, who: { trevor: 'swimming 3 4', mayor: 'duty x y', nobody: 'full 1 9', gulls: { s: 'town', d: 1e9, n: 2 } }, sky: [] }]) { const s = copy(SAVES.day12); s.alive = alive; await open(s); const w = await weeks(); alright({ ...w, sky: w.sky.length ? w.sky : [{ d: 12 }] }, 12); expect((await now()).inv).toEqual(s.inv); }
  }, 480000);   // (it starts the game four times)
});
it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
