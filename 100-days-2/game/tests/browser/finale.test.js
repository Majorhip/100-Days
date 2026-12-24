// The last days, played the way a player does it: Tess on the barge, the ribbon, the Grand Final, the evening, the last talk
// with Ray, the card, and afterwards. Then the same day for somebody who is far away and has done nothing.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, story, goal;
const dialog = ms => until(S => S.R.panel === 'dialog', 0, ms || 20000), free = (ms = 20000) => until(S => !S.R.cinematic && !S.R.panel, 0, ms);
const walk = (x, z, yaw = 0, pitch = 0) => run((S, G, a) => { G.p.x = a[0]; G.p.z = a[1]; G.p.y = 9; G.p.y = S.R.ground = S.groundAt(a[0], a[1]); G.p.yaw = a[2]; G.p.pitch = a[3]; G.p.vy = 0; }, [x, z, yaw, pitch]);

describe('for somebody who has done everything', () => {
  beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story, goal } = teller(q)); await q.begin();
    await run((S, G) => { S.R.noStory = false; G.day = 96; const s = G.story; for (const k of ['jeanwon', 'pudding', 'launched', 'letter', 'jofish', 'nest', 'net', 'scout', 'kai', 'cup', 'turtle', 'line', 'done_c4', 'mags', 'log', 'jim', 'mick', 'meeting', 'mickin', 'flooded', 'clean', 'scoutray', 'gone_coop', 'gone_bait', 'gone_shed', 'gone_museum']) s.is[k] = 80; s.at.ranger = [6, 89]; s.at.legend = [5, 86]; s.at.wreck = [6, 83]; s.at.boat = [6, 70]; s.at.comps = [4, 79]; s.turtle = 'Biscuit'; s.boat.name = 'Second Wind'; s.town = 'Soggy Point'; s.buns = 7; G.fish = { barra: { n: 12, best: 104 }, jack: { n: 9, best: 51 }, bream: { n: 30, best: 33 }, coraltrout: { n: 4, best: 62 }, marlin: { n: 1, best: 392 } }; G.stats.fish = 56; G.stats.released = 31; G.stats.line = 14; }); });
  afterAll(() => q && q.close());
  it('day 98: Tess gets off the barge', async () => {
    await at(98, 9); await walk(-222, 201, 0.4); await dialog(); await wait(900); await q.shot('fin-tess'); expect(await talk()).toMatch(/bigger than Mick's.*Only thirty years late, Dad.*They are both smiling/); await free(); await wait(3500); await use('tess'); expect(await talk()).toMatch(/four times.*Three/);
  }, 240000);
  it('day 100: the Mayor cuts the ribbon', async () => {
    await walk(-222, 250); await at(100, 7); expect(await goal()).toMatch(/Everybody is at the jetty/); await walk(-222.4, 232, 0); await wait(700); await q.shot('fin-crowd'); await walk(-222.5, 229.5, 0); await dialog(); await wait(500); await q.shot('fin-ribbon'); expect(await talk()).toMatch(/Welcome to Soggy Point/); await dialog(); await q.shot('fin-ate'); expect(await talk()).toMatch(/Then he eats it.*Close enough/); await free();
  }, 240000);
  it('the Grand Final: every fish counts, and a tie is shared', async () => {
    await use('cup'); expect(await talk()).toMatch(/already put you both on the list.*Every fish counts/); await run((S, G) => { G.hour = 16.1; const k = S.COMPS.c5.kai.normal, f = []; for (let i = 0; i < 8; i++) f.push({ id: 'barra', cm: Math.round((k - 10 - 24) / 8) * 5, free: 1 }); G.story.comps.c5.fish = f; }); const p = await run(S => [S.cupPoints('c5'), S.COMPS.c5.kai.normal]); expect(Math.abs(p[0] - p[1])).toBeLessThanOrEqual(2);
    await use('cup'); expect(await talk()).toMatch(/It's a tie.*It has two handles/); expect(await run((S, G) => [G.story.comps.c5.place, G.stats.cups])).toEqual([1, 1]);
  }, 240000);
  it('the evening: everybody, the boots, and who it was in that boat', async () => {
    await run((S, G) => { G.hour = 18.6; }); await wait(1300); expect(await goal()).toMatch(/The lanterns are on/); await walk(-222, 258, 0, 0.02); await wait(900); await q.shot('fin-street'); await walk(-222, 246, 0.5); await dialog(); expect(await talk()).toMatch(/Ray can't be cooking/);
    await use('kai'); expect(await talk()).toMatch(/excuses/); await use('shed'); expect(await talk()).toMatch(/napkin/); await use('museum'); expect(await talk()).toMatch(/QUEUE/); await use('bait'); let t = await talk(); if (!/BOOT!/.test(t)) { await dialog(); await q.shot('fin-boots'); t += await talk(); } expect(t).toMatch(/the BEST one.*Tess and Mick are sharing one rod.*My BOOT!/); await use('coop'); t = await talk(); if (!/sausage\?/.test(t)) { await dialog(); t += await talk(); } expect(t).toMatch(/THANKS.*That was YOU\?/i);
    await walk(-226.6, 232.4, Math.PI / 2 + 0.5); await wait(600); await q.shot('fin-thanks'); await run((S, G) => { G.hour = 21.2; }); await wait(300); const h = await run((S, G) => G.hour); await wait(1500); expect(await run((S, G) => G.hour)).toBe(h);   // (the evening waits)
  }, 240000);
  it('the last talk with Ray, and the card', async () => {
    await use('ranger'); await dialog(); await wait(1100); await q.shot('fin-last'); const pages = []; for (let i = 0; i < 40; i++) { const p = await panel(); if (!p) { await wait(200); if (!(await panel())) break; continue; } const t = await page.$eval('#panel', e => e.textContent); await wait(340); if (p === 'dialog') await page.keyboard.press('KeyE'); else if (p === 'choice') await page.click('#panel [data-a="choose"][data-id="0"]'); else { if (!pages.includes(t)) { pages.push(t); await q.shot('fin-card' + pages.length); } await page.click('#panel [data-a="next"]'); } await wait(60); }
    expect(pages.length).toBe(4); expect(pages.join('|')).toMatch(/Kinds of fish5 of.*Marlin392 cm.*Food the Mayor stole7.*Biscuit.*Second Wind.*Soggy Point.*The River Legend.*when to let go.*Second best fisher/); await free(); expect((await story()).is.season).toBe(100); const h = await run((S, G) => G.hour); await wait(1500); expect(await run((S, G) => G.hour)).toBeGreaterThan(h);
  }, 240000);
  it('the game goes on: the nest hatches, and the shark has a roof', async () => {
    await at(101, 9); await run((S, G) => { G.p.x = -222; G.p.z = 245; }); let t = ''; for (let i = 0; i < 4 && !(await run((S, G) => G.story.trip === 'hatch')); i++) { await use('ranger'); t += await talk(0, 0); await wait(2200); } await dialog(30000); await q.shot('fin-hatch'); expect(await talk()).toMatch(/tiny nose/); await wait(6000); await q.shot('fin-hatch2'); await dialog(30000); expect(await talk()).toMatch(/Every single one/); expect((await story()).is.hatch).toBe(101);
    await run((S, G) => { S.goHome(); }); await wait(2600); await run((S, G) => { const a = S.END_AT.hat; G.inv.mask = 1; G.p.x = a.x + 2; G.p.z = a.z + 2; G.hour = 11; G.p.y = -1; }); await wait(1500); expect(await run(S => S.FINALE_NOW.shark && S.FINALE_NOW.shark.g.visible)).toBe(true);
  }, 240000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
describe('for somebody who has done nothing, far away', () => {
  beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story, goal } = teller(q)); await q.begin(); await run((S, G) => { S.R.noStory = false; G.day = 97; G.story.is.flooded = 94; G.story.is.meeting = 92; G.story.town = 'Sandfly Landing'; }); });
  afterAll(() => q && q.close());
  it('no Tess, no fuss, and Ray on the radio at the end', async () => {
    await at(98, 9); await walk(-222, 201); await wait(1500); expect(await panel()).toBeNull(); expect(await run(S => !!(S.FINALE_NOW.tess && S.FINALE_NOW.tess.g.visible))).toBe(false); await walk(-60, 330); await at(100, 22.3); await dialog(); expect(await talk()).toMatch(/We saved you a sausage. Then Scout ate it.*still plenty of fish/); await free(); expect((await story()).is.season).toBe(100); await at(101, 9); await wait(1500); expect(await panel()).toBeNull(); expect((await story()).missed).toContain('c5');
  }, 240000);
  it('the card is in the journal, and works with nothing on it', async () => { await page.keyboard.press('KeyJ'); await wait(500); await page.click('#panel [data-a="season"]'); await wait(500); expect(await page.$eval('#panel', e => e.textContent)).toMatch(/Kinds of fish0 of/); const t = await talk(); expect(t).not.toMatch(/undefined/); });
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
