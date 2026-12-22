// Spatial hash for colliders and nodes, and circle/box collision.

import './terrain.js';   // load order: runs after this
import { clamp } from '../core/math.js';

/* ---------- spatial hash for colliders and nodes ---------- */
const SH_CELL = 8, SH = new Map();
const shKey = (x, z) => (Math.floor(x / SH_CELL) + 512) * 1024 + (Math.floor(z / SH_CELL) + 512);
function shCell(x, z) { const k = shKey(x, z); let c = SH.get(k); if (!c) { c = { cols: [], nodes: [] }; SH.set(k, c); } return c; }
/** collider: circle {x,z,r} or box {x,z,hw,hd}; top = optional height (jump-over) */
function addCollider(c) {
  const ext = c.r !== undefined ? c.r : Math.max(c.hw, c.hd); c.cells = [];
  for (let x = c.x - ext; x <= c.x + ext + SH_CELL; x += SH_CELL) for (let z = c.z - ext; z <= c.z + ext + SH_CELL; z += SH_CELL) {
    const cell = shCell(Math.min(x, c.x + ext), Math.min(z, c.z + ext));
    if (!cell.cols.includes(c)) { cell.cols.push(c); c.cells.push(cell); }
  }
  return c;
}
function removeCollider(c) { if (!c || !c.cells) return; for (const cell of c.cells) { const i = cell.cols.indexOf(c); if (i >= 0) cell.cols.splice(i, 1); } c.cells = null; }
/** push a circle (x,z,rad) out of all nearby colliders; returns [x,z] */
const _col = [0, 0];
function collide(x, z, rad) {
  for (let pass = 0; pass < 2; pass++) {
    for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) {
      const cell = SH.get(shKey(x + gx * SH_CELL, z + gz * SH_CELL)); if (!cell) continue;
      for (const c of cell.cols) {
        if (c.off) continue;
        if (c.r !== undefined) {
          const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
          if (d < m) { if (d < 0.0001) { x += m; } else { x = c.x + dx / d * m; z = c.z + dz / d * m; } }
        } else {
          const nx = clamp(x, c.x - c.hw, c.x + c.hw), nz = clamp(z, c.z - c.hd, c.z + c.hd);
          let dx = x - nx, dz = z - nz; const d = Math.hypot(dx, dz);
          if (d < rad) {
            if (d < 0.0001) {                       // centre is inside the box: push out the nearest side
              const px = c.hw - Math.abs(x - c.x), pz = c.hd - Math.abs(z - c.z);
              if (px < pz) x = c.x + Math.sign(x - c.x || 1) * (c.hw + rad); else z = c.z + Math.sign(z - c.z || 1) * (c.hd + rad);
            } else { x = nx + dx / d * rad; z = nz + dz / d * rad; }
          }
        }
      }
    }
  }
  _col[0] = x; _col[1] = z; return _col;
}

export { SH_CELL, SH, shKey, shCell, addCollider, removeCollider, _col, collide };
