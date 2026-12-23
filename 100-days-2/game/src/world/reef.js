// The reef: the coral, the fish that swim among it, and how it all looks from under the water.
// The numbers are in src/data/reef.js, the rules in src/game/dive.js; diving itself is src/player/dive.js.
// Coral and fish are only made near you. Which coral stands where comes from the place itself, so it never changes.
import * as THREE from 'three';
import { angDiff, clamp, lerp } from '../core/math.js';
import { GU, MAT_VC_DS, gfxInject } from '../gfx/core.js';
import { G, R } from '../state.js';
import { SWIMMERS, LOOK_CM, LIFE, CORALS } from '../data/reef.js';
import { whoSwims, spearHits } from '../game/dive.js';
import { fishLength } from '../game/fishing.js';
import { reefGeos } from '../models/reef.js';
import { caughtFish, paintFish } from '../models/fish.js';
import { heightAt } from './terrain.js';
import { seaLevel, seaDepth, waterLevel } from './sea.js';
import { spotAt, reefAt } from './spots.js';
import { STYLE, NIGHT } from '../data/habits.js';
import { isNight } from '../game/habits.js';
import { planted, plan, drop, doing, many, likely, buildHabits, updateHabits, noHabits } from './habits.js';
import { nightAmount } from './sky.js';
import { addXP } from '../player/inventory.js';
import { toast } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';

/* fish: the ones swimming now. pool: spare models of each kind. */
const S = { fish: [], pool: {}, near: 0, wait: 0, roof: null, was: 0, at: null, kinds: {}, spots: [] };
const chance = (i, j, k) => { let h = Math.imul(i + 9000, 374761393) ^ Math.imul(j + 9000, 668265263) ^ Math.imul(k + 7, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z);

/* ---------- the coral ---------- */
const GAP = 1.9, MOST = 130, ORDER = Object.keys(CORALS), TOTAL = ORDER.reduce((s, k) => s + CORALS[k][0], 0);
/** what stands in square i, j: { k, x, y, z, s, turn }, or null */
function coralIn(i, j) {
  const x = (i + 0.15 + chance(i, j, 1) * 0.7) * GAP, z = (j + 0.15 + chance(i, j, 2) * 0.7) * GAP, live = reefAt(x, z); if (live < 0.35 || R.paleAt && R.paleAt(x, z)) return null;   // (paleAt: the pale patch, src/world/ranger.js)
  const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + 1.7 * Math.sin(z * 0.13)) * Math.cos(z * 0.19 + 1.3 * Math.sin(x * 0.11)); if (chance(i, j, 3) > 0.16 + patch * 0.6 * live) return null;   // gardens, with sand between them
  const h = heightAt(x, z); if (h > -1.15 || h < -7) return null;
  let r = chance(i, j, 4) * TOTAL, k = ORDER[0]; for (const o of ORDER) { if ((r -= CORALS[o][0]) < 0) { k = o; break; } }
  const [, a, b] = CORALS[k], s = Math.min(a + (b - a) * chance(i, j, 5), Math.max(0.5, -h - 0.55)); return { k, x, y: h - 0.04, z, s, turn: chance(i, j, 6) * 6.283 };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** put the coral round x, z */
function plant(x, z) {
  const reach = R.quality > 2 ? 27 : 19, n = Math.ceil(reach / GAP), ci = Math.round(x / GAP), cj = Math.round(z / GAP), many = {}, all = []; S.spots.length = 0; for (const k of ORDER) many[k] = 0;
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
    const c = coralIn(i, j); if (!c || Math.hypot(c.x - x, c.z - z) > reach || many[c.k] >= MOST) continue;
    S.kinds[c.k].setMatrixAt(many[c.k]++, _m.compose(_p.set(c.x, c.y, c.z), _q.setFromAxisAngle(UP, c.turn), _s.setScalar(c.s))); all.push(c); if (c.k === 'clam' || c.k === 'anemone') S.spots.push(c);
  }
  for (const k of ORDER) { const m = S.kinds[k]; m.count = many[k]; m.visible = many[k] > 0; m.instanceMatrix.needsUpdate = true; } S.at = { x, z }; planted(all);
}

