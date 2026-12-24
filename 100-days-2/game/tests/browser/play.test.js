// Starting, the beach itself, gathering and crafting.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); });
afterAll(() => q && q.close());

describe('starting', () => {
  it('the title screen is this game\'s, and does not offer game 1\'s save', async () => {
    const t = await page.$eval('#title', e => e.textContent);
    expect(t).toContain('100 DAYS OF FISHING'); expect(t).not.toContain('Continue'); expect(await page.title()).toBe('100 Days of Fishing');
    await q.shot('title');
  });
  it('a new game starts on dry land by the jetty, in the town, with an old rod, $20 and no boat', async () => {
    await page.click('#tNew'); await q.shot('intro'); await page.click('#iSkip'); await wait(1500);
    const s = await run((S, G) => ({ started: S.R.started, inv: G.inv, dry: G.p.y > S.DRY, day: G.day, v: G.v, boat: G.boat, money: G.money, shown: document.getElementById('money').textContent, folk: ['coop', 'bait', 'shed', 'ranger', 'museum'].filter(k => S.TOWNSFOLK.folk[k]).length, deck: S.DECKS.length })), room = await run(S => S.MUSEUM_NOW.decks.length); expect(room).toBeGreaterThan(1);
    expect(s).toMatchObject({ started: true, inv: { rod: 1 }, dry: true, day: 1, v: 'days2-2', boat: null, money: 20, shown: '$20', folk: 5, deck: 3 + room });   // (decks: the jetty, the hall's floor and the bowling green; and the museum's room with its ramp)
    await q.shot('start');
  });
  it('the natural look loaded, and the picture is not blank', async () => {
    expect(await run(S => S.NAT.ready)).toBe(true);
    const colours = await run(S => { S.renderFrame(0.016); const gl = S.R.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(4), seen = new Set(); for (let i = 1; i < 20; i++) for (let j = 1; j < 12; j++) { gl.readPixels(w * i / 20 | 0, h * j / 12 | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); seen.add((d[0] >> 4) + ',' + (d[1] >> 4) + ',' + (d[2] >> 4)); } return seen.size; });
    expect(colours).toBeGreaterThan(15);
  });
});

