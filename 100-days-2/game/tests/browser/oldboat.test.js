// The Old Boat from the drawing on Nev's wall to the outer reef: jobs in the mud, the big tide, the slipway, her name.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, story, shop;
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story, shop } = teller(q)); await q.begin();
  await run((S, G) => { S.R.noStory = false; G.day = 23; G.money = 5000; const s = G.story; s.is.hull = 10; s.is.holes = 11; s.is.nev = 11; s.at.boat = [1, 10]; Object.assign(G.inv, { stick: 4, wood: 50, rope: 20, drum: 2 }); }); });
afterAll(() => q && q.close());
/** the hour of today's tide: low (true) or the biggest one */
const tide = low => run((S, G, low) => S.tideTable(G.day).filter(t => t.high !== low && t.hour > 6 && t.hour < 19).sort((a, b) => low ? a.y - b.y : b.y - a.y)[0], low);
const lowDay = async from => { for (let d = from; d < from + 12; d++) { await at(d, 9); const t = await tide(true); if (t && t.y < -0.6) { await at(d, t.hour); return d; } } };
const pick = async id => { await wait(380); await page.click(`#panel [data-a="choose"][data-id="${id}"]`); };

describe('the old boat', () => {
  it('day 25: a patch, and a drawing of a different boat', async () => { await at(25, 9); await use('shed'); const t = await talk(); expect(t).toMatch(/It's ugly\. But it's strong.*It is definitely the same boat/); expect((await story()).at.boat).toEqual([2, 25]); });
  it('five jobs at low tide, each once, for wood and rope', async () => {
    const d = await lowDay(26); expect(d).toBeTruthy(); await use('hull'); await until(S => S.R.panel === 'choice'); expect(await page.$eval('#panel', e => e.textContent)).toMatch(/0 of 5.*Plug the little holes.*4 stick/); await q.shot('mid-jobs'); await pick(0); expect(await talk()).toContain('Every stick fits perfectly');
    for (let i = 0; i < 4; i++) { await wait(300); const t = await tide(true); await run((S, G, h) => { G.hour = h; const p = G.p; p.food = p.water = p.rest = 100; }, t.hour); await use('hull'); await until(S => S.R.panel === 'choice'); await pick(0); await until(S => S.R.panel === 'dialog', 0, 9000); await talk(); }
    const s = await story(); expect(Object.keys(s.boat.jobs).length).toBe(5); expect(s.is.jobsdone).toBe(d); expect(await run((S, G) => [G.inv.stick || 0, G.inv.drum || 0, G.inv.wood])).toEqual([0, 0, 44]);
  }, 240000);
  it('day 40 on: she waits for a very big tide, and then everybody comes', async () => {
    await at(40, 9); const t = await run(S => S.bigTide()); expect(t.day).toBeGreaterThanOrEqual(40); await run((S, G) => { G.hour = 20.5; }); await use('hull'); expect(await run(S => S.R.panel)).toBeNull(); await at(t.day, t.hour); await use('hull', undefined); await wait(1500); await q.shot('mid-lift');
    await until(S => !!S.R.panel, 0, 8000); const a = await talk(); expect(a).toMatch(/burps.*twelve people/); await until(S => S.R.panel === 'dialog', 0, 9000); await wait(900); await q.shot('mid-heave'); expect(await talk()).toMatch(/The whole town comes to help.*Thank you/); await until(S => S.R.panel === 'dialog', 0, 9000); await wait(900); await q.shot('mid-slip'); expect(await talk()).toContain('Have some lunch first');
    expect(await run(S => [S.STORY_THINGS.hull.visible, S.OLDBOAT_NOW.slip.visible, S.R.cinematic])).toEqual([false, true, false]); expect((await story()).at.boat[0]).toBe(3);
  }, 240000);
  it('planks, paint and a roof, a bit at a time', async () => {
    let n = 0; for (; n < 12 && (await story()).boat.stage < 3; n++) { await run((S, G) => { G.hour = 9; const p = G.p; p.food = p.water = p.rest = 100; }); await use('slip'); await until(S => S.R.panel === 'choice'); await pick(0); await until(S => !S.R.cinematic, 0, 9000); await wait(250); if (await panel()) await talk(); if ([2, 4, 6].includes(n)) { await wait(400); await q.shot('mid-stage' + (await story()).boat.stage); } }
    expect(n).toBe(7); expect((await story()).boat.stage).toBe(3);
  }, 240000);
  it('day 54: the holes, from the inside', async () => { await at(54, 10); await use('slip'); await wait(600); expect(await talk(0)).toMatch(/from the INSIDE.*I did.*thirty years/i); expect((await story()).is.secret).toBe(54); });
  it('day 66: her name, and she is yours. The plain one is bought back', async () => {
    await at(66, 10); await run((S, G) => { G.own.reefer = 1; }); const m = await run((S, G) => G.money); await use('slip'); await talk(0); await wait(200); expect(await run((S, G) => G.story.boat.name)).toBeTruthy(); await until(S => S.R.panel === 'dialog', 0, 9000); await wait(500); expect(await talk()).toMatch(/Second Wind\. Every letter.*I'll buy the plain one back/); await wait(400); expect(await run((S, G) => [G.boat.kind, G.boat.hp, G.money])).toEqual(['reefer', 60, m + 2500]); await q.shot('mid-name');
  }, 240000);
  it('day 70: past the big waves, with a crab on the wheel', async () => {
    await at(70, 10); await run((S, G) => { G.p.x = G.boat.x; G.p.z = G.boat.z; S.getIn(); }); await run((S, G) => { const b = S.R.boat.b; b.x = G.boat.x = 760; b.z = G.boat.z = 60; }); await until(S => !!S.R.panel, 0, 9000); expect(await talk()).toContain('What colour is the water?'); await wait(400); await q.shot('mid-trial'); expect((await story()).at.boat).toEqual([6, 70]);
  }, 240000);
  it('it is all still there after a reload', async () => { await run(S => S.saveGame()); await q.reload(); await run(S => { S.R.noStory = false; }); await page.click('#tContinue'); await until(S => S.R.started); await wait(1500); expect(await run((S, G) => [G.story.boat.name, G.boat.kind, S.STORY_THINGS.hull.visible, !!S.OLDBOAT_NOW.board])).toEqual(['Second Wind', 'reefer', false, true]); }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
