// The river and the mangroves (step 9): crocs and their warnings, crab pots, the cast net and live bait.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run(S => { S.R.noCrocs = true; }); });
afterAll(() => q && q.close());
/** stand here, looking at (lx, lz) */
const at = (x, z, lx, lz, o = {}) => run((S, G, [x, z, lx, lz, o]) => { const p = G.p, R = S.R; if (R.panel) S.closePanel(); S.stopFishing(); R.net = null; R.keys = {}; R.swim = false; if (o.day) G.day = o.day; if (o.hour !== undefined) G.hour = o.hour; G.weather = 'clear'; G.weatherHrs = 99; p.x = x; p.z = z; p.y = R.ground = S.groundAt(x, z); p.vy = 0; p.yaw = Math.atan2(-(lx - x), -(lz - z)); p.pitch = o.pitch === undefined ? -0.12 : o.pitch; p.hp = p.food = p.water = p.rest = p.stam = 100; }, [x, z, lx, lz, o]);
/** a croc on its bank, and dry ground beside the water near it: { day, hour, x, z } */
const bank = id => run((S, G, id) => {
  const c = S.CROCS.find(c => c.id === id); for (let day = 1; day < 25; day++) for (let hour = 8; hour < 17; hour += 0.5) { if (S.crocAt(c, day, hour, S.tideAt(day, hour), 1) !== 'bank') continue; G.day = day; G.hour = hour; for (let r = 5; r < 22; r += 0.5) for (let a = -1.6; a < 1.7; a += 0.1) { const x = c.x + Math.cos(c.to + a) * r, z = c.z + Math.sin(c.to + a) * r; if (S.edgeAt(x, z) === 1 && S.depthAt(x, z) < -0.08 && S.collide(x, z, 0.4)[0] === x) return { day, hour, x, z, cx: c.x, cz: c.z }; } }
}, id);
const croc = () => run((S, G) => { const C = S.CROC_NOW; return { said: C.w.said, m: C.w.m, mode: C.mode, edge: C.edge, d: Math.hypot(C.x - G.p.x, C.z - G.p.z), sign: (document.querySelector('#crocwarn.on b') || {}).textContent || '', cine: S.R.cinematic }; });

