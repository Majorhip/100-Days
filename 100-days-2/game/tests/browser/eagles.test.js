// The sea eagles in the running game (../ALIVE-PLAN.md, step 7).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R, E = S.EAGLES; R.noCrocs = true; R.cinematic = true;
  window.__go = (secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { R.t += dt; if (each && each(t, dt) === false) return t; R.cinematic = false; S.updateEagles(dt); R.cinematic = true; } return secs; };
  window.__set = (day, hour, spell, weather = 'clear') => { G.day = day; G.hour = hour; G.weather = weather; G.weatherHrs = 99; S.catchUp(); G.alive.who.eagles = { s: spell, d: day, n: 3, l: {} }; G.alive.sky = []; S.eaglesSettle(); __go(0.1); };
  /* you, this far from a tree */
  window.__you = (tree, d, a = 1.2) => { const t = S.EAGLE_TREES[tree]; G.p.x = t.x + Math.sin(a) * d; G.p.z = t.z + Math.cos(a) * d; G.p.y = Math.max(-0.4, S.heightAt(G.p.x, G.p.z)); };
  __set(10, 9, 'river'); __you('river', 90, 2.6); });
  await q.page.waitForFunction(() => { __go(0.1); return !!window.__days2.EAGLES.all[0].m; }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('a morning by the river', () => {
  it('they sit in the dead tree, hunt, come back and eat; every flight ends on a branch, and nothing jumps', async () => {
    const r = await run((S, G) => { const E = S.EAGLES, all = E.all.slice(0, 2), acts = new Set(), clips = new Set(); let jump = 0, low = 99, air = 0, longest = 0, fish = 0, wet = 0; const was = all.map(q => q.p.clone()), up = [0, 0]; __set(10, 9, 'river'); all.forEach((q, i) => was[i].copy(q.p)); const h = G.hour;
      __go(420, () => { all.forEach((q, i) => { jump = Math.max(jump, q.p.distanceTo(was[i])); was[i].copy(q.p); acts.add(q.act); if (q.shown) clips.add(q.shown); if (q.air) { up[i] += 1 / 30; longest = Math.max(longest, up[i]); low = Math.min(low, q.p.y - Math.max(S.heightAt(q.p.x, q.p.z), S.seaLevel())); if (q.load === 'fish') fish++; } else up[i] = 0; }); }); __go(90, () => !all.every(q => !q.air));
      return { jump, low, longest, fish, acts: [...acts], clips: [...clips], sat: all.map(q => !q.air && !!q.at), trees: all.map(q => q.tree) }; });
    expect(r.jump).toBeLessThan(0.75); expect(r.low).toBeGreaterThan(-0.12); expect(r.longest).toBeLessThan(120); expect(r.fish).toBeGreaterThan(30); expect(r.acts).toEqual(expect.arrayContaining(['hunt', 'eat', 'rest'])); expect(r.clips).toEqual(expect.arrayContaining(['Takeoff', 'Fly', 'Glide', 'Snatch', 'Carry', 'Brake', 'Land', 'Eating'])); expect(r.sat).toEqual([true, true]); expect(r.trees).toEqual(['river', 'river']);
  }, 240000);
  it('the feet meet the water in the middle of the snatch', async () => {
    const r = await run((S, G) => { __set(10, 9, 'river'); const q = S.EAGLES.all[0]; let out = null; S.eagleHunts(q); __go(60, () => { const l = q.path[0]; if (q.shown === 'Snatch' && l && l.clip !== 'Snatch') { q.g.updateMatrixWorld(true); const b = q.m.bone('FootL'), p = b.parent.localToWorld(b.position.clone()); out = { t: q.m.now().time ?? null, y: p.y - S.seaLevel(), z: 1 }; return false; } }); return out; }); expect(r).not.toBe(null); expect(Math.abs(r.y)).toBeLessThan(0.35);
  });
  it('come within 40 metres and it leaves, circles, and is back when you have gone', async () => {
    const r = await run((S, G) => { __set(10, 9, 'river'); const q = S.EAGLES.all[0], o = {}; __you('river', 44); __go(3); o.stays = !q.air && q.act !== 'away'; __you('river', 34); __go(2); o.left = [q.air, q.act]; __go(60); o.still = q.air; __you('river', 95); let t = __go(140, () => q.air); o.back = !q.air && !!q.at; o.t = t; return o; });
    expect(r.stays).toBe(true); expect(r.left).toEqual([true, 'away']); expect(r.still).toBe(true); expect(r.back).toBe(true);
  });
  it('dawn: they are at home, one calls and the other answers; the picture of a fish counts', async () => {
    const r = await run((S, G) => { __set(10, 5.8, 'river'); __you('home', 90); const two = S.EAGLES.all.slice(0, 2), heard = [0, 0], was = ['', '']; __go(100, () => { two.forEach((q, i) => { if (q.shown === 'Call' && was[i] !== 'Call') heard[i]++; was[i] = q.shown; }); }); const q = two[0]; q.carry('fish'); q.act = 'eat'; q.wait = 9; q.g.visible = true; const a = S.sights().filter(s => s.id === 'eagle').map(s => s.doing); q.carry(''); return { home: two.map(q => q.tree), heard, a, special: S.BOOK.eagle.special[0] }; });
    expect(r.home).toEqual(['home', 'home']); expect(r.heard[0]).toBeGreaterThan(0); expect(r.heard[1]).toBeGreaterThan(0); expect(r.special).toBe('fish');
  });
});
describe('their year', () => {
  it('eggs: one sits in the nest. A chick: fish is brought to it. Day 61: a third, brown one', async () => {
    const r = await run(async (S, G) => { const o = {}, E = S.EAGLES; __set(25, 9, 'bay'); __you('home', 90); __go(5); o.eggs = E.all.map(q => q.on && q.at === S.EAGLE_TREES.home.rim); __set(45, 9, 'bay'); let fed = 0; __go(700, () => { if (E.all.some(q => q.act === 'feed')) { fed++; if (fed > 30) return false; } }); o.fed = fed; __set(45, 9, 'bay'); o.two = E.all.filter(q => q.on).length; __set(70, 9, 'bay'); o.three = E.all.filter(q => q.on).length; for (let i = 0; i < 60 && !E.all[2].m; i++) { __go(0.1); await new Promise(w => setTimeout(w, 100)); } o.young = !!E.all[2].m; return o; });
    expect(r.eggs.filter(Boolean).length).toBe(1); expect(r.fed).toBeGreaterThan(10); expect(r.two).toBe(2); expect(r.three).toBe(3); expect(r.young).toBe(true);
  }, 240000);
  it('100 days: always on a branch or in the air, never on the ground or under it', async () => {
    const r = await run((S, G) => { let bad = 0, n = 0; const why = []; __you('river', 120, 2.6); for (let d = 1; d <= 100; d++) { G.day = d; G.hour = 6 + d % 13; G.weather = ['clear', 'rain', 'clear', 'storm'][d % 4]; S.catchUp(); __go(12, null, 1 / 15); for (const q of S.EAGLES.all) if (q.on) { n++; if (!q.air && !q.at) bad++; const y = Math.max(S.heightAt(q.p.x, q.p.z), S.seaLevel()); if (q.p.y < y - 0.1 || !q.air && q.p.y < y + 5) { bad++; why.push([d, G.hour, q.who, q.act, q.air, q.shown, q.p.toArray(), y]); } } } return { bad, n, why }; }); expect(r.why).toEqual([]); expect(r.bad).toBe(0); expect(r.n).toBeGreaterThan(200);
  });
  it('the game is as it was: no errors, game 1\'s saves untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
