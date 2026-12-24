// Trees, rocks, plants and pickups: types, placement (world RNG), instanced meshes.

import '../data/buildings.js';   // load order: runs after this
import * as THREE from 'three';
import { TAU } from '../core/math.js';
import { wr, wrr } from '../core/rng.js';
import { hash2, vnoise } from '../core/noise.js';
import { box, cyl, cone, ico, sph, part, merge } from '../core/geometry.js';
import { windShadow, MAT_VC, MAT_GLOW } from '../gfx/core.js';
import { R } from '../state.js';
import { HALF, GRID, CELL } from '../core/constants.js';
import { DRY, HGT, START, inland, sandAt, mudAt, woodAt, heightAt, slopeAt, dryAt, pondAt, rockAt, lushAt, creekAt, trace } from './terrain.js';
import { RIVERS, HEAD, TINS } from '../data/coast.js';
import { CROCS } from '../data/estuary.js';
import { shCell, addCollider } from './collision.js';
import { TOWN } from '../data/town.js';
import { ROOM as MUSEUM_ROOM } from '../data/museum.js';
import { gfxNodeMat } from '../gfx/grass.js';


/* =========================================================================
   04_nodes: trees, rocks, plants and pickups — placement, instancing, gathering
   cls: tree (axe) | rock (pickaxe) | pick (hands) | stay (hands, plant remains) | scenery (only to look at)
   tall: a real tree, with a crown overhead (the map marks them, and leaves fall from them)
   What grows round Cairns, and where: BUILD-NOTES.md, "The trees"
   ========================================================================= */
const wooden = (n, col) => ({ n, cls: 'tree', tall: 1, hp: 6, col, aim: 1.5, drops: { wood: 5, stick: 2 }, respawn: 5, xp: 3 }), leftAlone = (n, col, tall) => ({ n, cls: 'scenery', tall, col, drops: {} });
const NT = {
  ash: wooden('Moreton Bay Ash', 0.36), paperbark: wooden('Paperbark', 0.42), casuarina: wooden('Casuarina', 0.36),
  beautyleaf: leftAlone('Beauty Leaf Tree', 0.5, 1), pandanus: leftAlone('Pandanus', 0.45),
  mangrove: leftAlone('Stilt Mangrove', 0.5, 1), greymangrove: leftAlone('Grey Mangrove', 0.36, 1),   // protected in Queensland: you leave them alone
  fig: leftAlone('Rainforest Tree', 0.62, 1), strangler: leftAlone('Strangler Fig', 0.95, 1),          // so is the rainforest
  kingpalm: leftAlone('King Palm', 0.2), fanpalm: leftAlone('Fan Palm', 0.12), treefern: leftAlone('Tree Fern', 0.16), fern: leftAlone('Fern'), sapling: leftAlone('Young Tree'),
  log: { n: 'Fallen Tree', cls: 'scenery', drops: {} },
  palm: { n: 'Palm Tree', cls: 'stay', col: 0.3, aim: 1.6, verb: 'Shake down a coconut', drops: { coconut: 1 }, respawn: 2, xp: 1 },
  bush: { n: 'Lilly Pilly Bush', cls: 'stay', aim: 0.6, verb: 'Pick berries', drops: { berries: 3 }, respawn: 3, xp: 1 },
  boulder: { n: 'Boulder', cls: 'rock', hp: 4, col: 0.85, aim: 0.6, drops: { stone: 3 }, bonus: ['flint', 0.45], respawn: 7, xp: 3 },
  reed: { n: 'Reeds', cls: 'pick', aim: 0.6, verb: 'Gather fibre', drops: { fibre: 2 }, respawn: 3, xp: 1 },
  sticks: { n: 'Sticks', cls: 'pick', aim: 0.1, verb: 'Pick up sticks', drops: { stick: 2 }, respawn: 3, xp: 1 },
  stones: { n: 'Loose Stones', cls: 'pick', aim: 0.1, verb: 'Pick up stones', drops: { stone: 2 }, respawn: 4, xp: 1 },
  flintp: { n: 'Flint', cls: 'pick', aim: 0.1, verb: 'Pick up flint', drops: { flint: 1 }, respawn: 4, xp: 1 },
  herb: { n: 'Healing Herb', cls: 'pick', aim: 0.2, verb: 'Pick herb', drops: { herb: 1 }, respawn: 4, xp: 1 }
};
const NODES = [];
const NODE_MESH = {};
const _white = new THREE.Color(1, 1, 1);
/** a simple tree: the shape that is drawn if the real ones can't load. h: how high its crown is, r: how wide */
const simple = (h, r, trunk, leaf, flat = 0.8) => [merge([part(cyl(0.12, 0.3, h, 6), trunk, [0, h / 2, 0]), part(ico(r, 1), leaf, [0, h, 0], null, [1, flat, 1], 0.09)])];

