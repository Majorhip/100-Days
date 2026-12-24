// The sharks, the box jellyfish and what the reef fish do (../ALIVE-PLAN.md, step 8).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true;
  window.__go = (fn, secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { R.t += dt; if (each && each(t, dt) === false) return t; const p = G.p; R.camera.position.set(p.x, p.y + 1.6, p.z); R.cinematic = false; fn(dt); R.cinematic = true; } return secs; };
  window.__set = (day, hour, who) => { G.day = day; G.hour = hour; G.weather = 'clear'; G.weatherHrs = 99; S.catchUp(); for (const id in who) G.alive.who[id] = { s: who[id], d: day, n: 3, l: {} }; };
  window.__put = (x, z, y) => { G.p.x = x; G.p.z = z; G.p.y = y === undefined ? S.heightAt(x, z) : y; R.camera.position.set(x, G.p.y + 1.6, z); };
  /** clear the reef and put these fish on it, round a coral that ok() likes */
  window.__fish = (id, n, ok) => { const F = S.REEF_NOW; __set(20, 11, {}); R.swim = true; R.dive = false; for (const f of [...F.fish]) S.dropFish(f); let at = null; for (const [x, z] of [[126, -162], [90, -192], [306, 408], [252, 240], [270, -186], [342, 438]]) { S.plant(x, z); const c = S.HABITS_NOW.corals.find(ok); if (c) { at = c; break; } } if (!at) return null; __put(at.x + 7, at.z, S.heightAt(at.x + 7, at.z)); for (let k = 0; k < 12; k++) S.paintFish(id, 9); S.plant(G.p.x, G.p.z); F.near = 1; F.wait = 9; const out = []; for (let i = 0; i < n; i++) out.push(S.addFish(id, at.x + 1.5 + i * 0.3, at.z + 1 + i * 0.2)); return out; };
  /** the reef by itself: nobody new comes in */
  window.__reef = dt => { const F = S.REEF_NOW; R.swim = false; S.updateReef(dt); R.swim = true; F.wait = 9; F.near = 1; F.at = F.at || { x: G.p.x, z: G.p.z }; }; }); }, 240000);
afterAll(() => q && q.close());

