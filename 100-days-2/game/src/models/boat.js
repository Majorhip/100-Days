// The tinny: an open aluminium boat with bench seats and an outboard motor, made from numbers.
// It points along -z, and y = 0 is where the water comes to.
import * as THREE from 'three';
import { box, cyl, part, merge } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';

const LEN = 3.7, ALU = [0.70, 0.73, 0.75], DARK = [0.52, 0.55, 0.57], STRIPE = [0.10, 0.38, 0.62];
/* the hull's outline from the back (0) to the bow (1): half its width at the top and at the bend (the chine), and how high each is */
const CUTS = [[0, 0.72, 0.60, 0.42, -0.10, -0.17], [0.25, 0.76, 0.63, 0.42, -0.10, -0.18], [0.5, 0.75, 0.60, 0.43, -0.08, -0.19], [0.72, 0.63, 0.46, 0.47, -0.03, -0.18], [0.88, 0.40, 0.24, 0.53, 0.07, -0.10], [1, 0.05, 0.02, 0.60, 0.26, 0.16]];

/** flat pieces with their own colours, in the form merge() takes */
function sheet(quads) {
  const pos = [], col = [];
  for (const [a, b, c, d, k] of quads) for (const p of [a, b, c, a, c, d]) { pos.push(...p); col.push(...k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function hull() {
  const q = [], z = t => LEN / 2 - t * LEN, FLOOR = 0.03;
  for (let i = 0; i < CUTS.length - 1; i++) {
    const [ta, wa, ca, ha, ya, ka] = CUTS[i], [tb, wb, cb, hb, yb, kb] = CUTS[i + 1], za = z(ta), zb = z(tb);
    for (const s of [-1, 1]) {
      const T = [s * wa, ha, za], T2 = [s * wb, hb, zb], C = [s * ca, ya, za], C2 = [s * cb, yb, zb], mid = (p, r, k) => p.map((v, n) => v + (r[n] - v) * k);
      const M = mid(T, C, 0.28), M2 = mid(T2, C2, 0.28);
      q.push([T, M, M2, T2, STRIPE], [M, C, C2, M2, ALU], [C, [0, ka, za], [0, kb, zb], C2, DARK]);                                            // side, with a blue stripe, and bottom
      const I = [s * (wa - 0.05), ha - 0.01, za], I2 = [s * Math.max(0, wb - 0.05), hb - 0.01, zb], F = [s * Math.max(0.01, ca - 0.03), Math.max(FLOOR, ya + 0.04), za], F2 = [s * Math.max(0, cb - 0.03), Math.max(FLOOR, yb + 0.04), zb];
      q.push([I, F, F2, I2, DARK], [F, [0, F[1], za], [0, F2[1], zb], F2, [0.44, 0.47, 0.48]], [T, I, I2, T2, [0.82, 0.84, 0.85]]);           // inside, floor and rim
    }
  }
  const [, w, c, h, y, k] = CUTS[0]; q.push([[-w, h, LEN / 2], [w, h, LEN / 2], [c, y, LEN / 2], [-c, y, LEN / 2], ALU], [[-c, y, LEN / 2], [c, y, LEN / 2], [0, k, LEN / 2], [0, k, LEN / 2], DARK]);   // the back
  return sheet(q);
}
/** nothing you can see, but the sea isn't painted where it is: without it there would be water in the boat */
function lid() {
  const q = [], z = t => LEN / 2 - t * LEN; for (let i = 0; i < CUTS.length - 1; i++) { const a = CUTS[i], b = CUTS[i + 1]; q.push([[-a[1] + 0.02, a[3] - 0.03, z(a[0])], [a[1] - 0.02, a[3] - 0.03, z(a[0])], [b[1] - 0.02, b[3] - 0.03, z(b[0])], [-b[1] + 0.02, b[3] - 0.03, z(b[0])], ALU]); }
  const m = new THREE.Mesh(sheet(q), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, transparent: true })); m.renderOrder = 1; return m;
}
/** a group with userData.motor (turns as you steer), prop, and power(hp), which changes the motor's size and number */
function tinnyModel() {
  const g = new THREE.Group(), seat = 0x8f9a9e;
  const body = new THREE.Mesh(merge([hull(), part(box(1.32, 0.05, 0.3), seat, [0, 0.33, 1.15]), part(box(1.36, 0.05, 0.3), seat, [0, 0.33, 0.05]), part(box(0.92, 0.05, 0.3), seat, [0, 0.36, -0.95]),
    part(box(0.05, 0.28, 0.24), seat, [0, 0.18, 1.15]), part(box(0.05, 0.28, 0.24), seat, [0, 0.18, 0.05]), part(cyl(0.025, 0.025, 0.12, 6), 0xd9dde0, [0, 0.6, -1.62]),
    part(box(0.3, 0.2, 0.42), 0xb03a2a, [0.38, 0.15, 0.62], null, null, 0.02), part(cyl(0.035, 0.035, 0.04, 8), 0x22262a, [0.38, 0.27, 0.62])]), MAT_VC_DS);   // seats, the tow ring, the fuel tank
  body.castShadow = body.receiveShadow = true; g.add(body); g.add(lid());
  const motor = new THREE.Group(); motor.position.set(0, 0.42, LEN / 2 + 0.06);
  const cowl = new THREE.Mesh(merge([part(box(0.27, 0.3, 0.4), 0x23282d, [0, 0.3, 0.08], null, null, 0.03), part(box(0.24, 0.06, 0.34), 0x30373d, [0, 0.47, 0.08], null, null, 0.03), part(box(0.275, 0.045, 0.405), 0xd9472b, [0, 0.25, 0.08], null, null, 0)]), MAT_VC);
  const leg = new THREE.Mesh(merge([part(box(0.09, 0.85, 0.16), 0x3a4147, [0, -0.3, 0.1]), part(box(0.2, 0.02, 0.32), 0x3a4147, [0, -0.6, 0.18]), part(cyl(0.055, 0.04, 0.34, 8), 0x3a4147, [0, -0.74, 0.12], [Math.PI / 2, 0, 0]), part(box(0.16, 0.18, 0.12), 0x6a7278, [0, -0.02, -0.04]),
    part(cyl(0.022, 0.028, 0.62, 8), 0x23282d, [0, 0.17, -0.38], [Math.PI / 2 - 0.12, 0, 0])]), MAT_VC);
  const prop = new THREE.Mesh(merge([0, 1, 2].map(i => part(box(0.075, 0.14, 0.015), 0xc9ced1, [Math.sin(i * 2.094) * 0.08, Math.cos(i * 2.094) * 0.08, 0], [0.35, 0, -i * 2.094]))), MAT_VC); prop.position.set(0, -0.74, 0.32);
  cowl.castShadow = leg.castShadow = true; motor.add(cowl, leg, prop); g.add(motor);
  g.userData.motor = motor; g.userData.prop = prop; g.userData.power = hp => cowl.scale.setScalar({ 4: 0.8, 8: 0.95, 15: 1.1, 20: 1.2 }[hp] || 1);
  return g;
}

/** the kayak: a sit-on-top one, orange, with a crate behind the seat. userData.paddle goes in and out as you paddle */
const KL = 3.4, KCUTS = [[0, 0.03, 0.22, 0.10], [0.08, 0.17, 0.20, 0.00], [0.25, 0.32, 0.17, -0.07], [0.5, 0.37, 0.16, -0.09], [0.72, 0.31, 0.18, -0.07], [0.9, 0.15, 0.23, 0.02], [1, 0.03, 0.30, 0.16]];
function kayakModel() {
  const g = new THREE.Group(), q = [], z = t => KL / 2 - t * KL, HOT = [0.88, 0.36, 0.13], LOW = [0.74, 0.27, 0.10], DECK = [0.93, 0.47, 0.20];
  for (let i = 0; i < KCUTS.length - 1; i++) { const [ta, wa, ha, ka] = KCUTS[i], [tb, wb, hb, kb] = KCUTS[i + 1], za = z(ta), zb = z(tb); for (const s of [-1, 1]) { const A = [s * wa, ha, za], B = [s * wb, hb, zb], C = [s * wa * 0.72, ka + 0.03, za], D = [s * wb * 0.72, kb + 0.03, zb]; q.push([A, C, D, B, HOT], [C, [0, ka, za], [0, kb, zb], D, LOW], [[0, ha + 0.025, za], A, B, [0, hb + 0.025, zb], DECK]); } }
  const body = new THREE.Mesh(merge([sheet(q), part(box(0.44, 0.05, 0.42), 0x2a2e33, [0, 0.20, 0.42]), part(box(0.44, 0.34, 0.05), 0x2a2e33, [0, 0.36, 0.64], [0.2, 0, 0]), part(box(0.40, 0.03, 0.62), 0x3a3f45, [0, 0.19, -0.35]),
    part(box(0.40, 0.24, 0.36), 0x5a5f58, [0, 0.31, 1.0]), part(box(0.34, 0.02, 0.30), 0x2c2f2a, [0, 0.435, 1.0]), part(cyl(0.012, 0.012, 0.16, 5), 0x1c1f22, [0, 0.30, -1.45], [Math.PI / 2, 0, 0])]), MAT_VC_DS); body.castShadow = body.receiveShadow = true; g.add(body);
  const paddle = new THREE.Group(), blade = s => [part(box(0.15, 0.02, 0.40), 0xf0c84a, [0, 0, s * 1.02], [0, 0, s * 0.5]), part(box(0.10, 0.021, 0.10), 0x2a2e33, [0, 0, s * 0.80], [0, 0, s * 0.5])]; const pm = new THREE.Mesh(merge([part(cyl(0.015, 0.015, 1.7, 7), 0x2a2e33, [0, 0, 0], [Math.PI / 2, 0, 0]), ...blade(1), ...blade(-1)]), MAT_VC); pm.rotation.y = Math.PI / 2; pm.castShadow = true; paddle.add(pm); g.add(paddle);
  g.userData.paddle = paddle; return g;
}

export { tinnyModel, kayakModel };