function nodeGeos() {
  const g = {};
  // (simple shapes, all of these: src/gfx/nature.js draws the real ones)
  g.ash = simple(7, 2.6, 0xcfc8b8, 0x6f8a4a); g.paperbark = simple(5.6, 2.1, 0xe6dccb, 0x5c7f42, 1.3); g.casuarina = simple(6, 2.1, 0x6b5a48, 0x72835a, 1.5); g.beautyleaf = simple(4.4, 3.2, 0x5e5042, 0x3c6b34, 0.6);
  g.greymangrove = simple(4.7, 2.4, 0xb5b0a4, 0x6b8a52); g.fig = simple(11, 3.6, 0x8a8272, 0x3a7a34); g.strangler = simple(8.4, 4, 0x8f8574, 0x2f6a30); g.kingpalm = simple(9, 1.6, 0xa09a8c, 0x4f9a3f, 0.5);
  g.treefern = simple(2.7, 1.2, 0x4f3f30, 0x4f8f3a, 0.35); g.pandanus = simple(3.2, 1.2, 0x8f8068, 0x6f8f4a); g.sapling = simple(1.4, 0.8, 0x5e5042, 0x3f7a34);
  // a mangrove stands on arching roots, so the tide runs in and out underneath
  const roots = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.75 + (i % 3) * 0.28; roots.push(part(cyl(0.035, 0.05, 1.5, 5), 0x54483a, [Math.cos(a) * r * 0.62, 0.55, Math.sin(a) * r * 0.62], [Math.sin(a) * 0.55 * r, 0, -Math.cos(a) * 0.55 * r])); }
  g.mangrove = [merge([part(cyl(0.2, 0.3, 1.8, 6), 0x54483a, [0, 1.4, 0]), part(ico(1.9, 1), 0x4a8c38, [0, 3.0, 0], null, [1, 0.6, 1], 0.09), ...roots])];
  g.fern = [merge(Array.from({ length: 7 }, (_, i) => part(box(0.9, 0.03, 0.2), 0x3f8f3a, [Math.cos(i * 0.9) * 0.42, 0.35, -Math.sin(i * 0.9) * 0.42], [0, i * 0.9, 0.25])))];
  g.fanpalm = simple(2.8, 1, 0x6b5a42, 0x4e9a3a, 0.4); g.log = [fallenLog()];
  const leaves = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; leaves.push(part(box(2.1, 0.07, 0.55), i % 2 ? 0x4f9a3f : 0x5fae48, [0.62 + Math.cos(a) * 0.95, 4.42, -Math.sin(a) * 0.95], [0, a, -0.42])); }
  g.palm = [merge([part(cyl(0.17, 0.22, 1.7, 6), 0x9a7a52, [0.03, 0.85, 0], [0, 0, -0.06]), part(cyl(0.15, 0.17, 1.6, 6), 0x8f7049, [0.2, 2.35, 0], [0, 0, -0.16]), part(cyl(0.13, 0.15, 1.5, 6), 0x9a7a52, [0.47, 3.75, 0], [0, 0, -0.24]), ...leaves]),
  merge([part(sph(0.17, 6, 5), 0x6b4a2b, [0.45, 4.25, 0.18]), part(sph(0.17, 6, 5), 0x5e4126, [0.78, 4.22, -0.1]), part(sph(0.16, 6, 5), 0x6b4a2b, [0.6, 4.18, -0.25])])];
  const bz = []; const bp = [[0.1, 0.95, 0.35], [0.62, 0.7, 0.45], [-0.45, 0.8, 0.3], [0.5, 0.75, -0.35], [-0.2, 1.0, -0.2], [-0.62, 0.55, -0.1], [0.3, 0.5, 0.68], [0.85, 0.5, 0.05]];
  for (const p of bp) bz.push(part(sph(0.1, 6, 4), 0xe2334c, p, null, null, 0.1));
  g.bush = [merge([part(ico(0.75, 0), 0x3c7c38, [0, 0.55, 0], [0.4, 0.3, 0], null, 0.1), part(ico(0.55, 0), 0x468a3d, [0.55, 0.42, 0.22], [0.1, 0.9, 0.3], null, 0.1), part(ico(0.55, 0), 0x357034, [-0.45, 0.45, -0.25], [0.7, 0.1, 0.2], null, 0.1)]), merge(bz)];
  g.boulder = [merge([part(ico(1, 0), 0x8b8b87, [0, 0.45, 0], [0.4, 0.2, 0.1], [1.15, 0.78, 0.98], 0.13), part(ico(0.55, 0), 0x7e7e7b, [0.85, 0.25, 0.4], [0.9, 0.5, 0.2], [1, 0.8, 1], 0.13)])];
  const rd = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.1 + (i % 3) * 0.12, h = 1.2 + (i % 4) * 0.22; rd.push(part(cone(0.05, h, 4), i % 2 ? 0xa3b356 : 0x8ea248, [Math.cos(a) * r, h / 2, Math.sin(a) * r], [Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12])); if (i % 2 === 0) rd.push(part(box(0.07, 0.24, 0.07), 0x6b4a2b, [Math.cos(a) * r, h * 0.92, Math.sin(a) * r])); }
  g.reed = [merge(rd)];
  g.sticks = [merge([part(box(1.0, 0.07, 0.08), 0x7a5632, [0, 0.05, 0], [0, 0.3, 0]), part(box(0.9, 0.07, 0.07), 0x6b4a2b, [0.05, 0.1, 0.05], [0, -0.7, 0.05]), part(box(0.8, 0.06, 0.07), 0x86603a, [-0.05, 0.14, -0.02], [0, 1.4, -0.04])])];
  g.stones = [merge([part(ico(0.2, 0), 0x9a9a96, [0, 0.12, 0], [0.3, 0, 0.5], [1.2, 0.8, 1], 0.12), part(ico(0.16, 0), 0x86868a, [0.3, 0.1, 0.12], [0.8, 0.2, 0], null, 0.12), part(ico(0.14, 0), 0xa3a39e, [-0.12, 0.08, 0.28], [0.1, 0.6, 0.3], null, 0.12)])];
  g.flintp = [merge([part(cone(0.16, 0.26, 3), 0x2f353b, [0, 0.1, 0], [1.2, 0.3, 0.2]), part(cone(0.12, 0.2, 3), 0x4a535c, [0.2, 0.08, 0.1], [1.4, 1.2, 0])])];
  g.herb = [merge([part(cyl(0.02, 0.03, 0.4, 4), 0x3f8a3c, [0, 0.2, 0]), part(ico(0.11, 0), 0xff6fae, [0, 0.45, 0]), part(box(0.26, 0.03, 0.1), 0x4a9a44, [0.1, 0.16, 0], [0, 0.4, 0.4]), part(box(0.26, 0.03, 0.1), 0x4a9a44, [-0.1, 0.22, 0.03], [0, -0.5, -0.4])])];
  return g;
}