describe('the whitetip', () => {
  it('sleeps under its stone by day with its mouth working, swims off when you come nearer than 3 metres, and comes home', async () => {
    await run((S, G) => { __set(20, 10, { whitetip: 'this' }); const l = S.LEDGES.this; __put(l.x + 12, l.z); __go(S.updateSharks, 0.1); }); await q.page.waitForFunction(() => { const S = window.__days2; if (!S.WHITETIP.m) S.updateSharks(0.03); S.R.cinematic = false; S.updateSharks(0.03); S.R.cinematic = true; return !!S.WHITETIP.m; }, { timeout: 20000 });
    const r = await run((S, G) => { const W = S.WHITETIP, R = S.R, l = S.LEDGES.this, o = {}; __set(20, 10, { whitetip: 'this' }); W.on = false; __put(l.x + 12, l.z); __go(S.updateSharks, 20); o.act = W.act; o.clip = W.m.now().name; const x0 = W.x, z0 = W.z; o.seen = S.sights().find(s => s.id === 'whitetip').doing; R.dive = true; __put(W.x + 4, W.z, W.y - 1.4); __go(S.updateSharks, 10); o.four = W.act; __put(W.x + 2.2, W.z, W.y - 1.4); __go(S.updateSharks, 0.2); o.two = W.act; __go(S.updateSharks, 5); o.off = Math.hypot(W.x - x0, W.z - z0); o.move = W.m.now().name; R.dive = false; __put(l.x + 25, l.z); let jump = 0, was = [W.x, W.z], dry = 9; o.home = __go(S.updateSharks, 240, () => { jump = Math.max(jump, Math.hypot(W.x - was[0], W.z - was[1])); was = [W.x, W.z]; dry = Math.min(dry, S.seaDepth(W.x, W.z)); if (W.act === 'sleep') return false; }); return { ...o, jump, dry, back: Math.hypot(W.x - x0, W.z - z0), hp: G.p.hp }; });
    expect(r).toMatchObject({ act: 'sleep', clip: 'Rest', seen: 'sleep', four: 'sleep', two: 'off', hp: 100 }); expect(r.off).toBeGreaterThan(4); expect(['Swim', 'Glide', 'TurnL', 'TurnR', 'Fast']).toContain(r.move); expect(r.home).toBeLessThan(200); expect(r.jump).toBeLessThan(0.15); expect(r.dry).toBeGreaterThan(1.2); expect(r.back).toBeLessThan(0.4);
  }, 240000);
  it('swims about from dusk, near its stone, and never bites', async () => {
    const r = await run((S, G) => { const W = S.WHITETIP, l = S.LEDGES.this; __set(20, 18, { whitetip: 'this' }); __put(l.x + 12, l.z); let far = 0, moved = 0, was = [W.x, W.z]; __go(S.updateSharks, 240, t => { far = Math.max(far, Math.hypot(W.x - l.x, W.z - l.z)); moved += Math.hypot(W.x - was[0], W.z - was[1]); was = [W.x, W.z]; }); return { act: W.act, far, moved, hp: G.p.hp }; });
    expect(r.act).toBe('cruise'); expect(r.far).toBeLessThan(24); expect(r.moved).toBeGreaterThan(110); expect(r.hp).toBe(100);
  }, 240000);
});
describe('the blacktip', () => {
  it('follows the edge while the tide comes in, its fin out of the water, and turns away from you', async () => {
    const r = await run((S, G) => { const B = S.BLACKTIP, o = { deep: 0, shallow: 9, fin: 9, near: 99 }; S.R.swim = S.R.dive = false; __set(20, 9, { blacktip: 'town' }); for (let h = 6.5; h < 16; h += 0.1) if (S.tidePart(20, h) === 'up' && S.tidePart(20, h + 2) === 'up') { G.hour = h + 0.3; break; } S.catchUp(); const h0 = G.hour; __put(S.shoreX(330) - 8, 330); B.on = false; __go(S.updateSharks, 0.1); o.on = B.on; const z0 = B.z; let run = 0, was = B.z; __go(S.updateSharks, 80, (t, dt) => { G.hour = h0 + t / 50; if (B.act !== 'edge') return; const d = S.seaDepth(B.x, B.z); o.deep = Math.max(o.deep, d); o.shallow = Math.min(o.shallow, d); if (t > 5) o.fin = Math.min(o.fin, B.y + 0.34 - S.seaLevel()); run += Math.abs(B.z - was); was = B.z; }); o.run = run; o.act = B.act;
      __put(B.x - 4.5, B.z + 1); __go(S.updateSharks, 3.5, () => { o.shy = o.shy || B.act === 'shy'; }); o.away = Math.hypot(B.x - G.p.x, B.z - G.p.z); o.hp = G.p.hp; return o; });
    expect(r.on).toBe(true); expect(r.act).toBe('edge'); expect(r.run).toBeGreaterThan(35); expect(r.shallow).toBeGreaterThan(0.3); expect(r.deep).toBeLessThan(1.3); expect(r.fin).toBeGreaterThan(-0.06); expect(r.shy).toBe(true); expect(r.away).toBeGreaterThan(6.5); expect(r.hp).toBe(100);
  }, 240000);
});
describe('the box jellyfish', () => {
  it('swims its own straight line along the beach, past where you were, and never turns towards you', async () => {
    await run((S, G) => { __set(62, 11, { jelly: 'few' }); const x = S.shoreX(330) + 16; S.R.swim = true; __put(x, 330, S.swimLevel()); __go(S.updateStingers, 0.1); }); await q.page.waitForFunction(() => !!window.__days2.STING_NOW.j, { timeout: 20000 });
    const r = await run((S, G) => { const J = S.STING_NOW, j = J.j, out = []; __set(62, 11, { jelly: 'few' }); G.inv.suit = 1; for (let n = 0; n < 12; n++) { j.on = false; J.wait = 0.05; __put(S.shoreX(330) + 16, 330, S.swimLevel()); G.p.yaw = n; __go(S.updateStingers, 0.2); if (!j.on) { out.push(null); continue; } const yaw = j.yaw, from = Math.hypot(j.x - G.p.x, j.z - G.p.z), view = Math.cos(Math.atan2(j.x - G.p.x, j.z - G.p.z) - (G.p.yaw + Math.PI)); let near = 99; const x = G.p.x, z = G.p.z, secs = 26; __go(S.updateStingers, secs, t => { if (t > 4) { G.p.x = x + (n % 2 ? 4 : 0); } near = Math.min(near, Math.hypot(j.x - x, j.z - z)); }); out.push({ turned: Math.abs(S.angDiff ? S.angDiff(yaw, j.yaw) : yaw - j.yaw), from, view, near, went: Math.hypot(j.x - x, j.z - z) + from }); } G.inv.suit = 0; return { out, clip: j.m.now().name }; });
    const l = r.out.filter(Boolean); expect(l.length).toBeGreaterThan(8); for (const o of l) { expect(o.turned).toBeLessThan(0.02); expect(o.from).toBeGreaterThan(7); expect(o.near).toBeLessThan(1.7); expect(o.view).toBeLessThan(0.35); } expect(r.clip).toBe('Swim');
  }, 240000);
  it('rests on the bottom at night', async () => {
    const r = await run((S, G) => { const J = S.STING_NOW, j = J.j; __set(62, 21, { jelly: 'many' }); j.on = false; J.wait = 0.05; __put(S.shoreX(330) + 16, 330, S.swimLevel()); __go(S.updateStingers, 0.2); const a = [j.x, j.z]; __go(S.updateStingers, 10); return { on: j.on, moved: Math.hypot(j.x - a[0], j.z - a[1]), up: j.y - S.heightAt(j.x, j.z), clip: j.m.now().name, week: S.STING.week }; });
    expect(r).toMatchObject({ on: true, moved: 0, clip: 'Rest', week: { few: 1.25, many: 0.75 } }); expect(r.up).toBeLessThan(0.4); await run((S, G) => { S.STING_NOW.j.on = false; S.STING_NOW.j.m.g.visible = false; });
  });
});
describe('the reef fish', () => {
  it('a trout waits under its stone, dashes out and goes back to the same one', async () => {
    const r = await run((S, G) => { const l = __fish('coraltrout', 1, c => (c.k === 'table' || c.k === 'plate') && c.s > 1.2); if (!l || !l[0]) return null; const f = l[0], o = { wait: 0, dash: 0, fast: 0, stones: new Set() }; let was = ''; __go(__reef, 150, (t, dt) => { if (f.act === 'ledge' && f.set) o.wait += dt; if (was === 'ledge' && f.act === 'go') o.dash++; was = f.act; o.fast = Math.max(o.fast, f.spd); if (f.stone) o.stones.add(f.stone.x); if (f.act === 'ledge' && f.set) o.off = Math.hypot(f.x - f.stone.x, f.z - f.stone.z) / f.stone.s; }); return { ...o, stones: o.stones.size }; });
    expect(r).toBeTruthy(); expect(r.wait).toBeGreaterThan(55); expect(r.dash).toBeGreaterThan(2); expect(r.fast).toBeGreaterThan(1.7); expect(r.stones).toBe(1); expect(r.off).toBeLessThan(0.75);
  }, 240000);
  it('a parrotfish bites coral by day and sleeps in a bubble at night', async () => {
    const r = await run((S, G) => { const l = __fish('parrot', 1, c => c.k === 'brain'); if (!l || !l[0]) return null; const f = l[0], o = { acts: {} }; __go(__reef, 120, (t, dt) => { o.acts[f.act] = (o.acts[f.act] || 0) + dt; }); G.hour = 21; f.t = -1; S.drop(f); __go(__reef, 60); o.night = f.act; o.set = f.set; o.bubble = S.HABITS_NOW.cocoons.some(b => b.visible); const x = f.x, z = f.z; __go(__reef, 20); o.moved = Math.hypot(f.x - x, f.z - z); __put(f.x + 1, f.z, f.y - 1.6); __go(__reef, 0.4); o.woke = f.flee > 0; o.gone = !S.HABITS_NOW.cocoons.some(b => b.visible); return o; });
    expect(r).toBeTruthy(); expect(r.acts.bite).toBeGreaterThan(25); expect(r).toMatchObject({ night: 'sleep', set: true, bubble: true, woke: true, gone: true }); expect(r.moved).toBeLessThan(0.05);
  }, 240000);
  it('the surgeonfish stay together and turn together', async () => {
    const r = await run((S, G) => { const l = __fish('surgeon', 5, () => true); if (!l || l.some(f => !f)) return null; const o = { wide: 0, n: 0, apart: 0 }; __go(__reef, 90, t => { if (t < 12 || l.some(f => f.flee)) return; const x = l.reduce((s, f) => s + f.x, 0) / 5, z = l.reduce((s, f) => s + f.z, 0) / 5; o.wide = Math.max(o.wide, ...l.map(f => Math.hypot(f.x - x, f.z - z))); const c = l.reduce((s, f) => s + Math.cos(f.yaw), 0) / 5, n = l.reduce((s, f) => s + Math.sin(f.yaw), 0) / 5; o.n++; o.apart += Math.hypot(c, n); }); return { wide: o.wide, same: o.apart / o.n, n: o.n }; });
    expect(r).toBeTruthy(); expect(r.n).toBeGreaterThan(500); expect(r.wide).toBeLessThan(3); expect(r.same).toBeGreaterThan(0.75);
  }, 240000);
  it('an emperor digs, nose down, on the sand', async () => {
    const r = await run((S, G) => { const l = __fish('spangled', 2, () => true); if (!l || !l[0]) return null; let dig = 0, nose = 0; __go(__reef, 120, (t, dt) => { for (const f of l) if (f.act === 'dig' && f.set) { dig += dt; nose = Math.max(nose, f.tip); } }); return { dig, nose }; });
    expect(r).toBeTruthy(); expect(r.dig).toBeGreaterThan(8); expect(r.nose).toBeGreaterThan(0.7);
  }, 240000);
  it('at the cleaners\' coral they queue, one at a time', async () => {
    const r = await run((S, G) => { const l = __fish('parrot', 3, c => c.k === 'brain' && c.s > 1.3); if (!l || !l[0]) return null; const H = S.HABITS_NOW, o = { clean: 0, two: 0, st: !!H.station }; if (!H.station) return o; for (const f of l) { f.x = H.station.x + 2; f.z = H.station.z + 1; S.drop(f); H.queue.push(f); f.act = 'clean'; f.t = 30; f.stay = 30; } __go(__reef, 50, (t, dt) => { const on = l.filter(f => f.act === 'clean' && Math.hypot(f.x - H.station.x, f.z - H.station.z) < 0.3); if (on.length === 1) o.clean += dt; if (on.length > 1) o.two += dt; }); o.left = H.queue.length; return o; });
    expect(r).toBeTruthy(); expect(r.st).toBe(true); expect(r.clean).toBeGreaterThan(12); expect(r.two).toBeLessThan(1.5);
  }, 240000);
  it('at dawn the trevally sweep past beside you, and the small ones hide', async () => {
    const r = await run((S, G) => { const l = __fish('spangled', 4, c => c.s > 1); if (!l || !l[0]) return null; for (let k = 0; k < 12; k++) S.paintFish('gt', 9); const H = S.HABITS_NOW, F = S.REEF_NOW, o = { near: 99, hid: 0 }; __set(20, 6.3, { trevally: 'here' }); H.sweep = 0; const n = H.sweeps; __go(__reef, 14, () => { S.R.swim = true; for (const f of F.fish) { if (f.act === 'sweep') o.near = Math.min(o.near, Math.hypot(f.x - G.p.x, f.z - G.p.z)); } o.hid = Math.max(o.hid, l.filter(f => f.act === 'hide').length); if (H.sweeps === n) { S.HABITS_NOW.sweep = 0; S.updateHabits(0.001, F, S.addFish); } }); o.swept = H.sweeps - n; o.sum = [S.often('gt', 'here'), S.often('gt', 'away'), S.often('cod', 'here')]; __set(20, 11, { trevally: 'here' }); return o; });
    expect(r).toBeTruthy(); expect(r.swept).toBeGreaterThan(0); expect(r.near).toBeGreaterThan(2.6); expect(r.near).toBeLessThan(6.5); expect(r.hid).toBeGreaterThan(0); expect(r.sum).toEqual([1.6, 0.6, 1]);
  }, 240000);
  it('each fish beats its own tail; the distances at which they leave are as before', async () => {
    const r = await run((S, G) => { const l = __fish('redthroat', 2, () => true); if (!l || !l[1]) return null; __go(__reef, 2); const [a, b] = l.map(f => f.m.g.geometry.attributes.position); let d = 0; for (let i = 0; i < a.count; i++) d = Math.max(d, Math.abs(a.getX(i) - b.getX(i))); const f = l[0]; f.act = ''; f.flee = 0; f.t = 99; f.want = 0; f.goal = { x: f.x, z: f.z }; const at = k => { f.flee = 0; f.act = ''; f.t = 99; f.goal = { x: f.x, z: f.z }; const x = f.x + k; __put(x, f.z, f.y - 1.6); S.R.cinematic = false; __reef(0.001); const [y] = [f.y]; f.x = x - k; f.y = y; f.flee = 0; f.act = ''; f.t = 99; f.goal = { x: f.x, z: f.z }; __reef(0.001); S.R.cinematic = true; return f.flee > 0; }; return { d, own: a !== b, far: at(1.6), near: at(1.2), ask: Object.fromEntries(Object.entries(S.SWIMMERS).map(([k, w]) => [k, w.ask])) }; });
    expect(r).toBeTruthy(); expect(r.own).toBe(true); expect(r.d).toBeGreaterThan(0.003); expect(r.far).toBe(false); expect(r.near).toBe(true); expect(r.ask).toEqual({ coraltrout: 1.9, spangled: 2.4, redthroat: 2.2, tuskfish: 2.2, cod: 1.3, gt: 2.8, parrot: 1.6, surgeon: 1.5, wrasse: 0.9, barracod: 1.2 });
  }, 240000);
  it('the clownfish stay by their anemone; hold still, and one bumps your mask. The clam shuts under your shadow, and opens again', async () => {
    const r = await run((S, G) => { const H = S.HABITS_NOW, o = {}; const l = __fish('redthroat', 0, c => c.k === 'anemone'); if (!l) return null; const c = S.HABITS_NOW.corals.find(c => c.k === 'anemone'); S.R.dive = true; __put(c.x + 1.2, c.z, c.y + 0.45 - 1.6); S.R.camera.lookAt(c.x, c.y + 0.4, c.z); S.plant(G.p.x, G.p.z); const n = H.bumps; let wide = 0; const mine = () => H.nemos.filter(q => Math.hypot(q.c.x - c.x, q.c.z - c.z) < 0.1); __go(__reef, 3, () => { for (const q of mine()) wide = Math.max(wide, Math.hypot(q.x - c.x, q.z - c.z)); }); o.wide = wide / c.s; o.two = mine().length; __go(__reef, 6); o.bumps = H.bumps - n; S.R.dive = false;
      __fish('redthroat', 0, c => c.k === 'clam'); const m = H.clams[0] || null; if (!m) return { ...o, clam: null }; __put(m.c.x + 4, m.c.z, m.c.y); __go(__reef, 5); const q = () => H.clams.find(k => Math.hypot(k.c.x - m.c.x, k.c.z - m.c.z) < 0.1); o.open = q().k; __put(m.c.x + 0.3, m.c.z, m.c.y); __go(__reef, 1.5); o.shut = q().k; __put(m.c.x + 4, m.c.z, m.c.y); __go(__reef, 14); o.again = q().k; return o; });
    expect(r).toBeTruthy(); expect(r.two).toBe(2); expect(r.wide).toBeLessThan(0.5); expect(r.bumps).toBe(1); expect(r.open).toBeGreaterThan(0.95); expect(r.shut).toBeLessThan(0.5); expect(r.again).toBeGreaterThan(0.9);
  }, 240000);
});
describe('from above', () => {
  it('dark shapes in clear shallow water beside the jetty or a boat, none when you swim', async () => {
    const r = await run((S, G) => { const F = S.SHAPES_NOW, o = {}; S.R.swim = S.R.dive = false; S.R.aboard = () => {}; __set(20, 11, {}); __put(S.shoreX(330) + 30, 330, 0); __go(S.updateShapes, 12); o.boat = F.mesh.count; o.deep = F.gangs.map(g => S.seaDepth(g.x, g.z)); S.R.aboard = null; S.R.swim = true; __go(S.updateShapes, 3); o.swim = F.mesh.visible; S.R.swim = false; return o; });
    expect(r.boat).toBeGreaterThan(3); for (const d of r.deep) { expect(d).toBeGreaterThan(0.8); expect(d).toBeLessThan(4.6); } expect(r.swim).toBe(false);
  });
});
describe('all of them', () => { it('nothing went wrong', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
