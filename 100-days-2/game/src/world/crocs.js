// The crocs of the river and the mangroves: where they lie, the marks they leave, how they warn you, and what happens if
// you stay anyway. The rules are in src/game/estuary.js, the numbers and the places in src/data/estuary.js.
// One model is enough: the crocs live so far apart that you never see two at once.
// Always three warnings, and always six seconds after the last one. Boats, jetties and the creek are safe. Nothing gory:
// the screen goes dark and Uncle Ray says what went wrong.
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { box, cyl, part, merge } from '../core/geometry.js';
import { vcMesh, MAT_VC } from '../gfx/core.js';
import { G, R, setG } from '../state.js';
import { CROCS, CROC } from '../data/estuary.js';
import { crocAt, crocStep } from '../game/estuary.js';
import { seasonAt } from '../game/season.js';
import { levelOf } from '../data/difficulty.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { heightAt } from './terrain.js';
import { depthAt, seaLevel } from './sea.js';
import { spotAt } from './spots.js';
import { puff, nightAmount } from './sky.js';
import { restoreNode } from './gathering.js';
import { NODES } from './nodes.js';
import { SCOUT } from './scout.js';
import { groundAt } from '../player/movement.js';
import { inv } from '../player/inventory.js';
import { stopFishing } from '../player/fishing.js';
import { blackout } from '../player/health.js';
import { POIS } from '../player/targeting.js';
import { removeStructure } from '../build/structures.js';
import { readSave, mergeSave, applyWorldState } from '../save.js';
import { showMessage } from '../ui/panels.js';
import { hint, uiFade, uiDamage } from '../ui/hud.js';
import { lesson } from '../ui/tips.js';
import { $ } from '../ui/dom.js';
import { sfx } from '../audio/audio.js';

/* m: the model. c: whose turn it is. mode: 'bank', 'slide', 'water' or 'away'. w: how interested it is (game/estuary.js).
   edge: how far you are from the water. safe: the last safe place you stood. calm: seconds in which nothing starts.
   out: which ones you have frightened into the water, and until when (hours since day 1) */
const C = { m: null, c: null, mode: 'away', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 0, w: { m: 0, said: 0, t: 0 }, edge: 99, deep: 0, wild: false, safe: null, calm: 0, look: 0, out: {}, eyes: null, show: null, lurk: false };
const WEST = -262;   // no crocs come this far down the river: the town is there
const now = () => G.day * 24 + G.hour, far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z);
const RAY = ['Too close to the water, kiddo.', 'Five big steps back. Every time.', 'I found your hat. We will not talk about your sandwich.'];

/* ---------- where the water is ---------- */
/** metres to the nearest water a croc could use, up to 8; 0: you are in it */
function edgeAt(x, z) {
  if (depthAt(x, z) > 0.12) return 0;
  for (const r of [1, 2, 3, 4, 5, 6, 8]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (depthAt(X, Z) > 0.2 && crocWater(X, Z)) return r; }
  return 99;
}
const crocWater = (x, z) => { if (x > WEST) return false; const s = spotAt(x, z); return s === 'river' || s === 'mangrove'; };
/** standing on boards, well above the water */
const onBoards = () => groundAt(G.p.x, G.p.z) > heightAt(G.p.x, G.p.z) + 0.3 && G.p.y > seaLevel() + 0.35;