/** a tree that fell in: the trunk along x, 5 m long, with the stumps of its branches and its roots */
function fallenLog() {
  const c = [0x6f6250, 0x635746, 0x7b6d59], out = [part(cyl(0.2, 0.27, 2.7, 9), c[0], [-1.2, 0.22, 0], [0, 0, Math.PI / 2 - 0.04]), part(cyl(0.13, 0.2, 2.6, 8), c[1], [1.4, 0.28, 0.08], [0, 0.06, Math.PI / 2 - 0.03])];
  for (const [x, l, a, b] of [[0.3, 1.5, 0.5, 0.35], [1.0, 1.7, -0.7, -0.2], [1.8, 1.3, 0.35, -0.5], [2.4, 1.0, -0.4, 0.5], [-0.5, 0.9, -0.9, 0.1]]) out.push(part(cyl(0.025, 0.065, l, 6), c[2], [x + Math.sin(b) * l * 0.4, 0.3 + Math.cos(a) * l * 0.45, Math.sin(a) * l * 0.45], [a, 0, -b]));
  for (let i = 0; i < 7; i++) { const a = i * 0.9; out.push(part(cone(0.06, 0.8, 5), c[i % 3], [-2.65, 0.22 + Math.sin(a) * 0.34, Math.cos(a) * 0.34], [Math.cos(a) * 1.35, 0, -Math.sin(a) * 0.2 + 0.5])); }
  return merge(out);
}

