import { describe, it, expect } from 'vitest';
import { SAND, newBoat, stepBoat, humpSpeed } from '../../src/game/boat.js';
import { BOATS, MOTOR_SIZES } from '../../src/data/boats.js';

const boat = BOATS.tinny, deep = () => 5, run = (b, inp, secs, env) => { for (let t = 0; t < secs; t += 1 / 60) stepBoat(b, inp, { depth: deep, boat, top: 6, ...env }, 1 / 60); return b; };
const speed = b => Math.hypot(b.vx, b.vz);

describe('the tinny', () => {
  it('flat out, each motor settles at its own speed', () => { for (const hp of MOTOR_SIZES) { const top = boat.motors[hp].v, b = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 60, { top }); expect(speed(b), hp + ' hp').toBeCloseTo(top, 1); expect(b.z).toBeLessThan(-100); expect(Math.abs(b.x)).toBeLessThan(0.01); } });
  it('a bigger motor gets over the hump sooner; the 4 hp takes its time', () => {
    const t = top => { const b = newBoat(0, 0, 0); let n = 0; while (speed(b) < humpSpeed(boat.len) * 1.4 && n < 6000) { stepBoat(b, { gas: 1, steer: 0 }, { depth: deep, boat, top }, 1 / 60); n++; } return n / 60; };
    expect(t(6)).toBeGreaterThan(4); expect(t(6)).toBeLessThan(15); expect(t(14)).toBeLessThan(t(6) / 2);
  });
  it('the bow climbs on the way up and settles once it planes', () => { const b = newBoat(0, 0, 0); let most = 0; for (let i = 0; i < 3600; i++) { stepBoat(b, { gas: 1, steer: 0 }, { depth: deep, boat, top: 9 }, 1 / 60); most = Math.max(most, b.pitch); } expect(most).toBeGreaterThan(0.08); expect(b.pitch).toBeLessThan(most * 0.75); });
  it('steers right when told right, leans in, and slides a little', () => {
    const b = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 20, { top: 12 }); run(b, { gas: 1, steer: 1 }, 1, { top: 12 }); expect(b.yaw).toBeLessThan(-0.2); expect(b.x).toBeGreaterThan(0); expect(b.roll).toBeLessThan(-0.1);
    const heading = Math.atan2(-Math.sin(b.yaw), -Math.cos(b.yaw)), going = Math.atan2(b.vx, b.vz); expect(Math.abs(heading - going)).toBeGreaterThan(0.05);
  });
  it('hardly steers with the throttle shut', () => { const go = gas => { const b = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 20); const y = b.yaw; run(b, { gas, steer: 1 }, 1.5); return Math.abs(b.yaw - y); }; expect(go(0)).toBeLessThan(go(1) * 0.75); });
  it('coasts to a stop, and goes backwards slowly', () => { const b = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 20); run(b, { gas: 0, steer: 0 }, 25); expect(speed(b)).toBeLessThan(0.2); run(b, { gas: -1, steer: 0 }, 20); expect(b.u).toBeLessThan(-0.5); expect(b.u).toBeGreaterThan(-3.5); });
  it('stops at the shallows, and can back off again', () => {
    const depth = (x, z) => (z + 30) * 0.1, b = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 40, { depth }); expect(speed(b)).toBeLessThan(0.05); const z = b.z; expect(z).toBeGreaterThan(-28);
    run(b, { gas: -1, steer: 0 }, 6, { depth }); expect(b.z).toBeGreaterThan(z + 1);
  });
  // a beach like the game's: the sand rises 7.5 cm a metre, and the water's edge is at z = 0
  const depth = (x, z) => z * 0.075, sand = { depth, soft: () => true }, ram = (kind, top, more = {}) => { const boat = BOATS[kind], b = newBoat(0, 200, 0); run(b, { gas: 1, steer: 0 }, 60, { ...sand, boat, top, ...more }); return b; };
  it('at speed it slides up the sand and stops: the faster, the further', () => {
    const up = [6, 9, 12, 14].map(top => { const b = ram('tinny', top); expect(speed(b)).toBeLessThan(0.05); return -b.z; });   // metres past the water's edge
    up.slice(1).forEach((d, i) => expect(d).toBeGreaterThan(up[i] + 1)); expect(up[0]).toBeGreaterThan(-2); expect(up[3]).toBeGreaterThan(8); expect(up[3]).toBeLessThan(20);
    expect(-ram('kayak', 4).z).toBeLessThan(5); expect(-ram('reefer', 20).z).toBeLessThan(35);
  });
  it('slows smoothly, never bounces back, and stays put with the throttle open', () => {
    const b = newBoat(0, 60, 0); let last = 60, was = 0, worst = 0; for (let i = 0; i < 3600; i++) { stepBoat(b, { gas: 1, steer: 0 }, { ...sand, boat, top: 14 }, 1 / 60); expect(b.z).toBeLessThanOrEqual(last + 1e-9); if (b.slide > 1) worst = Math.max(worst, was - speed(b)); last = b.z; was = speed(b); }
    expect(worst).toBeLessThan(0.3); const z = b.z; run(b, { gas: 1, steer: 0 }, 5, { ...sand, top: 14 }); expect(z - b.z).toBeLessThan(0.05);
  });
  it('a slow nudge only touches the sand; rock and steep banks still stop it dead', () => {
    const b = newBoat(0, 8, 0); b.vz = -SAND.from * 0.9; run(b, { gas: 0, steer: 0 }, 10, sand); expect(b.z).toBeGreaterThan(5.5);
    expect(ram('tinny', 14, { soft: () => false }).z).toBeGreaterThan(5); expect(ram('tinny', 14, { depth: (x, z) => z * 0.6 }).z).toBeGreaterThan(1.5);
  });
  it('can be backed off again after a slow landing', () => { const b = ram('tinny', 6), z = b.z; run(b, { gas: -1, steer: 0 }, 25, { ...sand, top: 6 }); expect(b.z).toBeGreaterThan(z + 5); });
  it('left dry by the tide it cannot drive off across the sand', () => { const b = run(newBoat(0, 0, 0), { gas: 1, steer: 0.4 }, 10, { depth: () => -0.5 }); expect(Math.hypot(b.x, b.z)).toBe(0); expect(b.aground).toBe(true); });
  it('the same at any frame rate, near enough', () => { const go = dt => { const b = newBoat(0, 0, 0); for (let t = 0; t < 30; t += dt) stepBoat(b, { gas: 1, steer: 0.2 }, { depth: deep, boat, top: 9 }, dt); return b; }; const a = go(1 / 120), c = go(1 / 30); expect(Math.abs(speed(a) - speed(c))).toBeLessThan(0.3); });
});

describe('the kayak', () => {
  const k = BOATS.kayak, env = { boat: k, top: k.motors[0].v };
  it('settles at 4 m/s, getting most of the way in ten seconds, and never lifts its bow', () => { const b = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 10, env); expect(speed(b)).toBeGreaterThan(3); expect(b.pitch).toBeLessThan(0.01); run(b, { gas: 1, steer: 0 }, 50, env); expect(speed(b)).toBeCloseTo(4, 1); });
  it('turns on the spot, and floats where the tinny can\'t', () => { const b = run(newBoat(0, 0, 0), { gas: 0, steer: 1 }, 3, env); expect(b.yaw).toBeLessThan(-1.5); expect(speed(b)).toBeLessThan(0.1); expect(k.draft).toBeLessThan(BOATS.tinny.draft / 2); const c = run(newBoat(0, 0, 0), { gas: 1, steer: 0 }, 5, { ...env, depth: () => 0.2 }); expect(speed(c)).toBeGreaterThan(2); });
});
