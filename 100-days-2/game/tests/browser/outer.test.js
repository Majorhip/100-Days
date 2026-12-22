// Step 11: the centre console and the reef boat, motors on the barge, the swell, the outer reef, and towing lures.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { G.day = 52; G.hour = 9; G.weather = 'clear'; G.weatherHrs = 99; G.money = 40000; Object.assign(G.own, { tinny: 1, hp: 20, fuel: 25 }); G.ticket = 0; S.setBoat('tinny'); S.updateSeason(); }); });
afterAll(() => q && q.close());
const put = (x, z, yaw, hour) => run((S, G, a) => { if (S.R.aboard) S.leaveBoat(); if (a.hour !== undefined) G.hour = a.hour; Object.assign(G.boat, { x: a.x, z: a.z, yaw: a.yaw, in: true }); S.placeBoat(); G.p.yaw = a.yaw; G.p.pitch = -0.1; G.p.hp = G.p.food = G.p.water = G.p.rest = 100; }, { x, z, yaw, hour });
const drive = (secs, gas = true) => run((S, G, a) => { S.R.keys = { KeyW: a.gas }; for (let i = 0; i < a.secs * 30 && S.R.aboard; i++) S.R.aboard(1 / 30); S.R.keys = {}; const b = S.R.boat.b; return [b.x, b.z, b.u]; }, { secs, gas });
const shed = async () => { await run(S => { while (S.R.panel) S.closePanel(); S.R.openShop('shed'); }); await wait(420); }, words = () => page.$eval('#panelBox', e => e.textContent);
const click = async (a, id) => { await page.click(`#panelBox [data-a="${a}"][data-id="${id}"]`); await wait(420); };

