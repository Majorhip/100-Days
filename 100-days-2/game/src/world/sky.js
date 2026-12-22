// Sky colour keys through the day, night amount, and puffs of smoke/dust.

import './collision.js';   // load order: runs after this
import * as THREE from 'three';
import { rnd } from '../core/math.js';
import { G, R } from '../state.js';


/* ---------- sky, sun, moon, stars, lights ---------- */
const SKY_KEYS = [  // hour, top, horizon, sun colour, sun intensity, ambient intensity
  [0, 0x060b22, 0x16233f, 0x8fa8ff, 0.34, 0.42],
  [4.5, 0x0a1230, 0x1c2c4f, 0x8fa8ff, 0.34, 0.42],
  [5.8, 0x35519a, 0xff9d66, 0xffb070, 0.55, 0.50],
  [7.2, 0x4d9be6, 0xffe1b0, 0xfff0d0, 0.95, 0.66],
  [12, 0x3b8ee6, 0xc6e6ff, 0xffffff, 1.08, 0.74],
  [17, 0x3f8fe0, 0xd6e3f0, 0xfff2d8, 1.0, 0.70],
  [18.8, 0x4a4f9c, 0xff8448, 0xff9a55, 0.7, 0.56],
  [20.2, 0x141c48, 0x4a3560, 0x9aa8ff, 0.36, 0.44],
  [21.5, 0x060b22, 0x16233f, 0x8fa8ff, 0.34, 0.42],
  [24, 0x060b22, 0x16233f, 0x8fa8ff, 0.34, 0.42]
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function nightAmount() { const h = G.hour; return h < 5 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h < 18.5 ? 0 : h < 20.5 ? (h - 18.5) / 2 : 1; }
function puff(x, y, z, color, n = 8, o = {}) {
  for (let i = 0; i < n; i++) {
    const p = R.fxPool.find(q => q.life <= 0); if (!p) return;
    const sp = o.speed === undefined ? 2.2 : o.speed;
    p.m.position.set(x + rnd(-0.3, 0.3), y + rnd(-0.2, 0.3), z + rnd(-0.3, 0.3)); p.m.material.color.set(color); p.m.material.opacity = 1;
    p.vx = rnd(-1, 1) * sp; p.vz = rnd(-1, 1) * sp; p.vy = rnd(0.4, 1.6) * (o.up === undefined ? 1.6 : o.up); p.g = o.g === undefined ? 3 : o.g;
    p.max = p.life = rnd(0.45, 0.9) * (o.life || 1); p.s0 = (o.size || 0.3) * rnd(0.7, 1.3); p.s1 = p.s0 * (o.grow === undefined ? 2.2 : o.grow);
    p.m.scale.setScalar(p.s0); p.m.visible = true;
  }
}

export { SKY_KEYS, _c1, _c2, nightAmount, puff };
