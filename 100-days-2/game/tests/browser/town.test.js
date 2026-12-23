// The town: selling, buying, orders, the esky, a first kayak and tinny, the skipper's ticket, and Ray.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); });
afterAll(() => q && q.close());
const FRONT = { coop: [-229.3, 227, Math.PI / 2], bait: [-214.9, 226, -Math.PI / 2], shed: [-217.8, 244.0, -Math.PI / 2], ranger: [-227.6, 244.5, Math.PI / 2], museum: [-229.5, 256.5, Math.PI / 2] };
const stand = async (id, day = 1, hour = 9) => { await run((S, G, a) => { if (S.R.panel) S.closePanel(); G.day = a.day; G.hour = a.hour; G.weather = 'clear'; G.weatherHrs = 99; G.p.x = a.x; G.p.z = a.z; G.p.y = S.heightAt(a.x, a.z); S.R.ground = G.p.y; G.p.yaw = a.yaw; G.p.pitch = -0.1; G.p.hp = G.p.food = G.p.water = G.p.en = 100; }, { x: FRONT[id][0], z: FRONT[id][1], yaw: FRONT[id][2], day, hour }); await wait(350); };
const text = s => page.$eval(s, e => e.textContent), box = () => text('#panelBox'), press = async k => { await page.keyboard.press(k); await wait(300); };
const click = async (a, id) => { await page.evaluate((a, id) => { const b = [...document.querySelectorAll('#panelBox [data-a="' + a + '"]')].find(e => id === undefined || e.dataset.id === String(id)); if (!b) throw new Error('no button ' + a + ' ' + id); if (b.disabled) throw new Error('button is off: ' + a + ' ' + id); b.click(); }, a, id); await wait(150); };
const talkOn = async () => { for (let i = 0; i < 12 && await run(S => S.R.panel === 'dialog'); i++) await press('KeyE'); };
/** nobody checks the esky while a test is about something else */
const noRay = () => run((S, G) => { G.ranger.last = 999; });

