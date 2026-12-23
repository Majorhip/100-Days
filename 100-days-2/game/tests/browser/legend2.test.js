// The River Legend, the night, the letter and the big tide (step 9). Everything is done the way a player does it.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, talk, use, at, story;
beforeAll(async () => {
  q = await player(); ({ page, run } = q); await q.begin(); ({ until, talk, use, at, story } = teller(q));
  await run((S, G) => { S.R.noStory = false; S.R.noCrocs = true; const s = G.story; s.week = 0; s.at = { legend: [1, 5], ranger: [2, 20], wreck: [1, 8], boat: [1, 10], comps: [1, 16] }; for (const k of ['mick', 'log', 'jim', 'rod', 'dinner', 'mayor', 'scout', 'bottle', 'mags', 'pearls', 'turtle', 'line', 'nev', 'gone_bait', 'gone_shed', 'mick_barra', 'mick_jack', 'mick_eighty', 'mick_dry', 'scoutray', 'beat', 'sold', 'kai', 'barge']) s.is[k] = 9; G.fish = { barra: { n: 3, best: 84 } }; G.own = { kayak: 1 }; G.box.lures = { bait: 30, minnow: 9, diver: 9 }; G.box.lines = { medium: 1, heavy: 1 }; for (const k of ['follow', 'book', 'pool', 'poolmick', 'tlure']) s.is[k] = 41; s.at.legend = [3, 41]; });
});
afterAll(() => q && q.close());
/** on the bank of deep water at (x, z), lure already in the water there */
const cast = (P, lure, line = 'heavy') => run((S, G, [P, lure, line]) => {
  while (S.R.panel) S.closePanel(); S.stopFishing(); const p = G.p, A = S.R.at_ || (S.R.at_ = {}); let best = null; for (let r = 3; r < 40; r += 1) for (let a = 0; a < 6.3; a += 0.2) { const x = P[0] + Math.cos(a) * r, z = P[1] + Math.sin(a) * r, h = S.heightAt(x, z); if (h > S.seaLevel() + 0.1 && (!best || r < best[2]) && S.collide(x, z, 0.4)[0] === x) best = [x, z, r]; }
  p.x = best[0]; p.z = best[1]; p.y = S.R.ground = S.groundAt(p.x, p.z); p.vy = 0; p.yaw = Math.atan2(-(P[0] - p.x), -(P[1] - p.z)); p.pitch = -0.1; p.hp = p.food = p.water = p.rest = p.stam = 100; G.tackle.lure = lure; G.tackle.line = line; S.startFishing(P[0], P[1]); return best[2];
}, [P, lure, line]);
/** play the fight well, in the page, faster than life. what: stop when this is true */
const fightOn = (ms = 30000) => run((S, G) => { clearInterval(window.__hand); window.__hand = setInterval(() => { const f = S.R.fish; if (!f || f.phase !== 'fight') { S.R.mouseDown = false; return; } const k = f.fight; S.R.mouseDown = k.mode === 'dive' ? true : k.mode === 'leap' ? false : k.mode === 'run' ? false : k.tension < 0.55; }, 30); }).then(() => ms);
const mick = async (...picks) => { await use('bait'); return talk(...picks); };
const shut = () => run(S => { while (S.R.panel) S.closePanel(); });
const last = () => run((S, G) => (G.story.at.legend || [0])[0]);

