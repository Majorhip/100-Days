// Build mode: the ghost, snapping, placing and dismantling.

import './structures.js';   // load order: runs after this
import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { BUILD_CELL } from '../core/constants.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { dryAt, heightAt } from '../world/terrain.js';
import { waterLevel } from '../world/sea.js';
import { puff } from '../world/sky.js';
import { BUILD_BY_ID } from '../data/buildings.js';
import { structureModel } from '../models/structures.js';
import { LONGEST } from '../models/camp-things.js';
import { give, canAfford, pay, addXP } from '../player/inventory.js';
import { FLOORS, groundAt, _fwd } from '../player/movement.js';
import { STRUCT, ROOFS, WALLS, cellKey, spawnStructure, removeStructure } from './structures.js';
import { inWay } from '../game/museum.js';
import { tipOnce } from '../ui/tips.js';
import { uiDirty, hint } from '../ui/hud.js';


/* ---------- placement ---------- */
function startBuild(id) {
  if (R.aboard) { hint('Get out of the boat first.'); return; }
  cancelBuild(); const def = BUILD_BY_ID[id];
  const g = structureModel(id);
  const mat = new THREE.MeshBasicMaterial({ color: 0x66ff88, transparent: true, opacity: 0.55, depthWrite: false });
  g.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
  R.scene.add(g); R.build = { id, def, g, mat, rot: 0, ok: false, pos: null };
  if (!R.touch) hint('Left click to place · <b>R</b> to rotate · <b>X</b> or right click to stop', 5);
}
function cancelBuild() { if (!R.build) return; R.scene.remove(R.build.g); R.build = null; }
function aimPoint(maxD) {
  const c = R.camera.position;
  for (let d = 1.2; d <= maxD; d += 0.2) { const x = c.x + _fwd.x * d, y = c.y + _fwd.y * d, z = c.z + _fwd.z * d; if (y <= groundAt(x, z)) return { x, z }; }
  const d = Math.min(maxD, 5); return { x: c.x + _fwd.x * d, z: c.z + _fwd.z * d };
}
function updateBuildGhost() {
  const b = R.build; if (!b) return;
  const a = aimPoint(b.def.place === 'free' ? 7 : 9), C = BUILD_CELL; let x = a.x, z = a.z, y, ry = 0, r = 0, ok = true, why = '';
  const cx = Math.floor(x / C), cz = Math.floor(z / C), mx = (cx + 0.5) * C, mz = (cz + 0.5) * C;
  const nbr = (map, off) => { for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = map.get((cx + ox) + ',' + (cz + oz)); if (v !== undefined) return v - off; } return undefined; };
  if (b.def.place === 'cell') {
    x = mx; z = mz;
    const th = Math.max(heightAt(mx, mz), heightAt(mx - 1.4, mz - 1.4), heightAt(mx + 1.4, mz - 1.4), heightAt(mx - 1.4, mz + 1.4), heightAt(mx + 1.4, mz + 1.4));
    if (b.id === 'floor') { const n = nbr(FLOORS, 0.2); y = n !== undefined && Math.abs(n - th) < 1.6 ? n : th; if (FLOORS.has(cx + ',' + cz)) { ok = false; why = 'There is already a floor here.'; } }
    else { const f = FLOORS.get(cx + ',' + cz), n = nbr(ROOFS, 3); y = f !== undefined ? f - 0.2 : n !== undefined && Math.abs(n - th) < 1.6 ? n : th; if (ROOFS.has(cx + ',' + cz)) { ok = false; why = 'There is already a roof here.'; } }
    ry = b.rot * Math.PI / 2;
  } else if (b.def.place === 'edge') {
    const u = x - mx, v = z - mz;
    if (Math.abs(u) > Math.abs(v)) { x = cx * C + (u > 0 ? C : 0); z = mz; r = 1; } else { z = cz * C + (v > 0 ? C : 0); x = mx; r = 0; }
    ry = r ? Math.PI / 2 : 0;
    const f1 = FLOORS.get(cellKey(x - (r ? 0.5 : 0), z - (r ? 0 : 0.5))), f2 = FLOORS.get(cellKey(x + (r ? 0.5 : 0), z + (r ? 0 : 0.5)));
    y = f1 !== undefined ? f1 - 0.2 : f2 !== undefined ? f2 - 0.2 : Math.max(heightAt(x, z), heightAt(x + (r ? 0 : 1.4), z + (r ? 1.4 : 0)), heightAt(x - (r ? 0 : 1.4), z - (r ? 1.4 : 0)));
    if (WALLS.has(Math.round(x * 2) + ',' + Math.round(z * 2))) { ok = false; why = 'There is already a wall here.'; }
  } else if (b.def.place === 'bank') {
    ry = Math.round((G.p.yaw + Math.PI) / (Math.PI / 2)) * (Math.PI / 2) + b.rot * Math.PI / 2; const dx = Math.round(Math.sin(ry)), dz = Math.round(Math.cos(ry)), bed = n => heightAt(x + dx * n, z + dz * n);
    for (let i = 0; i < 24 && !dryAt(x, z); i++) { x -= dx * 0.25; z -= dz * 0.25; } for (let i = 0; i < 24 && dryAt(x + dx * 0.25, z + dz * 0.25); i++) { x += dx * 0.25; z += dz * 0.25; }   // it always starts at the edge of the bank
    y = Math.max(heightAt(x, z), bed(-1)) + 0.05; let n = 4; while (n < LONGEST && bed(n) > -0.8) n++; b.len = n; b.g.userData.bits.forEach((q, i) => q.visible = i <= n);
    if (bed(n) > -0.8) { ok = false; why = 'The water is too far away, or too shallow. Face the water, near the bank.'; } else if (y > 3) { ok = false; why = 'The bank is too high here.'; }
  } else {
    y = groundAt(x, z); ry = Math.round((G.p.yaw + Math.PI) / (Math.PI / 4)) * (Math.PI / 4) + b.rot * Math.PI / 2;
    for (const s of G.structures) if (['free', 'bank'].includes(BUILD_BY_ID[s.k].place) && dist2(s.x, s.z, x, z) < 1.3) { ok = false; why = 'Too close to another object.'; }
    if (dist2(x, z, G.p.x, G.p.z) < 1.1 && STRUCT[b.id].col) { ok = false; why = 'Step back a little.'; }
  }
  if (inWay(x, z) && R.museumRoom) { ok = false; why = 'The museum is here. Build a bit further away.'; }
  if (b.id === 'landing' && !dryAt(x, z)) { ok = false; why = 'Start it on the bank, on dry ground.'; } else if (!dryAt(x, z)) { ok = false; why = heightAt(x, z) > waterLevel(x, z) ? 'The water comes up this far. Build higher up.' : 'You can\'t build in water.'; }
  if (ok && !canAfford(b.def.cost)) { ok = false; why = 'Not enough materials.'; }
  b.g.position.set(x, y, z); b.g.rotation.y = ry; b.mat.color.set(ok ? 0x66ff88 : 0xff5544);
  b.ok = ok; b.why = why; b.pos = { x, y, z, ry, r };
}
function placeBuild() {
  const b = R.build; if (!b || !b.pos) return;
  if (!b.ok) { hint(b.why || 'Can\'t build there.'); sfx('deny'); return; }
  pay(b.def.cost);
  const s = { k: b.id, x: b.pos.x, y: b.pos.y, z: b.pos.z, ry: b.pos.ry, r: b.pos.r, d: b.len ? { len: b.len } : {}, id: G.sid++ };
  G.structures.push(s); spawnStructure(s);
  sfx('build'); puff(s.x, s.y + 0.4, s.z, 0xc9b98a, 8, { size: 0.25 }); addXP(5); G.stats.built++;
  s._g.scale.setScalar(0.6); R.fx.push({ kind: 'pop', m: s._g, t: 0 });
 
  if (b.id === 'campfire') tipOnce('fire', 'Look at the campfire and press <b>E</b> to add fuel and light it.');
  if (b.id === 'shelter' || b.id === 'bed' || b.id === 'swag') tipOnce('sleep', 'When you are tired, press <b>E</b> on it to sleep.');
  const keep = (b.def.place !== 'free' || b.id === 'torchpost') && canAfford(b.def.cost);
  if (!keep) { cancelBuild(); hint(''); }
  uiDirty();
}
function tryDismantle() {
  const t = R.target; if (!t || t.kind !== 'struct') { hint('Look at something you built and press X to take it apart.'); return; }
  const s = t.ref;
  if (s.k === 'smokehouse' && s.d.fish.length) { hint('Take the fish out first.'); sfx('deny'); return; }
  if (s.k === 'chest' && Object.keys(s.d.items).length) { hint('Empty the chest first.'); sfx('deny'); return; }
  const { cost, whole } = BUILD_BY_ID[s.k]; for (const k in cost) { const n = whole ? cost[k] : Math.floor(cost[k] / 2); if (n > 0) give(k, n); }
  puff(s.x, s.y + 0.5, s.z, 0xc9b98a, 10, { size: 0.3 }); sfx('thunk'); removeStructure(s); R.target = null;
}

export { startBuild, cancelBuild, aimPoint, updateBuildGhost, placeBuild, tryDismantle };
