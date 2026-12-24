// The Wreck from the arrow in the rock to the pudding, and the Ranger from Trevor to the night the coral spawns, all for
// somebody who has no boat: Ray takes you.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, story;
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story } = teller(q)); await q.begin();
  await run((S, G) => { S.R.noStory = false; G.day = 24; const s = G.story; Object.assign(s.is, { bottle: 8, mags: 8, pearls: 9, scout: 6, net: 3, turtle: 20, line: 21, kai: 14, cup: 16, rod: 1, turtlesick: 20 }); s.at.wreck = [1, 8]; s.at.ranger = [2, 20]; s.turtle = 'Biscuit'; s.cleared = 6; }); });
afterAll(() => q && q.close());
const pick = async id => { await wait(380); await page.click(`#panel [data-a="choose"][data-id="${id}"]`); }, dialog = ms => until(S => S.R.panel === 'dialog', 0, ms || 20000);
/** ask Ray to take you: the first in his list */
const rayTakes = async () => { for (let i = 0; i < 2; i++) { await use('ranger'); await until(S => !!S.R.panel); for (let n = 0; n < 12 && await panel() === 'dialog'; n++) { await wait(340); await page.keyboard.press('KeyE'); await wait(60); } if (await panel() === 'choice') { await wait(350); await pick(0); return; } } throw new Error('Ray did not ask'); };
/** under the water, beside one of the wreck's things */
const diveTo = async id => { await run((S, G, id) => { const o = S.POIS.find(o => o.id === id), a = 0.5 + (id.includes('tin') || id.includes('stove') ? 1.57 : -1.57); S.R.dive = true; S.R.swim = true; G.p.x = o.x + Math.sin(a) * 2.3; G.p.z = o.z + Math.cos(a) * 2.3; G.p.y = o.y - 0.9; }, id); await wait(500); };