describe('crocs', () => {
  it('each lies on its own bank in the sun, on the ground, with a sign behind it on dry land', async () => {
    const r = await run(S => S.CROCS.map(c => { const s = S.POIS.find(p => p.id === 'crocsign' + c.id); return [c.id, S.heightAt(c.x, c.z) > 0.2, S.heightAt(s.x, s.z) > 0.6, S.spotAt(c.x + Math.cos(c.to) * 12, c.z + Math.sin(c.to) * 12)]; }));
    for (const [id, up, dry, spot] of r) { expect([up, dry], id).toEqual([true, true]); expect(['river', 'mangrove'], id).toContain(spot); }
    const b = await bank('beryl'); await at(b.cx - 2, b.cz + 15, b.cx, b.cz, b); await wait(900); expect((await croc()).mode).toBe('bank'); await q.shot('croc'); expect(await run((S, G) => !!G.wild.crocs.beryl)).toBe(true);
  });
  it('it slides into the water when you come near', async () => { await run((S, G) => { const c = S.CROCS[0]; G.p.x = c.x - 1; G.p.z = c.z + 11; G.p.y = S.R.ground = S.groundAt(G.p.x, G.p.z); }); await wait(700); expect((await croc()).mode).toBe('slide'); for (let i = 0; i < 40 && (await croc()).mode === 'slide'; i++) await wait(400); expect((await croc()).mode).toBe('water'); });
  it('three warnings, bigger each time; step back and it is over', async () => {
    const b = await bank('trevor'); await at(b.x, b.z, b.cx, b.cz, b); await run(S => { S.R.noCrocs = false; S.CROC_NOW.calm = 0; S.CROC_NOW.w = { m: 0.28, said: 0, t: 0 }; }); const signs = [];
    for (let n = 1; n <= 3; n++) { await page.waitForFunction(n => window.__days2.CROC_NOW.w.said >= n, { timeout: 15000 }, n); const c = await croc(); signs.push(c.sign); expect(c.said).toBe(n); if (n < 3) await run((S, G, m) => { S.CROC_NOW.w.m = m; }, [0, 0.53, 0.78][n]); }
    expect(signs).toEqual(['A croc is watching', 'Step back!', 'GET BACK NOW!']); await wait(900); await q.shot('croc-warning'); expect(await run(S => S.R.crocNear())).toBe(true);
    const safe = await run((S, G) => { const p = G.p; for (let r = 5; r < 30; r++) for (let a = 0; a < 6.3; a += 0.3) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (S.edgeAt(x, z) > 5 && S.heightAt(x, z) > 0.3) { p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); return true; } } }); expect(safe).toBe(true); await wait(800); expect((await croc()).sign).toBe('Safe here'); await run(S => { S.CROC_NOW.w.m = 0.02; }); await wait(700); expect((await croc()).said).toBe(0);
  });
  it('on Normal, staying takes you back to the last save, exactly', async () => {
    const b = await bank('trevor'); await at(-221, 241, -221, 200, { hour: 9 }); const was = await run((S, G) => { G.diff = undefined; G.money = 77; G.inv.wood = 5; S.saveGame(); G.money = 5; G.inv.wood = 40; const n = S.NODES.find(n => n.t === 'ash'); S.depleteNode(n, true); return { day: G.day, node: n.idx }; });
    await at(b.x, b.z, b.cx, b.cz, b); await run(S => { S.R.noCrocs = false; S.CROC_NOW.calm = 0; S.CROC_NOW.w = { m: 1, said: 3, t: 5.7 }; }); await page.waitForFunction(() => window.__days2.R.cinematic, { timeout: 8000 }); await wait(200); await q.shot('croc-strike');
    await page.waitForFunction(() => window.__days2.R.panel === 'msg', { timeout: 8000 }); expect(await page.$eval('#panelBox', e => e.textContent)).toMatch(/last save/); await wait(400); await run(S => S.closePanel()); await wait(1300);
    expect(await run((S, G, w) => [G.money, G.inv.wood, G.day === w.day, Math.round(G.p.x), S.NODES[w.node].gone, S.R.cinematic, S.R.panel, G.stats.crocs, document.getElementById('fade').style.opacity], was)).toEqual([77, 5, true, -221, false, false, null, 1, '0']); await wait(600);
  });
  it('on Easy it misses, and you wake up in the morning', async () => {
    const b = await bank('beryl'); await at(b.x, b.z, b.cx, b.cz, b); await run((S, G) => { G.diff = 'easy'; S.R.noCrocs = false; S.CROC_NOW.calm = 0; S.CROC_NOW.w = { m: 1, said: 3, t: 5.7 }; }); await page.waitForFunction(() => window.__days2.R.panel === 'msg', { timeout: 9000 }); expect(await page.$eval('#panelBox', e => e.textContent)).toMatch(/missed/); await wait(400); await run((S, G) => { S.closePanel(); delete G.diff; S.R.noCrocs = true; }); await wait(1000); expect(await run((S, G) => [G.hour < 7.6, S.R.cinematic])).toEqual([true, false]);
  });
});

