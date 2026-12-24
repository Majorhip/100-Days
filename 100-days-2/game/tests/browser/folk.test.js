// The townspeople in the running game (../ALIVE-PLAN.md, step 3): they walk, never through a wall; the shops always answer; stories come first.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, run, page;
beforeAll(async () => { q = await player(); ({ run, page } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true;
  window.__at = (day, hour, x, z, w = 'clear') => { const p = G.p; G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); p.held = 'hands'; };
  /* the people's time goes on, and the clock with it (a panel would hold them still) */
  window.__folk = (secs, each, dt = 1 / 20) => { const was = S.R.panel; S.R.panel = null; let t = 0; for (; t < secs; t += dt) { G.hour += dt / 50; S.R.t += dt; S.updateTown(dt); if (each && each(t) === false) break; } S.R.panel = was; return t; };
  S.R.kaiToo = true; window.__new = () => { for (const k in S.FOLK_NOW) S.FOLK_NOW[k].off = true; }; S.R.panel = 'x'; }); });
afterAll(() => q && q.close());

describe('the paths', () => {
  it('every path outside is clear of walls, posts, crates and water', async () => {
    const r = await run(S => { const out = []; for (const l of S.PATHS) { const [a, b] = l.split(' ').map(S.stopAt); if (a.in || b.in) continue; const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.2); for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, c = S.collide(x, z, 0.28), dry = S.heightAt(x, z) > 0.3 || S.DECKS.some(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1); if (Math.hypot(c[0] - x, c[1] - z) > 0.02 || !dry) { out.push(l + ' ' + x.toFixed(1) + ' ' + z.toFixed(1)); break; } } } return out; }); expect(r).toEqual([]);
  });
  const week = (from, w) => run((S, G, a) => {
    const F = S.FOLK_NOW, out = [], been = {}, was = {}; let top = 0; for (let day = a.from; day < a.from + 7; day++) {
      const wet = a.w === 'wet' && day % 3 === 0; __at(day, 5.3, -222, 326, wet ? 'rain' : 'clear'); __folk(15.2 * 50, t => {
        if (a.w === 'wet' && t > 300 && t < 300.06) G.weather = G.weather === 'rain' ? 'clear' : day % 2 ? 'storm' : 'rain';
        for (const id in F) { const f = F[id]; if (!f.path.length) (been[id] = been[id] || new Set()).add(f.at); const p = was[id]; if (p) { const v = Math.hypot(f.x - p[0], f.z - p[1]) * 10; if (t > 0.2) top = Math.max(top, v); } was[id] = [f.x, f.z]; const inside = S.stopAt(f.from).in || f.path.length && S.stopAt(f.path[0]).in || S.stopAt(f.at).in; if (!inside) { const c = S.collide(f.x, f.z, 0.2); if (Math.hypot(c[0] - f.x, c[1] - f.z) > 0.03 && out.length < 9) out.push([id, day, G.hour.toFixed(2), f.x.toFixed(1), f.z.toFixed(1)].join(' ')); } }
      }, 1 / 10); } return { out, top, been: Object.fromEntries(Object.entries(been).map(([k, v]) => [k, v.size])), home: Object.values(F).every(f => (f.inside || f.at === 'up') && f.act === 'home' && !f.sat) };
  }, { from, w });
  for (const [n, from, w] of [['a dry week', 8, 'dry'], ['a wet week', 64, 'wet'], ['a week with a cup and a Sunday', 15, 'dry']]) it('nobody goes through a wall or jumps in ' + n, async () => { const r = await week(from, w); expect(r.out).toEqual([]); expect(r.top).toBeLessThan(2.2); for (const id in r.been) expect(r.been[id], id).toBeGreaterThan(['bo', 'pam', 'lil'].includes(id) ? 0 : 1); expect(r.home).toBe(true); }, 240000);
});