/* ---------- under the water ---------- */
/** the top of the water seen from below: bright overhead, and a mirror further out */
function roofMat() {
  const m = new THREE.ShaderMaterial({ fog: true, side: THREE.BackSide, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform vec3 uSkyTop; uniform vec3 uSunCol; uniform float uNight; varying vec3 vW;
      #include <fog_pars_fragment>
      void main(){
        vec2 p = vW.xz; vec3 V = normalize(vW - cameraPosition);
        float a = texture2D(uNoise, p * 0.09 + uTime * vec2(0.021, 0.013)).r, b = texture2D(uNoise, p * 0.23 - uTime * vec2(0.03, -0.022)).g, r = (a + b) * 0.5;
        float open = smoothstep(0.50, 0.80, V.y + (r - 0.5) * 0.5);   // straight up you see the sky; further out only the reef's own colours
        vec3 col = mix(fogColor * 0.85, uSkyTop * 0.55 + vec3(0.30, 0.42, 0.42) * (1.0 - uNight), open);
        col += uSunCol * pow(smoothstep(0.52, 0.72, r), 2.0) * 0.7 * (1.0 - uNight * 0.8);
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }` });
  m.onBeforeCompile = sh => gfxInject(sh); return m;
}
const SEE = { reef: [34, 0x2a93a6], deep: [30, 0x185f78], outer: [36, 0x175a7c], beach: [15, 0x3b8a8c], headland: [20, 0x2a7478], river: [3.6, 0x4a4a2c], mangrove: [3, 0x4a4628], creek: [12, 0x2c5648], falls: [12, 0x2c5648] };
const _c = new THREE.Color(), _murk = new THREE.Color(0x1f7f92); let clear = 24;
/** the last thing before each picture (src/boot.js): is the camera under the water? */
function updateUnder(dt) {
  const c = R.camera.position, under = R.started && c.y < waterLevel(c.x, c.z) - 0.02 && (R.dive || R.swim) ? 1 : 0;
  if (!under && !S.was) return;
  if (under) {
    const [see, hex] = SEE[reefAt(c.x, c.z) > 0.05 ? 'reef' : spotAt(c.x, c.z)] || SEE.deep, k = S.was ? Math.min(1, dt * 1.2) : 1, night = nightAmount(), f = R.scene.fog; clear += (see * (1 - 0.35 * night) - clear) * k; _murk.lerp(_c.setHex(hex), k);
    if (!S.was) S.far = f.far; f.color.copy(_murk).multiplyScalar(1 - 0.82 * night); f.near = clear * 0.1; f.far = clear * 1.15; R.hemi.color.lerp(_c.setHex(0xfff4e6), 0.75); R.hemi.intensity *= 1.45; R.scene.background = f.color; R.sky.visible = R.moon.visible = R.water.visible = false; GU.fgSunStr.value = 0; GU.fgH.value.z = 0; GU.uSkyHor.value.copy(f.color);
    S.roof.visible = true; S.roof.position.set(c.x, waterLevel(c.x, c.z), c.z);
  } else { R.scene.background = null; R.sky.visible = R.water.visible = true; R.scene.fog.far = S.far || 500; S.roof.visible = false; }
  S.was = under;
}

/* ---------- the fish ---------- */
const seen = kind => (G.reef.met[kind] ? 0 : 1);
/** you have met somebody new */
function meet(kind) {
  if (!LIFE[kind] || !seen(kind) || R.toastBusy()) return;   /* one at a time: there is something to read each time */ const a = LIFE[kind], m = G.reef.met; m[kind] = G.day; addXP(10); sfx('discover'); const n = Object.keys(m).length, all = Object.keys(LIFE).length;
  toast(a.e + ' <b>' + a.n + '</b> (' + n + ' of ' + all + ')<br>' + a.d, 'tip', 9000); if (n === all) toast('🏅 You have met everybody who lives on the reef.', 'ok', 8000);
}
const lengthOf = id => { const L = LOOK_CM[id]; return L ? Math.round(L[0] + Math.random() * (L[1] - L[0])) : fishLength(id, Math.random); };
function addFish(id, x, z) {
  const m = (S.pool[id] || (S.pool[id] = [])).pop() || caughtFish(id, { own: true, style: STYLE[id] }); if (!m) return; const cm = lengthOf(id), h = heightAt(x, z), w = SWIMMERS[id];
  m.g.scale.setScalar(cm / 100 * 1.35); m.g.rotation.order = 'YXZ'; m.g.castShadow = false; if (!m.g.parent) R.scene.add(m.g); m.g.visible = true;
  const f = { id, cm, m, x, z, y: h + (w.low ? 0.45 : 0.9), yaw: Math.random() * 6.28, home: { x, z }, goal: { x, z }, up: w.low ? 0.45 : 0.8 + Math.random() * 1.1, t: 0, spd: 0.4, flee: 0, nose: 0, on: true }; S.fish.push(f); return f;
}
function dropFish(f) { drop(f, true); f.m.g.visible = false; S.pool[f.id].push(f.m); S.fish.splice(S.fish.indexOf(f), 1); }
/** new fish come in from where you cannot see well */
function stock() {
  const most = many(R.quality > 2 ? 15 : 9); if (S.fish.length >= most) return;
  const a = Math.random() * 6.28, d = 4.5 + Math.random() * 10, x = G.p.x + Math.cos(a) * d, z = G.p.z + Math.sin(a) * d; if (reefAt(x, z) < 0.3 || seaDepth(x, z) < 1.1) return;
  const day = !isNight(G.hour), id = whoSwims(Math.random(), k => paintFish(k, 0) && S.fish.filter(f => f.id === k).length < (SWIMMERS[k].gang > 1 && (day || k !== 'parrot') ? 6 : 2) && (day || !NIGHT.gone.includes(k)), likely); if (!id) return;   // (those are out of sight at night; a parrotfish sleeps on its own)
  for (let i = 0; i < (day || id !== 'parrot' ? SWIMMERS[id].gang : 1) && S.fish.length < most; i++) addFish(id, x + Math.random() * 2 - 1, z + Math.random() * 2 - 1);
}
/** speed: how fast you are moving. Slow swimmers get closer */
function moveFish(dt, speed) {
  const p = G.p, eye = R.camera.position, top = seaLevel();
  for (let i = S.fish.length - 1; i >= 0; i--) {
    const f = S.fish[i], w = SWIMMERS[f.id], dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz, f.y - eye.y); if (Math.hypot(dx, dz) > (f.act === 'sweep' ? 32 : 25)) { dropFish(f); continue; }
    f.t -= dt; f.flee = Math.max(0, f.flee - dt); const ask = w.ask * (speed > 1.4 ? 1.35 : speed > 0.5 ? 1 : 0.6);
    if (!f.flee && d < ask) { f.flee = 1.6; drop(f); f.set = false; if (f.act === 'gang') { for (const o of S.fish) if (o.act === 'gang' && o !== f && !o.flee && Math.hypot(o.x - f.x, o.z - f.z) < 3) { o.flee = 1.5; o.away = Math.atan2(dx, dz); } } f.away = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.2; f.home.x += Math.sin(f.away) * 5; f.home.z += Math.cos(f.away) * 5; }
    if (f.t < 0 && !f.flee && !plan(f, S)) { f.t = 2 + Math.random() * 4; const nosy = f.id === 'wrasse' && R.dive, r = nosy ? 1.9 : 1 + Math.random() * 5, a = Math.random() * 6.28, c = nosy ? p : f.home; f.goal = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r }; f.want = 0.25 + Math.random() * 0.8; }
    const q = f.flee ? null : doing(f, dt, S), left = Math.hypot(f.goal.x - f.x, f.goal.z - f.z), there = !f.flee && (q ? !!q.still : left < 0.5), to = f.flee ? f.away : q && (q.still || q.straight) && q.yaw !== undefined ? q.yaw : Math.atan2(f.goal.x - f.x, f.goal.z - f.z), spd = f.flee ? w.fast : q && q.still ? q.move || 0 : there ? 0.08 : f.want || 0.4;
    f.spd += (spd - f.spd) * Math.min(1, dt * (f.flee || spd > 1.8 ? 9 : 2.5)); f.yaw += clamp(angDiff(f.yaw, to), -1, 1) * Math.min(1, dt * (f.flee ? 8 : q ? 3.5 : 1.8)) * (there && !q ? 0.1 : 1);
    const nx = f.x + Math.sin(f.yaw) * f.spd * dt, nz = f.z + Math.cos(f.yaw) * f.spd * dt; if (seaDepth(nx, nz) > 0.7) { f.x = nx; f.z = nz; } else { f.home = { x: f.x - Math.sin(f.yaw) * 6, z: f.z - Math.cos(f.yaw) * 6 }; f.t = 0; f.act = ''; drop(f); if (f.flee) f.away += 1.6; }
    const y = clamp(heightAt(f.x, f.z) + (q && q.up !== undefined ? q.up : f.up), -50, top - 0.35), nose = q ? q.nose || 0 : f.id === 'barracod' && f.spd < 0.7 ? 0.55 : 0; f.y += (y - f.y) * Math.min(1, dt * (q ? 2.4 : 1.5)); f.tip = (f.tip || 0) + (nose - (f.tip || 0)) * Math.min(1, dt * (q && q.push !== undefined ? 14 : 4)); const g = f.m.g, push = q && q.push || 0;
    g.position.set(f.x + Math.sin(f.yaw) * push, f.y + (q && q.asleep ? 0 : Math.sin(R.t * 1.1 + i) * (q && q.still ? 0.012 : 0.03)), f.z + Math.cos(f.yaw) * push); g.rotation.set(f.tip, f.yaw, 0);
    f.m.swim(dt, f.flee ? 2.2 : q && q.asleep ? 0.05 : q && q.still ? 0.4 : f.spd > 1.6 ? 1.9 : 0.55 + 0.3 * f.spd);   // (each with a shape of its own, so each has its own beat)
    if (R.dive && LIFE[f.id] && d < 4 && seen(f.id)) meet(f.id);
  }
}
/** the fish nearest to the middle of your view: { f, d: how far, off: how far to the side } */
function aimedAt(reach) {
  const c = R.camera.position, v = R.camera.getWorldDirection(_p); let best = null;
  for (const f of S.fish) { const x = f.x - c.x, y = f.y - c.y, z = f.z - c.z, d = x * v.x + y * v.y + z * v.z; if (d < 0.3 || d > reach) continue; const off = Math.hypot(x - v.x * d, y - v.y * d, z - v.z * d), len = f.cm / 100; if (spearHits(0, off, len) && (!best || off / len < best.off / best.len)) best = { f, d, off, len }; }
  return best;
}

/* ---------- every frame ---------- */
function buildReef(scene) {
  const geos = reefGeos(); for (const k of ORDER) { const m = S.kinds[k] = new THREE.InstancedMesh(geos[k], MAT_VC_DS, MOST); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; scene.add(m); }
  buildHabits(scene); S.roof = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2), roofMat()); S.roof.frustumCulled = false; S.roof.visible = false; scene.add(S.roof);
}
let lx = 0, lz = 0, paintT = 0;
function updateReef(dt) {
  const p = G.p, speed = Math.hypot(p.x - lx, p.z - lz) / Math.max(dt, 1e-3); lx = p.x; lz = p.z;
  if ((S.wait -= dt) < 0) { S.wait = 0.5; let n = 0; for (const r of [0, 14, 30]) for (let a = 0; a < 6; a++) n = Math.max(n, reefAt(p.x + Math.cos(a * 1.05) * r, p.z + Math.sin(a * 1.05) * r) * (r > 20 ? 0.5 : 1)); S.near = n; if (n > 0.3) { if (!S.at || Math.hypot(S.at.x - p.x, S.at.z - p.z) > 5) plant(p.x, p.z); } else if (S.at) { for (const k of ORDER) S.kinds[k].visible = false; S.at = null; noHabits(); } }
  if (S.near > 0.3) { if ((paintT -= dt) < 0) { const k = Object.keys(SWIMMERS).find(k => !paintFish(k, 0)); if (k) paintFish(k, 5); else paintT = 5; } }   // paint their pictures bit by bit, before you are in the water
  if (S.near > 0.3 && (R.swim || S.fish.length)) { if (R.swim && Math.random() < dt * 2.5) stock(); moveFish(dt, speed); } else while (S.fish.length) dropFish(S.fish[0]);
  if (S.near > 0.3 && S.at) updateHabits(dt, S, addFish);
  if (R.dive) for (const c of S.spots) if (Math.hypot(c.x - p.x, c.z - p.z, c.y + 0.5 - R.camera.position.y) < 2.4) meet(c.k === 'clam' ? 'clam' : 'nemo');
}

export { S as REEF_NOW, buildReef, updateReef, updateUnder, coralIn, meet, aimedAt, addFish, dropFish, plant };
