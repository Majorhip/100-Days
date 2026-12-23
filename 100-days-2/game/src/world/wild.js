// The places outside the town: logs and driftwood, the river camp, the lookout, the rockpools and the old tackle
// tins, and what you hear and see near falling water. The ground is in src/world/terrain.js, the plants in
// nodes.js, the creek's water in src/gfx/creek.js, and what lives in the pools in src/data/rockpools.js.
import * as THREE from 'three';
import { box, cyl, sph, ico, part } from '../core/geometry.js';
import { vcMesh, windShadow } from '../gfx/core.js';
import { G, R } from '../state.js';
import { HEAD, TINS } from '../data/coast.js';
import { POOL_LIFE, POOL_BAIT, poolFind } from '../data/rockpools.js';
import { LURES } from '../data/lures.js';
import { heightAt, inland } from './terrain.js';
import { seaLevel } from './sea.js';
import { addCollider } from './collision.js';
import { puff } from './sky.js';
import { FALLS, STEPS } from '../gfx/creek.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { hint, toast } from '../ui/hud.js';
import { tipOnce } from '../ui/tips.js';
import { sfx } from '../audio/audio.js';

const lids = {};
/** when the tide last came in and out again, as a number: each pool gives bait once a tide */
const tideNo = () => Math.floor((G.day * 24 + G.hour) / 12.42);
/** is this pool out of the sea now? */
const poolShows = p => seaLevel() < p[2] - 0.03;

/* ---------- looking in a rockpool ---------- */
function lookIn(i) {
  const w = G.wild, id = poolFind(w.met, Math.random), a = POOL_LIFE[id], first = !w.met[id], n = Object.keys(POOL_LIFE).length;
  if (w.pool[i] === tideNo()) { hint('You have looked in this one. The next tide will bring something new.', 3); return; }
  w.pool[i] = tideNo(); if (first) { w.met[id] = G.day; addXP(6); } else addXP(1);
  const bait = POOL_BAIT[0] + Math.floor(Math.random() * (POOL_BAIT[1] - POOL_BAIT[0] + 1)); G.box.lures.bait = (G.box.lures.bait || 0) + bait; sfx('pickup');
  toast(a.e + ' <b>' + a.n + '</b>' + (first ? ' (' + Object.keys(w.met).length + ' of ' + n + ')' : '') + '<br>' + a.d, 'tip', 8000); toast('🦐 +' + bait + ' bait', '', 3500);
  if (R.poolWords) R.poolWords(i, id);   // (if it is one of the two you can see, it does what the words say: src/world/poolfolk.js)
  if (first && Object.keys(w.met).length === n) toast('🏅 You have met everybody who lives in the rockpools.', 'tip', 8000);
}
/* ---------- a tackle tin somebody left ---------- */
function openTin(t) {
  if (G.wild.tins[t.id]) { hint('An empty tin. You put the lid back, to be polite.', 3); return; }
  G.wild.tins[t.id] = G.day; for (const k in t.box) G.box.lures[k] = (G.box.lures[k] || 0) + t.box[k]; showLids(); sfx('craft'); addXP(20);
  toast('🧰 <b>An old tackle tin!</b> ' + t.say, 'tip', 9000); toast(Object.keys(t.box).map(k => LURES[k].e + ' +' + t.box[k] + ' ' + LURES[k].n).join(' · '), '', 6000);
}
function showLids() { for (const t of TINS) if (lids[t.id]) lids[t.id].rotation.x = G.wild.tins[t.id] ? -1.9 : 0; }