describe('crab pots', () => {
  it('goes in from the bank with a frame in it, shows a float, and comes up with crabs', async () => {
    const b = await bank('beryl'); await at(b.x, b.z, b.x + 1, b.z, { ...b, hour: 17, pitch: -0.25 });
    const put = await run((S, G) => { G.inv.pot = 2; G.inv.frame = 1; G.esky = []; G.pots = []; const p = G.p; for (let a = 0; a < 6.3; a += 0.2) { p.yaw = a; S.R.usePot(); if (G.pots.length) break; } return [G.pots.length, G.inv.pot, G.inv.frame || 0]; }); expect(put).toEqual([1, 1, 0]);
    await wait(600); await q.shot('crab-pot'); expect(await run((S, G) => { const t = S.findTarget(); return t && t.ref.id; })).toBe('pot0');
    const got = await run((S, G) => { let n = 0, kept = 0; const real = Math.random; for (let i = 0; i < 60; i++) { if (i) G.pots.push({ x: G.pots0.x, z: G.pots0.z, day: 1, hour: 0 }); else { G.pots0 = { ...G.pots[0] }; G.pots[0].day = 1; G.pots[0].hour = 0; } G.day = 45; G.esky = []; S.liftPot(0); n += document.querySelectorAll('.crab').length; kept += G.esky.length; for (const q of G.esky) if (q.id !== 'mudcrab' || q.cm < 15) return 'wrong crab'; if (i < 59 || !document.querySelectorAll('.crab.ok').length) { S.R.panelOnClose = null; S.closePanel(); } } delete G.pots0; Math.random = real; return [n, kept, G.pots.length, G.inv.pot]; });
    expect(got[0]).toBeGreaterThan(90); expect(got[1]).toBeGreaterThan(20); expect(got[1]).toBeLessThan(got[0] * 0.6); expect(got[2]).toBe(0);
    await run((S, G) => { S.R.panelOnClose = null; S.closePanel(); G.pots = [{ x: G.p.x + 2, z: G.p.z, day: 44, hour: 1 }]; for (let i = 0; i < 40 && document.querySelectorAll('.crab').length < 3; i++) { S.R.panelOnClose = null; S.closePanel(); G.pots = [{ x: G.p.x + 2, z: G.p.z, day: 44, hour: 1 }]; G.esky = []; S.liftPot(0); } }); await wait(500); await q.shot('crabs'); await run(S => { S.R.panelOnClose = null; S.closePanel(); });
  });
  it('from the boat too, and never more than four', async () => {
    const r = await run((S, G) => { G.own.tinny = 1; G.pots = []; G.inv.pot = 6; G.inv.frame = 9; G.day = 20; G.hour = 9; let at = null; for (let x = -420; x < -300 && !at; x += 4) for (let z = -160; z < 60; z += 4) if (S.spotAt(x, z) === 'mangrove' && S.depthAt(x, z) > 1.4) { at = { x, z, yaw: 0 }; break; } S.setBoat('tinny', at); G.boat.in = true; S.placeBoat(); for (let i = 0; i < 6; i++) { S.R.usePot(); const b = S.R.boat.b; b.x += 7; G.boat.x = b.x; if (S.depthAt(b.x, b.z) < 0.6) { b.x = at.x; b.z += 9; G.boat.x = b.x; G.boat.z = b.z; } } return [G.pots.length, G.inv.pot]; });
    expect(r[0]).toBeGreaterThanOrEqual(3); expect(r[0]).toBeLessThanOrEqual(4); expect(r[1]).toBe(6 - r[0]);
    const id = await run((S, G) => { const q = G.pots[0], b = S.R.boat.b; b.x = G.boat.x = q.x - 1.9; b.z = G.boat.z = q.z; b.u = b.vx = b.vz = 0; return S.R.boatTarget().ref.id; }); expect(id).toBe('pot0'); await run((S, G) => { S.R.leaveBoat(); G.pots = []; G.esky = []; });
  });
});