/* ---------- building it ---------- */
/** the slide: a smooth, darker groove down the mud, from where it lies to the water. One ribbon that follows the ground */
function slide1(c, out) {
  const dx = Math.cos(c.to), dz = Math.sin(c.to), W = [-0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62], pos = [], col = [], idx = [], n = 34, mud = new THREE.Color(0x857760), wet = new THREE.Color(0x54493a), k = new THREE.Color();
  for (let i = 0; i <= n; i++) { const d = -3 + i * 0.42, bend = Math.sin(d * 0.5 + c.x) * 0.22, wide = Math.min(1, (i + 1) / 5) * (1 + 0.12 * Math.sin(i * 1.7)); W.forEach((w, j) => { const s = w * wide + bend, x = c.x + dx * d - dz * s, z = c.z + dz * d + dx * s, e = Math.abs(j - 3) / 3; pos.push(x, heightAt(x, z) + (e > 0.99 ? -0.02 : 0.02), z); k.copy(wet).lerp(mud, e * e); col.push(k.r, k.g, k.b); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); out.push(g.toNonIndexed());
}
/** dry ground about 12 m behind it */
function signSpot(c) { let best = null, most = -9; for (let r = 9; r < 16; r += 1) for (let a = -1.2; a < 1.21; a += 0.2) { const x = c.x + Math.cos(c.to + Math.PI + a) * r, z = c.z + Math.sin(c.to + Math.PI + a) * r, k = Math.min(1.7, heightAt(x, z)) - Math.abs(a) * 0.2 - Math.abs(r - 12) * 0.05; if (k > most) { most = k; best = [x, z]; } } return best; }
function buildCrocs(scene) {
  C.file = loadWildlife(['Croc', 'MudCrab']);
  const out = [], slab = [];
  for (const c of CROCS) {
    slide1(c, slab);
    // Ray's sign, on the land side
    const [x, z] = signSpot(c), y = heightAt(x, z), yaw = Math.atan2(x - c.x, z - c.z), f = (px, py, pz) => [x + Math.cos(yaw) * px + Math.sin(yaw) * pz, y + py, z - Math.sin(yaw) * px + Math.cos(yaw) * pz];
    out.push(part(cyl(0.05, 0.06, 2, 7), 0x77603f, f(0, 0.8, 0)), part(box(0.95, 0.72, 0.05), 0xf2c230, f(0, 1.6, 0.06), [0, yaw, 0]), part(box(0.84, 0.61, 0.02), 0x1f1d1a, f(0, 1.6, 0.09), [0, yaw, 0]));
    // a croc in yellow: jaws, eye, back
    const y0 = 0xf2c230; for (const [px, py, w, h, r] of [[0.14, 1.68, 0.44, 0.07, 0.22], [0.12, 1.54, 0.46, 0.07, -0.12], [-0.16, 1.62, 0.24, 0.22, 0], [-0.1, 1.76, 0.09, 0.09, 0]]) out.push(part(box(w, h, 0.02), y0, f(px, py, 0.105), [0, yaw, r]));
    for (let i = 0; i < 4; i++) out.push(part(box(0.035, 0.07, 0.02), 0xffffff, f(0.06 + i * 0.09, 1.62, 0.115), [0, yaw, 0]));
    POIS.push({ id: 'crocsign' + c.id, x, y: y + 1.5, z, reach: 4.2, tall: 0.3, label: 'Read the sign', act: () => { seen(c); showMessage('🐊 ' + c.n + ' lives here', 'Stay <b>5 big steps</b> from the water.<br>Never swim here.<br><br><span class="dim">' + SIGNS[c.id] + '</span>', null, 'OK'); } });
  }
  const m = vcMesh(out), g = new THREE.Mesh(merge(slab), MAT_VC); m.castShadow = true; m.receiveShadow = g.receiveShadow = true; scene.add(m, g); C.marks = g;
}
const SIGNS = { beryl: 'Ray: "Beryl is shy. Beryl is also four metres long."', kevin: 'Ray: "Kevin likes his space."', doris: 'Ray: "Doris is younger than she looks."', gary: 'Ray: "Gary has eaten one of my boots. Just the one."', trevor: 'Ray: "I called him Trevor so I don\'t panic."', princess: 'Ray: "She was called that before I met her."' };
/** once the models are here, behind the loading bar (src/boot.js) */
async function crocsArrive() {
  await C.file; C.m = wildlife('Croc'); if (!C.m) return; C.m.g.rotation.order = 'YXZ'; C.m.g.position.y = -300; R.scene.add(C.m.g);
  const eye = new THREE.MeshBasicMaterial({ color: 0xff5a3c }), g = C.eyes = new THREE.Group(); for (const s of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), eye); e.position.set(s, 0, 0); g.add(e); } g.visible = false; R.scene.add(g);
}
/** you know about this one: it goes on the map */
function seen(c) { G.wild.crocs = G.wild.crocs || {}; if (!G.wild.crocs[c.id]) G.wild.crocs[c.id] = G.day; }
const crocMarks = () => CROCS.filter(c => G.wild.crocs && G.wild.crocs[c.id]).map(c => ['🐊', c.x, c.z]);

