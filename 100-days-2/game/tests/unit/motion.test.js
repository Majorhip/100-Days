// How the animals move (../ALIVE-PLAN.md, section 9): the finished model files against the gait table (src/data/gaits.js), and the
// layer that puts feet on uneven ground (src/models/motion.js). tools/wildlife/feet.mjs does the measuring.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { measure, open, rig, MODELS } from '../../tools/wildlife/feet.mjs';
import { GAITS, gaitSpeed, footAt } from '../../src/data/gaits.js';
import { motion } from '../../src/models/motion.js';

const ONCE = { Hermit: ['In', 'Peep', 'Swap'], HermitTall: ['In', 'Peep', 'Swap'], MudCrab: ['Bury'], Croc: ['Rise', 'Lunge', 'Slide'], Pelican: ['Takeoff', 'Land'], Gull: ['Takeoff', 'Land'], YoungGull: ['Takeoff', 'Land'], Wallaby: ['Thump'], People: ['SitDown', 'SitUp'], Scout: ['SitDown', 'SitUp', 'LieDown', 'LieUp'] };   // movements that end somewhere else than they begin
const WET = { Croc: ['Lunge'], People: ['Edge'] };   // out of the water, or sitting on the edge of the jetty, so the feet may go lower
const loop = (a, b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };

describe('the gait table', () => {
  it('a foot is still while it is down, and every table makes sense', () => {
    for (const n in GAITS) for (const [c, g] of Object.entries(GAITS[n])) {
      expect(gaitSpeed(g), n + ' ' + c).toBeGreaterThan(0); expect(g.down).toBeGreaterThan(0.2); expect(g.down).toBeLessThan(0.9); let last = null;
      for (let u = 0; u < g.down - 0.001; u += 0.02) { const [up, f] = footAt({ ...g, go: g.go || g.turn }, u); expect(up).toBeCloseTo(0, 6); if (last !== null) expect(last - f).toBeCloseTo((g.go || g.turn) * 0.02 / g.down, 5); last = f; }
    }
  });
});

for (const name of Object.keys(GAITS)) describe(name, () => {
  const M = measure(name);
  it('its feet land in the order of the table, once in each step, and stay where they landed', async () => {
    const m = await M; for (const [n, g] of Object.entries(GAITS[name])) {
      const c = m.clips[n]; if (!c || !c.gait) continue; expect(c.speed, n).toBeGreaterThan(gaitSpeed(g) * 0.88); expect(c.speed, n).toBeLessThan(gaitSpeed(g) * 1.12);
      c.feet.forEach((f, i) => { expect(f.lands.length, n + ' ' + f.name).toBe(1); expect(loop(f.lands[0], g.order[i]), n + ' ' + f.name + ' lands').toBeLessThan(0.09); expect(f.slip, n + ' ' + f.name + ' slips').toBeLessThan(0.03 * Math.max(m.size.x, m.size.z)); });
    }
  });
  it('nothing of its feet goes into the ground', async () => { const m = await M; for (const [n, c] of Object.entries(m.clips)) if (!c.off && !(WET[name] || []).includes(n)) for (const f of c.feet) expect(Math.min(...f.sole.filter(isFinite)), n + ' ' + f.name).toBeGreaterThan(-0.03 * m.size.y); });
  it('every movement that goes round joins up', async () => {
    const m = await M, g = rig(await open(MODELS[name].file)), most = 0.01 * Math.max(m.size.x, m.size.z); for (const [n, c] of Object.entries(g.clips)) { if ((ONCE[name] || []).includes(n)) continue; g.pose(c, 0); const a = g.bone.map(b => new THREE.Vector3().setFromMatrixPosition(b.m)); g.pose(c, c.secs); g.bone.forEach((b, i) => expect(a[i].distanceTo(new THREE.Vector3().setFromMatrixPosition(b.m)), n + ' ' + b.name).toBeLessThan(most)); }
  });
});

describe('the croc', () => {
  it('strikes no faster than it did: its jaws shut half a second in, and it comes three quarters of a metre', async () => {
    const g = rig(await open(MODELS.Croc.file)), c = g.clips.Lunge, i = g.bone.findIndex(b => b.name === 'Jaw'), body = g.bone.findIndex(b => b.name === 'Body'), open0 = [], z = []; for (let t = 0; t <= c.secs; t += 0.01) { g.pose(c, t); open0.push(2 * Math.acos(Math.min(1, Math.abs(g.bone[i].r.w)))); z.push(new THREE.Vector3().setFromMatrixPosition(g.bone[body].m).z); }
    const wide = open0.indexOf(Math.max(...open0)), shut = open0.findIndex((a, k) => k > wide && a < 0.12) / 100; expect(shut).toBeGreaterThanOrEqual(0.47); expect(shut).toBeLessThan(0.62); expect(Math.max(...z) - z[0]).toBeCloseTo(0.75, 1);
  });
  it('its tail swings less than a third of its length when it swims', async () => { const m = await measure('Croc'), s = m.sweeps.find(s => s.clip === 'Swim'); expect(s.part).toBeLessThan(0.31); expect(s.part).toBeGreaterThan(0.12); });
});

