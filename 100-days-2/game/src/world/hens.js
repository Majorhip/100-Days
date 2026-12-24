// Mags' hens, in the yard behind the museum: they scratch, bathe in the dust, sit on the rail at night, lay an egg a day for days on end, and come
// running when somebody rattles the tin. One of them is very cross. Their days: src/game/hens.js; how they walk: walker.js.
// A story comes first: while one of them is up in the loft (src/world/friends.js), she isn't here. R.noAlive (tests): they stand in the yard.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { box, cyl, sph, part, merge } from '../core/geometry.js';
import { MAT_VC } from '../gfx/core.js';
import { YARD, COOP, HEN_AT as AT, HEN_GO as GO, HEN_FAR as FAR, GRAIN, HEN_SAYS as SAYS } from '../data/hens.js';
import { henDay, henLong, eggThere } from '../game/hens.js';
import { ROOM } from '../data/museum.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { lives, spellOf, alive } from './alive.js';
import { walker } from './walker.js';
import { body } from './bodies.js';
import { heightAt } from './terrain.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { FOLK_NOW } from './folk.js';
import { SCOUT, SCOUT_MEETS } from './scout.js';
import { POIS } from '../player/targeting.js';
import { give } from '../player/inventory.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';

lives('hens', ['hens']);
const H = { hens: [], egg: null, grain: null, fluff: null, fed: -999, t: 0, said: 0, cluck: 3 }, hot = () => seasonAt(G.day).day >= 30;
/** the coop: a lean-to against the back wall, a rail, a box with straw, a tin of grain; and the bare patch where they bathe */
function buildHens(scene) {
  const y = heightAt(COOP.x, COOP.z), out = [], post = (x, z, h) => out.push(part(cyl(0.035, 0.04, h, 6), 0x7a6248, [x, y + h / 2, z])), x0 = COOP.x - COOP.d / 2, x1 = COOP.x + COOP.d / 2, z0 = COOP.z - COOP.w / 2, z1 = COOP.z + COOP.w / 2;
  for (const z of [z0 + 0.06, z1 - 0.06]) { post(x0 + 0.05, z, 0.98); post(x1 - 0.05, z, 1.24); } for (let i = 0; i < 5; i++) out.push(part(box(COOP.d + 0.32, 0.025, COOP.w / 5 + 0.03), i % 2 ? 0x9fa6a4 : 0x8d9694, [COOP.x - 0.04, y + 1.13, z0 + (i + 0.5) * COOP.w / 5], [0, 0, 0.24]));   // (a tin roof)
  out.push(part(cyl(0.026, 0.026, 1.35, 7), 0x8a6d4c, [AT.roost[1][0], y + COOP.up - 0.026, AT.roost[1][1]], [Math.PI / 2, 0, 0])); for (const z of [-0.62, 0.62]) out.push(part(cyl(0.024, 0.028, COOP.up, 6), 0x7a6248, [AT.roost[1][0], y + COOP.up / 2, AT.roost[1][1] + z]));   // the rail
  const [nx, nz] = AT.nest; out.push(part(box(0.46, 0.05, 0.50), 0x8c6b45, [nx, y + 0.03, nz]), part(box(0.46, 0.18, 0.03), 0x9a7850, [nx, y + 0.10, nz - 0.24]), part(box(0.46, 0.34, 0.03), 0x9a7850, [nx, y + 0.18, nz + 0.24]), part(box(0.03, 0.34, 0.50), 0x90704a, [nx + 0.22, y + 0.18, nz]), part(box(0.03, 0.09, 0.50), 0xa38158, [nx - 0.22, y + 0.06, nz]), part(cyl(0.19, 0.17, 0.05, 11), 0xd9bd6a, [nx, y + 0.075, nz]));
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.08 + (i % 5) * 0.026; out.push(part(box(0.17, 0.008, 0.012), [0xe4cb7c, 0xcfae58][i % 2], [nx + Math.cos(a) * r, y + 0.105 + (i % 3) * 0.008, nz + Math.sin(a) * r], [0, a + 1.2, 0.12])); }
  const [tx, tz] = AT.tin, ty = heightAt(tx, tz); out.push(part(cyl(0.17, 0.17, 0.40, 14), 0xc25a3a, [tx, ty + 0.20, tz]), part(cyl(0.178, 0.178, 0.03, 14), 0xe8dcc0, [tx, ty + 0.27, tz]), part(cyl(0.18, 0.18, 0.03, 14), 0xb9bdb6, [tx, ty + 0.415, tz]), part(sph(0.03, 8, 6), 0x8d9694, [tx, ty + 0.44, tz]));
  const m = new THREE.Mesh(merge(out), MAT_VC); m.castShadow = m.receiveShadow = true; const flat = AT.dust.map(([x, z], i) => part(cyl(0.42, 0.44, 0.012, 13), 0x8b7152, [x, heightAt(x, z) + 0.008, z], [0, i, 0], [1, 1, 0.86])), d = new THREE.Mesh(merge(flat), MAT_VC); d.receiveShadow = true; scene.add(m, d);
  H.egg = new THREE.Mesh(merge([part(sph(0.026, 10, 8), 0xe2b48c, [0, 0, 0], null, [1, 1, 1.28], 0)]), MAT_VC); H.egg.position.set(nx - 0.03, y + 0.125, nz); H.egg.visible = false; scene.add(H.egg);
  const g = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 0.85; g.push(part(box(0.016, 0.01, 0.022), [0xe6c35a, 0xd9a93c][i % 2], [Math.cos(a) * r, 0.012, Math.sin(a) * r], [0, a, 0])); } H.grain = new THREE.Mesh(merge(g), MAT_VC); H.grain.position.set(AT.feed[0], heightAt(...AT.feed), AT.feed[1]); H.grain.visible = false; scene.add(H.grain);
  const f = []; for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.6 + (i * 7 % 10) / 10 * 2.6, x = YARD.x + Math.cos(a) * r, z = YARD.z + Math.sin(a) * r; f.push(part(box(0.035, 0.004, 0.10), [0x9a4f28, 0xc48448, 0x7e3a1e][i % 3], [x, heightAt(x, z) + 0.02, z], [0.1, a * 1.7, 0.15])); } H.fluff = new THREE.Mesh(merge(f), MAT_VC); H.fluff.visible = false; scene.add(H.fluff);   // (they lose their feathers)
  body(() => H.hens.length ? [[COOP.x, COOP.z - 0.55, 0.42], [COOP.x, COOP.z + 0.55, 0.42]] : null);   // (you can't walk into the coop. They can)
  POIS.push({ id: 'hentin', x: tx, y: ty + 0.4, z: tz, reach: 2.4, tall: 0.2, on: () => !night(), label: SAYS.tin, act: feed }, { id: 'henegg', x: nx, y: y + 0.2, z: nz, reach: 2.4, tall: 0.15, on: () => H.egg.visible, label: SAYS.egg, act: take });
  for (let i = 0; i < 3; i++) { const w = walker('Hen', { wide: 0.13, seen: 60, round: 5, speed: 4, size: [1.08, 0.97, 1][i], ok: (x, z) => Math.abs(x - YARD.x) < 6 && Math.abs(z - YARD.z) < 6 && z < ROOM.z - ROOM.w / 2 - 0.3 /* the museum's big room */ }), q = { w, i, n: i * 3, what: null, left: 0, at: null, act: 'day', t: 0, hop: 0 }; w.put(YARD.x + i - 1, YARD.z + i * 0.7 - 0.7, i * 2); H.hens.push(q);
    q.poi = { id: 'hen' + i, x: 0, y: 0, z: 0, reach: 1.9, tall: 0.3, on: () => i === 0 && q.act === 'cross' || q.what === 'nest' && spellOf('hens') === 'broody' && !w.hide, label: i ? 'Look at the hen' : 'Say sorry to the hen', act: () => { hint(line(i ? 'broody' : 'cross'), 3.5); squawk(); } }; POIS.push(q.poi); }
}
const line = k => SAYS[k][H.said++ % SAYS[k].length], night = () => G.hour < 5.8 || G.hour > 18.6;
function squawk() { sfx('squawk'); }
/** grain for everybody. (You, or Mags in the morning) */
function feed() {
  if (R.t - H.fed < GRAIN.wait) { hint(line('full'), 3); sfx('cluck'); return; } sfx('grain'); scatter(); hint('The hens come running.', 2.5);
}
function scatter() { H.fed = R.t; for (const q of H.hens) if (!q.w.hide && q.what !== 'nest' && q.act !== 'grain') { q.act = 'grain'; q.t = -q.i * 0.35; q.up = false; q.w.up = 0; } }
function take() { if (!H.egg.visible) return; alive().egg = G.day; H.egg.visible = false; give('egg', 1); sfx('pickup'); hint(SAYS.got, 3); }

