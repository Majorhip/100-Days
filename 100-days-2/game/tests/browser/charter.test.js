// Taking visitors fishing, played the way a player does it: they wait on the jetty, you talk, drive, they fish, one shouts HELP, and they pay.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, talk, use;
/** a morning when they come, with this boat at the jetty */
const morning = (kind, hour = 7.5) => run((S, G, [kind, hour]) => {
  const R = S.R; R.noStory = false; G.story.is.kayaked = 1; let d = 40; while (!S.visitorsOn(d) || S.compDay && [16, 37, 58, 79].includes(d)) d++; G.day = d; G.hour = hour; G.weather = 'clear'; G.weatherHrs = 99; G.ticket = 1; delete G.charter; delete G.charterDay;
  G.own[kind] = 1; if (R.aboard) S.leaveBoat(); S.setBoat(kind, S.MOORING); if (kind !== 'kayak') { G.boat.hp = kind === 'tinny' ? 20 : kind === 'console' ? 60 : 115; G.boat.fuel = 25; S.putMotor(G.own, kind, G.boat.hp); S.putFuel(G.own, kind, 25); } S.placeBoat(); G.story.week = 0; G.p.x = S.MOORING.x - 2; G.p.z = S.MOORING.z + 5; G.p.yaw = Math.atan2(G.p.x - S.JETTY.x, G.p.z - S.MOORING.z - 2); G.p.pitch = -0.1; return d;
}, [kind, hour]);
/** out on the reef flat, stopped */
const out = (spot = 'mangrove') => run((S, G, spot) => { if (!S.R.aboard) S.getIn(); const b = S.R.boat.b; let best = null; for (let x = -700; x < 500 && !best; x += 8) for (let z = -500; z < 300; z += 8) if (S.spotAt(x, z) === spot && S.seaDepth(x, z) > 1.5 && Math.hypot(x - S.MOORING.x, z - S.MOORING.z) > 80) { best = [x, z]; break; } b.x = G.boat.x = best[0]; b.z = G.boat.z = best[1]; b.u = 0; G.p.x = b.x; G.p.z = b.z; return best; }, spot);
const home = () => run((S, G) => { const b = S.R.boat.b; b.x = G.boat.x = S.MOORING.x; b.z = G.boat.z = S.MOORING.z; b.u = 0; });
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, talk, use } = teller(q)); await q.begin(); });
afterAll(() => q && q.close());

