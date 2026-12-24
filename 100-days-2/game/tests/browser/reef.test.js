// The reef (step 10): the mask, holding your breath, the speargun and its rules, who you meet, and the stingers.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
const until = (fn, ms = 15000) => page.waitForFunction(`(() => { const S = window.__days2; return (${fn})(S, S.G); })()`, { timeout: ms, polling: 60 });
const hintText = () => page.evaluate(() => document.getElementById('hint') ? document.getElementById('hint').textContent : ''), key = k => page.keyboard.press(k);
/** over the coral at the northern island, in water this deep */
const reef = () => run((S, G) => { while (S.R.panel) S.closePanel(); S.R.dive = false; let best = null; for (let r = 80; r < 170; r += 4) for (let a = 0; a < 6.28; a += 0.12) { const x = 170 + Math.cos(a) * r, z = -330 + Math.sin(a) * r, d = S.seaDepth(x, z); if (d < 2.4 || d > 4) continue; let n = 0; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (S.coralIn(Math.round(x / 1.9) + i, Math.round(z / 1.9) + j)) n++; if (!best || n > best[2]) best = [x, z, n]; } const p = G.p; p.x = best[0]; p.z = best[1]; p.y = S.swimLevel(); p.vy = 0; p.pitch = -0.2; p.hp = p.maxHp = 100; p.food = p.water = p.rest = p.stam = 100; S.R.ground = S.groundAt(p.x, p.z); return best; });
/** a fish of this kind and length, in front of your eyes and holding still */
const put = (id, cm, d = 2.6) => run((S, G, [id, cm, d]) => { for (const f of [...S.REEF_NOW.fish]) S.dropFish(f); const c = S.R.camera.position; G.p.pitch = 0; G.p.yaw = 0; S.DIVE_NOW.vx = S.DIVE_NOW.vy = S.DIVE_NOW.vz = 0; S.R.camera.rotation.set(0, 0, 0); S.addFish(id, c.x, c.z - d); const f = S.REEF_NOW.fish[0]; f.cm = cm; f.y = c.y; f.up = c.y - S.heightAt(f.x, f.z); f.t = 99; f.want = 0; f.goal = f.home = { x: f.x, z: f.z }; f.flee = 0; }, [id, cm, d]);
/** look straight at it, and click */
const fire = async () => { await run((S, G) => { const f = S.REEF_NOW.fish[0], c = S.R.camera; if (!f) return; const x = f.x - c.position.x, y = f.y - c.position.y, z = f.z - c.position.z; G.p.yaw = Math.atan2(-x, -z); G.p.pitch = Math.atan2(y, Math.hypot(x, z)); }); await wait(50); await page.mouse.click(600, 337); };
const breath = () => run(S => { S.DIVE_NOW.left = 1; });
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true; G.day = 30; G.hour = 10; G.flags.exportNudge = 30; }); });
afterAll(() => q && q.close());