describe('the cast net and live bait', () => {
  it('a click throws it, a click at the right moment opens it wide, and up come prawns and mullet', async () => {
    const b = await run((S, G) => { G.day = 20; G.hour = 17.5; for (let z = 300; z < 700; z += 3) for (let x = -200; x < 0; x += 1) if (S.depthAt(x, z) < -0.1 && S.depthAt(x + 5, z) > 0.4) return [x, z]; }); await at(b[0], b[1], b[0] + 9, b[1], { pitch: -0.1 }); await run((S, G) => { G.inv.castnet = 1; G.box.lures.mullet = 0; S.R.useNet(); }); await wait(400); await page.mouse.click(600, 330);
    await page.waitForFunction(() => window.__days2.R.net && window.__days2.R.net.phase === 'fly', { timeout: 3000 }); await page.waitForFunction(() => window.__days2.R.net.t > 0.72, { timeout: 3000, polling: 'raf' }); await q.shot('cast-net'); const perfect = await run(S => { Object.assign(S.R.net, { phase: 'fly', t: 0.9 }); /* (the picture takes a moment) */ S.R.netClick(); return S.R.net.open; }); expect(perfect).toBe(1); await wait(3200); expect(await run(S => S.R.net && S.R.net.phase)).toBe('ready');
    const many = await run((S, G) => { let prawns = 0; G.box.lures.bait = 0; for (let i = 0; i < 40; i++) { G.netted = null; const n = S.R.net; n.phase = 'ready'; n.t = 1; S.R.netClick(); n.t = 0.85; S.R.netClick(); for (let k = 0; k < 90; k++) S.updatePots(1 / 30); if (G.box.lures.mullet > 20) return 'too many'; } return [G.box.lures.bait, G.box.lures.mullet]; }); expect(many[0]).toBeGreaterThan(15); expect(many[1]).toBe(20); await run(S => { S.R.net = null; });
  });
  it('mullet last four hours in the bucket, and for days in a tank', async () => {
    const r = await run((S, G) => { G.box.lures.mullet = 14; G.live = 4; const s = { k: 'baittank', x: G.p.x - 3, z: G.p.z, y: S.heightAt(G.p.x - 3, G.p.z), ry: 0, d: {}, id: 9001 }; G.structures.push(s); S.spawnStructure(s); const pick = i => { S.R.useBaitTank(s); const b = document.querySelectorAll('#panelBox [data-a="choice"], #panelBox .opt, #panelBox button:not(.x)'); b[i].click(); if (S.R.panel) S.closePanel(); }; window.__pick = pick; return true; }); expect(r).toBe(true);
    await run((S, G) => { const s = G.structures.find(s => s.k === 'baittank'); S.R.useBaitTank(s); }); await wait(500); await q.shot('bait-tank-ask'); await page.evaluate(() => [...document.querySelectorAll('#panelBox *')].filter(e => /Put 10 mullet in/.test(e.textContent)).pop().click()); await wait(500);
    const s = await run((S, G) => { const s = G.structures.find(s => s.k === 'baittank'); S.timePassed(3.9); const a = G.box.lures.mullet; S.timePassed(0.2); return [s.d.n, a, G.box.lures.mullet, G.tackle.lure]; }); expect(s).toEqual([10, 4, 0, 'bait']); await at((await run((S, G) => G.p.x)), await run((S, G) => G.p.z), await run((S, G) => G.p.x - 3), await run((S, G) => G.p.z), { pitch: -0.45 }); await wait(500); await q.shot('bait-tank');
  });
  it('live mullet catches big things: you wait, and strike when the float goes under', async () => {
    const r = await run((S, G) => { G.box.lures.mullet = 5; G.live = 4; G.tackle = { lure: 'mullet', line: 'medium', rig: 'float' }; G.day = 80; G.hour = 18; const all = {}; for (const [id, w] of S.biting({ spot: 'river', lure: 'mullet', line: 'medium', tide: 0.3, part: 'up', hour: 18, season: S.fishSeason(80) })) all[id] = w; return Object.entries(all).sort((a, b) => b[1] - a[1]).map(q => q[0]).slice(0, 3); }); expect(r).toContain('barra'); expect(r).not.toContain('whiting');
  });
  it('nothing went wrong, and game 1 was never touched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
