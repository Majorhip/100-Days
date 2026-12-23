// The boat and the tide: get in, drive, run aground, be left dry, push it back, swim to it, fish from it.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { Object.assign(G.own, { tinny: 1, hp: 4, fuel: 25 }); S.setBoat('tinny'); }); });
afterAll(() => q && q.close());
const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await wait(ms); for (const k of keys) await page.keyboard.up(k); };
const at = () => run((S, G) => ({ x: G.boat.x, z: G.boat.z, yaw: G.boat.yaw, in: G.boat.in, u: S.R.boat.b.u, aboard: !!S.R.aboard, px: G.p.x, pz: G.p.z, cam: S.R.camera.position.y - S.seaLevel() }));
const until = f => page.waitForFunction(`(${f})(window.__days2, window.__days2.G)`, { timeout: 15000 });
/** put the boat (and you in it) somewhere */
const put = (x, z, yaw, hour) => run((S, G, a) => { if (S.R.aboard) S.leaveBoat(); if (a.hour !== undefined) G.hour = a.hour; Object.assign(G.boat, { x: a.x, z: a.z, yaw: a.yaw, in: true }); S.placeBoat(); G.p.yaw = a.yaw; G.p.pitch = -0.1; G.p.hp = G.p.food = G.p.water = 100; }, { x, z, yaw, hour });