/* ---------- what it does ---------- */
/** the first water deep enough to float in, down the slide */
function pool(c) { for (let d = 3; d < 45; d += 1) { const x = c.x + Math.cos(c.to) * d, z = c.z + Math.sin(c.to) * d; if (depthAt(x, z) > 0.8) return { x, z }; } return { x: c.x + Math.cos(c.to) * 12, z: c.z + Math.sin(c.to) * 12 }; }
function put(mode) {
  const c = C.c; C.mode = mode; C.t = 0; C.lurk = false; if (mode === 'away') return; C.yaw = Math.atan2(Math.cos(c.to), Math.sin(c.to));
  if (mode === 'bank') { C.x = c.x; C.z = c.z; C.m.still(c.id === 'gary' || c.id === 'princess' ? 'Idle' : 'Gape'); C.m.play(null); } else { Object.assign(C, pool(c)); C.m.still('Float'); C.m.play(null); }
}
function slide() { C.mode = 'slide'; C.t = 0; C.out[C.c.id] = now() + 1.5; C.m.play('Slide'); sfx('splash'); }
/** a place in the water near you for one to come up. It is never closer than 13 metres */
function surface() {
  const p = G.p; let best = null, most = -9; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 13 + i % 5 * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (depthAt(x, z) < 0.7 || !crocWater(x, z)) continue; const k = -(Math.cos(a) * -Math.sin(p.yaw) + Math.sin(a) * -Math.cos(p.yaw)); if (k > most) { most = k; best = { x, z }; } }
  if (best) { Object.assign(C, best); C.mode = 'water'; C.lurk = true; C.m.still('Float'); C.m.play(null); C.yaw = Math.atan2(p.x - C.x, p.z - C.z); puff(C.x, seaLevel() + 0.05, C.z, 0xd8e8ea, 8, { size: 0.12, speed: 0.4, up: 0.7 }); }
}
function move(dt) {
  const p = G.p, c = C.c, w = C.w; C.t += dt; let v = 0;
  if (C.mode === 'slide') {
    const k = Math.min(1, C.t / 2.4), to = pool(c); v = 4.4; const s = k * k * (3 - 2 * k); C.x = c.x + (to.x - c.x) * s; C.z = c.z + (to.z - c.z) * s; if (k > 0.55 && !C.wet) { C.wet = 1; puff(C.x, seaLevel() + 0.1, C.z, 0xe8f2f2, 14, { size: 0.24, speed: 1.6, up: 1.8 }); }
    if (k >= 1) { C.wet = 0; C.mode = 'water'; C.t = 0; C.m.play(null); C.m.still('Float'); }
  } else if (C.mode === 'water') {
    const near = [99, 10, 6, 3.4][w.said], d = Math.hypot(p.x - C.x, p.z - C.z), home = C.lurk ? null : pool(c); let to = null;
    if (w.said && C.calm <= 0) to = d > near ? { x: p.x, z: p.z, v: w.said > 1 ? 1.7 : 0.8 } : null; else if (home && Math.hypot(home.x - C.x, home.z - C.z) > 1.5) to = { ...home, v: 0.6 };
    const face = to || { x: p.x, z: p.z }, a = Math.atan2(face.x - C.x, face.z - C.z); if (to || w.said) C.yaw += clamp(angDiff(C.yaw, a), -dt * 1.3, dt * 1.3);
    if (to) { const nx = C.x + Math.sin(C.yaw) * to.v * dt, nz = C.z + Math.cos(C.yaw) * to.v * dt; if (depthAt(nx, nz) > 0.45) { C.x = nx; C.z = nz; v = to.v; } }
  }
  const s = c.big, h = heightAt(C.x, C.z), wet = seaLevel(), afloat = C.mode === 'water' || C.mode === 'slide' && depthAt(C.x, C.z) > 0.5, y = afloat ? Math.max(wet + FLOAT * s, h + 0.05) : h; C.y = C.mode === 'bank' ? y : C.y + (y - C.y) * Math.min(1, dt * 7);
  const f = 1.4 * s, slope = afloat ? 0 : -Math.atan2(heightAt(C.x + Math.sin(C.yaw) * f, C.z + Math.cos(C.yaw) * f) - heightAt(C.x - Math.sin(C.yaw) * f, C.z - Math.cos(C.yaw) * f), 2 * f); C.pitch += (slope - C.pitch) * (C.mode === 'bank' ? 1 : Math.min(1, dt * 6));
  C.m.g.position.set(C.x, C.y, C.z); C.m.g.rotation.set(C.pitch, C.yaw, 0); C.m.g.scale.setScalar(s); if (C.mode === 'water' && v > 0.02 && C.now !== 'Swim') { C.now = 'Swim'; C.m.play('Swim'); } else if (C.mode === 'water' && v <= 0.02 && C.now === 'Swim') { C.now = null; C.m.play(null); } if (C.mode !== 'water') C.now = null;
  C.m.step(dt, 0);
  // its eyes shine red in your light, as real ones do
  const shine = nightAmount() > 0.5 && (R.lampOn || R.torchLight.userData.on), e = C.eyes; e.visible = shine && Math.hypot(p.x - C.x, p.z - C.z) < 70 && C.m.g.visible; if (e.visible) { e.position.set(0, 0, 0); C.m.bone('Head').getWorldPosition(e.position); e.position.y += 0.16 * s; e.position.x += Math.sin(C.yaw) * 0.12; e.position.z += Math.cos(C.yaw) * 0.12; e.rotation.y = C.yaw; }
}
const FLOAT = -0.42;   // how far under the surface its belly line sits, in metres for a 4.7 m one

