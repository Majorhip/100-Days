// Low-poly model helpers: primitive shapes, coloured parts with per-triangle jitter, merging.

import './constants.js';   // load order: runs after this
import * as THREE from 'three';


/* ---- geometry helpers (flat-shaded, vertex-coloured low poly) ---- */
const _tmpM = new THREE.Matrix4(), _tmpQ = new THREE.Quaternion(), _tmpE = new THREE.Euler(),
  _tmpP = new THREE.Vector3(), _tmpS = new THREE.Vector3(), _tmpC = new THREE.Color();
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);
const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg, 1);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
let _jitSeed = 1;
function _jr() { _jitSeed = (_jitSeed * 16807) % 2147483647; return _jitSeed / 2147483647; }
/** one coloured, transformed piece of a model. jit = per-triangle brightness variation */
function part(geo, color, pos, rot, scl, jit = 0.06) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  _tmpP.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0);
  _tmpE.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
  _tmpQ.setFromEuler(_tmpE);
  if (typeof scl === 'number') _tmpS.set(scl, scl, scl); else _tmpS.set(scl ? scl[0] : 1, scl ? scl[1] : 1, scl ? scl[2] : 1);
  g.applyMatrix4(_tmpM.compose(_tmpP, _tmpQ, _tmpS));
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  _tmpC.set(color);
  for (let i = 0; i < n; i += 3) {
    const k = 1 + (_jr() - 0.5) * 2 * jit;
    for (let j = 0; j < 3; j++) { c[(i + j) * 3] = _tmpC.r * k; c[(i + j) * 3 + 1] = _tmpC.g * k; c[(i + j) * 3 + 2] = _tmpC.b * k; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
function merge(parts) {
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3); col.set(p.attributes.color.array, o * 3);
    o += p.attributes.position.count; p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** one shared box, stretched to fit: never thrown away */
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

export { UNIT_BOX, _tmpM, _tmpQ, _tmpE, _tmpP, _tmpS, _tmpC, box, cyl, cone, ico, sph, _jitSeed, _jr, part, merge };