/* ---------- building it ---------- */
/** the rocks round a pool, and who sits in it */
function poolParts(p, i, out) {
  const [x, z, y] = p, r = k => { const q = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return q - Math.floor(q); };
  for (let k = 0; k < 13; k++) { const a = (k + r(k) * 0.6) / 13 * Math.PI * 2, d = 2.55 + r(k + 20) * 0.7, s = 0.16 + r(k + 40) * 0.26, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; out.push(part(ico(s, 1), [0xa79c86, 0xb5a98f, 0x938a76][k % 3], [px, heightAt(px, pz) + s * 0.25, pz], [r(k + 5) * 3, r(k + 6) * 3, 0], [1.3, 0.75, 1], 0.12)); }
  const floor = (a, d) => { const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; return [px, heightAt(px, pz), pz]; };
  for (let k = 0; k < 3; k++) { const c = floor(r(k + 60) * 6.28, 0.6 + r(k + 61) * 1.1); for (let q = 0; q < 9; q++) { const a = q / 9 * 6.28; out.push(part(cyl(0.012, 0.028, 0.17, 4), [0xc86a8a, 0x7fae5a, 0xd9a05a][k], [c[0] + Math.cos(a) * 0.06, c[1] + 0.08, c[2] + Math.sin(a) * 0.06], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); } }   // anemones
  const s = floor(r(80) * 6.28, 1.1); for (let q = 0; q < 5; q++) { const a = q / 5 * 6.28 + r(81); out.push(part(box(0.26, 0.05, 0.07), i % 2 ? 0x2f66d0 : 0xe07a3a, [s[0] + Math.cos(a) * 0.13, s[1] + 0.05, s[2] + Math.sin(a) * 0.13], [0, -a, 0])); }   // a sea star
  for (let k = 0; k < 4; k++) { const c = floor(r(k + 90) * 6.28, 1.3 + r(k + 91) * 0.8); out.push(part(sph(0.045 + r(k + 92) * 0.04, 6, 5), [0xe9e0cc, 0xc9a27a, 0x8f6a52][k % 3], [c[0], c[1] + 0.03, c[2]])); }                                  // shells
}
function buildWild(scene) {
  const out = [];
  HEAD.pools.forEach((p, i) => {
    poolParts(p, i, out);
    POIS.push({ id: 'pool' + i, x: p[0], y: p[2] + 0.1, z: p[1], reach: 4.2, on: () => poolShows(p) && !(i === 0 && R.tinPool && R.tinPool()), label: () => G.wild.pool[i] === tideNo() ? 'Rockpool: you have looked in this one' : 'Look in the rockpool', act: () => lookIn(i) });
  });
  for (const t of TINS) {
    const y = heightAt(t.x, t.z), g = new THREE.Group(); g.position.set(t.x, y - 0.02, t.z); g.rotation.y = t.x * 0.7;
    const wood = 0x3f6b62, base = vcMesh([part(box(0.46, 0.2, 0.28), wood, [0, 0.1, 0], null, null, 0.05), part(box(0.47, 0.03, 0.29), 0xb06a3a, [0, 0.19, 0])]), lid = lids[t.id] = new THREE.Group(), top = vcMesh([part(box(0.48, 0.07, 0.3), wood, [0, 0.035, 0.15]), part(box(0.16, 0.03, 0.04), 0xc9b27a, [0, 0.085, 0.15])]);
    lid.add(top); lid.position.set(0, 0.2, -0.15); g.add(base, lid); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g);
    POIS.push({ id: 'tin' + t.id, x: t.x, y: y + 0.2, z: t.z, reach: 3.6, label: () => G.wild.tins[t.id] ? 'An empty tackle tin' : 'Open the old tackle tin', act: () => openTin(t) });
  }
  // somebody's old camp by the deep hole in the river: a ring of stones, and logs to sit on
  const c = TINS.find(t => t.id === 'river'), cx = c.x + 4.5, cz = c.z + 1.5, seat = (x, z, turn, len, col) => { out.push(part(cyl(0.19, 0.22, len, 9), col, [x, heightAt(x, z) + 0.2, z], [Math.PI / 2, 0, turn], null, 0.1)); addCollider({ x, z, r: 0.35 }); };
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = cx + Math.cos(a) * 0.72, z = cz + Math.sin(a) * 0.72; out.push(part(ico(0.17 + (i % 3) * 0.03, 1), 0x77736a, [x, heightAt(x, z) + 0.07, z], [i, i * 2, 0], [1.2, 0.8, 1], 0.12)); }
  for (let i = 0; i < 5; i++) out.push(part(cyl(0.035, 0.045, 0.7, 6), 0x2a2622, [cx + Math.cos(i * 1.9) * 0.16, heightAt(cx, cz) + 0.09, cz + Math.sin(i * 1.9) * 0.16], [Math.PI / 2, 0, i * 1.3]));
  seat(cx - 1.9, cz + 0.6, 0.15, 1.9, 0x6b563e); seat(cx + 1.7, cz + 1.0, -0.5, 1.7, 0x5f4c38);
  // the lookout on the headland: a bench, and a pole that says how far it is to nowhere
  const h = TINS.find(t => t.id === 'head'), bx = h.x + 5, bz = h.z - 1.5, by = heightAt(bx, bz);
  for (const s of [-0.75, 0.75]) out.push(part(box(0.1, 0.5, 0.42), 0x5e4c37, [bx, by + 0.2, bz + s]));
  out.push(part(box(0.44, 0.07, 1.9), 0x8f7855, [bx, by + 0.47, bz]), part(box(0.06, 0.34, 1.9), 0x8f7855, [bx - 0.24, by + 0.78, bz], [0, 0, 0.18]), part(cyl(0.06, 0.07, 2.7, 7), 0x6d5a42, [bx + 0.6, by + 1.3, bz + 2.6]), part(box(1.0, 0.2, 0.05), 0xe8dfc6, [bx + 0.85, by + 2.35, bz + 2.6], [0, 0.5, 0]), part(box(0.9, 0.2, 0.05), 0x9fc4c0, [bx + 0.4, by + 2.05, bz + 2.6], [0, -0.9, 0]));
  addCollider({ x: bx, z: bz, r: 0.5 });
  POIS.push({ id: 'lookout', x: bx, y: by + 0.6, z: bz, reach: 3.4, label: 'Sit and look at the view', act: () => { if (!G.wild.view) { G.wild.view = G.day; addXP(20); toast('🔭 <b>The lookout.</b> You can see the river mouth, the islands, and a pelican being rude to somebody. It is all on your map now.', 'tip', 8000); } else hint('Still a very good view.', 2.5); if (R.reveal) { R.reveal(bx, bz, 34); R.reveal(170, 250, 26); } sfx('page'); } });
  const m = vcMesh(out); m.castShadow = m.receiveShadow = true; scene.add(windShadow(m));
}