describe('the wreck', () => {
  it('day 25: an arrow that points north, and a tin that needs low tide', async () => {
    await at(25, 12); const low = await run(S => S.tideTable(S.G.day).filter(t => !t.high && t.y < -0.6).sort((a, b) => Math.abs(a.hour - 12) - Math.abs(b.hour - 12))[0]); await at(25, low ? low.hour : 12); await use('northmark'); await q.shot('mid-north'); expect(await talk()).toContain('pinch of NORTH');
    let d = 25; for (; d < 36; d++) { const t = await run((S, G, d) => S.tideTable(d).find(t => !t.high && t.y < -0.6 && t.hour > 7 && t.hour < 18), d); if (t) { await at(d, t.hour); break; } } await wait(500); await use('spoontin'); expect(await talk()).toContain('bent nearly in half'); await q.shot('mid-tin');
    await at(d, 10); await use('museum'); expect(await talk()).toMatch(/FINCH'S SPOON.*PUDDING/);
  }, 240000);
  it('day 44: Scout eats the ship\'s biscuit, and there is the other half of the map', async () => { await at(44, 10); await use('museum'); await wait(300); expect(await talk()).toMatch(/SCOUT!.*other HALF of the map.*not now, he's eating/); await wait(300); expect((await story()).at.wreck).toEqual([3, 44]); }, 240000);
  it('day 70: Ray takes you there, lends you a mask, and you take three photos', async () => {
    await at(70, 9); await rayTakes(); await until((S, G) => G.story.trip === 'wreck' && !S.R.cinematic, 0, 9000); await wait(1200); await q.shot('mid-wreckboat'); expect(await run((S, G) => [G.inv.mask, G.story.lent.includes('mask')])).toEqual([1, true]); if (await panel()) expect(await talk()).toContain('long, straight line');
    for (const k of ['stove', 'bell', 'wheel']) { await diveTo('shot_' + k); await q.shot('mid-' + k); await run((S, G, k) => { if (k === 'wheel') S.WRECK_NOW.lady.k = 1; S.POIS.find(o => o.id === 'shot_' + k).act(); }, k); await wait(300); }
    await wait(900); await q.shot('mid-lady'); await run((S, G) => { S.R.dive = false; const b = G.story; G.p.x = 851; G.p.z = -155; }); await wait(1500); await until(S => !!S.R.panel); expect(await talk()).toContain('in 1994'); expect((await story()).at.wreck).toEqual([4, 70]);
    await wait(400); await use('tripboat'); await until((S, G) => !G.story.trip && !S.R.cinematic, 0, 9000); await wait(300); expect(await run((S, G) => [G.inv.mask || 0, Math.round(G.p.x), S.R.swim])).toEqual([0, -222, false]);
  }, 240000);
  it('day 80: a permit, a bell and a tin come up', async () => {
    await at(80, 9); await use('museum'); expect(await talk()).toContain('My permit came'); await wait(300); await rayTakes(); await until((S, G) => G.story.trip === 'wreck' && !S.R.cinematic, 0, 9000); await wait(400);
    for (const k of ['bell', 'tin']) { await diveTo('lift_' + k); await run((S, G, k) => S.POIS.find(o => o.id === 'lift_' + k).act(), k); await wait(300); await talk(); if (k === 'bell') { await wait(2500); await q.shot('mid-lift2'); } } await run((S, G) => { S.R.dive = false; G.p.x = 851; G.p.z = -155; }); await wait(1500); await until(S => !!S.R.panel); expect(await talk()).toContain('I AM sitting down'); await use('tripboat'); await until((S, G) => !G.story.trip && !S.R.cinematic, 0, 9000);
  }, 240000);
  it('day 83: the pudding, twelve names, and a card for the museum', async () => {
    await at(83, 10); const m = await run((S, G) => G.money); await use('museum'); expect(await talk(0)).toMatch(/hard as a brick.*Ned, who is the boy.*next to the captain/s); await wait(500); expect((await story()).at.wreck).toEqual([6, 83]); expect(await run((S, G) => G.money)).toBe(m + 600); await use('bell', [-220, 222]); await wait(300); await q.shot('mid-bell'); await run((S, G) => { G.p.x = -221.6; G.p.z = 259; G.p.yaw = -Math.PI / 2; G.p.pitch = 0.1; }); await wait(700); await q.shot('mid-statues');
  }, 240000);
});
describe('the ranger', () => {
  it('day 34: Trevor takes four chickens', async () => {
    await run((S, G) => { G.day = 33; G.story.at.ranger = [2, 20]; }); await at(84, 9); await rayTakes(); await dialog(); await wait(900); await q.shot('mid-trap1'); let all = ''; for (let i = 0; i < 6; i++) { all += await talk(); if (i === 2) { await wait(300); } if (i === 3) await q.shot('mid-trap2'); await wait(500); if ((await story()).is.trevor) break; await until((S, G) => !!S.R.panel || G.story.is.trevor, 0, 30000); if ((await story()).is.trevor) break; if (await panel()) { await wait(400); await q.shot('mid-trap' + (i + 3)); } }
    expect(all).toMatch(/That's Trevor.*New chicken.*It's not a cafe.*He is asleep.*four point six.*tag on his tail/s); expect(await run((S, G) => [G.story.at.ranger[0], S.R.cinematic, S.R.swim])).toEqual([3, false, false]);
  }, 180000);
  it('day 63: five floats, and the pale patch', async () => {
    await at(85, 9); await rayTakes(); await dialog(); await wait(500); await q.shot('mid-count'); await talk(); for (let i = 0; i < 5; i++) { await run((S, G, i) => { const a = S.pegAt(i); G.p.x = a.x + 2; G.p.z = a.z; G.p.pitch = -0.8; }, i); await wait(500); if (i === 3) { await run((S, G) => { S.R.dive = true; const a = S.pegAt(3), h = S.heightAt(a.x, a.z); G.p.x = a.x - 3.2; G.p.z = a.z; G.p.y = h + 0.1; G.p.yaw = -Math.PI / 2; G.p.pitch = -0.25; }); await wait(900); await q.shot('mid-pale'); await run(S => { S.R.dive = false; }); } await run((S, G, i) => S.POIS.find(o => o.id === 'peg' + (i + 1)).act(), i); await wait(200); if (await panel()) expect(await talk()).toContain('It is very quiet here'); }
    await use('tripboat'); expect(await talk()).toMatch(/tell people what we see.*start again/); await until((S, G) => !G.story.trip && !S.R.cinematic, 0, 9000); expect((await story()).at.ranger[0]).toBe(4);
  }, 240000);
  it('day 83: Biscuit comes ashore, and throws sand at Ray', async () => {
    await at(86, 15); await rayTakes(); await dialog(); await wait(500); await q.shot('mid-nest1'); await talk(); await wait(5500); await q.shot('mid-nest2'); await dialog(); expect(await talk()).toMatch(/It's Biscuit!.*What an honour/); await dialog(); expect(await talk()).toContain('lays a hundred eggs'); await until((S, G) => G.story.is.nest && !S.R.cinematic, 0, 30000); expect((await story()).at.ranger[0]).toBe(5);
  }, 240000);
  it('day 89: the reef lets go of tiny pink beads', async () => {
    await at(89, 16); await rayTakes(); await dialog(); expect(await talk()).toContain('look DOWN'); await wait(400); await run((S, G) => { S.R.dive = true; G.p.y = S.heightAt(G.p.x, G.p.z) + 0.8; G.p.pitch = 0.1; }); await wait(1800); await q.shot('mid-coral'); await run((S, G) => { S.R.dive = false; S.RANGER_NOW.seen = 40; }); await dialog(); expect(await talk()).toMatch(/looks like snow, falling UP.*Isn't that brilliant/); await dialog(); expect(await talk()).toMatch(/old ranger badge.*Sam/); await wait(300);
    const s = await story(); expect([s.at.ranger, s.trip, s.lent]).toEqual([[6, s.at.ranger[1]], null, []]); expect(await run((S, G) => [G.day, Math.round(G.hour)])).toEqual([90, 6]);
  }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
