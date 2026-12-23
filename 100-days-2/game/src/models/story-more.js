// What the middle chapters need, made from numbers: the croc trap, the floats and the pale coral, the statues, the bell on
// the jetty, the arrow in the rock, paw prints, and what Scout keeps in the loft. Every maker stands on y = 0.
import * as THREE from 'three';
import { box, cyl, sph, cone, part, merge } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS, litMat } from '../gfx/core.js';
import { bar, dice } from './shapes.js';
import { reefGeos } from './reef.js';
import { person } from './people.js';
import { priceTag } from './story-things.js';

const mesh = (parts, mat = MAT_VC) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = m.receiveShadow = true; return m; };
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };

/** the croc trap: a long cage, open at -z. userData.door slides down; userData.bait hangs at the far end */
function trapCage() {
  const L = 5.6, W = 0.72, H = 1.15, S = 0x9aa4a8, p = []; for (const s of [-1, 1]) { for (const y of [0.06, 0.42, 0.78, H]) p.push(bar([s * W, y, -L / 2], [s * W, y, L / 2], 0.022, S, 5)); for (let i = 0; i <= 14; i++) p.push(bar([s * W, 0, -L / 2 + i * L / 14], [s * W, H, -L / 2 + i * L / 14], i % 7 ? 0.014 : 0.03, S, 5)); }
  for (let i = 0; i <= 7; i++) p.push(bar([-W, H, -L / 2 + i * L / 7], [W, H, -L / 2 + i * L / 7], 0.02, S, 5)); for (let i = -3; i <= 3; i++) p.push(bar([i * 0.2, 0, L / 2], [i * 0.2, H, L / 2], 0.016, S, 5)); for (const s of [-1, 1]) p.push(bar([s * W, H, -L / 2], [s * W, 2.2, -L / 2], 0.035, 0xe0b52e, 6)); p.push(bar([-W, 2.2, -L / 2], [W, 2.2, -L / 2], 0.035, 0xe0b52e, 6));
  const d = []; for (let i = -3; i <= 3; i++) d.push(bar([i * 0.2, 0, 0], [i * 0.2, H, 0], 0.02, 0xe0b52e, 5)); for (const y of [0.05, 0.6, H]) d.push(bar([-W, y, 0], [W, y, 0], 0.024, 0xe0b52e, 5)); const door = mesh(d); door.position.set(0, 1.05, -L / 2 - 0.04);
  const bait = mesh([part(sph(0.13, 10, 8), 0xe8cfa8, [0, 0, 0], null, [1, 0.85, 1.25]), part(cyl(0.03, 0.045, 0.16, 7), 0xe8cfa8, [0.08, -0.05, 0.15], [1.2, 0, 0.3]), part(cyl(0.03, 0.045, 0.16, 7), 0xe8cfa8, [-0.08, -0.05, 0.15], [1.2, 0, -0.3]), bar([0, 0.08, 0], [0, 0.62, 0], 0.008, 0x3a3a3a, 4)]); bait.position.set(0, 0.55, L / 2 - 0.7);
  const g = group(mesh(p), door, bait); g.userData = { door, bait, up: 1.05 }; return g;
}
/** an orange float on a line, with a number. deep: how far down the sand is */
function peg(n, deep) {
  const g = group(mesh([part(sph(0.24, 14, 10), 0xf06a22, [0, 0.05, 0]), part(cyl(0.07, 0.07, 0.1, 8), 0xffffff, [0, 0.3, 0]), bar([0, -0.15, 0], [0, -deep, 0], 0.012, 0xf0ead8, 4), part(box(0.35, 0.2, 0.35), 0x5b6064, [0, -deep + 0.1, 0]), bar([0, 0.3, 0], [0, 1.0, 0], 0.014, 0xe8e2d0, 5)])), t = priceTag(String(n), '', 0.5, 0.34, '#fff'); t.position.y = 1.1; g.add(t); return g;
}
/** a garden of coral that has lost its colour. y(x, z): the ground there, from the middle */
function paleCoral(y) {
  const geos = reefGeos(), r = dice(41), mat = litMat({ vc: true, side: THREE.DoubleSide, spec: 0x101010, shininess: 8 }), out = []; for (const k of ['staghorn', 'brain', 'plate', 'table']) if (geos[k]) { const g = geos[k].clone(), c = g.attributes.color; for (let i = 0; i < c.count; i++) { const v = (c.getX(i) + c.getY(i) + c.getZ(i)) / 3; c.setXYZ(i, 0.62 + v * 0.42, 0.62 + v * 0.42, 0.58 + v * 0.38); } out.push(g); }
  const g = new THREE.Group(), N = 11, d = new THREE.Object3D(); out.forEach((geo, k) => { const m = new THREE.InstancedMesh(geo, mat, N); for (let i = 0; i < N; i++) { const a = r() * 6.28, q = 0.6 + Math.sqrt(r()) * 5.4, x = Math.cos(a) * q, z = Math.sin(a) * q; d.position.set(x, y(x, z) - 0.04, z); d.rotation.set(0, r() * 6.28, 0); d.scale.setScalar(0.7 + r() * 0.8); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.frustumCulled = false; m.castShadow = false; g.add(m); }); return g;
}

/* ---------- the two statues ---------- */
let bronze = null;
/** somebody in bronze, on a stone block. cook: Finch, with a tall hat and a bent spoon; if not, the captain, with his chin up */
function statue(cook) {
  if (!bronze) { bronze = litMat({ color: 0x8a6a3c, spec: 0x6a5638, shininess: 34 }); bronze.skinning = true; bronze.vertexColors = false; }
  const B = 0x8a6a3c, g = new THREE.Group(), q = person(cook ? 'Mags' : 'Mick'), H = cook ? 0.85 : 1.25; g.add(mesh([part(box(1.5, 0.22, 1.5), 0x8d8a80, [0, 0.11, 0]), part(box(1.1, H - 0.2, 1.1), 0xa19d90, [0, H / 2 + 0.1, 0]), part(box(1.26, 0.12, 1.26), 0x8d8a80, [0, H + 0.04, 0])]));
  const tag = priceTag(cook ? 'FINCH' : 'CAPT. PLUNKETT', cook ? 'rang the bell' : 'saved all hands', 0.92, 0.42, '#d9c07a'); tag.position.set(0, H * 0.62, 0.565); g.add(tag); if (!q) return g;
  q.body.material = bronze; if (q.light) q.light.material = bronze; q.g.position.y = H + 0.1; g.add(q.g); const top = H + 0.1 + (cook ? 1.62 : 1.68), hat = cook ? [part(cyl(0.13, 0.12, 0.16, 14), B, [0, top + 0.02, 0]), part(sph(0.19, 14, 10), B, [0, top + 0.17, 0], null, [1, 0.62, 1])] : [part(cyl(0.19, 0.16, 0.07, 16), B, [0, top + 0.03, -0.01]), part(cyl(0.13, 0.15, 0.06, 16), B, [0, top - 0.03, 0]), part(box(0.2, 0.02, 0.1), B, [0, top - 0.05, 0.14], [0.3, 0, 0])];
  if (cook) hat.push(bar([0.36, H + 0.75, 0.16], [0.36, H + 1.2, 0.2], 0.018, B, 7), bar([0.36, H + 1.2, 0.2], [0.44, H + 1.44, 0.34], 0.018, B, 7), part(sph(0.085, 12, 8), B, [0.47, H + 1.5, 0.39], [0.6, 0, -0.4], [0.75, 1.2, 0.35])); g.add(new THREE.Mesh(merge(hat), litMat({ color: 0xffffff, vc: true, spec: 0x6a5638, shininess: 34 }))); g.userData.top = top + (cook ? 0.27 : 0.07); return g;
}
/** the Wren's bell, in a wooden frame. userData.bell swings */
function bellPost(bell) { const W = 0x7d6040, g = group(mesh([part(box(0.12, 2.1, 0.12), W, [-0.45, 1.05, 0]), part(box(0.12, 2.1, 0.12), W, [0.45, 1.05, 0]), part(box(1.25, 0.13, 0.16), W, [0, 2.1, 0]), part(box(1.2, 0.05, 0.42), 0x5e4c37, [0, 2.24, 0], [0.18, 0, 0])])); bell.position.set(0, 2.02, 0); g.add(bell); g.userData.bell = bell; return g; }

/** the arrow cut in the rock: it points along -z */
function northRock() { const p = [part(sph(1, 11, 7), 0x77716a, [0, 0.12, 0], [0, 0.4, 0], [1.25, 0.42, 1.1], 0.1), part(cyl(0.72, 0.86, 0.1, 9), 0x857e76, [0, 0.5, 0], null, [1.1, 1, 1.2], 0.05)], D = 0x2a2623; p.push(part(box(0.09, 0.02, 0.95), D, [0, 0.555, 0.05]), part(box(0.09, 0.02, 0.42), D, [0.13, 0.555, -0.3], [0, 0.75, 0]), part(box(0.09, 0.02, 0.42), D, [-0.13, 0.555, -0.3], [0, -0.75, 0])); return mesh(p); }
function rustyTin() { return mesh([part(cyl(0.13, 0.13, 0.1, 14), 0x8a5230, [0, 0.05, 0], null, null, 0.2), part(cyl(0.138, 0.138, 0.035, 14), 0x6e3f26, [0, 0.105, 0], null, null, 0.2)]); }
/** a row of paw prints, going along -z */
function pawPrints(n = 9) { const p = [], C = 0x3a2f24; for (let i = 0; i < n; i++) { const x = i % 2 ? 0.09 : -0.09, z = -i * 0.3; p.push(part(cyl(0.045, 0.045, 0.012, 8), C, [x, 0.012, z], null, [1, 1, 0.85], 0)); for (const k of [-1, 0, 1]) p.push(part(cyl(0.017, 0.017, 0.012, 6), C, [x + k * 0.035, 0.012, z - 0.06 + Math.abs(k) * 0.012], null, null, 0)); } const m = mesh(p); m.castShadow = false; return m; }
/** the loft: a floor of planks, a ladder, and everything that has gone missing, in neat rows. It faces +z */
function loft(w = 7, d = 2.6) {
  const p = [], r = dice(8), P = 0x9a7850; for (let i = 0; i < d / 0.2; i++) p.push(part(box(w, 0.06, 0.19), i % 2 ? P : 0x8a6b46, [0, -0.03, -d / 2 + 0.1 + i * 0.2])); p.push(part(box(w, 0.16, 0.08), 0x6a5236, [0, -0.1, d / 2]));
  for (let i = 0; i < 11; i++) { const x = -1.35 + i * 0.27, c = [0xc8483a, 0x3f86a8, 0xe8e2d0, 0x6a8a4c, 0xe0b52e, 0x7a5a9a][i % 6]; p.push(part(box(0.1, 0.045, 0.2), c, [x, 0.025, 0.72]), part(box(0.1, 0.045, 0.11), c, [x + 0.045, 0.025, 0.84], [0, 0.9, 0])); }   // eleven left socks
  p.push(bar([-1.3, 0.05, 0.3], [-0.95, 0.05, 0.34], 0.012, 0xe0b52e, 6), part(cone(0.012, 0.04, 6), 0x3a3a3a, [-0.93, 0.05, 0.342], [0, 0, -1.5]), part(cyl(0.07, 0.07, 0.2, 12), 0xa9783f, [-0.5, 0.08, 0.3], [0, 0.3, Math.PI / 2]), bar([-0.5, 0.08, 0.3], [-0.55, 0.05, 0.7], 0.018, 0x8a6d4a, 6), part(cyl(0.11, 0.11, 0.035, 12), 0xd8b070, [0, 0.02, 0.32]));
  p.push(part(cyl(0.15, 0.17, 0.02, 14), 0x2f6fae, [0.5, 0.02, 0.38], null, [1, 1, 1.25]), part(sph(0.13, 12, 8), 0x3f86c8, [0.5, 0.06, 0.32], null, [1, 0.8, 1]), part(sph(0.05, 8, 6), 0xf0b429, [0.95, 0.05, 0.32], null, [0.8, 1, 2.2])); for (let i = 0; i < 26; i++) p.push(part(box(0.02, 0.015, 0.5), 0xd8bf72, [1.7 + r() * 1.1, 0.03 + r() * 0.05, -0.1 + r() * 0.9], [0, r() * 6, 0]));
  for (const s of [-0.24, 0.24]) p.push(bar([-2.7 + s, -2.6, d / 2 + 0.55], [-2.7 + s, 0.5, d / 2 + 0.02], 0.035, 0x7d6040, 6)); for (let i = 0; i < 9; i++) p.push(bar([-2.94, -2.35 + i * 0.3, d / 2 + 0.52 - i * 0.051], [-2.46, -2.35 + i * 0.3, d / 2 + 0.52 - i * 0.051], 0.022, 0x8a6d4a, 6)); return mesh(p, MAT_VC_DS);
}
/** the yellow bag that lifts things off the bottom. k: how full */
function liftBag() { return mesh([part(sph(0.42, 14, 10), 0xf0c02a, [0, 1.5, 0], null, [1, 1.15, 1]), part(cone(0.36, 0.7, 14), 0xe0a820, [0, 0.95, 0], [Math.PI, 0, 0]), bar([0, 0, 0], [0, 0.65, 0], 0.012, 0xf0ead8, 4)]); }
/** her name, for the back of the boat */
function nameBoard(text) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const t = new THREE.CanvasTexture(cv), draw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 1024, 160); c.fillStyle = '#7a4a24'; c.fillRect(0, 0, 1024, 160); c.strokeStyle = '#e8c87a'; c.lineWidth = 8; c.strokeRect(10, 10, 1004, 140); let z = 104; do { z -= 4; c.font = 'italic bold ' + z + 'px Georgia, serif'; } while (c.measureText(text).width > 940); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3a200c'; c.fillText(text, 515, 86); c.fillStyle = '#ffe9b0'; c.fillText(text, 512, 82); t.needsUpdate = true; };
  cv.addEventListener('contextrestored', draw); draw(); return new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.234), new THREE.MeshLambertMaterial({ map: t }));
}

export { trapCage, peg, paleCoral, statue, bellPost, northRock, rustyTin, pawPrints, loft, liftBag, nameBoard };