describe('the tinny', () => {
  it('is offered from the jetty, and E gets you in', async () => {
    await run((S, G) => { const d = S.DECKS[0], b = G.boat; G.p.x = d.x1 - 0.5; G.p.z = b.z; G.p.y = d.y; G.p.yaw = -Math.PI / 2; G.p.pitch = -0.8; }); await wait(400);
    expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Get in the boat/); await page.keyboard.press('KeyE'); await wait(500);
    const b = await at(); expect(b.aboard && b.in).toBe(true); expect(b.cam).toBeGreaterThan(0.8); expect(b.cam).toBeLessThan(1.7); await run((S, G) => { G.p.pitch = -0.12; }); await wait(200); await q.shot('boat');
  });
  it('drives on W, turns on D, and takes you with it', async () => {
    await put(-20, 330, -Math.PI / 2, 9); await wait(200); await hold(['KeyW'], 5000); const b = await at(); expect(b.x).toBeGreaterThan(-17); expect(Math.abs(b.z - 330)).toBeLessThan(1); expect(Math.hypot(b.px - b.x, b.pz - b.z)).toBeLessThan(1.2);
    await hold(['KeyW', 'KeyD'], 2500); const c = await at(); expect(c.yaw).toBeLessThan(b.yaw - 0.3); await q.shot('driving');
  });
  it('each motor is faster than the last, and burns more', async () => {
    const top = []; for (const hp of [4, 8, 15, 20]) { await run((S, G, hp) => { G.boat.hp = hp; G.boat.fuel = 25; }, hp); await put(-40, 330, -Math.PI / 2, 9); top.push(await run((S, G) => { const b = S.R.boat.b; S.R.keys.KeyW = true; for (let i = 0; i < 1200; i++) S.R.aboard(1 / 30); S.R.keys.KeyW = false; const u = b.u; return [G.boat.hp, Math.round(u * 10) / 10, 25 - G.boat.fuel]; })); }
    expect(top.map(t => t[0])).toEqual([4, 8, 15, 20]); for (const [hp, u] of top) expect(Math.abs(u - { 4: 6, 8: 9, 15: 12, 20: 14 }[hp])).toBeLessThan(0.3); top.slice(1).forEach((t, i) => expect(t[2]).toBeGreaterThan(top[i][2]));
  });
  it('without fuel it only creeps; Jo tows you home for $40, and it is where you tied it up', async () => {
    await put(-40, 330, -Math.PI / 2, 9); const u = await run((S, G) => { G.boat.fuel = 0; G.money = 100; S.R.keys.KeyW = true; for (let i = 0; i < 900; i++) S.R.aboard(1 / 30); S.R.keys.KeyW = false; return S.R.boat.b.u; }); expect(u).toBeGreaterThan(0.6); expect(u).toBeLessThan(1.4);
    await wait(300); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Out of fuel/); await page.keyboard.press('KeyE'); await wait(400); await q.shot('nofuel'); await page.evaluate(() => [...document.querySelectorAll('#panelBox .choice')].find(b => /Call Jo/.test(b.textContent)).click()); await page.waitForFunction(() => window.__days2.R.panel === 'dialog', { timeout: 8000 });
    expect(await run((S, G) => [G.money, !!S.R.aboard, Math.hypot(G.boat.x - S.MOORING.x, G.boat.z - S.MOORING.z) < 3, S.depthAt(G.p.x, G.p.z) > 0 && !S.R.swim, G.hour > 11])).toEqual([60, false, true, true, true]); for (let i = 0; i < 8 && await run(S => S.R.panel); i++) { await page.keyboard.press('KeyE'); await wait(250); } await run((S, G) => { G.boat.fuel = 25; });
  });
  it('at speed it slides up the sand and stops, bow up; E gets you out, and you can push it back', async () => {
    await put(-60, 520, Math.PI / 2, 9); const s = await run((S, G) => {
      const b = S.R.boat.b, x0 = b.x; let back = 0, last = b.x, slid = 0; S.R.keys.KeyW = true; for (let i = 0; i < 900; i++) { S.R.aboard(1 / 30); if (b.sliding) slid++; back = Math.max(back, b.x - last); last = b.x; if (i > 60 && Math.hypot(b.vx, b.vz) < 0.05) break; } S.R.keys.KeyW = false;
      return { depth: S.seaDepth(b.x, b.z), slid, back, went: x0 - b.x, tilt: S.R.boatModel.rotation.x, off: S.R.boatModel.position.y - S.heightAt(b.x, b.z) }; });
    expect(s.depth).toBeLessThan(0.1); expect(s.depth).toBeGreaterThan(-1.6); expect(s.slid).toBeGreaterThan(15); expect(s.back).toBeLessThan(0.01); expect(s.tilt).toBeGreaterThan(0.03); expect(s.off).toBeLessThan(0.45);
    await wait(700); await q.shot('beached'); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Get out/); await page.keyboard.press('KeyE'); await wait(900); expect((await at()).aboard).toBe(false); expect(await run(S => S.highAndDry())).toBe(true);
    await run((S, G) => { const b = G.boat; G.p.yaw = Math.atan2(-(b.x - G.p.x), -(b.z - G.p.z)); G.p.pitch = -0.4; }); await until(S => S.R.target && S.R.target.ref && S.R.target.ref.id === 'boat'); await q.shot('beached-out'); await page.keyboard.press('KeyE'); await page.waitForFunction(() => !window.__days2.R.pushing && !window.__days2.highAndDry(), { timeout: 45000 });
  });
  it('a slow nudge just stops it at the edge', async () => {
    await put(-60, 520, Math.PI / 2, 9); const d = await run(S => { const b = S.R.boat.b; for (let i = 0; i < 6000; i++) { S.R.keys.KeyW = b.u < 1; S.R.aboard(1 / 30); } S.R.keys.KeyW = false; return S.seaDepth(b.x, b.z); }); expect(d).toBeGreaterThan(0.3); expect(d).toBeLessThan(1);
  });
  it('is left dry when the tide goes out; you can push it back to the water', async () => {
    const s = await run((S, G) => { G.day = 1; G.hour = S.nextTurn(1, G.hour).high ? G.hour : G.hour; let hi = 0, lo = 0, a = -9, b = 9; for (let h = 0; h < 24; h += 0.1) { const y = S.tideAt(1, h); if (y > a) { a = y; hi = h; } if (y < b) { b = y; lo = h; } } return { hi, lo, a, b }; });
    expect(s.a - s.b).toBeGreaterThan(1.8);
    await run((S, G, s) => { G.hour = s.hi; let x = S.shoreX(520) + 30; while (S.depthAt(x, 520) > 0.7) x -= 0.5; S.leaveBoat(); Object.assign(G.boat, { x, z: 520, yaw: Math.PI / 2, in: false }); S.placeBoat(); G.hour = s.lo; G.p.x = x + 0.4; G.p.z = 522; G.p.y = S.heightAt(G.p.x, G.p.z); G.p.yaw = 0.2; G.p.pitch = -0.5; }, s); await wait(500);
    expect(await run(S => S.highAndDry())).toBe(true); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Push the boat/); await q.shot('dry'); const x0 = (await at()).x;
    await page.keyboard.press('KeyE'); await page.waitForFunction(() => !window.__days2.R.pushing && !window.__days2.highAndDry(), { timeout: 45000 }); expect((await at()).x).toBeGreaterThan(x0 + 3); await wait(300);
    await page.keyboard.press('KeyE'); await wait(300); expect((await at()).aboard).toBe(true);
  });
  it('E gets you out: onto the jetty beside it, or into the water when there is nothing else', async () => {
    const moor = await run(S => S.MOORING); await put(moor.x, moor.z, moor.yaw, 9); await wait(200); await page.keyboard.press('KeyE'); await wait(500); expect(await run((S, G) => [!!S.R.aboard, Math.round((G.p.y - S.DECKS[0].y) * 10)])).toEqual([false, 0]);
    await put(60, 420, 0, 9); await wait(200); await page.keyboard.press('KeyE'); await wait(1200); expect(await run(S => [!!S.R.aboard, !!S.R.swim])).toEqual([false, true]);
    await page.keyboard.press('KeyE'); await wait(300);
  });
  it('you can fish from it, and it holds still while you do', async () => {
    await put(-60, 420, -Math.PI / 2, 9); await run((S, G) => { G.inv.rod = 1; S.selectSlot('rod'); G.p.pitch = -0.1; S.startFishing(S.R.boat.b.x + 9, 420); }); const a = await at(); await hold(['KeyW'], 1200); const b = await at();
    expect(await run(S => !!S.R.fish)).toBe(true); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.3); expect(await run(S => Math.abs(S.R.fish.y0 - S.seaLevel() - 0.05))).toBeLessThan(0.02); await q.shot('boatfish'); await run(S => { S.stopFishing(); S.selectSlot('hands'); });
  });
  it('a click only ever fishes: it never puts you out of the boat, or back in', async () => {
    const click = async (ms = 60) => { await page.mouse.move(600, 300); await page.mouse.down(); await wait(ms); await page.mouse.up(); await wait(250); }, state = () => run(S => ({ aboard: !!S.R.aboard, fish: S.R.fish && S.R.fish.phase }));
    await put(60, 420, 0, 9); await run((S, G) => { G.inv.rod = 1; G.box.lures = { bait: 9 }; G.tackle.lure = 'bait'; S.selectSlot('rod'); });
    for (const pitch of [-0.1, 0.35, -1.2]) { await run((S, G, a) => { S.stopFishing(); G.p.pitch = a; }, pitch); await wait(150); await click(450); const s = await state(); expect(s.aboard, 'looking ' + pitch).toBe(true); expect(s.fish, 'looking ' + pitch).toBeTruthy(); }   // the water, the sky, the floor of the boat
    await run((S, G) => { S.stopFishing(); G.box.lures = {}; G.p.pitch = -0.1; }); await wait(150); await click(); expect(await state()).toEqual({ aboard: true, fish: null });   // nothing to tie on
    await run((S, G) => { G.box.lures = { bait: 9 }; S.selectSlot('hands'); }); await wait(150); await click(); expect((await state()).aboard).toBe(true);
    await run((S, G) => { S.setBoat('kayak'); }); await put(60, 420, 0, 9); await wait(200); await click(); expect((await state()).aboard, 'kayak').toBe(true);
    await run((S, G) => { S.setBoat('tinny'); }); await put(60, 420, 0, 9); await wait(500); await page.keyboard.press('KeyE'); await wait(900); expect((await state()).aboard).toBe(false);
    await run((S, G) => { const b = G.boat, c = S.R.camera.position; G.p.yaw = Math.atan2(-(b.x - c.x), -(b.z - c.z)); G.p.pitch = -0.05; }); await until(S => S.R.target && S.R.target.ref && S.R.target.ref.id === 'boat'); await click(); expect((await state()).aboard, 'swimming').toBe(false); await page.keyboard.press('KeyE'); await wait(300); expect((await state()).aboard).toBe(true);
  });
  it('E twice on a fish keeps it, and leaves you in the boat', async () => {
    await put(60, 420, 0, 9); await run((S, G) => { G.esky = []; S.selectSlot('rod'); G.p.pitch = -0.1; S.startFishing(S.R.boat.b.x, 411); Object.assign(S.R.fish, { id: 'whiting', cm: 30, phase: 'bite', t: 5, click: true }); }); await until(S => S.R.fish && S.R.fish.phase === 'fight');
    await run(S => { Object.assign(S.R.fish.fight, { left: 0.001, tried: true, plan: [], mode: 'swim', modeT: 9, tension: 0.5 }); }); await page.mouse.move(600, 300); await page.mouse.down(); await until(S => S.R.fish && ['land', 'show'].includes(S.R.fish.phase)); await page.mouse.up(); await until(S => S.R.fish && S.R.fish.phase === 'show'); await wait(200);
    await page.keyboard.press('KeyE'); await wait(150); await page.keyboard.press('KeyE'); await wait(300); expect(await run((S, G) => [G.esky.length, !!S.R.aboard, G.p.held])).toEqual([1, true, 'rod']);
  });
  it('out on deep water, E puts the rod away first; only the next E is over the side', async () => {
    await put(60, 420, 0, 9); await run(S => S.selectSlot('rod')); await wait(1800); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Put the rod away/); await page.keyboard.press('KeyE'); await wait(150); await page.keyboard.press('KeyE'); await wait(700); expect(await run((S, G) => [!!S.R.aboard, G.p.held])).toEqual([true, 'hands']);
    expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Get out of the boat/); await page.keyboard.press('KeyE'); await wait(900); expect(await run(S => !!S.R.aboard)).toBe(false); await page.keyboard.press('KeyE'); await wait(300);
    const moor = await run(S => S.MOORING); await put(moor.x, moor.z, moor.yaw, 9); await run(S => S.selectSlot('rod')); await wait(600); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Get out of the boat/); await page.keyboard.press('KeyE'); await wait(400); expect(await run(S => !!S.R.aboard)).toBe(false); await run(S => S.selectSlot('hands'));   // beside the jetty: straight out
  });
  it('is where you left it after saving and coming back, and you are still in it', async () => {
    await put(150, 300, 0.7, 11); await run(S => S.saveGame()); const a = await at(); await q.reload(); run = q.run; await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started); await wait(500); const b = await at();
    expect(b.aboard).toBe(true); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.5);
  });
  it('blacking out leaves the boat where it is and you on land', async () => {
    await run((S, G) => { G.p.food = 0; S.blackout('hunger'); }); await wait(2600); expect(await run((S, G) => [!!S.R.aboard, G.boat.in, S.heightAt(G.p.x, G.p.z) > S.DRY])).toEqual([false, false, true]);
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