/* ---------- the warnings ---------- */
const WARN = { 1: ['🐊', 'A croc is watching', 'Step back from the water'], 2: ['🐊', 'Step back!', ''], 3: ['🐊', 'GET BACK NOW!', ''], ok: ['👍', 'Safe here', ''] }, SWIM = { 1: ['🐊', 'Crocs swim here', 'Get out of the water'], 2: ['🐊', 'Get out!', ''], 3: ['🐊', 'GET OUT NOW!', ''] };
function warn(k, secs) {
  let el = $('crocwarn'); if (!el) { el = document.createElement('div'); el.id = 'crocwarn'; $('hud').appendChild(el); }
  if (!k) { el.className = ''; C.show = null; return; } const [e, t, s] = C.edge === 0 && SWIM[k] || WARN[k]; el.innerHTML = '<div><i>' + e + '</i><b>' + t + '</b>' + (s ? '<span>' + s + '</span>' : '') + '</div>'; el.className = 'on w' + k; C.show = { k, t: secs };
}
function heard(n) {
  const dog = SCOUT.m && SCOUT.m.g.visible && far(SCOUT.x, SCOUT.z) < 30;
  if (n === 1) sfx('bubbles'); else if (n === 2) { sfx(dog ? 'growl' : 'bubbles'); if (dog) sfx('bark'); } else { sfx('crocgrowl'); R.shake = Math.max(R.shake, 0.15); }
}

/* ---------- too late ---------- */
function strike() {
  const p = G.p, easy = levelOf(G) === 'easy'; warn(null); if (R.fish) stopFishing(); R.cinematic = true; R.keys = {}; C.w = { m: 0, said: 0, t: 0 }; C.calm = 25;
  const a = Math.atan2(C.x - p.x, C.z - p.z); if (C.m) { C.x = p.x + Math.sin(a) * 3.9; C.z = p.z + Math.cos(a) * 3.9; C.y = Math.max(heightAt(C.x, C.z), seaLevel() + FLOAT); C.yaw = a + Math.PI; C.m.g.visible = true; C.m.g.position.set(C.x, C.y, C.z); C.m.g.rotation.set(0, C.yaw, 0); C.m.play('Lunge', { once: true }); C.leap = 1.2; }
  C.turn = Math.atan2(-Math.sin(a), -Math.cos(a)); sfx('splash'); sfx('crocsnap'); R.shake = 0.4; puff(C.x, seaLevel() + 0.2, C.z, 0xf0f8f8, 24, { size: 0.3, speed: 3, up: 3.4 });
  G.stats.crocs = (G.stats.crocs || 0) + 1;
  setTimeout(() => {
    if (easy) { uiDamage(); const s = C.safe; if (s && !R.aboard) { p.x = s.x; p.z = s.z; p.y = groundAt(p.x, p.z); } R.cinematic = false; blackout('croc'); return; }   // it missed; you fell over your own feet, a long way off
    uiFade(true, 350, () => { sfx('blackout'); showMessage('🐊 The croc got you', '<b>RAY:</b> "' + RAY[(G.stats.crocs - 1) % RAY.length] + '"<br><br>You go back to your last save.', back, 'Try again'); });
  }, 620);
}
/** the world as it was at the last save */
function back() {
  const s = readSave(); if (!s) { R.cinematic = false; blackout('croc'); return; }
  const n = (G.stats.crocs || 1); for (const k in { ...G.nodeState }) if (NODES[k]) restoreNode(NODES[k]); for (const q of [...G.structures]) removeStructure(q);
  setG(mergeSave(s)); G.stats.crocs = n; applyWorldState(); R.cinematic = false; R.aboard = null; R.swim = false; C.calm = 25; C.safe = null; C.c = null; R.startGame(false); uiFade(false, 900); R.invuln = 4;
}