describe('diving', () => {
  it('without a mask you cannot, and with one C takes you under', async () => {
    const n = await reef(); expect(n[2]).toBeGreaterThan(30); await until(S => S.R.swim); await key('KeyC'); await wait(200); expect(await hintText()).toContain('mask'); expect(await run(S => !!S.R.dive)).toBe(false);
    await run((S, G) => { G.inv.mask = 1; }); await wait(1500); await q.shot('reef-top'); await key('KeyC'); await wait(900); expect(await run(S => [S.R.dive, S.R.panel])).toEqual([true, null]); await wait(700); await q.shot('reef-under');
    expect(await run(S => [S.R.sky.visible, S.R.water.visible, S.REEF_NOW.roof.visible])).toEqual([false, false, true]);
  });
  it('W swims where you look, and Space goes up', async () => {
    await breath(); const a = await run((S, G) => { G.p.pitch = 0; G.p.yaw = 1; return [G.p.x, G.p.z]; }); await page.keyboard.down('KeyW'); await wait(1300); await page.keyboard.up('KeyW'); const b = await run((S, G) => [G.p.x, G.p.z]); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(1.2);
    await page.keyboard.down('Space'); await until(S => !S.R.dive); await page.keyboard.up('Space'); await wait(700); expect(await run(S => [S.R.swim, S.R.sky.visible, S.R.water.visible, S.G.p.held])).toEqual([true, true, true, 'hands']); const eye = await run(S => S.R.camera.position.y - S.seaLevel()); expect(eye).toBeGreaterThan(0.1); expect(eye).toBeLessThan(0.9);
  });
  it('out of breath you come up by yourself, and it does not hurt', async () => { await reef(); await breath(); await until(S => S.R.swim); await key('KeyC'); await wait(1500); await run(S => { S.DIVE_NOW.left = 0.01; }); await until(S => !S.R.dive, 8000); expect(await run((S, G) => G.p.hp)).toBe(100); await key('KeyC'); await wait(150); expect(await hintText()).toContain('breath'); });
  it('a mask lets you rest while you float; practice gives you more breath', async () => { await run((S, G) => { G.p.stam = 40; }); await wait(1500); expect(await run((S, G) => G.p.stam)).toBeGreaterThan(41); expect(await run((S, G) => [S.breathFor(G.skill), S.breathFor({ breath: 15 })])).toEqual([22, 28]); });
});
describe('the speargun', () => {
  it('one good fish, one click, into the esky', async () => {
    await run((S, G) => { G.inv.speargun = 1; G.esky = []; }); await reef(); await breath(); await until(S => S.R.swim); await key('KeyC'); await wait(1900); expect(await run(S => S.G.p.held)).toBe('spear'); await put('coraltrout', 50); await wait(120); expect(await page.$eval('#fishname', e => e.innerText)).toMatch(/Coral Trout 50 cm\s+✅/); await q.shot('reef-aim');
    await fire(); await until((S, G) => G.esky.length === 1, 4000); expect(await run((S, G) => [G.esky[0].id, G.esky[0].cm, G.fish.coraltrout.n])).toEqual(['coraltrout', 50, 1]);
  });
  it('protected fish and small ones are left alone (Easy), or it is your own choice (Normal)', async () => {
    await breath(); await until(S => S.R.spear === 'ready'); await put('wrasse', 120, 3); await wait(100); expect(await page.$eval('#fishname', e => e.innerText)).toMatch(/Protected/); await fire(); await wait(200); expect(await run((S, G) => [S.R.spear, G.esky.length])).toEqual(['ready', 1]);
    await run((S, G) => { G.diff = 'easy'; }); await put('coraltrout', 30); await wait(80); await fire(); await wait(120); await fire(); await wait(200); expect(await run(S => S.R.spear)).toBe('ready');
    await breath(); await run((S, G) => { delete G.diff; }); await put('coraltrout', 30); await wait(80); await fire(); await wait(150); expect(await hintText()).toMatch(/against the rules/); await fire(); await until((S, G) => G.esky.length === 2, 4000); expect(await run((S, G) => G.stats.wrongSize)).toBe(1);
  });
  it('you meet who lives here, once each', async () => { await run(S => { S.R.toastBusy = () => false; }); /* (you only meet somebody when nothing else is waiting to be read) */ if (!await run(S => S.R.dive)) { await breath(); await until(S => S.R.swim); await key('KeyC'); await wait(1900); } await breath(); await put('wrasse', 120, 2.5); await until((S, G) => !!G.reef.met.wrasse); const n = await run((S, G) => { const a = Object.keys(G.reef.met).length; S.meet('wrasse'); return [a, Object.keys(G.reef.met).length]; }); expect(n[0]).toBe(n[1]); }, 240000);
  it('fish come by themselves, turtles too, and the reef draws fast enough', async () => {
    await breath(); await reef(); await run(S => { S.REEF_NOW.turtle && (S.REEF_NOW.turtle.t = 0); }); await until(S => S.R.swim); await until(S => S.REEF_NOW.fish.length > 5, 30000); await until(S => S.REEF_NOW.turtle && S.REEF_NOW.turtle.on, 20000); await key('KeyC'); await wait(600); await run((S, G) => { const t = S.REEF_NOW.turtle, p = G.p, c = S.R.camera.position; t.x = c.x + 1.5; t.z = c.z - 3.6; t.y = c.y - 0.3; t.yaw = 1.3; p.yaw = -0.35; p.pitch = -0.12; }); await wait(150); await q.shot('reef-turtle'); expect(await run(S => S.R.fps)).toBeGreaterThan(14);
    await breath(); await page.keyboard.down('Space'); await until(S => !S.R.dive); await page.keyboard.up('Space');
  });
});
describe('the stingers', () => {
  const beach = () => run((S, G) => { const z = 420, p = G.p; let x = S.shoreX(z); while (S.seaDepth(x, z) < 1) x += 0.5; p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); p.vy = 0; p.hp = 100; for (const s of [S.STING_NOW]) { s.hurt = 0; s.wait = null; if (s.j) s.j.on = false; } });
  it('Ray calls two days before, and every sign says so', async () => { await run((S, G) => { G.day = 58; G.hour = 10; G.p.x = -222; G.p.z = 250; G.p.y = S.R.ground = S.groundAt(-222, 250); }); await until((S, G) => G.flags.stingcall === 58); const s = await run(S => S.STING_NOW.signs.map(s => [s.id, +S.heightAt(s.x, s.z).toFixed(1)])); expect(s.length).toBe(5); for (const [, h] of s) { expect(h).toBeGreaterThan(1.5); } }, 240000);
  it('one drifts in, you are told, and if you stay it stings: vinegar at once', async () => {
    await run((S, G) => { G.day = 61; G.inv.vinegar = 1; }); await beach(); await until(S => !!S.STING_NOW.j); await run(S => { S.STING_NOW.wait = 0.1; }); await until(S => S.STING_NOW.j.on, 5000); await until(S => S.STING_NOW.j.told, 12000); expect(await hintText()).toMatch(/JELLYFISH/); await q.shot('reef-jelly');
    await run((S, G) => { const j = S.STING_NOW.j; j.x = G.p.x + 0.6; j.z = G.p.z; j.y = S.seaLevel() - 0.35; }); await until(S => S.R.panel === 'choice'); await wait(450); await q.shot('reef-stung'); await page.click('#panel [data-a="choose"][data-id="0"]'); await wait(200); expect(await run((S, G) => [S.STING_NOW.hurt, G.inv.vinegar || 0, G.p.hp > 85])).toEqual([0, 0, true]);
  });
  it('without vinegar it hurts for a while, but the red box by the sign stops it', async () => {
    await beach(); await run((S, G) => S.sting()); expect(await run(S => S.STING_NOW.hurt)).toBeGreaterThan(10); await wait(1500); expect(await run((S, G) => G.p.hp)).toBeLessThan(99);
    await run((S, G) => { const s = S.POIS.find(o => o.id === 'stinger_town'); G.p.x = s.x - 1.6; G.p.z = s.z; G.p.y = S.R.ground = S.groundAt(G.p.x, G.p.z); G.p.yaw = -Math.PI / 2; G.p.pitch = -0.25; }); await wait(300); await q.shot('reef-sign'); expect(await page.$eval('#prompt', e => e.textContent)).toContain('vinegar'); await key('KeyE'); await wait(150); expect(await run(S => S.STING_NOW.hurt)).toBe(0);
  });
  it('a stinger suit stops them', async () => { await run((S, G) => { G.inv.suit = 1; G.p.hp = 100; S.sting(); }); expect(await run((S, G) => [S.STING_NOW.hurt, G.p.hp, S.R.panel])).toEqual([0, 100, null]); });
  it('nothing went wrong', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
