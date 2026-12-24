// Scout in the running game (../ALIVE-PLAN.md, step 4): his day by the camp, the walk with you, the stick, "stay", the croc; and a story comes first.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true; S.setMuseumRoom(false);   /* (this camp is where the museum's big room stands, as in some old saves. tests/browser/museum.test.js has the moving) */
  const s = { k: 'shelter', x: -232, z: 262, y: S.heightAt(-232, 262), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); G.story.is.scout = 6;
  S.R.cinematic = true;   // (it holds the game still: the tests move the clock and the dog themselves)
  /* __go(seconds, each): Scout's time goes on, and the clock with it */
  window.__go = (secs, each, dt = 1 / 30) => { const R = S.R; for (let t = 0; t < secs; t += dt) { G.hour += dt / 50; if (G.hour >= 24) { G.hour -= 24; G.day++; } R.t += dt; R.cinematic = false; S.updateScout(dt); R.cinematic = true; if (each && each(S.SCOUT, t) === false) return t; } return secs; };
  window.__set = (day, hour, spell, x, z, w = 'clear') => { const p = G.p, D = S.SCOUT; G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); S.catchUp(); G.alive.who.scout = { s: spell, d: day, n: 3, l: {} }; D.sit = null; D.dig = false; D.loft = null; D.play = null; D.patted = 999; D.hello = 0; D.wet = 0; S.moveScout(S.scoutHome()); }; }); }, 240000);
afterAll(() => q && q.close());

describe('his day', () => {
  it('from dawn to night: up, round the camp, a nap in the shade, by the fire, and to bed. Never in the water, never a jump, never far', async () => {
    const r = await run((S, G) => {
      const f = { k: 'campfire', x: -227, z: 266, y: S.heightAt(-227, 266), ry: 0, r: 0, d: { fuel: 99, lit: true }, id: G.sid++ }; G.structures.push(f); S.spawnStructure(f); __set(12, 4.5, 'lazy', -232, 288); G.alive.who.scout.s = 'guarding';
      const h = S.scoutHome(), seen = new Set(), poses = new Set(); let jump = 0, far = 0, wet = 0, x = S.SCOUT.x, z = S.SCOUT.z; const step = d => { jump = Math.max(jump, Math.hypot(d.x - x, d.z - z)); x = d.x; z = d.z; far = Math.max(far, Math.hypot(x - h.x, z - h.z)); if (S.heightAt(x, z) < S.seaLevel()) wet++; seen.add(d.act === 'home' ? d.what : d.act); poses.add(d.pose); };
      __go(18 * 50, step); const bed = S.SCOUT.m.now().name; __set(13, 5.7, 'shadow', -232, 292); x = S.SCOUT.x; z = S.SCOUT.z; __go(2 * 50, step); return { seen: [...seen], poses: [...poses], jump, far, wet, bed };
    });
    for (const w of ['sleep', 'edge', 'shade', 'fire', 'stretch', 'round', 'look']) expect(r.seen, w).toContain(w); expect(r.poses.sort()).toEqual(['lie', 'sit', 'stand']); expect(r.jump).toBeLessThan(0.13); expect(r.far).toBeLessThan(12.5); expect(r.wet).toBe(0); expect(r.bed).toBe('Sleep');
  }, 240000);
  it('while he digs, there is one hole, and it is bigger every day; then it is gone', async () => {
    const r = await run((S, G) => { const D = S.SCOUT, out = []; __set(20, 9, 'digging', -232, 288); let dug = false; for (let d = 0; d < 3; d++) { G.day = 20 + d; G.alive.day = G.day; __go(60, q => { if (q.m.now().name === 'Dig') dug = true; }); D.hole.geometry.computeBoundingSphere(); out.push([D.hole.geometry.boundingSphere.radius, D.hole.position.x]); } G.day = 23; G.alive.day = 23; G.alive.who.scout = { s: 'lazy', d: 23, n: 2, l: {} }; __go(1); return { out, dug, left: !!D.hole }; });
    expect(r.dug).toBe(true); expect(r.out[1][0]).toBeGreaterThan(r.out[0][0]); expect(r.out[2][0]).toBeGreaterThan(r.out[1][0]); expect(r.out[2][1]).toBe(r.out[0][1]); expect(r.left).toBe(false);
  }, 240000);
  it('rain keeps him by his bed, and afterwards he shakes himself dry', async () => {
    const r = await run((S, G) => { __set(12, 9, 'digging', -232, 288, 'rain'); let far = 0, shook = false; const h = S.scoutHome(); __go(60, d => { far = Math.max(far, Math.hypot(d.x - h.x, d.z - h.z)); }); const wet = S.SCOUT.wet; G.weather = 'clear'; __go(30, d => { if (d.m.now().name === 'Shake') shook = true; }); return { far, shook, wet, after: S.SCOUT.wet }; });
    expect(r.far).toBeLessThan(2); expect(r.wet).toBeGreaterThan(8); expect(r.shook).toBe(true); expect(r.after).toBe(0);
  }, 240000);
});

