// Step 8 in the real game: finds on the tide line, making tackle, a hut with fly screens, the smokehouse and the
// cleaning table. Your own jetty is in landing.test.js.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run; const click = (a, id) => run((S, G, [a, id]) => { const b = document.querySelector(`#panel [data-a="${a}"]` + (id === undefined || id === null ? '' : `[data-id="${id}"]`)); if (!b) return 'no button'; if (b.disabled) return 'off'; b.click(); return 'ok'; }, [a, id]);
const shut = () => run(S => { for (let i = 0; i < 9 && S.R.panel; i++) S.closePanel(); });
/** stand at x, z looking at X, Z */
const look = (x, z, X, Z, pitch = -0.25) => run((S, G, [x, z, X, Z, pitch]) => { G.p.x = x; G.p.z = z; G.p.y = S.R.ground = S.groundAt(x, z); G.p.vy = 0; G.p.yaw = Math.atan2(-(X - x), -(Z - z)); G.p.pitch = pitch; }, [x, z, X, Z, pitch]);
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { G.weather = 'clear'; G.weatherHrs = 99; G.hour = 10; }); });
afterAll(() => q && q.close());

describe('what the tide leaves', () => {
  it('every place is somewhere you can stand', async () => { expect(await run(S => S.WASHED.filter(w => w.lost).map(w => [w.i, w.kind]))).toEqual([]); expect(await run(S => S.WASHED.filter(w => S.heightAt(w.x, w.z) < 0.3 || Math.hypot(S.collide(w.x, w.z, 0.3)[0] - w.x, S.collide(w.x, w.z, 0.3)[1] - w.z) > 0.4).map(w => [w.i, w.kind, Math.round(w.x), Math.round(w.z)]))).toEqual([]); });
  for (const kind of ['net', 'shells', 'junk']) it('walk up to ' + kind + ', press E, and it is in your pack', async () => {
    const w = await run((S, G, kind) => { G.hour = 10; const w = S.WASHED.find(w => w.kind === kind && w.x > 0 === (kind !== 'x') && S.washedUp(G.day, w.i, undefined)) || S.WASHED.find(w => w.kind === kind && S.washedUp(G.day, w.i, undefined)); return { x: w.x, z: w.z, i: w.i }; }, kind);
    await look(w.x - 1.9, w.z, w.x, w.z, -0.75); await wait(1700); await q.shot('wash-' + kind);
    expect(await run((S, G, i) => S.WASHED[i].m && S.WASHED[i].m.visible, w.i)).toBe(true); expect(await run(S => S.R.target && S.R.target.ref && S.R.target.ref.label)).toBeTruthy();
    const got = await run((S, G, i) => { const before = { ...G.inv }; S.R.target.ref.act(); return { new: Object.keys(G.inv).filter(k => (G.inv[k] || 0) > (before[k] || 0)), gone: !S.WASHED[i].m.visible }; }, w.i); expect(got.new.length).toBeGreaterThan(0); expect(got.gone).toBe(true);
  });
});
describe('making tackle', () => {
  it('hooks, a lure, a rig and bait: into the tackle box', async () => {
    await run((S, G) => { Object.assign(G.inv, { wire: 4, wood: 4, shell: 4, feather: 2, spoon: 1, stone: 2, frame: 3, lime: 1, coconut: 2 }); G.box.lures.bait = 0; S.openPanel('craft'); }); await wait(400); await q.shot('craft-tackle');
    for (const id of ['hook', 'hook', 'minnow', 'bottom', 'strips', 'berley']) { expect(await click('craft', id), id).toBe('ok'); await wait(60); }
    expect(await run((S, G) => [G.box.lures.minnow, G.box.mine.minnow, G.box.rigs.bottom, G.tackle.rig, G.box.lures.bait, G.inv.berley, G.skill.lure, G.inv.hook, 'minnow' in G.inv])).toEqual([1, 1, 1, 'bottom', 3, 1, 1, 2, false]);
    expect(await click('craft', 'bottom')).not.toBe('ok'); await shut();
  });
  it('the tackle box shows the rigs and which lures are yours', async () => {
    await run(S => S.openPanel('tackle')); await wait(350); const t = await page.$eval('#panel', e => e.textContent); expect(t).toMatch(/Bottom rig/); expect(t).toMatch(/you made/); expect(t).not.toMatch(/undefined|NaN/); await q.shot('tackle-rigs');
    expect(await click('rig', 'float')).toBe('ok'); expect(await run((S, G) => G.tackle.rig)).toBe('float'); await click('rig', 'snag'); expect(await run((S, G) => G.tackle.rig)).toBe('float'); await shut();
  });
  it('a lure you lose is one you made', async () => { expect(await run((S, G) => { G.tackle.lure = 'minnow'; S.lostLure(); return [G.box.lures.minnow, G.box.mine.minnow]; })).toEqual([0, 0]); await run((S, G) => { G.tackle.lure = 'bait'; }); });
  it('berley only from a boat at sea', async () => { expect(await run((S, G) => { S.R.useBerley(); return [G.inv.berley, G.camp.berley]; })).toEqual([1, null]); });
});
describe('a hut with fly screens', () => {
  const at = {}; it('build it: floor, walls, screens, a door, a roof and a bed', async () => {
    Object.assign(at, await run((S, G) => {
      const C = 3; let c = null; for (let i = -20; i < 20 && !c; i++) for (let j = -20; j < 40 && !c; j++) { const X = Math.floor(S.START.x / C) + i, Z = Math.floor(S.START.z / C) + j, h = []; for (let a = -1; a <= 3; a++) for (let b = -1; b <= 2; b++) h.push(S.heightAt(X * C + a * C, Z * C + b * C)); if (Math.min(...h) > 1.9 && Math.max(...h) - Math.min(...h) < 0.7 && !S.NODES.some(n => n.x > X * C - 3 && n.x < X * C + 9 && n.z > Z * C - 5 && n.z < Z * C + 6)) c = [X, Z]; }
      const [X, Z] = c, y = Math.max(S.heightAt(X * C, Z * C), S.heightAt(X * C + 6, Z * C), S.heightAt(X * C, Z * C + 3), S.heightAt(X * C + 6, Z * C + 3)), add = (k, x, z, r = 0, ry = r ? Math.PI / 2 : 0) => { const s = { k, x: X * C + x, y: y + (k === 'bed' ? 0.2 : 0), z: Z * C + z, ry, r, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); return s; };
      for (const x of [1.5, 4.5]) { add('floor', x, 1.5); add('roof', x, 1.5); add('screen', x, 3); } add('sdoor', 1.5, 0); add('screen', 4.5, 0); add('wall', 0, 1.5, 1); add('wall', 6, 1.5, 1); const bed = add('bed', 4.6, 1.6); return { x: X * C, z: Z * C, bed: bed.id };
    })); await look(at.x + 0.5, at.z - 6, at.x + 2.8, at.z, 0.0); await wait(900); await q.shot('hut'); await look(at.x + 3, at.z + 8, at.x + 3, at.z, 0.02); await wait(500); await q.shot('hut-back');
  });
  it('the game knows it is a hut: no mosquitoes, a better sleep. With a gap, they get in', async () => {
    const r = await run((S, G, id) => { const bed = G.structures.find(s => s.id === id), a = S.R.nightAt(bed, 21), door = G.structures.find(s => s.k === 'sdoor'); S.removeStructure(door); const b = S.R.nightAt(bed, 21); const s = { ...door, k: 'door', d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); const c = S.R.nightAt(bed, 21); S.removeStructure(s); const again = { k: 'sdoor', x: door.x, y: door.y, z: door.z, ry: door.ry, r: door.r, d: {}, id: G.sid++ }; G.structures.push(again); S.spawnStructure(again); return [a, b, c, S.R.nightAt(bed, 21)]; }, at.bed);
    expect(r[0]).toMatchObject({ hut: true, gap: false, bites: 0 }); expect(r[1].hut).toBe(false); expect(r[1].bites).toBeGreaterThan(0.05); expect(r[2]).toMatchObject({ hut: true, gap: true }); expect(r[2].bites).toBeGreaterThan(0.05); expect(r[3]).toMatchObject({ hut: true, bites: 0 });
  });
  it('you can walk in through the screen door, and not through a screen', async () => { const r = await run((S, G, a) => [[...S.collide(a.x + 1.5, a.z, 0.3)], [...S.collide(a.x + 4.5, a.z, 0.3)]].map(([x, z], i) => Math.hypot(x - a.x - [1.5, 4.5][i], z - a.z)), at); expect(r[0]).toBeLessThan(0.05); expect(r[1]).toBeGreaterThan(0.2); });
  it('sleep in it, and the morning says so', async () => {
    await run((S, G, id) => { G.hour = 21; G.p.rest = 40; S.trySleep(G.structures.find(s => s.id === id)); }, at.bed); await wait(500); expect(await click('choose', 0)).toBe('ok');
    await page.waitForFunction(() => window.__days2.R.panel === 'morning' || window.__days2.G.day > 1 && !window.__days2.R.sleeping, { timeout: 20000 }); await wait(500); const t = await page.$eval('#panel', e => e.textContent); await q.shot('hut-morning'); expect(t).toMatch(/hut is a good place/); expect(t).not.toMatch(/Mosquitoes|mosquitoes/); await shut(); await wait(600);
  });
  it('drop where you stand, in the open, and the mosquitoes find you', async () => {
    await run((S, G) => { G.hour = 22.5; G.p.x = S.START.x; G.p.z = S.START.z + 60; G.p.y = S.R.ground = S.groundAt(G.p.x, G.p.z); S.R.fallAsleep(); });
    await page.waitForFunction(() => window.__days2.R.panel === 'morning', { timeout: 20000 }); await wait(500); expect(await page.$eval('#panel', e => e.textContent)).toMatch(/mosquitoes had dinner/); await shut(); await wait(600);
  });
});
describe('the fishing camp', () => {
  it('smoke a load: hang up, light, wait, and it is worth more and never goes off', async () => {
    await run((S, G) => { G.hour = 9; G.weather = 'clear'; G.weatherHrs = 99; const x = S.START.x - 6, z = S.START.z + 22; for (const [k, dx, ry] of [['smokehouse', 0, 0], ['table', 2.6, 0], ['tank', 5.2, 0], ['swag', -3, 0.4]]) { const s = { k, x: x + dx, y: S.groundAt(x + dx, z), z, ry: ry + Math.PI, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); } G.esky = [{ id: 'barra', cm: 64, age: 3 }, { id: 'flathead', cm: 50, age: 3 }]; G.inv.wood = 5; });
    const p = await run((S, G) => { const s = G.structures.find(s => s.k === 'table'); return [s.x, s.z]; }); await look(p[0] - 0.7, p[1] + 4.6, p[0] - 0.7, p[1], -0.1); await wait(800); await q.shot('camp-things');
    await run((S, G) => S.openPanel('smoke', G.structures.find(s => s.k === 'smokehouse'))); await wait(450); expect(await click('smokein', 0)).toBe('ok'); expect(await click('smokein', 0)).toBe('ok'); await wait(100); await q.shot('smokehouse'); expect(await click('smokelight')).toBe('ok'); await wait(100); expect(await page.$eval('#panel', e => e.textContent)).toMatch(/Ready in 6 hours/); await shut();
    expect(await run((S, G) => S.R.kept().length)).toBe(2); await wait(1500); await q.shot('smoking');
    const r = await run((S, G) => { const s = G.structures.find(s => s.k === 'smokehouse'), step = h => { for (let i = 0; i < h * 20; i++) { S.structuresStep(0.05); } }; step(5.8); const early = s.d.fish.some(q => q.smoked); step(0.4); return [early, s.d.fish.every(q => q.smoked), s.d.left, G.inv.wood]; }); expect(r).toEqual([false, true, 0, 3]);
    await run((S, G) => S.openPanel('smoke', G.structures.find(s => s.k === 'smokehouse'))); await wait(450); expect(await click('smokeout', 0)).toBe('ok'); expect(await click('smokeout', 0)).toBe('ok'); await shut(); expect(await run((S, G) => G.esky.map(q => q.smoked))).toEqual([1, 1]);
  });
  it('clean at the table: one more piece, and the frame. Smoked fish come out ready to eat', async () => {
    const r = await run((S, G) => { const s = G.structures.find(s => s.k === 'table'), raw = { id: 'flathead', cm: 50, age: 1 }, n = () => (G.inv.rawfish || 0); G.inv = { wood: 9 }; G.p.x = s.x + 60; G.esky.push({ ...raw }); S.clean(2); const away = [n(), G.inv.frame || 0]; G.p.x = s.x; G.p.z = s.z + 2; G.inv.rawfish = 0; G.esky.push({ ...raw }); S.clean(2); const at = [n(), G.inv.frame || 0]; S.clean(1); return { away, at, smoked: G.inv.smokedfish }; });
    expect(r.at[0]).toBe(r.away[0] + 1); expect([r.away[1], r.at[1]]).toEqual([0, 1]); expect(r.smoked).toBeGreaterThan(1);
  });
  it('the tank fills faster than a collector, and holds 30', async () => { const r = await run((S, G) => { const t = G.structures.find(s => s.k === 'tank'); t.d.water = 0; G.weather = 'rain'; S.structuresStep(1); const one = t.d.water; for (let i = 0; i < 40; i++) S.structuresStep(1); G.weather = 'clear'; return [one, t.d.water]; }); expect(r).toEqual([4, 30]); });
  it('the swag rolls up and comes with you', async () => { const r = await run((S, G) => { const s = G.structures.find(s => s.k === 'swag'), n = G.structures.length, bed = S.R.nightAt(s, 22).bites; S.R.target = { kind: 'struct', ref: s }; S.tryDismantle(); return [bed, G.structures.length - n, G.inv.swag]; }); expect(r).toEqual([0, -1, 1]); });
  it('meals: lime fish steadies your hands, and it wears off', async () => { const r = await run((S, G) => { G.inv.limefish = 1; G.p.food = 20; S.eat('limefish'); const a = { ...G.p.perk }; S.R.campTime(3); const b = { ...G.p.perk }; S.R.campTime(1.1); return [a, b, G.p.perk]; }); expect(r[0]).toEqual({ id: 'steady', left: 4 }); expect(r[1].left).toBeCloseTo(1); expect(r[2]).toBe(null); });
  it('the journal shows the three skills', async () => { await run((S, G) => { G.skill = { cast: 70, line: 12, lure: 1 }; S.openPanel('journal'); }); await wait(450); await page.click('#panel [data-a="jtab"][data-id="stats"]'); await wait(300); const t = await page.$eval('#panel .skills', e => e.textContent); expect(t).toMatch(/Casting/); expect(t).not.toMatch(/undefined|NaN/); await run(() => { document.querySelector('#panel .skills').scrollIntoView(); }); await wait(200); await q.shot('skills'); await shut(); });
});
it('game 1\'s saves are exactly as they were, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