function placeNodes(scene) {
  const occ = new Set();
  const free = (x, z, sp) => { const k = Math.floor(x / sp) * 4096 + Math.floor(z / sp); if (occ.has(k)) return false; occ.add(k); return true; };
  const add = (t, x, z, s, ry) => { NODES.push({ t, x, z, y: heightAt(x, z), s: s || 1, ry: ry === undefined ? wr() * TAU : ry, hp: NT[t].hp || 1, gone: false }); };
  /** the grid points where ok(x, z, h) says this could grow, then `count` of them picked at random */
  const scatter = (t, count, ok, smin, smax, sp) => {
    const at = []; for (let v = 0; v < HGT.length; v++) { const h = HGT[v]; if (h < -0.4) continue; const x = -HALF + (v % (GRID + 1)) * CELL, z = -HALF + Math.floor(v / (GRID + 1)) * CELL; if (Math.abs(x) < HALF - 12 && Math.abs(z) < HALF - 12 && ok(x, z, h)) at.push(v); }
    let placed = 0;
    for (let tries = 0; at.length && placed < count && tries < count * 8; tries++) {
      const v = at[Math.floor(wr() * at.length)], x = -HALF + (v % (GRID + 1) + wrr(-0.5, 0.5)) * CELL, z = -HALF + (Math.floor(v / (GRID + 1)) + wrr(-0.5, 0.5)) * CELL;
      if (!ok(x, z, heightAt(x, z)) || !free(x, z, sp || 2.4) || clear(x, z)) continue;   // ok again: it may have moved downhill, under the tide line
      add(t, x, z, wrr(smin || 0.85, smax || 1.3)); placed++;
    }
  };
  const clear = (x, z) => TINS.some(t => Math.hypot(t.x + 3 - x, t.z - z) < 8) || x > TOWN.x0 && x < TOWN.x1 && z > TOWN.z0 && z < TOWN.z1 || Math.abs(x - START.x) < 9 && z <= TOWN.z0 && z > TOWN.z0 - 68;   // the town, and a clear view down the jetty
  const dry = f => (x, z, h) => dryAt(x, z, h) && f(x, z, h), back = (x, z) => 1 - sandAt(x, z);   // dry: above the highest tide; back: 1 behind the beach
  // along the back of the beach: casuarinas in front, then beauty leaf, pandanus and coconut palms. (The cay on the outer reef stays bare)
  const front = (from, to) => dry((x, z) => { const e = inland(x, z); return e > from && e < to && mudAt(x, z) < 0.2 && x < 700; });
  scatter('beautyleaf', 170, front(27, 50), 0.8, 1.2, 11);
  scatter('casuarina', 620, front(23, 46), 0.75, 1.25, 5);
  scatter('pandanus', 420, front(24, 66), 0.75, 1.2, 4);
  scatter('palm', 700, dry((x, z) => { const e = inland(x, z); return e > 25 && e < 62 && mudAt(x, z) < 0.2; }), 0.9, 1.35, 5);
  // open bush: paperbarks where the ground is low and damp, Moreton Bay ash everywhere else
  const bush = (x, z) => lushAt(x, z) < 0.3 + hash2(z | 0, x | 0) * 0.4 && woodAt(x, z) > 0.2 + hash2(x | 0, z | 0) * 0.7 && slopeAt(x, z) < 0.9, damp = (x, z, h) => h < 4.4 + (vnoise(x * 0.02, z * 0.02) - 0.5) * 4;
  scatter('paperbark', 3400, dry((x, z, h) => damp(x, z, h) && bush(x, z)), 0.8, 1.35, 4.4);
  scatter('ash', 9000, dry((x, z, h) => !damp(x, z, h) && bush(x, z)), 0.8, 1.4, 5.2);
  // the mud: stilt mangroves along the water and on the low flats, grey mangroves on the higher mud behind
  const flats = (x, z, h) => mudAt(x, z) > 0.55 && h > -0.1 && h < 1.5, low = (x, z, h) => h < 0.62 + (vnoise(x * 0.03 + 9, z * 0.03) - 0.5) * 0.9;
  scatter('mangrove', 2100, (x, z, h) => flats(x, z, h) && low(x, z, h), 0.72, 1.2, 3.8);
  scatter('greymangrove', 1000, (x, z, h) => flats(x, z, h) && !low(x, z, h), 0.7, 1.2, 4.2);
  scatter('boulder', 650, dry((x, z) => back(x, z) > 0.8), 0.6, 1.8, 3);
  scatter('bush', 1500, dry((x, z) => back(x, z) > 0.6), 0.85, 1.25);
  scatter('reed', 900, dry((x, z, h) => h < 3.4 && back(x, z) > 0.4), 0.8, 1.3, 1.6);
  scatter('sticks', 1500, dry(() => true), 0.85, 1.2, 1.6);
  scatter('stones', 1100, dry(() => true), 0.85, 1.3, 1.6);
  scatter('flintp', 500, dry(() => true), 0.9, 1.3, 1.6);
  scatter('herb', 500, dry((x, z) => back(x, z) > 0.6), 0.9, 1.3, 1.6);
  // the rainforest: a high roof of tall trees, and palms, tree ferns, young trees and ferns in the shade under it
  const wet = dry((x, z) => lushAt(x, z) > 0.35 && slopeAt(x, z) < 1.1);
  scatter('strangler', 230, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 5, 0.85, 1.3, 14);
  scatter('fig', 1500, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 3.5 && creekAt(x, z) < 110, 0.75, 1.25, 5.6);
  scatter('fig', 4000, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 3.5, 0.8, 1.35, 6.4);
  scatter('kingpalm', 800, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 1.5 && creekAt(x, z) < 90, 0.7, 1.25, 4);
  scatter('fanpalm', 1100, (x, z, h) => wet(x, z, h) && creekAt(x, z) < 130, 0.8, 1.7, 3);
  scatter('treefern', 520, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 1 && creekAt(x, z) < 45, 0.7, 1.3, 3.4);
  scatter('sapling', 3200, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 2, 0.7, 1.5, 2.6);
  scatter('fern', 4200, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 0.6, 0.7, 1.5, 2);
  scatter('fern', 2600, (x, z, h) => wet(x, z, h) && creekAt(x, z) > 0.4 && creekAt(x, z) < 26, 0.7, 1.4, 1.7);
  // rocks along the creek, on the shelf and beside the river's rock bars
  scatter('boulder', 420, (x, z, h) => { const c = creekAt(x, z), p = pondAt(x, z); return c > -2.2 && c < 4 && p > 0 && h > p - 0.6; }, 0.45, 1.3, 2.6);
  scatter('boulder', 70, (x, z, h) => rockAt(x, z) > 0.6 && z > 830 && x > -110 && h > -0.4 && h < 1.4 && HEAD.pools.every(q => Math.hypot(q[0] - x, q[1] - z) > 4.5), 0.35, 0.8, 4);
  // fallen trees: in the river, in the creek's pools, and washed up along the beach
  const lay = (x, z, s, ry) => { add('log', x, z, s, ry); const c = Math.cos(ry), q = Math.sin(ry); for (const d of [-1.8, -0.6, 0.6, 1.8]) addCollider({ x: x + c * d * s, z: z - q * d * s, r: 0.3 * s }); };
  for (const [river, from, every, low, high, size] of [[RIVERS[0], 60, 46, -1.0, -0.15, 1.35], [RIVERS[1], 60, 34, -0.75, -0.3, 1.0]]) {
    const line = trace(river.pts); let next = from, side = 1;
    for (let i = 1; i < line.length; i++) { if (line[i][4] < next || line[i][0] > -330) continue; next += every * wrr(0.8, 1.2); side = -side;
      const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * side, nz = (b[0] - a[0]) / l * side;
      for (let d = b[2] + 2; d > b[2] * 0.3; d -= 0.4) { const x = b[0] + nx * d, z = b[1] + nz * d, h = heightAt(x, z) - Math.max(0, pondAt(x, z)); if (h > low && h < high) { lay(x, z, size * wrr(0.85, 1.2), Math.atan2(-nz, nx) + wrr(-0.7, 0.7)); break; } } }
  }
  for (let i = 0, t = 0; i < 16 && t < 4000; t++) { const x = wrr(-240, -40), z = wrr(250, 830), h = heightAt(x, z); if (h < 1.45 || h > 1.95 || sandAt(x, z) < 0.6 || clear(x, z) || slopeAt(x, z) > 0.2 || !free(x, z, 30)) continue; lay(x, z, wrr(0.6, 1.1), wr() * TAU); i++; }
  // a fair start: a little of everything within sight of where you begin
  const ring = (t, cx, cz, r0, r1, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + wrr(-0.3, 0.3), r = wrr(r0, r1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (heightAt(x, z) > DRY) add(t, x, z, wrr(0.9, 1.2)); } };
  const sx = START.x + 2, sz = START.z + 24;
  ring('palm', sx, sz + 6, 8, 16, 5); ring('sticks', sx, sz, 5, 16, 6); ring('stones', sx, sz, 5, 16, 5); ring('reed', sx, sz + 6, 7, 16, 6); ring('flintp', sx, sz, 6, 14, 3); ring('bush', sx, sz + 18, 5, 12, 3);

  // a croc keeps its own slide clear, and the way to it can be seen from the side and from the water
  const slide = n => CROCS.some(c => { const x = n.x - c.x, z = n.z - c.z, u = x * Math.cos(c.to) + z * Math.sin(c.to), v = Math.abs(z * Math.cos(c.to) - x * Math.sin(c.to)); return u > -5 && u < 17 && v < 5.5 || Math.hypot(u + 13, v) < 2.5; });
  for (let i = NODES.length - 1; i >= 0; i--) if (NODES[i].t !== 'log' && slide(NODES[i])) NODES.splice(i, 1);

  // the museum's big room came later: whatever lay on its ground now lies behind its south wall. Its number in NODES stays the same, for old saves
  for (const n of NODES) if (Math.abs(n.x - MUSEUM_ROOM.x) < MUSEUM_ROOM.d / 2 + 0.4 && Math.abs(n.z - MUSEUM_ROOM.z) < MUSEUM_ROOM.w / 2 + 0.4) { n.z = MUSEUM_ROOM.z + MUSEUM_ROOM.w / 2 + 1.3; n.y = heightAt(n.x, n.z); }

  // build one InstancedMesh (plus an optional overlay for fruit) per node type
  const geos = nodeGeos(), counts = {};
  for (const n of NODES) counts[n.t] = (counts[n.t] || 0) + 1;
  for (const t in NT) {
    const c = counts[t] || 0; if (!c) continue;
    const mat = gfxNodeMat(t);
    const m = windShadow(new THREE.InstancedMesh(geos[t][0], mat, c)); m.castShadow = NT[t].cls !== 'pick' || t === 'reed'; m.receiveShadow = true; m.frustumCulled = false;
    let ov = null; if (geos[t][1]) { ov = windShadow(new THREE.InstancedMesh(geos[t][1], mat === MAT_GLOW ? MAT_VC : mat, c)); ov.frustumCulled = false; ov.receiveShadow = true; scene.add(ov); }
    scene.add(m); NODE_MESH[t] = { m, ov, geo: geos[t][0], i: 0 };
  }
  const col = new THREE.Color();
  NODES.forEach((n, idx) => {
    const nm = NODE_MESH[n.t]; n.i = nm.i++; n.idx = idx;
    setNodeMatrix(n, true, true);
    const k = 0.86 + wr() * 0.28; col.setRGB(k, k * (0.96 + wr() * 0.08), k); nm.m.setColorAt(n.i, col); if (nm.ov) nm.ov.setColorAt(n.i, _white);
    if (NT[n.t].col) n.col = addCollider({ x: n.x, z: n.z, r: NT[n.t].col * n.s });
    shCell(n.x, n.z).nodes.push(n);
  });
  for (const t in NODE_MESH) { const nm = NODE_MESH[t]; nm.m.instanceMatrix.needsUpdate = true; if (nm.m.instanceColor) nm.m.instanceColor.needsUpdate = true; if (nm.ov) { nm.ov.instanceMatrix.needsUpdate = true; nm.ov.instanceColor.needsUpdate = true; } }
  buildGrass(scene);
}
const _nm = new THREE.Matrix4(), _nq = new THREE.Quaternion(), _np = new THREE.Vector3(), _ns = new THREE.Vector3(), _ne = new THREE.Euler();
function setNodeMatrix(n, showBase, showOverlay) {
  const nm = NODE_MESH[n.t]; _ne.set(0, n.ry, 0); _nq.setFromEuler(_ne); _np.set(n.x, n.y - 0.05, n.z);
  _ns.setScalar(showBase ? n.s : 0.0001); nm.m.setMatrixAt(n.i, _nm.compose(_np, _nq, _ns)); nm.m.instanceMatrix.needsUpdate = true;
  if (nm.ov) { _ns.setScalar(showOverlay ? n.s : 0.0001); nm.ov.setMatrixAt(n.i, _nm.compose(_np, _nq, _ns)); nm.ov.instanceMatrix.needsUpdate = true; }
}
function buildGrass(scene) {
  const geo = merge([part(cone(0.07, 0.55, 3), 0x58a53f, [0, 0.27, 0]), part(cone(0.06, 0.45, 3), 0x4c9638, [0.14, 0.22, 0.05], [0, 0, -0.3]), part(cone(0.06, 0.42, 3), 0x63b047, [-0.1, 0.2, 0.1], [0.3, 0, 0.3])]);
  const N = 26000, m = new THREE.InstancedMesh(geo, MAT_VC, N); m.frustumCulled = false; m.receiveShadow = true;
  const col = new THREE.Color(); let i = 0, tries = 0;
  while (i < N && tries < N * 30) {
    tries++; const x = wrr(-HALF, HALF), z = wrr(-HALF, HALF), h = heightAt(x, z); if (h < 2 || sandAt(x, z) > 0.4) continue;
    _ne.set(0, wr() * TAU, 0); _nq.setFromEuler(_ne); _np.set(x, h - 0.03, z); _ns.setScalar(wrr(0.8, 1.8));
    m.setMatrixAt(i, _nm.compose(_np, _nq, _ns));
    { const k = 0.8 + wr() * 0.4; col.setRGB(k, k, k * 0.9); }
    m.setColorAt(i, col); i++;
  }
  m.count = i; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; scene.add(m); R.grass = m;
}

export { NT, NODES, NODE_MESH, _white, nodeGeos, placeNodes, _nm, _nq, _np, _ns, _ne, setNodeMatrix, buildGrass };