describe('the co-op', () => {
  it('E at the counter opens it; wrong-size fish are refused, the rest sell', async () => {
    await noRay(); await stand('coop'); await run((S, G) => { G.esky = [{ id: 'flathead', cm: 50, age: 0 }, { id: 'flathead', cm: 46, age: 0 }, { id: 'whiting', cm: 27, age: 0 }, { id: 'barra', cm: 50, age: 0 }, { id: 'whiting', cm: 26, age: 40 }]; });
    expect(await text('#prompt')).toMatch(/Sell your fish to Jo/); await press('KeyE'); expect(await run(S => S.R.panel)).toBe('shop'); expect(await box()).toMatch(/Dusky Flathead.*Too small.*Off/s); await q.shot('coop');
    const total = +(await box()).match(/Sell all 3 for \$(\d+)/)[1]; await click('sellall'); const s = await run((S, G) => ({ m: G.money, left: G.esky.map(e => e.id), glut: G.glut, st: [G.stats.sold, G.stats.earned] })); expect(s).toEqual({ m: 20 + total, left: ['barra', 'whiting'], glut: { flathead: 2, whiting: 1 }, st: [3, total] }); expect(total).toBeGreaterThan(40); expect(await box()).toMatch(new RegExp('You have \\$' + (20 + total)));
  });
  it('an order: hand over the fish, get paid more', async () => {
    await run((S, G) => { G.order = { id: 'whiting', n: 2, got: 0, by: 3, pay: 50, who: S.BUYERS[0].who, why: S.BUYERS[0].why }; G.esky = [{ id: 'whiting', cm: 25, age: 0 }, { id: 'whiting', cm: 28, age: 0 }, { id: 'whiting', cm: 30, age: 0 }]; S.renderPanel(); }); expect(await box()).toMatch(/Wanted.*2 × Sand Whiting/s); const m = await run((S, G) => G.money); await click('order'); expect(await run((S, G) => [G.money, G.order, G.esky.map(e => e.cm)])).toEqual([m + 50, null, [30]]);
  });
  it('ice, a pie and a bigger esky; the pie can be eaten', async () => {
    await run((S, G) => { G.money = 200; G.ice = 0; S.renderPanel(); }); await click('buy', 'ice'); await click('buy', 'pie'); await click('buy', 'bigesky'); expect(await run((S, G) => [G.money, G.ice, G.inv.pie, G.eskySize])).toEqual([69, 24, 1, 'big']); expect(await box()).toMatch(/Big Esky.*Yours/is);
    await press('Escape'); expect(await run((S, G) => { G.p.food = 20; S.eat('pie'); return [G.p.food > 55, G.inv.pie || 0]; })).toEqual([true, 0]);
  });
  it('is open on Sunday mornings but not after 10, or at night; Mick has Sunday off, and says when he opens', async () => {
    await stand('coop', 3); expect(await text('#prompt')).toMatch(/Sell your fish to Jo/); await press('KeyE'); expect(await run(S => S.R.panel)).toBe('shop'); await press('Escape'); await stand('coop', 3, 11); expect(await text('#prompt')).toMatch(/shut/i); await press('KeyE'); expect(await run(S => S.R.panel)).toBe(null); expect(await text('#hint')).toMatch(/Shut at 10 on Sundays.*tomorrow/); await stand('bait', 3); expect(await text('#prompt')).toMatch(/shut/i); await press('KeyE'); expect(await run(S => S.R.panel)).toBe(null); expect(await text('#hint')).toMatch(/tomorrow/); await stand('coop', 1, 20); await press('KeyE'); expect(await run(S => S.R.panel)).toBe(null); await q.shot('townnight');
  });
});
describe('the esky', () => {
  it('K opens it; a fish can be cleaned to cook; an old one makes bait', async () => {
    await run((S, G) => { G.esky = [{ id: 'flathead', cm: 60, age: 0 }, { id: 'whiting', cm: 27, age: 40 }]; G.box.lures.bait = 1; G.inv.rawfish = 0; }); await press('KeyK'); expect(await box()).toMatch(/of 36 kg.*Dusky Flathead/s); await q.shot('esky'); await click('clean', 0); await click('clean', 0); const s = await run((S, G) => [G.inv.rawfish, G.box.lures.bait, G.esky.length]); expect(s[0]).toBeGreaterThan(0); expect(s.slice(1)).toEqual([5, 0]); await press('KeyK');
  });
  it('ice melts as time goes by, and then the fish get old, asleep or awake', async () => { const r = await run((S, G) => { G.esky = [{ id: 'barra', cm: 60, age: 0 }]; G.ice = 5; S.advanceTime(10, true); return [G.ice, G.esky[0].age]; }); expect(r[0]).toBe(0); expect(r[1]).toBeCloseTo(6, 1); await run((S, G) => { G.esky = []; }); });
});
describe('bait and boats', () => {
  it('Mick sells lures and line, and helps out if you have nothing', async () => {
    await stand('bait'); await run((S, G) => { G.money = 50; }); await press('KeyE'); await click('buy', 'slug'); await click('buy', 'light'); await click('buy', 'bait'); expect(await run((S, G) => [G.money, G.box.lures.slug, G.box.lines.light, G.box.lures.bait])).toEqual([24, 1, 1, 17]); await q.shot('bait');
    expect(await page.$('[data-a="freebait"]')).toBe(null); await run((S, G) => { G.money = 1; G.box.lures = {}; S.renderPanel(); }); await click('freebait'); expect(await run((S, G) => [G.money, G.box.lures.bait])).toEqual([1, 6]);
    await press('Escape'); await press('KeyQ'); expect(await page.$$eval('.lure.none', e => e.length)).toBe(12); await page.click('[data-a="lure"][data-id="popper"]'); await wait(100); expect(await run((S, G) => G.tackle.lure)).not.toBe('popper'); await press('KeyQ');
  });
  it('$450 buys the kayak: it is at the jetty, and you can paddle it', async () => {
    await stand('shed'); expect(await text('#prompt')).toMatch(/Talk to Nev/); await run((S, G) => { G.money = 449; }); await press('KeyE'); await expect(click('hull', 'kayak')).rejects.toThrow(/off/); await q.shot('shed'); await run((S, G) => { G.money = 460; S.renderPanel(); }); await click('hull', 'kayak'); expect(await run((S, G) => [G.money, G.own.kayak, G.boat.kind])).toEqual([10, 1, 'kayak']); await press('Escape');
    await run((S, G) => { const d = S.DECKS[0], b = G.boat; G.p.x = d.x1 - 0.5; G.p.z = b.z; G.p.y = d.y; G.p.yaw = -Math.PI / 2; G.p.pitch = -0.8; }); await wait(300); expect(await text('#prompt')).toMatch(/Get in the kayak/); await q.shot('kayak-jetty'); await press('KeyE'); await run((S, G) => { Object.assign(G.boat, { x: -40, z: 330, yaw: -Math.PI / 2 }); S.placeBoat(); G.p.yaw = -Math.PI / 2; G.p.pitch = -0.2; });
    await page.keyboard.down('KeyW'); await wait(3500); await q.shot('kayak'); await page.keyboard.up('KeyW'); const r = await run((S, G) => { const b = S.R.boat.b; S.R.keys.KeyW = true; for (let i = 0; i < 400; i++) S.R.aboard(1 / 30); S.R.keys.KeyW = false; return [b.u, G.boat.x]; }); expect(r[0]).toBeGreaterThan(3.2); expect(r[0]).toBeLessThan(4.3); expect(r[1]).toBeGreaterThan(-30); await run(S => S.leaveBoat());
  });
  it('a hull and a motor make a tinny; a bigger motor needs the ticket; the old one is part of the price', async () => {
    await stand('shed'); await run((S, G) => { G.money = 2000; }); await press('KeyE'); await click('hull', 'tinny'); expect(await run((S, G) => G.boat.kind)).toBe('kayak'); await click('motor', 4); expect(await run((S, G) => [G.money, G.boat.kind, G.boat.hp, G.boat.fuel])).toEqual([900, 'tinny', 4, 25]);
    expect(await box()).toMatch(/8 hp.*Needs the ticket/s); await run((S, G) => { G.ticket = 1; S.renderPanel(); }); await click('motor', 8); expect(await run((S, G) => [G.money, G.boat.hp])).toEqual([300, 8]); await click('launch', 'kayak'); expect(await run((S, G) => [G.boat.kind, G.own.hp])).toEqual(['kayak', 8]); await click('launch', 'tinny'); expect(await run((S, G) => [G.boat.kind, G.boat.hp, G.boat.fuel])).toEqual(['tinny', 8, 25]); await run((S, G) => { G.ticket = 0; }); await press('Escape');
  });
  it('fuel is by the litre, and only when the boat is at the jetty', async () => {
    await stand('coop'); await run((S, G) => { G.boat.fuel = 5; G.money = 100; }); await press('KeyE'); await click('fuelup'); expect(await run((S, G) => [G.money, G.boat.fuel])).toEqual([50, 25]); await run((S, G) => { G.boat.fuel = 5; G.boat.x += 200; S.renderPanel(); }); expect(await box()).toMatch(/Bring the boat round/); await expect(click('fuelup')).rejects.toThrow(/off/); await run((S, G) => { G.boat.x -= 200; }); await press('Escape');
  });
  it('the skipper\'s ticket: Jo asks five questions from Day 25', async () => {
    await stand('coop', 23); await press('KeyE'); await expect(click('ticket')).rejects.toThrow(/off/); await noRay(); await stand('coop', 25); await press('KeyE'); await click('ticket'); await wait(420); await q.shot('ticket');
    for (let i = 0; i < 5; i++) { await page.evaluate(() => { const S = window.__days2, el = document.getElementById('panelBox'), it = S.QUIZ.find(x => el.textContent.includes(x[0])); const b = [...el.querySelectorAll('.choice')].find(b => b.textContent.trim().startsWith(it[1])); b.click(); }); await wait(420); }   // (a second click within 0.3 s is ignored)
    expect(await run((S, G) => G.ticket)).toBe(1); expect(await box()).toMatch(/5 out of 5/); await talkOn();
  });
});
describe('Ray and Mags', () => {
  it('Ray looks in your esky: the wrong-size fish goes, and it costs you $50', async () => {
    await stand('ranger', 30, 10); await run((S, G) => { G.money = 200; G.ranger = { last: 0, fines: 0, trust: 0 }; G.esky = [{ id: 'barra', cm: 50, age: 0 }, { id: 'flathead', cm: 50, age: 0 }]; S.rangerCheck(); }); await wait(300); expect(await box()).toMatch(/look in your esky/); await q.shot('ray'); await press('KeyE'); expect(await box()).toMatch(/50 centimetres. It has to be 58/); await talkOn(); expect(await run((S, G) => [G.money, G.esky.map(e => e.id), G.ranger])).toEqual([150, ['flathead'], { last: 30, fines: 1, trust: -3 }]);
  });
  it('he comes by himself when it is time, and is pleased when everything is right', async () => { await run((S, G) => { let d = 31; while (!S.checkDue(d, 30)) d++; G.day = d; G.hour = 10; }); await page.waitForFunction(() => window.__days2.R.panel === 'dialog', { timeout: 6000 }); await talkOn(); expect(await run((S, G) => [G.money, G.esky.length, G.ranger.trust])).toEqual([150, 1, -2]); });
  it('and both like a chat', async () => { await run((S, G) => { G.esky = []; }); for (const id of ['ranger', 'museum']) { await stand(id, 4, 10); await press('KeyE'); expect(await box(), id).toMatch(id === 'ranger' ? /ray/i : /mags/i); await talkOn(); } });
  it('everything is still there after saving and coming back', async () => {
    const want = await run((S, G) => { S.saveGame(); return [G.money, G.own, G.box, G.ticket, G.eskySize, G.boat.kind, G.boat.hp]; }); await q.reload(); run = q.run; await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started); expect(await run((S, G) => [G.money, G.own, G.box, G.ticket, G.eskySize, G.boat.kind, G.boat.hp])).toEqual(want);
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
