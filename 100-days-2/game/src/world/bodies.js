// Solid bodies for things that move: a croc, and later the others. collide() only knows things that never move.
// Each body has one to four circles along its back. They only push you, gently, and there is no height limit, so nobody can stand on one.
//   const b = body(() => [[x, z, r], ...] or null);   null, or b.off: it isn't there
import { G, R } from '../state.js';
import { collide } from './collision.js';

const ALL = [], YOU = 0.42, NEAR = 6, PUSH = 2;   // your own radius; metres; the most metres a second it pushes you
function body(circles, o = {}) { const b = { circles, off: false, ...o }; ALL.push(b); return b; }
const each = (x, z, f) => { for (const b of ALL) { if (b.off) continue; const l = b.circles(); if (l) for (const [cx, cz, r] of l) if (Math.abs(cx - x) < NEAR && Math.abs(cz - z) < NEAR) f(cx, cz, r + YOU, b); } };
const OUT = [0, 0];
/** you want to go from (x, z) to (nx, nz): where that really ends. You can walk along a body and out of it, never further in */
R.solid = (x, z, nx, nz) => {
  each(x, z, (cx, cz, r) => {
    const ox = x - cx, oz = z - cz, was = Math.hypot(ox, oz), dx = nx - cx, dz = nz - cz, d = Math.hypot(dx, dz), least = Math.min(r, was); if (d >= least && dx * ox + dz * oz > 0 || was < 1e-4) return;
    const [ux, uz, l] = d > 1e-4 && dx * ox + dz * oz > 0 ? [dx, dz, d] : [ox, oz, was]; nx = cx + ux / l * least; nz = cz + uz / l * least;
  });
  OUT[0] = nx; OUT[1] = nz; return OUT;
};
/** every frame, after everything has moved: if one came to you, it moves you out of the way, but never through a wall (then b.stuck(x, z) tells it) */
function updateBodies(dt) {
  const p = G.p; if (!ALL.length || R.aboard || R.ride || R.dive || R.cinematic) return; let most = PUSH * dt;
  each(p.x, p.z, (cx, cz, r, b) => {
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), k = Math.min(r - d, most); if (k <= 0) return; most -= k; const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0, q = collide(p.x + ux * k, p.z + uz * k, YOU);
    if (Math.hypot(q[0] - cx, q[1] - cz) > d + k * 0.3) { p.x = q[0]; p.z = q[1]; } else if (b.stuck) b.stuck(p.x, p.z);
  });
}
export { body, updateBodies };