describe('and you', () => {
  it('he comes to say hello, sits down, and doesn\'t do it again at once', async () => {
    const r = await run((S, G) => { __set(12, 9, 'guarding', -224, 266); const D = S.SCOUT; let least = 9, wag = false; __go(16, d => { least = Math.min(least, d.near); if (d.m.now().name === 'Wag') wag = true; }); let again = 0; __go(20, d => { if (d.act === 'hello') again++; }); return { least, wag, again, said: D.said }; });
    expect(r.wag).toBe(true); expect(r.least).toBeLessThan(2.3); expect(r.least).toBeGreaterThan(0.6); expect(r.again).toBeLessThan(5);
  }, 240000);
  it('patted, he leans on you, walks with you, and stops where he knows the way no more; then he goes home', async () => {
    const r = await run((S, G) => {
      const D = S.SCOUT, p = G.p, h = S.scoutHome(); __set(12, 9, 'guarding', -228, 266); __go(8); D.poi.act(); D.play = null; let lean = false; __go(4, d => { if (d.m.now().name === 'Lean') lean = true; }); let along = 0, most = 0, away = 0;
      const path = [[-222, 262], [-214, 256], [-206, 250], [-198, 246], [-188, 240], [-178, 236]]; let i = 0; __go(60, d => { const [x, z] = path[Math.min(i, 5)], dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); p.yaw = Math.atan2(-dx, -dz); if (l < 0.3) i++; else { p.x += dx / l * 2.2 / 30; p.z += dz / l * 2.2 / 30; } if (d.act === 'along') { along++; most = Math.max(most, d.near); } away = Math.max(away, Math.hypot(d.x - h.x, d.z - h.z)); });
      const at = D.act; __go(60); return { lean, along, most, away, at, end: Math.hypot(D.x - h.x, D.z - h.z) };
    });
    expect(r.lean).toBe(true); expect(r.along).toBeGreaterThan(300); expect(r.most).toBeLessThan(9); expect(r.away).toBeGreaterThan(20); expect(r.away).toBeLessThan(43); expect(r.end).toBeLessThan(6);
  }, 240000);
  it('late in the evening he goes home to bed, even if he was out with you', async () => {
    const r = await run((S, G) => { const D = S.SCOUT, p = G.p, h = S.scoutHome(); __set(12, 21.2, 'shadow', -228, 266); S.moveScout({ x: -214, z: 256 }); p.x = -212; p.z = 256; D.act = 'along'; __go(5); const out = D.act; __go(50); return { out, act: D.act, what: D.what, far: Math.hypot(D.x - h.x, D.z - h.z) }; }); expect(r.out).toBe('along'); expect(r.act).toBe('home'); expect(r.what).toBe('sleep'); expect(r.far).toBeLessThan(1);
  }, 240000);
  it('told to stay, he stays; told to come, he comes', async () => {
    const r = await run((S, G) => { const D = S.SCOUT, p = G.p; __set(12, 9, 'shadow', -228, 266); __go(3); S.moveScout({ x: -214, z: 256 }); p.x = -212; p.z = 256; D.act = 'along'; D.patted = 30; const l1 = D.poi.label(); D.poi.act(); const x = D.x, z = D.z; p.x = -204; __go(30); const moved = Math.hypot(D.x - x, D.z - z), l2 = D.poi.label(), pose = D.pose; D.poi.act(); __go(8); return { l1, l2, moved, pose, near: D.near }; });
    expect(r.l1).toBe('Tell Scout to stay'); expect(r.l2).toBe('Tell Scout to come'); expect(r.moved).toBeLessThan(0.3); expect(r.pose).not.toBe('stand'); expect(r.near).toBeLessThan(4);
  }, 240000);
  it('the stick: you throw it, he runs, brings it back and puts it down, as often as you like', async () => {
    const r = await run((S, G) => { const D = S.SCOUT, p = G.p; __set(12, 9, 'guarding', -226, 268); p.yaw = 2.2; __go(8); D.poi.act(); __go(1); const out = []; for (let k = 0; k < 2; k++) { const l = D.poi.label(); D.poi.act(); let far = 0, back = false, in_mouth = 9; const t = __go(30, d => { far = Math.max(far, d.near); if (d.play && d.play.stage === 'back') { back = true; in_mouth = Math.min(in_mouth, Math.hypot(d.stick.position.x - d.x, d.stick.position.z - d.z)); } return !(back && d.play && d.play.stage === 'here'); }); out.push([l, far, back, t, D.near, in_mouth]); __go(0.5); } return out; });
    for (const [l, far, back, t, near, inMouth] of r) { expect(l).toBe('Throw the stick'); expect(far).toBeGreaterThan(3.5); expect(back).toBe(true); expect(t).toBeLessThan(20); expect(near).toBeLessThan(2.4); expect(inMouth).toBeGreaterThan(0.2); expect(inMouth).toBeLessThan(0.6); }
  }, 240000);
  it('he makes room when you walk into him', async () => { const r = await run((S, G) => { const D = S.SCOUT, p = G.p; __set(12, 12, 'lazy', -232, 288); __go(10); const x = D.x, z = D.z; p.x = x + 0.1; p.z = z; __go(3); return Math.hypot(D.x - p.x, D.z - p.z); }); expect(r).toBeGreaterThan(0.5); }, 240000);
  it('a croc: he growls from behind you, and never goes nearer to it than 8 metres', async () => {
    const r = await run((S, G) => { const D = S.SCOUT, was = S.R.crocHere; __set(12, 9, 'shadow', -222, 262); D.x = -224; const c = { x: -212, z: 256 }; S.R.crocHere = () => c; let least = 99, growl = false; __go(12, d => { least = Math.min(least, Math.hypot(d.x - c.x, d.z - c.z)); if (d.m.now().name === 'Growl') growl = true; }); const p = G.p, behind = Math.hypot(D.x - c.x, D.z - c.z) > Math.hypot(p.x - c.x, p.z - c.z); S.R.crocHere = was; __go(1); return { least, growl, behind, act: D.act }; });
    expect(r.growl).toBe(true); expect(r.least).toBeGreaterThan(8); expect(r.behind).toBe(true); expect(r.act).not.toBe('shy');
  }, 240000);
});

describe('a story comes first', () => {
  it('where it wants him, he sits; when he must dig, he digs by his bed; hidden, he is hidden', async () => {
    const r = await run((S, G) => { const D = S.SCOUT; __set(12, 9, 'shadow', -226, 270); D.sit = { x: -222, z: 268 }; __go(15); const a = [Math.hypot(D.x + 222, D.z - 268), D.pose]; D.sit = null; D.dig = true; __go(12); const h = S.scoutHome(), b = [Math.hypot(D.x - h.x, D.z - h.z), D.m.now().name]; D.dig = false; D.loft = { x: -230, y: 9, z: 270, yaw: 1 }; __go(1); const c = [D.m.g.position.y, D.m.g.visible, D.pose]; D.loft = null; S.moveScout(h); __go(1); return { a, b, c, y: D.y }; });
    expect(r.a[0]).toBeLessThan(0.5); expect(r.a[1]).toBe('sit'); expect(r.b[0]).toBeLessThan(1); expect(r.b[1]).toBe('Dig'); expect(r.c).toEqual([9, true, 'sit']); expect(r.y).toBeLessThan(6);
  }, 240000);
  it('zero page errors', async () => { expect(q.errors.filter(e => !CLEAN || true)).toEqual([]); });
});
