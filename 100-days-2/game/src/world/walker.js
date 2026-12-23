// The legs of a wild animal on land: it goes somewhere, round what stands in its way, never into the water, with its feet where they belong.
// Who it is and what it wants is decided by whoever owns it (hens.js, wallabies.js, goanna.js, cassowary.js, crabs.js).
//   const w = walker('Hen', { wide: 0.15 });  w.come();  w.put(x, z, yaw);  w.walk(x, z, pace, dt) is true when it is there;  w.show(dt, { look })
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { motion } from '../models/motion.js';
import { collide } from './collision.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';

const COME = 110, CLOSE = 26, SHADE = 30;   // metres: its model is read when you are this near; it moves every frame nearer than this; and it casts a shadow
/** wide: how much room it needs; seen: from how far; round: how fast it turns, in radians a second; speed: how fast it gets going; slope: it tips with the
 *  ground; size: against the model; deep: how deep a water it still walks in; ok(x, z): where it may go, besides that */
function walker(kind, { wide = 0.2, seen = 70, round = 4, speed = 5, slope = false, size = 1, deep = -0.10, ok = () => true } = {}) {
  let waiting = false; const dry = (x, z) => heightAt(x, z) > seaLevel() - deep; const free = (x, z) => dry(x, z) && ok(x, z) && (([a, b]) => Math.hypot(a - x, b - z) < 0.03)(collide(x, z, wide));
  const W = {
    kind, g: null, m: null, b: null, x: 0, y: 0, z: 0, up: 0, yaw: 0, v: 0, turn: 0, near: 1e9, stuck: 0, side: 1, sideT: 0, late: 0, busy: false, hide: false, size, then: null, skins: [], hold: null,
    /** reads the model when you come near. true when it is there */
    come() { if (W.m) return true; if (!waiting && W.near < COME) { waiting = true; loadWildlife([kind]).then(() => { W.m = wildlife(kind); if (!W.m) return; W.b = motion(W.m, kind); W.g = W.m.g; W.g.rotation.order = 'YXZ'; W.g.visible = false; W.g.scale.setScalar(W.size); W.g.traverse(o => { if (o.isMesh) W.skins.push(o); }); R.scene.add(W.g); if (W.then) W.then(W); }); } return false; },
    put(x, z, yaw) { W.x = x; W.z = z; W.y = heightAt(x, z); if (yaw !== undefined) W.yaw = yaw; W.v = 0; W.stuck = 0; W.busy = false; if (W.m) { W.m.play(null); W.b.moved(); } },
    far: (x, z) => Math.hypot(W.x - x, W.z - z), free,
    /** which way to go, round whatever stands there. It keeps to the side it took */
    steer(to, l, dt) {
      const go = a => free(W.x + Math.sin(a) * l, W.z + Math.cos(a) * l); if (W.sideT > 0) W.sideT -= dt; if (go(to)) return to;
      const s = W.sideT > 0 ? W.side : 1; for (const a of [0.5, 0.9, 1.3, 1.7, 2.2]) for (const k of W.sideT > 0 ? [s] : [s, -s]) if (go(to + a * k)) { W.side = k; W.sideT = 1.5; return to + a * k; } W.side = -s; W.sideT = 1; return to;
    },
    /** off to (x, z). true when it is there (nearer than near), or can't get nearer */
    walk(x, z, pace, dt, near = 0.25) {
      const dx = x - W.x, dz = z - W.z, l = Math.hypot(dx, dz); if (l < near) return true; if (W.busy) return false;
      const to = W.steer(Math.atan2(dx, dz), Math.min(l, Math.max(0.5 * W.size, pace * 0.35)), dt), off = angDiff(W.yaw, to), top = Math.abs(off) > 1.3 ? 0 : pace * (1 - 0.5 * Math.abs(off)) * Math.min(1, 0.35 + (l - near) / (pace * 0.7)), most = round * (1 + pace * 0.15); W.v += clamp(top - W.v, -dt * speed * 1.6, dt * speed);
      W.turn = clamp(off * 6, -most, most); W.yaw += clamp(off, -Math.abs(W.turn) * dt, Math.abs(W.turn) * dt); const nx = W.x + Math.sin(W.yaw) * W.v * dt, nz = W.z + Math.cos(W.yaw) * W.v * dt, x0 = W.x, z0 = W.z;
      if (dry(nx, nz) && ok(nx, nz) || !dry(W.x, W.z) || !ok(W.x, W.z)) { const c = collide(nx, nz, wide); W.x = c[0]; W.z = c[1]; } else W.v = 0;
      const gone = Math.hypot(W.x - x0, W.z - z0) / Math.max(dt, 1e-4); W.v = Math.min(W.v, gone * 1.5 + 0.05); if (gone < pace * 0.15) { W.stuck += dt; if (W.stuck > 1.6) { W.stuck = 0; return true; } } else W.stuck = Math.max(0, W.stuck - dt); return false;
    },
    /** turn on the spot. true when it looks that way */
    face(to, dt, near = 0.2) { const off = angDiff(W.yaw, to); if (Math.abs(off) < near) return true; if (W.busy) return false; W.v = 0; W.turn = clamp(off * 4, -round * 0.7, round * 0.7); W.yaw += clamp(off, -Math.abs(W.turn) * dt, Math.abs(W.turn) * dt); return false; },
    you: () => Math.atan2(G.p.x - W.x, G.p.z - W.z),
    /** what it does when it stands still */
    still(n) { if (W.m) W.m.still(n); },
    /** a movement, once, and then this */
    once(n, then) { if (W.busy) return; if (!W.m || W.near > 40) { if (then) then(); return; } W.busy = true; W.v = 0; W.m.play(n, { once: true, then: () => { W.busy = false; if (W.m) W.m.play(null); if (then) then(); } }); },
    /** at the start of a frame */
    begin() { W.near = Math.hypot(G.p.x - W.x, G.p.z - W.z); W.turn = 0; W.was = [W.x, W.z]; },
    /** at the end of it: put it there, and move its bones. o: see motion.js */
    show(dt, o = {}) {
      if (!W.come()) return; const g = W.g, on = !W.hide && W.near < seen; if (g.visible !== on) { g.visible = on; if (on) W.b.moved(); } if (!on) return; if (W.was && Math.hypot(W.x - W.was[0], W.z - W.was[1]) < 1e-5) W.v = 0;
      const shade = W.near < SHADE; if (shade !== W.shade) { W.shade = shade; for (const o of W.skins) o.castShadow = shade; }
      const y = heightAt(W.x, W.z) + W.up; W.y += (y - W.y) * (Math.abs(y - W.y) > 1.5 ? 1 : Math.min(1, dt * 14)); g.position.set(W.x, W.y, W.z); g.rotation.y = W.yaw;
      if (slope) { const l = 0.35 * W.size, a = heightAt(W.x + Math.sin(W.yaw) * l, W.z + Math.cos(W.yaw) * l), c = heightAt(W.x - Math.sin(W.yaw) * l, W.z - Math.cos(W.yaw) * l); g.rotation.x += (-Math.atan2(a - c, l * 2) - g.rotation.x) * Math.min(1, dt * 8); }
      if (W.hold) W.hold(g);
      W.late += dt; if (W.near > CLOSE && W.late < 0.066) return; W.b.step(Math.min(W.late, 0.12), { speed: W.busy ? 0 : W.v / W.size, turn: W.v > 0.05 ? 0 : W.turn, near: W.near, ground: W.up > 0.02 ? null : heightAt, ...o }); W.late = 0;
    }
  };
  return W;
}
export { walker };