describe('the shops', () => {
  const FRONT = { coop: [-229.3, 227], bait: [-214.9, 226], shed: [-217.8, 244.0], ranger: [-227.6, 244.5], museum: [-229.5, 256.5] };
  it('E at the counter works at every open hour, wherever its keeper is', async () => {
    const r = await run((S, G, FRONT) => { const bad = []; let away = 0; for (const day of [5, 3]) for (let h = 5.5; h < 21; h += 0.5) { __at(day, h, -222, 300); __new(); __folk(0.2); for (const id in FRONT) { const [x, z] = FRONT[id], open = S.placeOpen(id); __at(day, h, x, z); const f = S.FOLK_NOW[id]; if (open && !f.inside && f.at !== id) away++; S.R.panel = null; S.visit(id); const said = S.R.panel; if (S.R.panel) { if (S.R.panel === 'dialog') S.R.sayEnd ? S.R.sayEnd() : S.closePanel(); else S.closePanel(); } if (open !== !!said) bad.push([day, h, id, open, said].join(' ')); f.called = 0; } } S.R.panel = 'x'; return { bad, away }; }, FRONT); expect(r.bad).toEqual([]); expect(r.away).toBeGreaterThan(8);   // (Nev at the boat, Ray at the flag: nobody else leaves an open shop)
  }, 240000);
  it('called from the counter, they walk back to it', async () => { const r = await run((S, G) => { __at(5, 6.05, -222, 300); __new(); __folk(20); const f = S.FOLK_NOW.ranger, was = f.at; __at(5, G.hour, -227.6, 244.5); S.R.folkCalled('ranger'); const t = __folk(58, () => !(f.at === 'ranger' && !f.path.length)); return [was, f.at, t < 12]; }); expect(r).toEqual(['flag', 'ranger', true]); });
  it('out in the street you can talk to them too, and the prompt says so', async () => {
    await run((S, G) => { __at(5, 7.7, -222, 300); __new(); __folk(14); const f = S.FOLK_NOW.museum; G.p.x = f.x + 0.3; G.p.z = f.z + 1.8; G.p.y = S.groundAt(G.p.x, G.p.z); G.p.yaw = 0.15; G.p.pitch = -0.2; S.R.panel = null; }); await wait(400); const t = await page.$eval('#prompt', e => e.textContent); expect(t).toMatch(/Talk to Mags/); await run(S => { S.R.panel = 'x'; });
  });
});

describe('you', () => {
  it('stand in their way: they stop and look, then go round you, and you are never inside them', async () => {
    const r = await run((S, G) => { __at(3, 11.55, -222, 300); __new(); __folk(0.1); const f = S.FOLK_NOW.coop; __folk(40, () => !(f.path[0] === 's1' && !f.inside && f.z < 231)); G.p.x = -222; G.p.z = f.z - 5; G.p.y = S.groundAt(G.p.x, G.p.z); let least = 9, stood = 0; const z0 = f.z, t = __folk(45, () => { const d = Math.hypot(f.x - G.p.x, f.z - G.p.z); least = Math.min(least, d); if (d < 3.4 && f.v < 0.05) stood += 0.05; return f.z > G.p.z - 4; }); return { least, stood, t, z0 }; });
    expect(r.stood).toBeGreaterThan(4); expect(r.stood).toBeLessThan(14); expect(r.least).toBeGreaterThan(0.6); expect(r.t).toBeLessThan(44);
  });
});