/* ---------- every frame ---------- */
/** true while a croc has its eye on you: the game does not save itself then (src/boot.js) */
R.crocNear = () => C.w.m > 0.05 || C.calm > 0;
R.crocMarks = crocMarks;
function updateCrocs(dt, live) {
  if (!R.started || !C.m) return; const p = G.p;
  if (C.leap > 0) { C.leap -= dt; C.m.step(dt, 0); if (C.turn !== undefined && C.leap > 0.4) p.yaw += angDiff(p.yaw, C.turn) * Math.min(1, dt * 14); return; }
  C.marks.visible = p.x < -200;
  // which one is nearest, and where it is
  if ((C.look -= dt) <= 0) {
    C.look = 0.25; let c = null, near = 1e9; for (const q of CROCS) { const d = far(q.x, q.z); if (d < near) { near = d; c = q; } }
    const jump = C.was ? Math.hypot(p.x - C.was.x, p.z - C.was.z) > 25 : true; C.was = { x: p.x, z: p.z };   // you were brought here: nobody saw it move
    if ((!C.lurk || jump) && (c !== C.c || near > 75 || jump)) { const tide = seaLevel(), at = near > 170 ? 'away' : (C.out[c.id] || 0) > now() ? 'water' : crocAt(c, G.day, G.hour, tide, seasonAt(G.day).dry); if (c !== C.c || at !== C.mode || C.lurk) { C.c = c; put(at); } }
    const free = R.aboard || onBoards(); C.edge = free ? 99 : edgeAt(p.x, p.z); C.deep = free ? 0 : depthAt(p.x, p.z); C.wild = C.edge < 9 && (C.edge > 0 || crocWater(p.x, p.z)); if (C.edge >= CROC.safe && !free && depthAt(p.x, p.z) < 0) C.safe = { x: p.x, z: p.z };
    if (near < 45 && C.mode !== 'away') { const q = C.c; if (far(C.x, C.z) < 40) seen(q); }
  }
  if (!C.c) return; const d = far(C.x, C.z), v = C.mode !== 'away' && d < 150; C.m.g.visible = v; if (!v && C.eyes) C.eyes.visible = false;
  if (v) move(live ? dt : 0);
  if (!live || R.cinematic) return;
  if (C.mode === 'bank' && d < 13 && !R.cinematic) { slide(); if (d < 60) hint('Splash! It slid into the water.', 3); }
  // does it care?
  if (C.calm > 0) { C.calm -= dt; C.w.m = 0; }
  else {
    const r = R.noCrocs || R.crocsOff && R.crocsOff() ? null : crocStep(C.w, { edge: C.edge, deep: C.deep, croc: C.mode === 'away' ? 999 : d, wild: C.wild, boat: !!R.aboard || C.edge > 8, smell: inv('frame') + inv('berley') > 0, level: levelOf(G) }, dt);
    if (r === 'strike') { strike(); return; }
    if (r) { warn(r, 4); heard(r); if (r >= 2 && (C.mode === 'away' || d > CROC.home)) surface(); if (C.mode === 'bank') slide(); }
  }
  if (C.wild && C.edge < 9 && !R.noCrocs) lesson('crocs', '🐊', 'Crocs live here', 'Stay <b>5 big steps</b> from the water.', 'Never swim here. Boats are safe.', 'If you see a warning, step back.');
  if (C.show) { const s = C.show; if (s.k !== 'ok' && C.w.said && (C.edge >= CROC.safe || R.aboard)) warn('ok', 2.5); else if ((s.t -= dt) <= 0 && (s.k === 'ok' || !C.w.said || C.w.said < 3 && s.t < -1)) warn(null); }
  if (C.lurk && C.w.m <= 0 && d > 30) { C.lurk = false; C.c = null; }
}
export { C as CROC_NOW, buildCrocs, crocsArrive, updateCrocs, edgeAt, crocWater, seen as crocSeen, strike as crocStrike, back as backToSave };