describe('the night (day 62)', () => {
  it('Mick asks you along, with sandwiches', async () => { await at(61, 10); await mick(); await shut(); expect(await run((S, G) => G.story.is.nightask)).toBeUndefined(); await at(62, 10); expect(await mick()).toMatch(/sandwich/); await shut(); });
  it('he is there after dark with a lantern; you are winning; he grabs the rod', async () => {
    await at(62, 20); await run((S, G) => { const b = S.AT.logbank; G.p.x = b.x + 2; G.p.z = b.z + 3; G.p.y = S.R.ground = S.groundAt(G.p.x, G.p.z); }); await wait(1400); await use('bait'); expect(await talk(0)).toContain('seventeen'); await run((S, G) => { G.p.pitch = -0.05; }); await wait(400); await q.shot('legend-night');
    const A = await run(S => [S.AT.logwater.x + 3, S.AT.logwater.z + 9]); await cast(A, 'bait'); await until(S => S.R.fish && S.R.fish.phase === 'fight', 0, 45000); await fightOn(); await wait(4000); expect(await run(S => !!S.R.fish)).toBe(true); await until(S => S.R.panel === 'dialog', 0, 40000); await q.shot('legend-grab'); expect(await talk()).toContain('SNAP'); expect(await last()).toBe(4); await wait(2200);
  });
  it('the shop is shut, and still sells: there is a tin', async () => { await at(63, 10); const t = await mick(); expect(t).toContain('Put the money in the tin'); expect(await run(S => S.R.panel)).toBe('shop'); await shut(); expect(await run(S => S.TOWNSFOLK.folk.bait.g.visible)).toBe(false); });
  it('the photo: a small hand', async () => { await use('photos'); await until(S => S.R.panel === 'msg'); await wait(400); await page.click('#panel [data-a="next"]'); await wait(500); expect(await page.$eval('#panel', e => e.textContent)).toContain('child\'s hand'); await shut(); });
  it('then he tells you, and says sorry', async () => { await at(65, 10); const t = await mick(0); expect(t).toContain('Then I grabbed the rod off her'); expect(t).toContain('I\'m sorry'); await shut(); });
  it('Ray, a tag, and thirty years of calling her Jim', async () => { await at(67, 10); await run((S, G) => { G.p.x = -219; G.p.z = 226; }); await wait(1500); await q.shot('legend-jean'); expect(await mick(0)).toContain('calling her Jim'); await at(68, 10); expect(await mick(0)).toContain('nine times'); await shut(); });
});
describe('the big tide (day 86)', () => {
  it('the last page', async () => { await at(86, 10); expect(await mick()).toContain('to the river mouth when the sun'); await shut(); });
  const evening = async day => { const h = await run((S, G, day) => { for (let h = 17; h < 20.8; h += 0.1) if (S.tideAt(day, h + 0.4) > S.tideAt(day, h) && S.tideAt(day, h + 1) > S.tideAt(day, h + 0.5) || S.tideAt(day, h) > 0.9) return h; return null; }, day); return h; };
  let day;
  it('if she gets off she is back the next evening', async () => {
    for (day = 86; !await evening(day); day++); await at(day, await evening(day)); await run((S, G) => { const b = S.AT.mouthbank; G.p.x = b.x + 2; G.p.z = b.z + 2; G.p.y = S.R.ground = S.groundAt(G.p.x, G.p.z); }); await wait(1500); await use('bait'); expect(await talk()).toContain('hold the net');
    const A = await run(S => [S.AT.mouth.x + 2, S.AT.mouth.z + 10]); await cast(A, 'minnow'); await wait(3500); expect(await run(S => S.R.fish ? S.R.fish.phase : 'none')).not.toBe('held'); await cast(A, 'diver'); await until(S => S.R.panel === 'dialog', 0, 9000); expect(await talk(0)).toContain('pockets'); await until(S => S.R.fish && S.R.fish.phase === 'fight', 0, 5000); await wait(500); await q.shot('legend-big'); await run(S => { S.R.fish.fight.end = 'snap'; }); await until(S => S.R.panel === 'dialog', 0, 6000); expect(await talk()).toContain('tomorrow, at the same time'); expect(await last()).toBe(4);
  });
  it('"Take it, Mick": a proper fight, a photo in the water, and off she goes', async () => {
    for (day++; !await evening(day); day++); await at(day, await evening(day)); await run((S, G) => { const b = S.AT.mouthbank; G.p.x = b.x + 2; G.p.z = b.z + 2; }); await wait(1300); const A = await run(S => [S.AT.mouth.x + 2, S.AT.mouth.z + 10]); await cast(A, 'diver'); await until(S => S.R.panel === 'dialog', 0, 9000); await talk(1); await until(S => S.R.fish && S.R.fish.phase === 'fight', 0, 5000); await run(S => { if (S.R.lesson) S.R.lesson = null; }); await fightOn(); await wait(3000); await q.shot('legend-mick');
    const k = await run(S => ({ p: S.R.fish && S.R.fish.fight.p, m: S.R.fish && S.R.fish.mickFights })); expect(k.m).toBe(1); await run(S => { const f = S.R.fish; if (f) { f.fight.left = Math.min(f.fight.left, 0.05); f.fight.mode = 'swim'; f.fight.modeT = 9; f.fight.tried = true; } }); await until(S => S.R.cinematic, 0, 20000); await wait(1500); await q.shot('legend-jeanwater'); let words = await talk(); expect(words).toMatch(/LISTENED/); await wait(900); if (!/Goodbye, Big Jean/.test(words)) words += await talk(); await wait(1500); await q.shot('legend-go'); await wait(2200); if (!/my best fishing rod/.test(words)) words += await talk(); expect(words).toContain('Goodbye, Big Jean'); expect(words).toContain('my best fishing rod');
    expect(await run((S, G) => [G.story.at.legend[0], G.inv.mickrod, Math.round(G.fish.barra.best)])).toEqual([5, 1, 134]); clearInterval(0);
  });
  it('afterwards: a new photo, a two hour phone call, and she is still out there', async () => { day++; if (day % 7 === 3) day++; await at(day, 10); expect(await mick()).toContain('two hours'); await shut(); await use('photos'); await until(S => S.R.panel === 'msg'); expect(await page.$eval('#panel', e => e.textContent)).toContain('smiling'); await shut(); expect(await q.clean()).toEqual(CLEAN); });
});