describe('visitors on the jetty', () => {
  it('a kayak has no room, and without the ticket nobody may come', async () => {
    await morning('kayak'); await wait(1500); expect(await run(S => S.visitorsWaiting())).toBe(true); await use('visitors'); expect(await talk()).toContain('only has room for you'); await morning('tinny'); await run((S, G) => { G.ticket = 0; }); await use('visitors'); expect(await talk()).toContain('skipper\'s ticket'); expect(await run((S, G) => !!G.charter)).toBe(false);
  }, 240000);
  it('one for the tinny: they stand there, say hello and get in', async () => {
    await morning('tinny'); await wait(1200); await q.shot('trip-jetty'); expect(await run(S => Object.values(S.CHARTER_NOW.folk).filter(f => f.g.visible).length)).toBe(1); await use('visitors'); await talk(0); const c = await run((S, G) => G.charter); expect(c.who.length).toBe(1); expect(c.fish).toEqual([0]);
  }, 240000);
});
describe('on the water', () => {
  it('they catch fish by themselves, in a good place with a good lure', async () => {
    await run((S, G) => { G.tackle.lure = 'plastic'; G.box.lures.plastic = 5; }); await run((S, G) => { S.getIn(); G.p.yaw = S.R.boat.b.yaw; G.p.pitch = -0.1; }); await wait(1800); await q.shot('trip-sit'); await out(); await run((S, G) => { G.p.yaw = S.R.boat.b.yaw; G.p.pitch = -0.1; }); await wait(2500); await q.shot('trip-tinny');
    const n = await run((S, G) => { const c = G.charter; c.wish = [null]; const was = Math.random; Math.random = () => 0.5; for (let i = 0; i < 120 && c.fish[0] < 2; i++) { G.hour = 9; S.charterFish(1); } Math.random = was; return c.fish[0]; }); expect(n).toBe(2);
  }, 240000);
  it('HELP! You land it with their rod: it counts for them, and it isn\'t yours', async () => {
    await run((S, G) => { const c = G.charter; c.wish = ['barra']; S.CHARTER_NOW.help = { i: 0, id: 'barra', cm: 70, lure: 'plastic', t: 0.2 }; }); await until(S => S.R.fish && S.R.fish.guest); const lures = await run((S, G) => [G.box.lures.plastic, G.esky.length]);
    await run(S => { S.R.fish.click = true; S.R.mouseDown = true; }); await until(S => S.R.fish && S.R.fish.phase === 'fight'); await run(S => { S.R.fish.fight.left = 0; S.R.fish.fight.end = 'land'; }); await until(S => S.R.fish && S.R.fish.phase === 'show', 0, 20000); await run(S => { S.R.mouseDown = false; }); await q.shot('trip-help'); expect(await page.$eval('#fishcard', e => e.textContent)).toMatch(/your visitor's fish/); await page.keyboard.press('KeyE'); await until(S => !S.R.fish); await wait(300);
    const r = await run((S, G) => [G.charter.fish[0], G.charter.got[0], G.esky.length, G.box.lures.plastic]); expect(r).toEqual([3, 1, lures[1], lures[0]]);
  }, 240000);
  it('home again: three fish, the barra, and the fuel', async () => {
    const m = await run((S, G) => { G.charter.t = 1e4; G.charter.fuel = 10; return G.money; }); await home(); const t = await (async () => { await until(S => !!S.R.panel); return talk(); })(); expect(t).toMatch(/You earned \$/); await q.shot('trip-paid'); const e = await run((S, G) => [G.money, !!G.charter, S.WORTH.barra, S.visitorsWaiting()]); expect(e[0] - m).toBe(120 + e[2] + 25); expect(e[1]).toBe(false); expect(e[3]).toBe(false);
  }, 240000);
  it('no fish: no pay, no fuel, and they are still nice about it', async () => {
    await morning('tinny'); await use('visitors'); await talk(0); await out(); await wait(400); const m = await run((S, G) => { G.charter.t = 1e4; G.charter.fuel = 9; G.charter.fish = [0]; return G.money; }); await home(); await until(S => !!S.R.panel); expect(await talk()).toMatch(/No fish.*No fish, no pay/); expect(await run((S, G) => G.money)).toBe(m);
  }, 240000);
});
describe('bigger boats', () => {
  it('three in the centre console and five in the reef boat, each in a place of their own', async () => {
    for (const [kind, n] of [['console', 3], ['reefer', 5]]) {
      await morning(kind); await wait(700); await q.shot('trip-wait-' + kind); expect(await run(S => Object.values(S.CHARTER_NOW.folk).filter(f => f.g.visible).length)).toBe(1); await use('visitors'); await talk(0); expect(await run((S, G) => G.charter.who.length)).toBe(n); await out('reef'); await wait(3500); await run((S, G) => { G.p.yaw = S.R.boat.b.yaw; G.p.pitch = -0.15; }); await wait(500); await q.shot('trip-' + kind);
      const at = await run(S => Object.values(S.CHARTER_NOW.folk).filter(f => f.g.visible).map(f => [f.g.position.x, f.g.position.z])); expect(at.length).toBe(n); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) expect(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])).toBeGreaterThan(0.5);
      await run((S, G) => { G.hour = 20; }); await until((S, G) => !G.charter);   // too late: Jo takes them home
    }
  }, 240000);
  it('a save in the middle of a trip goes on where it was', async () => {
    await morning('tinny'); await use('visitors'); await talk(0); await out(); await wait(500); await run((S, G) => { G.charter.fish = [2]; S.saveGame(); }); await q.reload(); await run(S => { S.R.noStory = false; }); await page.click('#tContinue'); await until(S => S.R.started); await wait(1500); expect(await run((S, G) => G.charter && G.charter.fish)).toEqual([2]);
  }, 240000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