/* ---------- one hen ---------- */
const SIT = { roost: 'Roost', row: 'Idle', nest: 'Broody', dust: 'Dust', shade: 'Hot' };
function place(q, what) { const i = q.i, a = what === 'nest' ? AT.nest : what === 'shade' ? AT.shade[i] : AT[what][i]; return { x: a[0], z: a[1], yaw: what === 'nest' || what === 'row' || what === 'shade' || what === 'roost' ? -Math.PI / 2 + (chance(G.day + i, 'henyaw') - 0.5) * (what === 'roost' ? 0.2 : 0.7) : i * 1.9 }; }
function think(q, dt) {
  const w = q.w, p = G.p, near = w.near, you = !R.aboard && !R.ride; q.t += dt;
  if (q.act === 'grain') {   // everybody runs, and eats
    const a = q.i * 2.1 + 0.4, x = AT.feed[0] + Math.sin(a) * 0.55, z = AT.feed[1] + Math.cos(a) * 0.55; if (q.t < 0) return; if (q.t > GRAIN.eat) { q.act = 'day'; q.what = null; return; } w.still('Eating'); if (w.far(x, z) > 0.3 && !q.up) { if (w.walk(x, z, GO.run, dt, 0.2)) q.up = true; } else if (w.face(a + Math.PI, dt, 0.4)) { /* she eats */ } return;
  }
  const spell = R.noAlive ? null : spellOf('hens'), what = R.noAlive ? 'stand' : henDay(G.day, G.hour, G.weather, spell, q.i, q.n, hot()), sits = SIT[what];
  if (q.act === 'cross') { w.still('Threat'); w.v = 0; w.face(w.you(), dt, 0.15); if (!q.said) { q.said = true; if (near < 8) squawk(); } if (near > FAR.cross + 0.6 || q.t > 9) { q.act = near < FAR.cross ? 'aside' : 'day'; q.t = 0; q.what = null; q.rest = R.t + 14; } return; }
  if (you && near < FAR.cross && q.i === 0 && !sits && !(q.rest > R.t) && !R.noAlive) { q.act = 'cross'; q.t = 0; q.said = false; return; }
  if (you && near < FAR.aside && what !== 'roost' && what !== 'nest' && q.act !== 'aside') { q.act = 'aside'; q.t = 0; w.up = 0; const a = Math.atan2(w.x - p.x, w.z - p.z) + (chance(G.day * 60 + Math.floor(R.t), 'aside' + q.i) - 0.5) * 1.6; let x = w.x + Math.sin(a) * 2.2, z = w.z + Math.cos(a) * 2.2; if (Math.hypot(x - YARD.x, z - YARD.z) > YARD.r + 1) { x = YARD.x + Math.sin(a + 1.2) * 1.5; z = YARD.z + Math.cos(a + 1.2) * 1.5; } q.at = { x, z }; if (near < 1 || q.i === 1) sfx('cluck'); }
  if (q.act === 'aside') { if (w.walk(q.at.x, q.at.z, near < 0.8 ? GO.run : GO.walk * 1.5, dt) || q.t > 4) { q.act = 'day'; q.what = null; } return; }
  if (sits) {   // a place of her own
    if (q.what !== what) { q.what = what; q.here = false; } const s = place(q, what); if (!q.here) { w.up = Math.max(0, w.up - dt * 2); if (!w.walk(s.x, s.z, w.far(s.x, s.z) > 5 ? GO.run : GO.walk, dt, 0.12)) return; if (!w.face(s.yaw, dt, 0.25)) return; q.here = true; } w.still(what === 'nest' && spell !== 'broody' ? 'Roost' : what === 'shade' && chance(G.day * 24 + Math.floor(G.hour * 6), 'pant' + q.i) < 0.4 ? 'Roost' : SIT[what]); w.up = what === 'roost' ? Math.min(COOP.up, w.up + dt * 1.6) : what === 'nest' ? 0.075 : 0;
    if (what === 'dust' && w.near < 20 && (q.puff = (q.puff || 0) - dt) <= 0) { q.puff = 0.7 + Math.random(); puff(w.x, w.y + 0.06, w.z, 0xb59a74, 4, { size: 0.05, speed: 0.6, up: 0.5 }); } return;
  }
  w.up = Math.max(0, w.up - dt * 2); if (!q.what || SIT[q.what] || (q.left -= dt) <= 0) { q.n++; q.what = what; q.left = henLong(G.day, what, q.i, q.n); q.at = null; }
  if (!q.at) { const a = chance(G.day * 40 + q.n, 'henat' + q.i) * 6.28, r = Math.sqrt(chance(G.day * 40 + q.n, 'henr' + q.i)) * YARD.r; q.at = { x: YARD.x + Math.sin(a) * r, z: YARD.z + Math.cos(a) * r }; }
  if (R.noAlive) { w.still('Idle'); return; } if (!q.at.there) { if (w.walk(q.at.x, q.at.z, GO.walk, dt)) q.at.there = true; return; } w.still({ scratch: 'Scratch', peck: 'Eating', look: 'Look' }[q.what] || 'Idle');
}
function updateHens(dt) {
  const p = G.p, d = Math.hypot(p.x - YARD.x, p.z - YARD.z); H.t += dt; if (d > 115 || !R.started) { for (const q of H.hens) { q.w.near = 1e9; if (q.w.g) q.w.g.visible = false; q.poi.y = -50; } return; }
  const spell = R.noAlive ? null : spellOf('hens'), live = !R.panel && !R.sleeping && !R.cinematic; H.egg.visible = eggThere(G.day, G.hour, spell, alive().egg); H.fluff.visible = spell === 'moult'; H.grain.visible = R.t - H.fed < GRAIN.eat;
  const m = FOLK_NOW.museum; if (live && m && m.act === 'feed' && !m.path.length && H.mags !== G.day) { H.mags = G.day; scatter(); if (d < 25) sfx('grain'); }
  for (const q of H.hens) {
    const w = q.w; w.hide = q.i === 0 && !!SCOUT.loft; w.begin(); if (live && !w.hide) think(q, dt); else w.v = 0;
    const n = w.m && w.m.now().name, busy = n !== 'Idle' && n !== 'Look' && n !== 'Hot'; w.show(dt, { look: busy || w.near > 6 ? null : { x: p.x, y: p.y + 1.2, z: p.z } }); Object.assign(q.poi, { x: w.x, y: w.hide ? -50 : w.y + 0.2, z: w.z });
  }
  if (live && R.goannaAt && Math.hypot(R.goannaAt.x - YARD.x, R.goannaAt.z - YARD.z) < 16 && (H.shout = (H.shout || 0) - dt) <= 0) { H.shout = 5 + Math.random() * 4; if (d < 30) squawk(); }   // they shout at the goanna
  if (live && d < 14 && !night() && (H.cluck -= dt) <= 0) { H.cluck = 3 + Math.random() * 7; sfx('cluck'); }
}
SCOUT_MEETS.push(() => { let best = null, l = 9; for (const q of H.hens) { const d = Math.hypot(q.w.x - SCOUT.x, q.w.z - SCOUT.z); if (!q.w.hide && q.w.near < 60 && d < l && !SIT[q.what]) { l = d; best = q; } } return best && { x: best.w.x, z: best.w.z, kind: 'hen' }; });
sight('hen', () => H.hens.filter(q => q.w.g && q.w.g.visible).map(q => ({ x: q.w.x, y: q.w.y + 0.22, z: q.w.z, yaw: q.w.yaw, doing: q.act === 'cross' ? 'cross' : '', spell: spellOf('hens') })));
export { H as HENS, buildHens, updateHens, feed as feedHens };