/** the animal as the game has it, but in plain Node: { g, bone, now, step } like src/models/wildlife.js, always in one movement */
async function puppet(name, clip) {
  const r = rig(await open(MODELS[name].file)), g = new THREE.Group(), inner = new THREE.Group(), list = r.bone.map(b => { const o = new THREE.Object3D(); o.name = b.name.replace('.', ''); return o; }), c = r.clips[clip]; let t = 0;
  r.bone.forEach((b, i) => (b.up < 0 ? inner : list[b.up]).add(list[i])); const set = () => { r.pose(c, t % c.secs); r.bone.forEach((b, i) => { list[i].position.copy(b.t); list[i].quaternion.copy(b.r); list[i].scale.copy(b.s); }); }; set(); g.add(inner); inner.scale.setScalar(MODELS[name].scale || 1);
  return { g, bone: n => list.find(o => o.name === n), now: () => ({ name: clip, u: t % c.secs / c.secs }), step(dt) { t += dt; set(); } };
}
describe('the layer on top (src/models/motion.js)', () => {
  it('on a bumpy slope, a foot that is down stays put and touches the ground; and it leaves no trace in the skeleton', async () => {
    for (const [name, feet] of [['Croc', ['FrontFootL', 'FrontFootR', 'BackFootL', 'BackFootR']], ['People', ['FootL', 'FootR']]]) {
      const gait = GAITS[name].Walk, m = await puppet(name, 'Walk'), b = motion(m, name), v = gaitSpeed(gait), ground = (x, z) => 0.12 * z + 0.05 * Math.sin(x * 3) + 0.04 * Math.sin(z * 2.3), was = feet.map(() => null), P = new THREE.Vector3(), plain = await puppet(name, 'Walk'); let z = 0, worst = 0, off = 0;
      m.g.rotation.order = plain.g.rotation.order = 'YXZ';
      for (let i = 0; i < 400; i++) {
        z += v / 60; m.g.position.set(0, ground(0, z), z); m.g.rotation.x = -Math.atan(0.12); b.step(1 / 60, { speed: v, near: 3, ground }); plain.g.position.copy(m.g.position); plain.g.rotation.copy(m.g.rotation); plain.step(1 / 60); m.g.updateMatrixWorld(true); plain.g.updateMatrixWorld(true);
        feet.forEach((n, k) => { const u = (m.now().u - gait.order[k] + 2) % 1; P.setFromMatrixPosition(m.bone(n).matrixWorld); if (u > (name === 'People' ? 0.1 : 0.06) && u < gait.down * (name === 'People' ? 0.55 : 0.8)) { if (was[k] && i > 80) worst = Math.max(worst, Math.hypot(P.x - was[k].x, P.z - was[k].z)); else was[k] = P.clone(); const flat = new THREE.Vector3().setFromMatrixPosition(plain.bone(n).matrixWorld), plane = m.g.position.y + (flat.z - z) * 0.12; if (i > 80) off = Math.max(off, Math.abs(P.y - ground(P.x, P.z) - (flat.y - plane))); if (!was[k]) was[k] = P.clone(); } else was[k] = null; });
      }
      expect(worst, 'slips').toBeLessThan(0.03); expect(off, 'above or under the ground').toBeLessThan(0.05);
      // turned off, it is exactly the recording again
      b.state.on = false; b.step(1 / 60, { speed: v, near: 3, ground }); plain.step(1 / 60); for (const n of ['Neck', 'Head', 'Chest', 'Tail3', ...feet].filter(n => m.bone(n))) expect(Math.abs(m.bone(n).quaternion.dot(plain.bone(n).quaternion)), n).toBeGreaterThan(0.999999);
    }
  });
  it('it looks at you, but never turns its head further than it can; and it blinks', async () => {
    const m = await puppet('Croc', 'Idle'), b = motion(m, 'Croc'), dir = () => { m.g.updateMatrixWorld(true); return new THREE.Vector3(0, 0, 1).applyQuaternion(m.bone('Head').getWorldQuaternion(new THREE.Quaternion())); }; const a0 = dir(); for (let i = 0; i < 120; i++) b.step(1 / 30, { near: 5, look: { x: 6, y: 1, z: 6 } }); const a = dir(); expect(Math.atan2(a.x, a.z)).toBeGreaterThan(Math.atan2(a0.x, a0.z) + 0.4); expect(Math.atan2(a.x, a.z)).toBeLessThan(1.05);
    let shut = 0; for (let i = 0; i < 30 * 60; i++) { b.step(1 / 30, { near: 5 }); if (m.bone('LidL').scale.x > 0.8) shut++; } expect(shut).toBeGreaterThan(3); expect(shut).toBeLessThan(200);
  });
});