describe('the coast', () => {
  it('has everything the plan asks for: river, estuary, beach, islands, reef and deep water', async () => {
    const s = await run(S => {
      const h = S.heightAt, isl = S.ISLANDS.map(i => { let top = -99; for (let x = -i.r; x < i.r; x += 6) for (let z = -i.r; z < i.r; z += 6) top = Math.max(top, h(i.x + x, i.z + z)); return top; });
      let reef = 0, dry = 0; for (let z = -900; z < 900; z += 12) for (let x = 800; x < 1080; x += 12) { const y = h(x, z); if (y > -4) reef++; if (y > S.DRY) dry++; }
      const river = S.RIVERS.map(r => Math.max(...r.pts.slice(1, -1).map(p => h(p[0], p[1]) - Math.max(0, S.pondAt(p[0], p[1])))) /* the creek's pools stand above the sea */), kinds = Object.keys(S.NODE_MESH).sort(), near = {}; for (const n of S.NODES) if (Math.hypot(n.x - S.START.x, n.z - S.START.z) < 55) near[n.t] = (near[n.t] || 0) + 1;
      let flood = 0, flats = 0; for (let x = -540; x < -120; x += 8) for (let z = -320; z < 100; z += 8) if (S.mudAt(x, z) > 0.5) { flats++; const y = h(x, z); if (y > -1.4 && y < 1.4) flood++; }
      return { isl, reef, dry, river, kinds, near, flood: flood / flats, deep: h(620, -700), wet: S.NODES.filter(n => !['mangrove', 'greymangrove', 'log', 'boulder'].includes(n.t) && !(n.y > S.DRY - 0.5)).length, bad: S.HGT.some(v => !isFinite(v)), hill: S.HGT.reduce((a, b) => Math.max(a, b)) };
    });
    expect(s.bad).toBe(false); for (const top of s.isl) expect(top).toBeGreaterThan(1.7); expect(s.isl[0]).toBeGreaterThan(15); expect(s.reef).toBeGreaterThan(150); expect(s.dry).toBeGreaterThan(3);
    for (const y of s.river) expect(y).toBeLessThan(-0.7); expect(s.deep).toBeLessThan(-12); expect(s.hill).toBeGreaterThan(50); expect(s.hill).toBeLessThan(190); expect(s.wet).toBe(0); expect(s.flood).toBeGreaterThan(0.7);
    expect(s.kinds).toEqual(['ash', 'beautyleaf', 'boulder', 'bush', 'casuarina', 'fanpalm', 'fern', 'fig', 'flintp', 'greymangrove', 'herb', 'kingpalm', 'log', 'mangrove', 'palm', 'pandanus', 'paperbark', 'reed', 'sapling', 'sticks', 'stones', 'strangler', 'treefern']);
    for (const t of ['palm', 'sticks', 'stones', 'reed', 'flintp']) expect(s.near[t], t).toBeGreaterThan(1);
  });
  it('you can walk down the jetty, and stay on top of it', async () => {
    await run((S, G) => { const d = S.DECKS[0]; G.p.x = (d.x0 + d.x1) / 2; G.p.z = d.z1 - 0.5; G.p.y = d.y; G.p.yaw = 0; G.p.pitch = -0.05; }); await wait(300);
    const a = await run((S, G) => G.p.z); await page.keyboard.down('KeyW'); await wait(2500); await page.keyboard.up('KeyW'); await q.shot('jetty');
    const p = await run((S, G) => ({ z: G.p.z, y: G.p.y, deck: S.DECKS[0].y, bed: S.heightAt(G.p.x, G.p.z) })); expect(a - p.z).toBeGreaterThan(6); expect(p.y).toBeCloseTo(p.deck, 1); expect(p.bed).toBeLessThan(0.5);
  });
  it('you can swim, and the sea stops you going too far', async () => {
    await run((S, G) => { G.p.x = S.shoreX(500) + 45; G.p.z = 500; G.p.y = -1; }); await wait(1200);
    expect(await run(S => S.R.swim)).toBe(true); await q.shot('swim');
    await run((S, G) => { let x = S.shoreX(500); while (S.depthAt(x, 500) < 4) x++; G.p.x = x; G.p.yaw = -Math.PI / 2; }); await page.keyboard.down('KeyW'); await wait(6000); await page.keyboard.up('KeyW');
    expect(await run((S, G) => S.depthAt(G.p.x, G.p.z))).toBeLessThan(4.9);
    await run((S, G) => { G.p.x = S.START.x; G.p.z = S.START.z; G.p.y = S.heightAt(G.p.x, G.p.z); G.p.yaw = S.START.yaw; G.p.stam = 100; G.p.hp = 100; });
  });
});

describe('making things', () => {
  it('pick things up with E, and chop a tree', async () => {
    for (const t of ['sticks', 'stones', 'reed', 'palm', 'bush', 'flintp', 'herb']) {
      const did = await run((S, G, t) => { const n = S.NODES.find(n => n.t === t && !n.gone && n.y > 1); G.p.x = n.x + 1.6; G.p.z = n.z; G.p.y = S.heightAt(G.p.x, G.p.z); S.pickNode(n); return n.gone; }, t); expect(did, t).toBe(true);
    }
    expect(await run((S, G) => G.inv)).toMatchObject({ stick: 2, stone: 2, fibre: 2, coconut: 1, berries: 3, flint: 1, herb: 1 });
    await run((S, G) => { G.inv.axe = 1; const n = S.NODES.find(n => n.t === 'ash'); G.p.x = n.x + 2; G.p.z = n.z; G.p.y = S.heightAt(G.p.x, G.p.z); while (!n.gone) S.hitNode(n, S.ITEMS.axe.tool); }); await wait(500);
    expect(await run((S, G) => [G.inv.wood, G.stats.wood])).toEqual([5, 1]);
  });
  it('make every recipe, and hold every tool', async () => {
    const made = await run((S, G) => { delete G.inv.axe; const out = {}; for (const r of S.RECIPES.filter(r => r.station !== 'fire')) { for (const k in r.cost) G.inv[k] = (G.inv[k] || 0) + r.cost[k]; const has = () => r.rig ? G.box.rigs[r.id] || 0 : r.lure || r.bait ? G.box.lures[r.bait ? 'bait' : r.id] || 0 : G.inv[r.id] || 0, n = has(); S.craft(r.id); out[r.id] = has() > n; }   /* tackle goes in the tackle box */ return out; });
    expect(Object.values(made).every(Boolean), JSON.stringify(made)).toBe(true);
    for (const s of await run(S => S.HOTBAR)) { await run((S, G, s) => S.selectSlot(s), s); await wait(150); expect(await run((S, G) => G.p.held)).toBe(s); }
    await run(S => S.selectSlot('hands'));
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
