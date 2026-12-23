// What everything that swims has in common: it goes where it is pointed, leans into its bends, noses up and down as it climbs and sinks, and never swims into
// water that is too shallow for it. The animals themselves: turtle.js, dolphins.js.
import { angDiff, clamp } from '../core/math.js';
import { seaDepth, seaLevel } from './sea.js';
import { heightAt } from './terrain.js';

const TRY = [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1];
/** deep: the water it needs; turn: radians a second at most; quick: how fast it gets up to speed; steep: how steeply it climbs and sinks */
function swimmer({ deep = 1, turn = 1, quick = 1, steep = 0.6, low = 0.4 } = {}) {
  return {
    x: 0, y: 0, z: 0, yaw: 0, v: 0, vy: 0, pitch: 0, roll: 0, bend: 0,
    /** one frame: turn to yaw, at this pace, towards height y */
    swim(dt, yaw, pace, y, hard = 1) {
      const s = this, l = 0.8 + s.v * 0.9, at = a => seaDepth(s.x + Math.sin(a) * l, s.z + Math.cos(a) * l); let want = yaw; if (at(want) <= deep) { let best = -9; for (const a of TRY) { const d = at(yaw + a); if (d > deep) { want = yaw + a; break; } if (d > best) { best = d; want = yaw + a; } } }   // (nowhere deep enough: to the deepest)
     
      s.v += (pace - s.v) * Math.min(1, dt * quick * hard); const off = angDiff(s.yaw, want), k = clamp(off * 1.8, -turn * hard, turn * hard); s.bend += (k - s.bend) * Math.min(1, dt * 3 * hard); s.yaw += s.bend * dt;
      const nx = s.x + Math.sin(s.yaw) * s.v * dt, nz = s.z + Math.cos(s.yaw) * s.v * dt; if (seaDepth(nx, nz) > deep * 0.85 || seaDepth(nx, nz) > seaDepth(s.x, s.z)) { s.x = nx; s.z = nz; } else s.v *= 1 - Math.min(1, dt * 4);
      const least = heightAt(s.x, s.z) + low, to = clamp((Math.max(least, y) - s.y) * 1.2, -steep * Math.max(0.35, s.v), steep * Math.max(0.35, s.v)); s.vy += (to - s.vy) * Math.min(1, dt * 2.5 * hard); s.y = Math.max(least - 0.05, s.y + s.vy * dt);
      s.pitch += (-Math.atan2(s.vy, Math.max(0.5, s.v)) - s.pitch) * Math.min(1, dt * 3); s.roll += (clamp(-s.bend * 0.6, -0.5, 0.5) - s.roll) * Math.min(1, dt * 3);
    },
    put(g) { g.position.set(this.x, this.y, this.z); g.rotation.set(this.pitch, this.yaw, this.roll); },
    top: seaLevel
  };
}
export { swimmer };