/* ---------- every frame ---------- */
let mist = 0;
/** what the water sounds like here (src/audio/audio.js), and the mist under the waterfall */
function updateWild(dt) {
  const p = G.p, d = Math.hypot(p.x - FALLS.x, p.z - FALLS.z); let near = d < 90 ? 0.2 * (1 - d / 90) ** 2 : 0, pitch = 500;
  for (const s of STEPS) if (!s.big) { const q = Math.hypot(p.x - s.x, p.z - s.z); if (q < 26) { const v = 0.05 * (1 - q / 26) ** 2; if (v > near) { near = v; pitch = 1100; } } }
  const e = inland(p.x, p.z); if (e < 70 && e > -160) { const v = 0.05 * (1 - Math.min(1, Math.abs(e) / (e > 0 ? 70 : 160))) * (0.55 + 0.45 * Math.sin(R.t * 0.75)); if (v > near) { near = v; pitch = 420; } }   // the waves on the beach
  R.waterSound = near; R.waterPitch = pitch;
  mist -= dt; if (d < 70 && mist < 0) { mist = 0.16; const u = (Math.random() - 0.5) * FALLS.wide * 1.1; puff(FALLS.x - FALLS.dx * 1.6 - FALLS.dz * u, FALLS.foot + 0.3, FALLS.z - FALLS.dz * 1.6 + FALLS.dx * u, 0xe6f2f2, 1, { size: 0.5, speed: 0.5, up: 0.7, g: 0.4, grow: 3, life: 1.6 }); }
  if (d < 45) tipOnce('falls', 'A waterfall! The jungle perch wait in the pool where the food washes down. There is a way up beside it, if you look.');
  if (e < 30 && e > -45 && Math.abs(p.z - HEAD.z) < 75) { if (poolShows(HEAD.pools[0])) tipOnce('pools', 'The tide is out, and there are <b>rockpools</b> on the flat rocks. Have a look in them.'); else tipOnce('poolslater', 'There are flat rocks under this water. Come back at <b>low tide</b>.'); }
}
export { buildWild, updateWild, showLids, tideNo, poolShows, lookIn, openTin };