describe('stories come first', () => {
  it('put somewhere by a story, they stay exactly there, at any hour, and walk back afterwards', async () => {
    const r = await run((S, G) => { const out = []; for (const h of [6.2, 9, 12.5, 16, 19]) for (const id of ['coop', 'ranger', 'bait']) { __at(5, h, -222, 230); __new(); __folk(1); S.placeFolk(id, { x: -222, y: S.heightAt(-222, 236), z: 236, yaw: 1 }); __folk(12); const g = S.TOWNSFOLK.folk[id].g; out.push(Math.hypot(g.position.x + 222, g.position.z - 236), g.visible ? 0 : 1); S.placeFolk(id, null); } return Math.max(...out); }); expect(r).toBeLessThan(0.01);
    const b = await run((S, G) => { __at(5, 9, -222, 228); G.p.yaw = Math.PI; __new(); __folk(1); const f = S.FOLK_NOW.ranger; S.placeFolk('ranger', { x: -222.5, y: S.heightAt(-222.5, 232), z: 232, yaw: 1 }); __folk(1); S.placeFolk('ranger', null); __folk(0.1); const first = Math.hypot(f.x + 222.5, f.z - 232); let top = 0, p = [f.x, f.z]; __folk(60, () => { top = Math.max(top, Math.hypot(f.x - p[0], f.z - p[1]) * 20); p = [f.x, f.z]; }); return { first, top, at: f.to === S.folkPlan('ranger', G.day, G.hour, G.weather).at }; }); expect(b.first).toBeLessThan(0.3); expect(b.top).toBeLessThan(2.2); expect(b.at).toBe(true);
  });
  it('in a scene nobody wanders', async () => { const r = await run((S, G) => { __at(3, 11.58, -222, 226); __new(); __folk(16); const F = S.FOLK_NOW, was = Object.values(F).map(f => [f.x, f.z]); S.R.cinematic = true; __folk(20); S.R.cinematic = false; return Math.max(...Object.values(F).map((f, i) => Math.hypot(f.x - was[i][0], f.z - was[i][1]))); }); expect(r).toBe(0); });
  it('R.noAlive: everybody at their counter, as in the old days', async () => { const r = await run((S, G) => { S.R.noAlive = true; __at(19, 12.5, -222, 230); __folk(3); const out = Object.entries(S.FOLK_NOW).filter(([, f]) => f.at !== 'up').map(([id, f]) => [Math.hypot(f.x - S.stopAt(id).x, f.z - S.stopAt(id).z), f.q.g.visible]); __at(5, 21, -222, 230); __folk(3); const night = Object.values(S.FOLK_NOW).some(f => f.q.g.visible); S.R.noAlive = false; return { out, night }; }); for (const [d, v] of r.out) { expect(d).toBeLessThan(0.05); expect(v).toBe(true); } expect(r.night).toBe(false); });
});
describe('their work', () => {
  it('each brings the right thing in the hand, and puts it away again', async () => {
    const r = await run((S, G) => { const out = {}, look = (n, id, day, h, secs) => { __at(day, h, -222, 226.5 + (id === 'shed' ? 22 : id === 'museum' ? 18 : 0)); G.p.x = -219; __new(); __folk(0.1); S.FOLK_NOW[id].idle = 99; __folk(secs - 0.1); const q = S.FOLK_NOW[id].q; out[n] = [q.now().name, Object.keys(q.things).filter(k => q.things[k].visible).join()]; }; look('chalk', 'coop', 3, 10.2, 3); look('tea', 'coop', 3, 11, 3); look('sweep', 'museum', 5, 6.8, 3); look('rod', 'kai', 20, 9, 3); look('ball', 'kai', 20, 12.9, 2); look('flag', 'ranger', 5, 6.2, 3); look('job', 'shed', 5, 7.5, 3); return out; });
    expect(r.chalk).toEqual(['Chalk', 'chalk']); expect(r.tea).toEqual(['Drink', 'mug']); expect(r.sweep).toEqual(['Sweep', 'broom']); expect(r.rod[1]).toMatch(/rod/); expect(r.ball[1]).toBe(''); expect(r.flag).toEqual(['Rope', '']); expect(['hammer', 'block']).toContain(r.job[1]);
  });
  it('they sit down on the seat, stay, and get up again without a jump', async () => {
    const r = await run((S, G) => { const f = S.FOLK_NOW.bait, g = f.q.g, out = { sat: 0, clips: new Set() }; __at(3, 12.3, -219, 222); __new(); let p = null, top = 0; const see = () => { out.clips.add(f.q.now().name); if (p) top = Math.max(top, Math.hypot(g.position.x - p[0], g.position.z - p[1]) * 20); p = [g.position.x, g.position.z]; if (f.sat === 2) out.sat++; }; __folk(90, see); const a = f.sat; G.hour = 16.02; __folk(12, see); return { ...out, clips: [...out.clips], a, b: f.sat, top }; });
    expect(r.a).toBe(2); expect(r.b).toBe(0); expect(r.sat).toBeGreaterThan(100); expect(r.clips).toEqual(expect.arrayContaining(['SitDown', 'Doze', 'SitUp', 'MickWalk'])); expect(r.top).toBeLessThan(2.2);
  });
  it('a story can take somebody off their seat', async () => { const r = await run((S, G) => { __at(3, 13.6, -219, 222); __new(); __folk(1); const f = S.FOLK_NOW.bait, a = f.sat; S.placeFolk('bait', { x: -222, y: S.heightAt(-222, 230), z: 230, yaw: 1 }); __folk(1); const b = f.sat, n = f.q.now().name; S.placeFolk('bait', null); return [a, b, n]; }); expect(r).toEqual([2, 0, 'Idle']); });
  it('when somebody speaks, their hands do too; and they stop with the talk', async () => { const r = await run((S, G) => { __at(5, 8, -219, 240); __new(); __folk(1); G.p.x = S.FOLK_NOW.shed.x - 2.4; G.p.z = S.FOLK_NOW.shed.z; S.showDialog(['NEV: Hello.']); for (let i = 0; i < 12; i++) S.updateTown(0.05); const a = S.FOLK_NOW.shed.q.doing(); S.closePanel(); S.updateTown(0.05); const b = S.FOLK_NOW.shed.q.doing(); S.R.panel = 'x'; return [a, b]; }); expect(r).toEqual(['Talk', null]); });
});
describe('helping', () => {
  const E = (id) => run((S, G, id) => { const o = S.POIS.find(o => o.id === id), on = o.on(); S.R.panel = null; if (on) o.act(); return on; }, id);
  it('a box for Jo: down to the jetty, once a day, for 10 points', async () => {
    await run((S, G) => { __at(5, 7, -226.5, 233.4); __new(); __folk(0.2); S.closePanel(); }); const xp = await run((S, G) => [G.p.lv, G.p.xp]); expect(await E('icebox')).toBe(true); expect(await E('icebox')).toBe(false); expect(await run(S => !!S.FOLK_THINGS.haul && S.R.camera.children.includes(S.FOLK_THINGS.haul))).toBe(true);
    await run((S, G) => { __at(5, 7.2, -222, 206); __folk(0.3); }); expect(await E('icedrop')).toBe(true); const r = await run((S, G) => { const l = S.R.panelArg && S.R.panelArg.lines[0]; S.closePanel(); S.R.panel = 'x'; return { l, box: S.FOLK_THINGS.yours.visible, haul: S.FOLK_THINGS.haul, xp: [G.p.lv, G.p.xp] }; }); expect(r.l).toMatch(/^JO: /); expect(r.box).toBe(true); expect(r.haul).toBe(null); expect(r.xp).toEqual([xp[0], xp[1] + 10]); expect(await E('icebox')).toBe(false);
  });
  it('another tool in the hand, or a long way off: the box goes back', async () => { await run((S, G) => { __at(6, 7, -226.5, 233.4); __new(); }); expect(await E('icebox')).toBe(true); expect(await run((S, G) => { G.p.held = 'torch'; __folk(0.2); G.p.held = 'hands'; S.R.panel = 'x'; return S.FOLK_THINGS.haul; })).toBe(null); });
  it('a plank for Nev', async () => { await run((S, G) => { __at(5, 7.6, -218.2, 241.8); __new(); __folk(0.5); }); expect(await E('plank')).toBe(true); const r = await run((S, G) => { __folk(5.2, () => S.R.panel !== 'dialog'); const l = S.R.panelArg && S.R.panelArg.lines[0]; S.closePanel(); S.R.panel = 'x'; return [l, S.FOLK_NOW.shed.q.things.hammer && true]; }); expect(r[0]).toMatch(/^NEV: /); expect(r[1]).toBe(true); });
  it('sit with Mick at dusk: down beside him, he says what the tide does, and W gets you up', async () => {
    const r = await run((S, G) => { __at(5, 18.2, -221.6, 203); __new(); __folk(0.5); const o = S.TOWNSFOLK.poi.bait_out, label = o.label(); S.R.panel = null; o.act(); const seat = !!S.R.seat; let l = null; for (let t = 0; t < 4 && !l; t += 0.05) { S.R.t += 0.05; S.updateTown(0.05); if (S.R.panel === 'dialog') l = S.R.panelArg.lines[0]; } S.closePanel(); S.R.keys = { KeyW: true }; S.updateTown(0.05); S.R.keys = {}; S.R.panel = 'x'; return { label, seat, l, up: S.R.seat }; });
    expect(r.label).toBe('Sit with Mick'); expect(r.seat).toBe(true); expect(r.l).toMatch(/^MICK: The tide is (going out\. Low|coming in\. High) tide is at \d/); expect(r.up).toBe(null);
  });
  it('one cast against Kai: the longer one wins, and he has something to say', async () => {
    const r = await run((S, G) => { const out = []; for (const d of [60, 1]) { __at(d === 60 ? 20 : 21, 9, -219.5, 220); G.inv.rod = 1; __new(); __folk(0.5); S.FOLK_THINGS.dare = 30; S.R.onCast(d); let l = null; S.R.panel = null; for (let t = 0; t < 4 && !l; t += 0.05) { S.R.t += 0.05; S.updateTown(0.05); if (S.R.panel === 'dialog') l = S.R.panelArg.lines; } out.push(l); S.closePanel(); S.R.panel = 'x'; } return out; });
    expect(r[0][0]).toMatch(/^You: 60\.0 metres\. Kai: \d+\.\d metres\.$/); expect(r[0][1]).toMatch(/^KAI: /); expect(r[1][1]).toMatch(/^KAI: /); expect(r[0][1]).not.toBe(r[1][1]);
  });
});
describe('the three from up the road, and light bodies', () => {
  it('Bo, Pam and Lil come to town each on their day, and have a word for you', async () => {
    const r = await run((S, G) => ['bo', 'pam', 'lil'].map(id => { const out = []; let d = 12; while (!S.comes(id, d)) d++; for (const day of [2, d]) { __at(day, 9.2, -222, 232); __new(); __folk(0.5); out.push(S.FOLK_NOW[id].act !== 'home'); } const f = S.FOLK_NOW[id]; __at(d, 9.2, f.x + 1.6, f.z + 1.2); __folk(0.3); S.R.panel = null; const o = S.TOWNSFOLK.poi[id + '_out'], on = o.on(); o.act(); const l = S.R.panelArg.lines[0]; S.closePanel(); S.R.panel = 'x'; return [...out, on, l.split(':')[0]]; }));
    expect(r).toEqual([[false, true, true, 'BO'], [false, true, true, 'PAM'], [false, true, true, 'LIL']]);
  });
  it('Lil skips, races crabs or draws, a week each; Pam\'s pots grow', async () => {
    const r = await run((S, G) => { const out = []; let was = 0; for (const day of [11, 16, 22, 90]) { __at(day, 9, -231, 208); __new(); __folk(6); const W = S.FOLK_THINGS; W.pots.geometry.computeBoundingBox(); const h = W.pots.geometry.boundingBox.max.y; out.push([S.FOLK_NOW.lil.q.now().name, W.rope.visible, W.crabs[0].visible, h >= was]); was = h; } return { out, was }; });
    expect(r.out).toEqual([['Skip', true, false, true], ['Draw', false, true, true], ['Draw', false, false, true], ['Draw', false, false, true]]); expect(r.was).toBeGreaterThan(1);
  });
  it('from 15 metres everybody has a light body, a quarter of the full one; close by the full one', async () => {
    const r = await run((S, G) => { const f = S.FOLK_NOW.ranger, q = f.q, n = m => m.geometry.index.count / 3; __at(5, 13.6, -222, 234); __new(); const see = d => { G.p.x = f.x + d; G.p.z = f.z; S.R.camera.position.set(G.p.x, f.y + 1.6, G.p.z); __folk(0.1); return [q.body.visible, q.light.visible]; }; __folk(0.1); return { near: see(4), far: see(24), again: see(4), n: [n(q.body), n(q.light)] }; });
    expect(r.near).toEqual([true, false]); expect(r.far).toEqual([false, true]); expect(r.again).toEqual([true, false]); expect(r.n[1]).toBeLessThan(6100); expect(r.n[0]).toBeGreaterThan(r.n[1] * 4);
  });
});
describe('doors', () => { it('open for somebody and shut behind them, and nobody vanishes in the street', async () => {
  const r = await run((S, G) => { __at(3, 9.97, -222, 228); __new(); let open = 0, seen = 0, gone = 0; const l = S.TOWNSFOLK.leaf.coop, f = S.FOLK_NOW.coop; __folk(20, () => { open = Math.max(open, l.k); }); const shut = l.k; __at(5, 17.95, -226, 250); __new(); const m = S.FOLK_NOW.museum; let last = true; __folk(60, () => { const v = m.q.g.visible; if (last && !v && !m.inside) gone++; last = v; seen += v; }); return { open, shut, gone, seen, end: m.q.g.visible, light: S.TOWNSFOLK.windows.emissiveIntensity }; }); expect(r.open).toBeGreaterThan(0.9); expect(r.shut).toBe(0); expect(r.gone).toBe(0); expect(r.seen).toBeGreaterThan(0); expect(r.end).toBe(false);
}); });
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { await run((S, G) => { S.R.panel = null; __at(5, 9, -222, 230); S.saveGame(); }); expect(await q.clean()).toEqual(CLEAN); }); });
