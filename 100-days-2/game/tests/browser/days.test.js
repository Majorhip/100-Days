// Days on the coast: rest and sleep, the weather, the season and the night.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); });
afterAll(() => q && q.close());

describe('days', () => {
  const useBed = () => run((S, G) => S.useStructure(G.structures[0])), panel = () => run(S => S.R.panel || null), text = () => page.$eval('#panel', e => e.textContent);
  const morning = () => page.waitForFunction(() => window.__days2.R.panel === 'morning', { timeout: 20000 }), up = async () => { await wait(400); await run(S => S.R.panelNext ? S.R.panelNext() : S.closePanel()); await page.waitForFunction(() => !window.__days2.R.sleeping); await wait(1000); };
  it('a day is 20 minutes long, and a fresh player can\'t sleep yet', async () => {
    await run((S, G) => {
      const x = S.START.x - 8, z = S.START.z, s = { k: 'shelter', x, z, y: S.heightAt(x, z), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s);
      G.p.x = x; G.p.z = z + 1; G.p.y = S.heightAt(G.p.x, G.p.z); G.p.rest = 95; S.saveGame();
    });
    const h0 = await run((S, G) => [G.hour, S.R.t]); await wait(2500); const h1 = await run((S, G) => [G.hour, S.R.t]); expect((h1[0] - h0[0]) * 50).toBeCloseTo(h1[1] - h0[1], 0);
    await useBed(); await wait(300); expect(await run(S => !!S.R.sleeping)).toBe(false); expect(await panel()).toBe(null); expect(await page.evaluate(() => document.body.textContent)).toMatch(/not sleepy yet. Come back in about 10 hours/);
  });
  it('sleep until morning: Day 2, rested, with a backup of Day 1', async () => {
    await run((S, G) => { G.hour = 20.5; G.p.rest = 60; }); await useBed(); await wait(450); expect(await panel()).toBe('choice'); expect(await text()).toMatch(/Until morning.*rested/s); await q.shot('howlong');
    await page.click('#panel [data-a="choose"][data-id="0"]'); await morning(); await wait(400); expect(await text()).toMatch(/98 days to go/); await q.shot('morning');
    const r = await run((S, G) => [G.day, G.hour, G.p.rest]); expect(r[0]).toBe(2); expect(r[1]).toBeCloseTo(6, 0); expect(r[2]).toBe(100); await up();
    const s = await q.store(); expect(JSON.parse(s.days100two_v1).day).toBe(2); expect(JSON.parse(s.days100two_v1_bak1).day).toBe(1);
  });
  it('or only until rested, to fish at night', async () => {
    await run((S, G) => { G.hour = 19; G.p.rest = 60; }); await useBed(); await wait(450); await page.click('#panel [data-a="choose"][data-id="1"]'); await morning();
    const r = await run((S, G) => [G.day, G.hour, G.p.rest]); expect(r[0]).toBe(2); expect(r[1]).toBeCloseTo(23, 0); expect(r[2]).toBeGreaterThan(98); expect(await text()).toMatch(/Get up/); await up();
  });
  it('very tired: blurry edges; at 0 you sleep where you stand, and nothing is lost', async () => {
    await run((S, G) => { G.hour = 14; G.p.rest = 6; G.inv.stick = 4; }); await wait(900); await q.shot('tired'); expect(await page.$eval('#vignette', e => e.style.boxShadow)).toMatch(/rgba\(8, 6, 20/);
    await run((S, G) => { G.p.rest = 0.01; }); await morning(); expect(await text()).toMatch(/fell asleep where you were/); expect(await run((S, G) => [G.inv.stick, G.pack || null, G.p.rest > 50])).toEqual([4, null, true]); await up();
  });
  it('the season: straw-coloured grass and small barra on Day 5, green and huge on Day 95', async () => {
    const at = async (day, name) => { await run((S, G, day) => { G.day = day; G.hour = 10; G.weather = 'clear'; G.weatherHrs = 9; G.p.x = S.START.x - 30; G.p.z = S.START.z + 20; G.p.y = S.heightAt(G.p.x, G.p.z); G.p.yaw = Math.PI / 2; G.p.pitch = 0.05; S.updateSeason(); }, day); await wait(900); await q.shot(name); return run(S => [S.R.climate.stage, S.R.season.barra.top, S.GU.uDry.value]); };
    const a = await at(5, 'dry'), b = await at(95, 'wet'); expect(a).toEqual([0, 78, 1]); expect(b[0]).toBe(3); expect(b[1]).toBeGreaterThan(120); expect(b[2]).toBe(0);
    await run((S, G) => { G.day = 6; S.updateSeason(); S.openPanel('journal'); }); await wait(350); await page.click('#panel [data-a="jtab"][data-id="tides"]'); await wait(300); expect(await text()).toMatch(/Today.*Tomorrow.*Day 8.*NOW.*Fish bite best.*Dry and mild/s); await q.shot('tides'); await run(S => S.closePanel());
  });
  it('every kind of weather, and night, draw without trouble', async () => {
    for (const w of ['cloudy', 'rain', 'storm', 'clear']) { await run((S, G, w) => { G.weather = w; G.weatherHrs = 5; G.hour = 13; }, w); await wait(700); }
    await run((S, G) => { G.hour = 22; G.p.hp = 100; }); await wait(900); await q.shot('night'); await run((S, G) => { G.hour = 9; });
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
