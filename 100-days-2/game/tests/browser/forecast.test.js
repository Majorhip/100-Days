// The forecast in the running game: N opens it, it has five days in pictures, it fits on the screen, and the weather then does what it said.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); });
afterAll(() => q && q.close());

describe('the forecast', () => {
  it('N opens it and closes it, and it says so under the clock', async () => {
    await run((S, G) => { G.day = 47; G.hour = 9.5; G.weather = 'clear'; G.weatherHrs = 3; G.sky = [['cloudy', 4], ['storm', 3], ['cloudy', 3], ['clear', 9], ['cloudy', 5], ['rain', 4], ['cloudy', 4]]; }); await wait(700);
    expect(await page.$eval('#tide', e => e.textContent)).toContain('N'); await page.keyboard.press('KeyN'); await wait(400); expect(await page.$$eval('#forecast [data-sky]', l => new Set(l.map(e => e.dataset.sky[0])).size)).toBe(5); expect(await page.$$eval('#forecast [data-sky="0storm"]', l => l.length)).toBeGreaterThan(0); await q.shot('forecast');
    const fit = await page.evaluate(() => { const a = document.getElementById('forecast').getBoundingClientRect(), k = document.querySelector('.fkey.big').getBoundingClientRect(); return [a.left >= 0, a.right <= innerWidth, a.width > 700, k.bottom <= document.getElementById('panel').getBoundingClientRect().bottom]; }); expect(fit).toEqual([true, true, true, true]);
    await page.keyboard.press('KeyN'); await wait(300); expect(await run(S => S.R.panel)).toBeNull();
  });
  it('then it happens', async () => {
    const r = await run((S, G) => { const said = S.weatherAhead(48), bad = []; for (let t = 0.05; t < 47; t += 0.05) { S.advanceTime(0.05, true); const w = said.find(q => t > q[1] + 0.06 && t < q[2] - 0.06); if (w && w[0] !== G.weather) bad.push([t, w[0], G.weather]); } return bad.slice(0, 3); }); expect(r).toEqual([]);
  });
  it('an old save without a forecast gets one, and it is saved', async () => {
    await run((S, G) => { delete G.sky; S.saveGame(); }); await q.reload(); await page.click('#tContinue'); await wait(2500); await page.keyboard.press('KeyN'); await wait(400); expect(await page.$('#forecast')).toBeTruthy(); await page.keyboard.press('KeyN'); await wait(200); const a = await run((S, G) => { S.saveGame(); return JSON.stringify(G.sky); }); await q.reload(); await page.click('#tContinue'); await wait(2500); expect(await run((S, G) => JSON.stringify(G.sky))).toBe(a);
  }, 240000);
  it('no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
