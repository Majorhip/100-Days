// The first chapter of each story, for somebody who skipped the introduction, and then the save.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, goal, story, shop, seen;
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, goal, story, shop, seen } = teller(q)); await q.begin();
  await run((S, G) => { S.R.noStory = false; const s = { k: 'shelter', x: -232, z: 262, y: S.heightAt(-232, 262), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); G.day = 7; G.story.is.scout = 6; G.story.is.net = 3; G.story.at.ranger = [1, 3]; G.stats.linesLost = 1; }); });
afterAll(() => q && q.close());

describe('the first chapters', () => {
  it('day 8: Scout digs up a bottle, with a map and a recipe in it; Mags is very pleased', async () => {
    await at(8, 9); await run((S, G) => { G.p.x = -231; G.p.z = 267; }); await wait(2500); await q.shot('story-dig'); const l = await use('scout'); expect(l).toContain('dug up'); const t = await talk(); expect(t).toMatch(/an old bottle.*Finch's Plain Pudding/); expect((await story()).at.wreck).toEqual([1, 8]); await use('museum'); expect(await talk()).toMatch(/worst cook|Breathe/); await at(9, 9); await use('museum'); expect(await talk()).toContain('Torres Strait Islander');
  }, 240000);
  it('the recipe can be read again from the journal', async () => { await page.keyboard.press('KeyJ'); await wait(400); if (!await page.$('.notes')) await page.click('#panel [data-a="jtab"][data-id="notes"]'); await wait(400); await q.shot('story-notes'); expect(await page.$$eval('.noteone', e => e.length)).toBeGreaterThan(1); await page.click('#panel [data-a="recipe"]'); await wait(400); await q.shot('story-recipe'); expect(await page.$eval('#panel', e => e.textContent)).toContain('good spoon'); await page.click('#panel [data-a="next"]'); await wait(400); expect(await panel()).toBe('journal'); await run(S => S.closePanel()); });
  it('day 10: the old boat, its crab, and its neat holes. Nev has never seen it', async () => {
    await at(10, 11); await use('hull'); await q.shot('story-hull'); expect(await talk(1)).toContain('This boat does not go'); await use('hull'); expect(await talk()).toContain('neat round holes'); expect(await run((S, G) => G.story.at.boat)).toEqual([1, 10]); await at(11, 9); await use('shed'); expect(await talk()).toMatch(/I don't know anything about that.*It was a very good boat/); await shop();
  }, 240000);
  it('Kai turns up two days before the Creek Cup', async () => { await at(14, 10); await run((S, G) => { G.p.x = -219; G.p.z = 221; }); await wait(1200); await use('kai'); expect(await talk()).toMatch(/I'm Sam|I know! It's a tiny town.*I always win/); await use('cup'); });
  it('the Creek Cup: fish count by themselves, and the Mayor is third', async () => {
    await at(16, 7); await use('cup'); expect(await talk()).toContain('The judge is the Mayor'); await run((S, G) => { for (let i = 0; i < 7; i++) S.R.onFish(i % 2 ? 'free' : 'kept', { id: ['barra', 'flathead'][i % 2], cm: 72 - i, from: { x: -340, z: 110 } }); }); const c = (await story()).cup; expect(c.fish.length).toBe(7);
    await at(16, 16.3); await use('cup'); await wait(200); await q.shot('story-cup'); const m = await run((S, G) => G.money), t = await talk(); expect(t).toMatch(/He ate the fish that came third.*my new hat fell over my eyes/); const s = await story(); expect(s.cup.place).toBe(1); expect(s.at.comps).toEqual([1, 16]); expect(await run((S, G) => G.money)).toBe(m + 80); await wait(1500); await q.shot('story-won');
  }, 240000);
  it('day 20: the turtle. A torch, a vet, and a name you type', async () => {
    await at(20, 15); await use('turtle', [-222.8, 199.6]); expect(await talk()).toContain('Meet us here by the jetty when it gets dark'); await at(20, 18.8); await run((S, G) => { G.p.x = -222.4; G.p.z = 199.4; }); await wait(1500); await use('turtle', [-222.8, 200.2]); expect(await talk()).toContain('right on her flipper');
    const aim = setInterval(() => run((S, G) => { const u = S.STORY_THINGS.turtle.userData.flipper, v = u.localToWorld(S.R.camera.position.clone().set(0.18, 0, -0.05)), e = S.R.camera.position, dx = v.x - e.x, dz = v.z - e.z; G.p.yaw = Math.atan2(-dx, -dz); G.p.pitch = Math.atan2(v.y - e.y, Math.hypot(dx, dz)); }).catch(() => { }), 80);
    await wait(3500); await q.shot('story-torch'); await until(S => !!S.R.panel, 0, 25000); clearInterval(aim); expect(await talk(3)).toMatch(/last bit.*What is her name/); await page.type('#askIn', 'Biscuit!'); await wait(300); await page.click('#panel [data-a="asked"]'); expect(await talk()).toContain('Biscuit! That\'s a great name for a turtle.'); await wait(2200); const s = await story(); expect([s.turtle, s.at.ranger]).toEqual(['Biscuit', [2, 20]]);
  }, 240000);
  it('six bundles of old line, some of them yours, then a bin that pays', async () => {
    await at(21, 9); for (let i = 0; i < 6; i++) await use('line' + i); expect((await story()).cleared).toBe(6); expect(await talk()).toMatch(/I think half of it was mine/); const m = await run((S, G) => G.money); const l = await use('bin'); expect(l).toContain('$18'); expect(await run((S, G) => [G.money, G.story.line])).toEqual([m + 18, 0]); await q.shot('story-bin');
  }, 240000);
  it('a pie, a pelican', async () => { await run((S, G) => { G.inv.pie = 1; }); await use('pelican', [-221.6, 193.6]); expect(await run((S, G) => [G.inv.pie || 0, G.story.buns])).toEqual([0, 1]); });
  it('a missed comp is only a long story of Kai\'s', async () => { await run((S, G) => { delete G.story.is.cupmissed; G.story.missed = ['creekcup']; }); await use('kai'); expect(await talk()).toContain('Kai talks for a very long time'); });
  it('it is all still there after saving and loading, and the words nobody should see are not', async () => {
    const before = await run((S, G) => { S.saveGame(); return JSON.stringify(G.story); }); await q.reload(); await run(S => { S.R.noStory = false; }); await page.click('#tContinue'); await until(S => S.R.started); expect(await run((S, G) => JSON.stringify(G.story))).toBe(before); expect(seen.join(' ')).not.toMatch(/sank this boat on purpose|Big Jean|insurance/i);
  }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
