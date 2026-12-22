// This game's own save, its backups and save files, and living beside game 1.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { player, wait, CLEAN, save1, GAME1, openPage, title, OLD } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); 
  await q.begin(); await run((S, G) => { G.inv.stick = 3; S.saveGame(); G.day = 2; S.saveGame(); });   // Day 2, with a backup of Day 1
});
afterAll(() => q && q.close());

describe('saves', () => {
  it('reload: Continue brings back the same game', async () => {
    const a = await run((S, G) => { S.saveGame(); return { day: G.day, inv: G.inv, n: G.structures.length }; });
    await q.reload(); expect(await page.$eval('#tContinue', e => e.textContent)).toContain('Day ' + a.day);
    await page.click('#tContinue'); await wait(1200); expect(await run((S, G) => ({ day: G.day, inv: G.inv, n: G.structures.length }))).toEqual(a);
  });
  it('refuses a save file from game 1, and takes its own', async () => {
    const mine = (await q.store()).days100two_v1;
    expect(await run((S, G, t) => S.parseSave ? S.parseSave(t) : 'not exported', save1)).toBe(null);
    expect(await run((S, G, t) => S.parseSave(t).day, mine)).toBe(JSON.parse(mine).day);
    await run((S, G, t) => S.loadSaveText(t), save1); await wait(300); expect((await q.store()).days100two_v1).toBe(mine);
  });
  it('a damaged save: the title offers the backup, and it loads', async () => {
    await page.evaluate(() => { window.__days2.R.started = false; localStorage.setItem('days100two_v1', '{broken'); }); await q.reload();
    expect(await page.$('#tContinue')).toBe(null); await page.click('#tBackup'); await wait(300); await page.click('#tContinue'); await wait(1000); expect(await run((S, G) => G.day)).toBeGreaterThan(0);
  });
  it('New Adventure clears this game\'s save and backups', async () => {
    await run(S => S.saveGame()); await q.reload();
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#tNew')]); await title(page);
    const s = await q.store(); expect([s.days100two_v1, s.days100two_v1_bak1]).toEqual([undefined, undefined]);
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });

describe('side by side', () => {
  it('game 1 itself, opened in the same browser, still finds its own save and leaves this game\'s alone', async () => {
    const g1 = join(GAME1, 'release', 'Stranded-100-Days-PC.html'); if (!existsSync(g1)) return;
    await page.evaluate(() => localStorage.setItem('days100two_v1', 'mine')); const before = await q.store();
    const o = await openPage(q.browser, g1), s = await o.page.evaluate(() => ({ ...localStorage })), t = await o.page.$eval('#title', e => e.textContent); await o.page.close();
    console.log('one storage space for both files:', s.days100two_v1 === 'mine');
    if (s.days100two_v1 === 'mine') { expect(t).toContain('Continue'); for (const k in OLD) if (k !== 'stranded100_v3_set') expect(s[k], k).toBe(before[k]); }
  });
});
