// The guided first week, played in the real game. (The chapters after it: chapters.test.js.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, goal, story, shop, seen;
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, goal, story, shop, seen } = teller(q)); });
afterAll(() => q && q.close());

describe('the first week', () => {
  it('starts on Jo\'s boat: a name, a thief, and Ray with a rod', async () => {
    await run(S => { S.R.noStory = false; }); await page.click('#tNew'); for (let i = 0; i < 9 && !await page.$('#iName'); i++) await page.click('#iNext');
    await page.type('#iName', 'Zed we'); expect(await page.$eval('#iName', e => e.value)).toBe('Zed we'); await q.shot('story-name'); await page.click('#iNext'); await until(S => S.R.started); expect((await story()).name).toBe('Zed we'); expect(await run((S, G) => [G.inv.rod || 0, G.story.week])).toEqual([0, 1]);
    await until(S => S.R.panel === 'dialog', 0, 8000); await q.shot('story-boat'); expect(await talk()).toContain('Got your sandwich'); await wait(1300); await q.shot('story-thief'); expect(await talk(1)).toMatch(/He's called the Mayor.*voting papers.*wrong boat/); await wait(500);
    expect(await run(S => S.R.cinematic)).toBe(false); expect(await goal()).toContain('Uncle Ray'); expect(await run(S => !!S.R.goalWp)).toBe(true); await wait(4500); await q.shot('story-ray');
  }, 240000);
  it('Ray walks nowhere: you go to him, and the rod is yours', async () => {
    await run((S, G) => { const p = S.POIS.find(o => o.id === 'ranger'); G.p.x = p.x + 0.2; G.p.z = p.z - 2.6; }); expect(await talk()).toMatch(/You've grown.*my dad's fishing rod.*stew/); await wait(300); expect(await run((S, G) => [G.inv.rod, G.p.held])).toEqual([1, 'rod']); await wait(1100); expect(await goal()).toContain('Catch a fish');
    const jo = await run(S => S.TOWNSFOLK.folk.coop.away); if (jo) await until(S => !S.TOWNSFOLK.folk.coop.away, 0, 45000);   // (the boat has gone, and Jo is at the co-op, somehow)
    await use('coop'); expect(await talk()).toContain('I got here before you'); await shop();
  }, 240000);
  it('dinner with Ray, and his couch', async () => {
    await run((S, G) => { G.esky.push({ id: 'whiting', cm: 27, age: 0 }); G.p.food = 40; }); await wait(1200); expect(await goal()).toContain('Take your fish to Ray'); await use('ranger'); expect(await talk()).toMatch(/It isn't even burnt.*sleep on my couch/); expect(await run((S, G) => [G.esky.length, G.p.food > 80])).toEqual([0, true]);
    await at(1, 21); await run((S, G) => { G.p.rest = 60; }); expect(await goal()).toContain('couch'); await use('couch'); await wait(400); if (await panel() === 'choice') await page.click('#panel [data-a="choose"][data-id="0"]'); await until(S => S.R.panel === 'morning'); await wait(350); await run(S => S.R.panelNext()); await until(S => !S.R.sleeping); expect(await run((S, G) => G.day)).toBe(2);
  }, 240000);
  it('day 2: the first fish you sell, and Jo is impressed', async () => {
    await at(2, 9); expect(await goal()).toContain('Catch a fish to sell'); await run((S, G) => { G.esky.push({ id: 'whiting', cm: 27, age: 0 }); }); await wait(1200); expect(await goal()).toContain('Sell a fish to Jo'); await use('coop'); await until(S => S.R.panel === 'shop'); await wait(350); await page.evaluate(() => [...document.querySelectorAll('#panel [data-a]')].find(b => /sell/i.test(b.dataset.a)).click()); await wait(200); expect(await page.$eval('#panel', e => e.textContent)).toContain('Good job! Come back'); await run(S => S.closePanel()); await wait(1200); expect(await goal()).toBe('');
  }, 240000);
  it('day 3: Ray calls about the net; it is only for low tide', async () => {
    await at(3, 9); await wait(1100); expect(await goal()).toMatch(/Low tide: 4:\d\d pm|Low tide: 16/); expect((await story()).notes.netheard).toBe(3); const a = await use('net'); expect(a).toContain('Look into the water'); expect((await story()).cuts).toBe(0);
  }, 240000);
  it('at low tide you and Ray cut the shark loose, and Ray\'s hat goes too', async () => {
    await at(3, 16.4); await run((S, G) => { G.p.x = -316; G.p.z = 172; }); await wait(1300); expect(await run(S => S.TOWNSFOLK.folk.ranger.away)).toBe(true); await use('net'); expect(await talk()).toContain('When she kicks, STOP');
    await until(S => S.kicking() && (S.netAct(), true)); expect((await story()).cuts).toBe(0);   // too soon (in the same instant: a kick is short)
    await q.shot('story-net'); for (let i = 0; i < 5; i++) { await until(S => !S.kicking()); await run(S => S.netAct()); await wait(60); if (i < 4) expect((await story()).cuts).toBe(i + 1); } await wait(1800); await q.shot('story-shark'); expect(await talk()).toMatch(/Off you go, Susan.*spare hat/); const s = await story(); expect(s.at.ranger).toEqual([1, 3]); expect(s.notes.net).toBe(3); await until(S => !S.TOWNSFOLK.folk.ranger.away);
  }, 240000);
  it('day 4 rains, and Ray does the forecast', async () => { await at(4, 8); expect(await run((S, G) => G.weather)).toBe('rain'); expect(await goal()).toContain('It\'s raining'); await use('ranger'); expect(await talk()).toContain('Tonight it will also rain'); });
  it('day 5: Mick says not the big log', async () => { await at(5, 8); expect(await goal()).toContain('Old Mick'); await use('bait'); expect(await talk()).toContain('DON\'T FISH THERE'); await shop(); await wait(1200); expect(await goal()).toContain('big log'); });
  it('prawns do nothing there; a lure does', async () => {
    await run((S, G) => { G.box.lures.minnow = 1; G.box.lures.bait = 9; G.tackle.lure = 'bait'; G.tackle.line = 'medium'; G.p.x = -398; G.p.z = 145; G.p.y = S.groundAt(-398, 145); S.selectSlot('rod'); }); await wait(800);
    const cast = l => run((S, G, l) => { G.tackle.lure = l; S.startFishing(-400.6, 126); }, l); await cast('bait'); await wait(500); expect((await story()).tried.log).toBe(5); await run(S => S.stopFishing()); await wait(900);
    await cast('minnow'); await until(S => S.R.fish && S.R.fish.phase === 'fight', 0, 12000); await wait(2000); await q.shot('story-jim'); expect(await talk()).toMatch(/very wet.*burps/); expect(await run((S, G) => [G.story.at.legend, G.box.lures.minnow || 0, G.stats.linesLost > 0, !!S.R.fish])).toEqual([[1, 5], 0, true, false]);
  }, 240000);
  it('Mick can smell the river on you, and gives you a lure', async () => { await use('bait'); expect(await talk()).toMatch(/ENORMOUS.*And now he has YOUR lure/); await shop(); expect(await run((S, G) => G.box.lures.minnow)).toBe(1); });
  it('day 6: a camp of your own, and Scout moves in', async () => {
    await at(6, 8); expect(await goal()).toContain('camp of your own'); await run((S, G) => { const s = { k: 'shelter', x: -232, z: 262, y: S.heightAt(-232, 262), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); G.p.x = -231; G.p.z = 268; }); expect(await talk()).toContain('Scout lives with you now'); await wait(1200); expect(await goal()).toBe(''); await q.shot('story-scout'); await use('scout'); await use('ranger'); expect(await talk()).toContain('He did that to me, too');
  }, 240000);
  it('day 7: the barge, a kayak, and the week is over', async () => {
    await at(7, 7.2); expect(await run(S => S.bargeWay() > 10)).toBe(true); await at(7, 10); expect(await goal()).toContain('barge'); await use('barge', [-223, 190.5]); await q.shot('story-barge'); expect(await talk(1)).toMatch(/It costs \$450.*best joke/); expect((await story()).week).toBe(0); await wait(1200); expect(await goal()).toBe('');
  }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
