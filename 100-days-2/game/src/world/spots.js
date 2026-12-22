// What kind of fishing water this is: 'creek', 'falls', 'river', 'mangrove', 'beach', 'headland', 'reef', 'deep' or 'outer' (SPOTS in
// src/data/fish.js), and how close the nearest snag is.
import { RIVERS, ESTUARY, OUTER } from '../data/coast.js';
import { DECKS } from '../player/movement.js';
import { SPOTS } from '../data/fish.js';
import { REEF, inland, rockAt, pondAt, gutterAt, heightAt } from './terrain.js';
import { FALLS } from '../gfx/creek.js';
import { AT } from '../data/stories.js';
import { HALF, GRID, CELL } from '../core/constants.js';
import { nodeNear } from './gathering.js';

/** beside the big fallen tree, or Nev's old boat */
const byLog = (x, z) => Math.abs(x - AT.log.x) < 6 && Math.abs(z - AT.log.z) < 13, byHull = (x, z) => Math.hypot(x - AT.hull.x, z - AT.hull.z) < 9;
const reefAt = (x, z) => { const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); return i < 0 || j < 0 || i > GRID || j > GRID ? 0 : REEF[j * (GRID + 1) + i]; };
const OUTER_X = OUTER.x - 150;   // the outer reef and everything past it
const KIND = ['river', 'creek', 'mangrove', 'mangrove'];   // of each river in RIVERS
/** which river this is in: its kind, or null */
function riverAt(x, z) {
  let best = null, near = 10;   // metres past its bank (tides and bends make the real edge a little ragged)
  RIVERS.forEach((r, i) => { for (let k = 0; k < r.pts.length - 1; k++) {
    const [ax, az, aw] = r.pts[k], [bx, bz, bw] = r.pts[k + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t) - (aw + (bw - aw) * t);
    if (d < near) { near = d; best = KIND[i]; }
  } });
  return best;
}
function spotAt(x, z) {
  if (pondAt(x, z) > FALLS.foot + 1) return 'falls';
  if (x > OUTER_X) return 'outer';
  if (reefAt(x, z) > 0.3) return 'reef';
  const e = inland(x, z), river = e > -30 || x < -60 ? riverAt(x, z) : null; if (river === 'river' && x < 60 || river && river !== 'river') return river;
  const [ex, ez, ew, eh] = ESTUARY; if (((x - ex) / ew) ** 2 + ((z - ez) / eh) ** 2 < 1.05) return 'mangrove';
  if (e > -110 && (Math.abs(z - 900) < 150 || z < -560)) return 'headland';   // the point in the south, and the wild northern shore
  return e > -75 ? 'beach' : 'deep';
}
/** how near the snags are, 0 to 1: mangrove roots and jetty posts count wherever you find them */
function coverAt(x, z) {
  let c = SPOTS[spotAt(x, z)].cover; nodeNear(x, z, 9, n => { if (n.t === 'mangrove' || n.t === 'greymangrove' || n.t === 'boulder' || n.t === 'log') c = Math.max(c, 0.9); });
  if (byLog(x, z) || byHull(x, z)) c = Math.max(c, 0.9);
  for (const d of DECKS) if (x > d.x0 - 7 && x < d.x1 + 7 && z > d.z0 - 7 && z < d.z1 + 7) c = Math.max(c, 0.8);
  return c;
}
/** good water: where fish wait, and why. Returns [how much better, the reason] */
function holdAt(x, z) {
  const s = spotAt(x, z), h = heightAt(x, z);
  if (byHull(x, z)) return [1.4, 'there is an old boat to hide under']; if (byLog(x, z)) return [1.35, 'there is a big sunken tree to hide under'];
  if (s === 'creek' && Math.hypot(x - FALLS.x, z - FALLS.z) < 22) return [1.5, 'the waterfall washes food down here'];
  if (s === 'river' && h < -4.2) return [1.45, 'this is a deep hole, and big fish like those'];
  let log = false; nodeNear(x, z, 5, n => { if (n.t === 'log') log = true; }); if (log) return [1.35, 'there is a sunken log to hide under'];
  if (s === 'river' && rockAt(x, z) > 0.3) return [1.3, 'the river squeezes over a bar of rock'];
  if (s === 'beach' && gutterAt(x, z) > 0.4) return [1.35, 'this is a gutter, a deeper channel along the beach'];
  if (s === 'headland' && rockAt(x + 5, z) + rockAt(x - 7, z) > 0.5) return [1.25, 'the flat rocks drop off into deep water'];
  if (s === 'outer' && reefAt(x, z) < 0.3 && [[25, 0], [-25, 0], [0, 25], [0, -25]].some(([a, b]) => reefAt(x + a, z + b) > 0.5)) return [1.4, 'the reef drops away into the deep here'];
  return [1, ''];
}
export { spotAt, coverAt, holdAt, reefAt };