describe('the shed', () => {
  it('the bigger boats need the ticket; then you can buy one, and move your old motor over', async () => {
    await shed(); expect(await page.$('#panelBox [data-a="hull"][data-id="console"]')).toBe(null); expect(await words()).toMatch(/Needs the ticket/);
    await run((S, G) => { G.ticket = 1; }); await shed(); await click('hull', 'console'); expect(await run((S, G) => [G.own.console, G.boat.kind])).toEqual([1, 'tinny']); expect(await words()).toMatch(/Use the 20 hp from the tinny/); await q.shot('shed2');
    await click('shift', 'tinny'); expect(await run((S, G) => [G.boat.kind, G.boat.hp, G.boat.fuel > 0, S.motorOn(G.own, 'tinny')])).toEqual(['console', 20, true, 0]);
  });
  it('a 40 hp comes on Thursday\'s barge, with money back for the 20', async () => {
    const had = await run((S, G) => G.money); await click('motor', 40); const o = await run((S, G) => [G.own.barge[0], G.money, G.boat.hp]); expect(o[0]).toEqual({ kind: 'console', hp: 40, day: 56 }); expect(had - o[1]).toBe(await run(S => S.MOTORS[40].cost - S.MOTORS[20].cost / 2)); expect(o[2]).toBe(20); expect(await words()).toMatch(/On its way/);
    await run((S, G) => { S.closePanel(); G.day = 55; S.newDay(); }); expect(await run((S, G) => G.boat.hp)).toBe(20); await run((S, G) => { G.day = 56; S.newDay(); }); expect(await run((S, G) => [G.boat.hp, G.own.barge === undefined])).toEqual([40, true]); await wait(300); expect(await page.$eval('#toasts', e => e.textContent)).toMatch(/40 hp/);
  });
  it('and it all survives saving', async () => { await run(S => S.saveGame()); const a = await run((S, G) => JSON.stringify([G.own, G.boat])); await q.reload(); await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started); await wait(600); expect(await run((S, G) => JSON.stringify([G.own, G.boat]))).toBe(a); });
});
describe('driving them', () => {
  it('you stand at the wheel; the ice boxes, the sounder and the shade come with it', async () => {
    await put(-20, 330, -Math.PI / 2, 9.5); await wait(700); const c = await run((S, G) => ({ up: S.R.camera.position.y - S.seaLevel(), esky: S.R.eskyNow(), fit: ['shade', 'light', 'sounder', 'rods', 'bigtank'].map(k => S.R.fitted(k)) })); expect(c.up).toBeGreaterThan(1.4); expect(c.up).toBeLessThan(2.2); expect(c.esky).toBe('console'); expect(c.fit).toEqual([true, true, true, true, false]); expect(await page.$eval('#helping', e => e.textContent)).toMatch(/ m/); await q.shot('console');
    const d = await drive(30); expect(d[2]).toBeGreaterThan(13.5); expect(d[2]).toBeLessThan(14.4);
  });
  it('the reef boat too, and she fits at the jetty', async () => {
    await run((S, G) => { S.leaveBoat(); G.own.reefer = 1; S.fitMotor('reefer', 115); S.setBoat('reefer'); const d = S.DECKS[0]; G.p.x = d.x1 - 0.5; G.p.z = G.boat.z + 2; G.p.y = d.y; G.p.yaw = -1.2; G.p.pitch = -0.25; }); await wait(700); await q.shot('reeferjetty');
    expect(await run((S, G) => [S.highAndDry(), S.collide(G.boat.x, G.boat.z, S.BOATS.reefer.beam * 0.5).map((v, i) => Math.abs(v - [G.boat.x, G.boat.z][i]) < 0.05)])).toEqual([false, [true, true]]); await run((S, G) => { G.p.pitch = -0.7; G.p.yaw = -Math.PI / 2; G.p.z = G.boat.z; }); await wait(300); await page.keyboard.press('KeyE'); await wait(600); expect(await run((S, G) => [!!S.R.aboard, S.R.eskyNow()])).toEqual([true, 'reefer']);
    await put(-20, 330, -Math.PI / 2, 9.5); await wait(700); await q.shot('reefer'); const d = await drive(35); expect(d[2]).toBeGreaterThan(15.4); expect(d[2]).toBeLessThan(16.5);
  });
});
describe('the swell', () => {
  it('turns a tinny back before the outer reef, and leaves the big ones alone', async () => {
    await run((S, G) => { S.leaveBoat(); S.fitMotor('tinny', 20); S.setBoat('tinny'); }); await put(560, 300, -Math.PI / 2, 10); const a = await drive(45); expect(a[0]).toBeGreaterThan(640); expect(a[0]).toBeLessThan(690); await wait(300); expect(await page.$eval('#toasts', e => e.textContent)).toMatch(/Big waves/);
    const b = await drive(60, false); expect(b[0]).toBeLessThan(a[0] - 1); await run((S, G) => { S.leaveBoat(); G.boat.hp = 20; S.setBoat('console'); }); await put(560, 300, -Math.PI / 2, 10); expect((await drive(40))[0]).toBeGreaterThan(1000);
  });
});
describe('the outer reef', () => {
  it('is there: its own water, its own fish, and an edge that is good water', async () => {
    const o = await run((S, G) => { let edge = null, reef = null; for (let z = -80; z < 700; z += 5) for (let x = 800; x < 1080; x += 4) { const s = S.spotAt(x, z), h = S.holdAt(x, z); if (s === 'outer' && h[0] > 1.3 && S.seaDepth(x, z) > 3 && x > 940) edge = [x, z]; if (S.reefAt(x, z) > 0.8 && S.seaDepth(x, z) > 1.2) reef = [x, z]; } return { edge, reef, kinds: S.biting({ spot: 'outer', hour: 9, tide: 0.3, lure: 'skirt', line: 'heavy' }).map(k => k[0]) }; });
    expect(o.edge).toBeTruthy(); expect(o.reef).toBeTruthy(); expect(o.kinds.sort()).toEqual(['mahi', 'marlin', 'sailfish', 'wahoo', 'yellowfin']); await put(o.reef[0], o.reef[1], 0.6, 10); await run((S, G) => { G.p.pitch = -0.35; }); await wait(900); await q.shot('outer'); await put(o.edge[0], o.edge[1], 0, 10); q.edge = o.edge;
  });
  it('from the back of the boat you can cast', async () => {
    await run((S, G) => { G.inv.rod = 1; S.selectSlot('rod'); G.tackle.lure = 'bait'; G.box.lures.bait = 9; G.p.yaw = Math.PI; }); await wait(1500); const at = await run((S, G) => { const b = S.R.boat.b; return (G.p.x - b.x) * Math.sin(b.yaw) + (G.p.z - b.z) * Math.cos(b.yaw); }); expect(at).toBeGreaterThan(1.4); await q.shot('stern'); await run(S => S.selectSlot('hands'));
  });
  it('Z without a lure says where to buy one; with one, two lines go out and the bar tells you your speed', async () => {
    await run((S, G) => { for (const k of S.TOWED) G.box.lures[k] = 0; }); await page.keyboard.press('KeyZ'); await wait(200); expect(await run(S => S.R.troll || null)).toBe(null); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/skirted lure/);
    await run((S, G) => { G.box.lures.skirt = 3; }); await page.keyboard.press('KeyZ'); await wait(300); expect(await run(S => S.R.troll.lines.length)).toBe(2);
    const pace = async (v, n) => { await run((S, G, v) => { window.__v = v; if (!window.__hold) { window.__hold = setInterval(() => { const b = S.R.boat && S.R.boat.b; if (b && window.__v !== null) { b.vx = -Math.sin(b.yaw) * window.__v; b.vz = -Math.cos(b.yaw) * window.__v; } }, 8); } }, v); await wait(n); return page.$eval('#troll .tt', e => e.textContent); };
    await run(S => { window.__luck = Math.random; Math.random = () => 0.9999; }); expect(await pace(1.6, 700)).toMatch(/TOO SLOW/); expect(await pace(9, 700)).toMatch(/TOO FAST/); expect(await pace(4, 700)).toMatch(/GOOD SPEED/); await wait(4500); await run((S, G) => { G.p.yaw = S.R.boat.b.yaw + Math.PI + 0.2; G.p.pitch = -0.12; }); await wait(300); await q.shot('trolling');
    const far = await run(S => S.R.troll.lines.map(l => Math.hypot(l.x - S.R.boat.b.x, l.z - S.R.boat.b.z))); expect(far[0]).toBeCloseTo(17, 0); expect(far[1]).toBeCloseTo(23, 0); await run(() => { Math.random = window.__luck; });
  });
  it('a strike: click, and it is an ordinary fight; the boat stops', async () => {
    await run((S, G) => { window.__v = null; const T = S.R.troll, l = T.lines[0]; S.bringIn(); G.tackle.line = 'game'; S.strike(l.x, l.z, 'skirt', 'marlin', 288, 8); }); await wait(400); expect(await run(S => [S.R.fish.phase, S.R.troll || null])).toEqual(['bite', null]); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/STRIKE/);
    await page.waitForFunction(() => { const o = window.__days2.wildlife('Marlin'); return !!o; }, { timeout: 15000 }); await page.mouse.move(600, 300); await page.mouse.down(); await wait(120); await page.mouse.up(); await wait(400); expect(await run(S => S.R.fish.phase)).toBe('fight'); await run(S => { const f = S.R.fish; f.fight.plan = ['leap']; f.fight.modeT = 0; }); await wait(650); await q.shot('marlinleap');
  });
  it('a marlin stays in the water, gets a tag, and can only be let go', async () => {
    await run(S => { const f = S.R.fish.fight; f.left = 0.001; f.tried = true; f.plan = []; f.mode = 'swim'; f.modeT = 9; f.end = null; f.tension = 0.5; }); await page.mouse.down(); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'show', { timeout: 9000 }); await page.mouse.up(); await wait(1500); await q.shot('marlin');
    expect(await page.$eval('#fishcard', e => e.textContent)).toMatch(/always goes home/); expect(await page.$('#fishcard [data-k="KeyE"]')).toBe(null); await page.keyboard.press('KeyE'); await wait(200); expect(await run((S, G) => [S.R.fish.phase, G.esky.length])).toEqual(['show', 0]);
    await page.keyboard.press('KeyR'); await wait(300); expect(await run((S, G) => [S.R.fish || null, G.fish.marlin.best, G.esky.length])).toEqual([null, 288, 0]); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/tag/);
  });
  it('the other new ones, held up for a look', async () => {
    await run(S => clearInterval(window.__hold)); for (const [id, cm] of [['redemperor', 62], ['mahi', 82], ['wahoo', 112], ['yellowfin', 78]]) { await run((S, G, a) => { S.selectSlot('rod'); G.p.yaw = Math.PI; G.p.pitch = -0.1; S.strike(S.R.boat.b.x, S.R.boat.b.z + 12, 'skirt', a[0], a[1], 5); S.R.fish.phase = 'bite'; S.R.fish.click = true; }, [id, cm]); await wait(300); await run(S => { if (S.R.fish.phase === 'bite') S.R.fish.click = true; }); await wait(300); await run(S => { const f = S.R.fish.fight; f.left = 0; f.tried = true; f.mode = 'swim'; f.modeT = 9; }); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'show', { timeout: 9000 }); await wait(700); await q.shot('new_' + id); await page.keyboard.press('KeyR'); await wait(300); }
    expect(await run((S, G) => ['redemperor', 'mahi', 'wahoo', 'yellowfin'].every(k => G.fish[k]))).toBe(true);
  });
  it('casting a towing lure is refused, with the reason', async () => { await run((S, G) => { S.selectSlot('rod'); G.tackle.lure = 'skirt'; G.box.lures.skirt = 2; S.R.target = null; S.tryCast(); }); await wait(200); expect(await run(S => S.R.fish || null)).toBe(null); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/towing/); await run((S, G) => { G.tackle.lure = 'bait'; S.selectSlot('hands'); }); });
});
describe('a night out there', () => {
  it('the reef boat has a bunk', async () => {
    await run((S, G) => { S.leaveBoat(); S.setBoat('reefer'); }); await put(q.edge[0], q.edge[1], 0, 20); await run((S, G) => { G.p.rest = 40; }); await wait(400); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/sleep/); await page.keyboard.press('KeyE'); await wait(450); await page.click('#panelBox [data-a="choose"][data-id="0"]'); await wait(500); if (await run(S => S.R.panel === 'choice')) await page.click('#panelBox [data-a="choose"][data-id="0"]');
    await page.waitForFunction(() => window.__days2.R.panel === 'morning', { timeout: 20000 }); expect(await run((S, G) => [!!S.R.aboard, G.boat.kind, G.hour > 5 && G.hour < 7.5, G.p.rest > 90])).toEqual([true, 'reefer', true, true]); await wait(400); await run(S => S.R.panelNext ? S.R.panelNext() : S.closePanel()); await wait(1200);
  });
  it('the electric motor gets you home with no fuel, quietly', async () => {
    const creep = await run((S, G) => { G.boat.fuel = 0; S.R.keys = { KeyW: true }; for (let i = 0; i < 900; i++) S.R.aboard(1 / 30); S.R.keys = {}; return S.R.boat.b.u; }); await run((S, G) => { G.money = 1000; S.buyFitting('electric'); }); const hum = await run((S, G) => { S.R.keys = { KeyW: true }; for (let i = 0; i < 900; i++) S.R.aboard(1 / 30); S.R.keys = {}; return [S.R.boat.b.u, S.R.goodness({ x: 0, z: 0 })]; }); expect(creep).toBeLessThan(1.4); expect(hum[0]).toBeGreaterThan(2); expect(hum[1]).toBeCloseTo(1.2, 5);
  });
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
