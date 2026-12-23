// The town: five small timber places along one street, their signs, Jo's price board and the people. (The pelican is
// in src/world/mayor.js.)
// Where everything is comes from src/data/town.js. What you can buy and sell is in src/ui/shop.js.
import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, cyl, sph, cone, part, merge } from '../core/geometry.js';
import { clamp, angDiff } from '../core/math.js';
import { MAT_VC, litMat } from '../gfx/core.js';
import { G, R } from '../state.js';
import { PLACES, TOWN, CHAT } from '../data/town.js';
import { WORTH, BOARD } from '../data/shop.js';
import { FISH } from '../data/fish.js';
import { boardPrice, dayName, shopOpen } from '../game/money.js';
import { heightAt } from './terrain.js';
import { addCollider } from './collision.js';
import { nightAmount } from './sky.js';
import { tinnyModel } from '../models/boat.js';
import { person } from '../models/people.js';
import { POIS } from '../player/targeting.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';

const T = { doors: {}, box: {}, folk: {}, poi: {}, lamps: null, board: null, boardKey: '', cv: null, signCv: null, signTex: null };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

/** is anybody there? */
function placeOpen(id, day = G.day, hour = G.hour) { const p = PLACES[id], [a, b] = p.hours; return p.sun ? hour >= a && hour < b : shopOpen(day, hour, p.sunTo).open; }

/* ---------- one building, facing +z, its floor at y = 0 ---------- */
function house(p) {
  const { w, d, h, wall, roof, trim, gap } = p, out = [], f = d / 2, W2 = w / 2, dark = 0x4a3d30, top = p.open ? h - 0.55 : 2.25, low = p.open ? 0 : 1.0;
  const boards = (len, x, y0, y1, z, turn, c = wall) => { const n = Math.max(1, Math.round((y1 - y0) / 0.2)), s = (y1 - y0) / n; for (let i = 0; i < n; i++) out.push(part(box(len, s + 0.02, 0.05), shade(c, 0.95 + (i * 7 % 5) * 0.022), [x, y0 + (i + 0.5) * s, z], [turn ? 0 : -0.10, turn, 0], null, 0.03)); };
  out.push(part(box(w - 0.3, 2.2, d - 0.3), dark, [0, -1.12, 0], null, null, 0.08), part(box(w + 0.1, 0.1, d + 0.1), 0x7d6a50, [0, -0.03, 0]));   // the stumps and the floor
  boards(w, 0, 0, h, -f, 0); for (const s of [-1, 1]) { for (let i = 0, n = Math.round(h / 0.2); i < n; i++) out.push(part(box(0.05, h / n + 0.02, d), shade(wall, 0.92 + (i * 7 % 5) * 0.022), [s * W2, (i + 0.5) * h / n, 0], [0, 0, s * 0.10], null, 0.03)); for (const z of [-f, f]) out.push(part(box(0.14, h, 0.14), trim, [s * W2, h / 2, z])); }
  if (!gap) {   // no counter: a door and a window
    boards(w, 0, 0, h, f, 0); out.push(part(box(1.06, 2.12, 0.1), trim, [0.6, 1.06, f]), part(box(0.9, 2.04, 0.13), 0x3f5a48, [0.6, 1.02, f]), part(sph(0.04, 6, 4), 0xd8c070, [0.95, 1.0, f + 0.09]), part(box(1.5, 1.06, 0.1), trim, [-1.8, 1.55, f]), part(box(1.36, 0.92, 0.13), 0x2c3c44, [-1.8, 1.55, f]), part(box(0.05, 0.92, 0.15), trim, [-1.8, 1.55, f]));
  } else {
    const side = (w - gap) / 2; for (const s of [-1, 1]) { boards(side, s * (gap + side) / 2, 0, h, f, 0); out.push(part(box(0.1, top - low, 0.16), trim, [s * gap / 2, (top + low) / 2, f])); }
    if (!p.open) { boards(gap, 0, 0, low, f, 0); out.push(part(box(gap + 0.24, 0.07, 0.62), 0xa07c50, [0, low + 0.03, f + 0.04])); }
    boards(gap, 0, top, h, f, 0); out.push(part(box(gap + 0.2, 0.12, 0.16), trim, [0, top, f]));
    for (let y = p.open ? 1.0 : 1.15; y < h - 0.7; y += 0.55) { out.push(part(box(w - 0.6, 0.04, 0.34), 0x86684a, [0, y, -f + 0.25])); let x = -W2 + 0.55, i = Math.round(y * 9); while (x < W2 - 0.5) { const q = 0.14 + (i * 7 % 5) * 0.035, c = [0xc8483a, 0xe0c25a, 0x4a86a8, 0xe8e2d0, 0x6a8a4c, 0xb8783c][i % 6]; if (i % 4) out.push(i % 3 ? part(box(q, q * 1.2, 0.2), c, [x, y + 0.02 + q * 0.6, -f + 0.24]) : part(cyl(q * 0.45, q * 0.45, q * 1.4, 8), c, [x, y + 0.02 + q * 0.7, -f + 0.24])); x += q + 0.09; i++; } }
  }
  // the roof: one long slope of corrugated iron, high at the front, reaching out over the counter
  const back = -f - 0.35, front = f + (p.open ? 0.5 : 1.7), len = Math.hypot(front - back, 0.75), tilt = -Math.atan2(0.75, front - back), y = h + 0.28; for (let i = 0, n = Math.round((w + 0.7) / 0.16); i < n; i++) out.push(part(box(0.165, 0.035, len), shade(roof, (i % 2 ? 1.06 : 0.86) * (0.96 + (i * 5 % 7) * 0.012)), [-(w + 0.7) / 2 + (i + 0.5) * 0.16, y + (i % 2 ? 0.016 : 0), (front + back) / 2], [tilt, 0, 0], null, 0.02));
  for (const s of [-1, 1]) { out.push(part(box(0.06, 0.65, d), shade(wall, 0.85), [s * (W2 - 0.02), h + 0.02, 0])); if (!p.open) out.push(part(box(0.1, h + 2.3, 0.1), trim, [s * (W2 - 0.1), (h - 1.6) / 2 + 0.25, front - 0.2])); }
  out.push(part(box(w, 0.62, 0.06), shade(wall, 0.92), [0, h + 0.18, f]));
  return out;
}

/* ---------- signs and the price board: words on a canvas ---------- */
const SIGN = { w: 1024, h: 172 };
function paintSigns() {
  const c = T.signCv.getContext('2d'), ids = Object.keys(PLACES); c.textAlign = 'center'; c.textBaseline = 'middle';
  ids.forEach((id, i) => { const p = PLACES[id], y = i * SIGN.h; c.fillStyle = '#' + new THREE.Color(p.trim).getHexString(); c.fillRect(0, y, SIGN.w, SIGN.h); c.strokeStyle = '#3b2d1c'; c.lineWidth = 10; c.strokeRect(8, y + 8, SIGN.w - 16, SIGN.h - 16); c.fillStyle = p.trim === 0xf0ead8 ? '#24404c' : '#f4ead0'; c.font = '900 88px Impact, "Arial Black", sans-serif'; c.fillText(p.n, SIGN.w / 2, y + 68); c.font = 'italic 34px Georgia, serif'; c.fillText(p.sub, SIGN.w / 2, y + 134); });
  const y = ids.length * SIGN.h; c.fillStyle = '#2f6f82'; c.fillRect(0, y, SIGN.w, SIGN.h); c.strokeStyle = '#f4ead0'; c.lineWidth = 8; c.strokeRect(10, y + 10, SIGN.w - 20, SIGN.h - 20); c.fillStyle = '#f4ead0'; c.font = '900 66px Impact, "Arial Black", sans-serif'; { const t = G.story.town; T.town = t; if (t) { let z = 70; do { z -= 4; c.font = '900 ' + z + 'px Impact, "Arial Black", sans-serif'; } while (c.measureText('WELCOME TO ' + t.toUpperCase()).width > SIGN.w - 70); } c.fillText(t ? 'WELCOME TO ' + t.toUpperCase() : 'WELCOME TO _________', SIGN.w / 2, y + 62); } c.font = 'italic 34px Georgia, serif'; c.fillText(T.town ? '(decided. No more meetings)' : '(name to be decided. Meeting on Tuesday)', SIGN.w / 2, y + 126);
  T.signTex.needsUpdate = true;
}
/** a sign w wide in the middle of the front, at height y */
function sign(i, w, m) { const n = Object.keys(PLACES).length + 1, g = new THREE.PlaneGeometry(w, w * SIGN.h / SIGN.w), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / n); g.applyMatrix4(m); return g; }
const plain = s => s.replace(/<[^>]+>/g, '');
/** there is room for eleven: the kinds you have caught, best price first, and then the ones close by */
function onBoard() { const mine = Object.keys(WORTH).filter(id => (G.fish || {})[id]).sort((a, b) => WORTH[b] - WORTH[a]); return [...mine, ...Object.keys(WORTH).filter(id => !mine.includes(id))].slice(0, 11); }
/** chalk on Jo's board: today's prices, what somebody wants, and a joke */
function paintBoard() {
  const c = T.cv.getContext('2d'), W = 512, H = 640; c.fillStyle = '#22302c'; c.fillRect(0, 0, W, H); c.strokeStyle = '#a07c50'; c.lineWidth = 22; c.strokeRect(0, 0, W, H);
  const say = (s, x, y, font, al = 'left', col = '#f2efe2') => { c.font = font; c.textAlign = al; c.fillStyle = col; c.fillText(s, x, y); }; c.textBaseline = 'middle';
  if (R.thanks) { say('THANKS', W / 2, H / 2, 'bold 104px "Comic Sans MS", "Segoe Print", cursive', 'center', '#ffe28a'); T.board.needsUpdate = true; return; }   // (the last evening: src/world/finale.js)
  say(dayName(G.day).toUpperCase() + '\'S PRICES', W / 2, 54, 'bold 34px "Comic Sans MS", "Segoe Print", cursive', 'center', '#ffe28a'); let y = 102;
  for (const id of onBoard()) { say(FISH[id].n, 40, y, '29px "Comic Sans MS", "Segoe Print", cursive'); say('$' + Math.round(boardPrice(id, G.day, G.glut)), W - 40, y, 'bold 31px "Comic Sans MS", "Segoe Print", cursive', 'right'); y += 36; }
  say('Complaints', 40, y, '29px "Comic Sans MS", "Segoe Print", cursive'); say('$20', W - 40, y, 'bold 31px "Comic Sans MS", "Segoe Print", cursive', 'right'); y += 35;
  if (G.order) { say('WANTED: ' + (G.order.n - G.order.got) + ' × ' + FISH[G.order.id].n, W / 2, y, 'bold 26px "Comic Sans MS", "Segoe Print", cursive', 'center', '#9fe0a8'); }
  const words = BOARD[G.day % BOARD.length].split(' '), rows = ['']; for (const w of words) { if ((rows[rows.length - 1] + w).length > 34) rows.push(''); rows[rows.length - 1] += w + ' '; }
  rows.forEach((r, i) => say(plain(r.trim()), W / 2, H - 30 - (rows.length - i) * 27, 'italic 23px "Comic Sans MS", "Segoe Print", cursive', 'center', '#cfe3ef')); T.board.needsUpdate = true;
}
function canvas(w, h, again) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.addEventListener('contextrestored', again); return cv; }

/* ---------- putting it up (src/boot.js, after the jetty and before the trees) ---------- */
const at = (p, y) => new THREE.Matrix4().makeTranslation(p.x, y, p.z).multiply(new THREE.Matrix4().makeRotationY(p.face * Math.PI / 2));
function buildTown(scene) {
  R.lamps = []; const whole = [], signs = [], lamps = [], ids = Object.keys(PLACES); T.signCv = canvas(SIGN.w, SIGN.h * (ids.length + 1), () => paintSigns()); T.signTex = new THREE.CanvasTexture(T.signCv); T.signTex.anisotropy = 4;
  ids.forEach((id, i) => {
    const p = PLACES[id], hw = p.d / 2, hd = p.w / 2; let y = -9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.max(y, heightAt(p.x + a * hw, p.z + b * hd)); p.y = y + 0.12;
    const M = at(p, p.y), f = p.d / 2, put = g => { g.applyMatrix4(M); return g; }; whole.push(put(merge(house(p)))); T.box[id] = addCollider({ x: p.x, z: p.z, hw: hw + 0.05, hd: hd + 0.05 });
    const sw = Math.min(p.w * 0.72, 4.6); signs.push(sign(i, sw, new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().makeTranslation(0, p.h + (p.open ? 0.10 : 0.14) - (p.open ? 0 : 0.42), f + (p.open ? 0.09 : 1.78)))));
    if (!p.open) for (const s of [-1, 1]) { const q = new THREE.Vector3(s * (p.w / 2 - 0.1), 0, f + 1.5).applyMatrix4(M); addCollider({ x: q.x, z: q.z, r: 0.12 }); }
    { const q = new THREE.Vector3(0, Math.min(p.h - 0.35, 2.55), f + 0.9).applyMatrix4(M); R.lamps.push({ x: q.x, y: q.y, z: q.z }); }   // (it gives light at night: src/build/update.js)
    lamps.push(put(merge([part(sph(0.09, 8, 6), 0xffffff, [p.gap ? 0 : -0.1, Math.min(p.h - 0.35, 2.55), f + 0.28], null, null, 0), ...(p.gap ? [] : [part(box(1.3, 0.86, 0.02), 0xffffff, [-1.8, 1.55, f + 0.07], null, null, 0)])])));
    if (p.gap) { const ph = p.open ? p.h - 0.55 : 1.25, slats = []; for (let k = 0; k < ph / 0.16; k++) slats.push(part(box(p.gap, 0.165, 0.05), k % 2 ? 0xb8b4a8 : 0x9c988c, [0, (p.open ? 0 : 1.05) + (k + 0.5) * 0.16, f - 0.06], null, null, 0.02)); const m = new THREE.Mesh(put(merge(slats)), MAT_VC); m.visible = false; m.castShadow = true; scene.add(m); T.doors[id] = m; }
  });
  // this and that: crates, pots, buoys, a bench, flags across the street
  const bits = [], on = (x, z) => heightAt(x, z), P = (...a) => bits.push(part(...a)), S = TOWN.street;
  const crate = (x, z, turn, k = 1, y = 0) => { const h = on(x, z) + y; for (let i = 0; i < 4; i++) P(box(0.62 * k, 0.11, 0.62 * k), i % 2 ? 0x9c7a50 : 0x86683f, [x, h + 0.08 + i * 0.14, z], [0, turn, 0]); P(box(0.56 * k, 0.5, 0.56 * k), 0x4a3a28, [x, h + 0.27, z], [0, turn, 0]); };
  const pot = (x, z, y = 0) => { const h = on(x, z) + y; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P(cyl(0.012, 0.012, 0.36, 4), 0x2f4a3a, [x + Math.cos(a) * 0.36, h + 0.2, z + Math.sin(a) * 0.36]); } for (const q of [0.02, 0.2, 0.38]) P(new THREE.TorusGeometry(0.36, 0.018, 5, 18), 0x39604a, [x, h + q, z], [Math.PI / 2, 0, 0]); P(cyl(0.36, 0.36, 0.01, 14), 0x4c6a55, [x, h + 0.02, z]); };
  crate(-229.0, 233.0, 0.2); crate(-229.5, 233.9, 0.7); crate(-229.15, 233.3, 0.5, 0.9, 0.58); pot(-229.2, 221.4); pot(-229.0, 220.5); pot(-229.15, 221.0, 0.4); addCollider({ x: -229.2, z: 233.4, r: 0.75 }); addCollider({ x: -229.1, z: 221, r: 0.6 });
  [[0xe2503c, 0], [0xf0ead8, 1], [0xe8a83c, 2], [0x3f86a8, 3], [0xe2503c, 4]].forEach(([c, i]) => P(sph(0.15, 10, 8), c, [-214.05 + (i % 2) * 0.08, on(-213.9, 230) + 1.25 + (i * 5 % 3) * 0.24, 229.75 + i * 0.13], null, [1, 1.35, 1]));
  { const x = -229.4, z = 249.6, h = on(x, z); for (let i = 0; i < 3; i++) P(box(0.13, 0.05, 1.9), 0x9a7850, [x - 0.16 + i * 0.16, h + 0.46, z]); for (let i = 0; i < 2; i++) P(box(0.04, 0.13, 1.9), 0x9a7850, [x - 0.27, h + 0.66 + i * 0.17, z]); for (const s of [-0.8, 0.8]) P(box(0.42, 0.46, 0.08), 0x4d4032, [x, h + 0.22, z + s]); addCollider({ x, z, hw: 0.3, hd: 1 }); }
  for (const [z, k] of [[234.6, 0], [250.2, 2]]) { const y = 6.3, x0 = -230, x1 = -214.4; for (const x of [x0, x1]) { P(cyl(0.06, 0.08, y - on(x, z) + 0.4, 7), 0x6a5840, [x, (y + on(x, z)) / 2 - 0.1, z]); addCollider({ x, z, r: 0.12 }); } for (let i = 0; i < 22; i++) { const t = (i + 0.5) / 22, x = x0 + (x1 - x0) * t, sag = Math.sin(t * Math.PI) * 0.9; P(box((x1 - x0) / 22 + 0.04, 0.015, 0.015), 0xe8e2d0, [x, y - sag, z], [0, 0, -Math.cos(t * Math.PI) * 0.9 * Math.PI / (x1 - x0)]); P(cone(0.17, 0.36, 3), [0xe2503c, 0xf0c84a, 0x3f86a8, 0xf4efe0][(i + k) % 4], [x, y - sag - 0.2, z], [Math.PI, 0, 0], [1, 1, 0.12]); } }
  { const x = (S.x0 + S.x1) / 2 + 5.2, z = S.z1 - 3, h = on(x, z); for (const s of [-1.6, 1.6]) { P(cyl(0.08, 0.09, 2.6, 7), 0x6a5840, [x + s, h + 1.2, z]); addCollider({ x: x + s, z, r: 0.14 }); } signs.push(sign(ids.length, 3.4, new THREE.Matrix4().makeTranslation(x, h + 2.0, z + 0.09))); P(box(3.5, 0.66, 0.06), 0x5a4a38, [x, h + 2.0, z + 0.04]); signs.push(sign(ids.length, 3.4, new THREE.Matrix4().makeTranslation(x, h + 2.0, z - 0.01).multiply(new THREE.Matrix4().makeRotationY(Math.PI)))); }
  whole.push(merge(bits)); const town = new THREE.Mesh(BufferGeometryUtils.mergeBufferGeometries(whole), MAT_VC); town.castShadow = town.receiveShadow = true; town.name = 'town'; scene.add(town);
  const words = litMat({}); words.map = T.signTex; words.name = 'signs'; paintSigns(); scene.add(new THREE.Mesh(BufferGeometryUtils.mergeBufferGeometries(signs), words));
  const glow = litMat({ color: 0x8a7a58, emissive: 0xffc870, emissiveIntensity: 0 }); T.lamps = glow; scene.add(new THREE.Mesh(BufferGeometryUtils.mergeBufferGeometries(lamps), glow));
  // the board, beside the co-op's counter
  { const p = PLACES.coop; T.cv = canvas(512, 640, () => paintBoard()); T.board = new THREE.CanvasTexture(T.cv); T.board.anisotropy = 4; const g = new THREE.PlaneGeometry(1.5, 1.875); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(at(p, p.y), new THREE.Matrix4().makeTranslation(-3.05, 1.35, p.d / 2 + 0.12))); const m = litMat({}); m.map = T.board; m.name = 'board'; scene.add(new THREE.Mesh(g, m)); }
  // the boat Nev is working on
  { const p = PLACES.shed, b = tinnyModel(); b.position.set(p.x + 0.6, p.y + 0.62, p.z + 0.9); b.rotation.set(0, 0.12, 0); b.children.filter(o => o.renderOrder === 1).forEach(o => b.remove(o)); if (b.userData.motor) b.userData.motor.visible = false; scene.add(b); }
  for (const id of ids) pois(id);
}
function spot(id) { const p = PLACES[id], f = p.d / 2, l = p.out !== undefined ? [p.out, p.open ? f + 0.75 : f + 0.95] : [0, f - 0.42]; return { x: p.x + p.face * l[1], z: p.z - p.face * l[0], y: p.out !== undefined ? heightAt(p.x + p.face * l[1], p.z - p.face * l[0]) : p.y }; }
function pois(id) {
  const p = PLACES[id], s = spot(id), out = p.out !== undefined, x = out ? s.x : p.x + p.face * (p.d / 2 + 0.2);
  if (out) T.folk[id + '_c'] = addCollider({ x: s.x, z: s.z, r: 0.34 });
  POIS.push(T.poi[id] = { id, x, y: s.y + 0.7, z: s.z, reach: 3.7, tall: 1.2, label: () => T.folk[id] && T.folk[id].away ? 'Talk to ' + p.who : placeOpen(id) ? p.does : p.gap || out ? p.n.charAt(0) + p.n.slice(1).toLowerCase() + ': shut' : '', act: () => visit(id) });
}
function visit(id) {
  const p = PLACES[id]; if (T.folk[id] && T.folk[id].away) { if (!(R.storyTalk && R.storyTalk(id))) R.say([p.who.toUpperCase() + ': ' + (CHAT[p.who] || ['Hm.'])[0]]); return; }
  if (!placeOpen(id)) { const s = shopOpen(G.day, G.hour, p.sunTo); hint(p.sun ? 'Nobody\'s here. Back at ' + p.hours[0] + ' am.' : s.why + ' Open again ' + (s.next === G.day ? 'today' : s.next === G.day + 1 ? 'tomorrow' : 'on ' + dayName(s.next)) + ' at 6 am.', 3.5); sfx('deny'); return; }
  if (T.folk[id]) T.folk[id].turn = 1;
  if (R.storyTalk && R.storyTalk(id)) return;   // (src/world/story.js: something to say first)
  if (id === 'coop' || id === 'bait' || id === 'shed') { R.openShop(id); return; }
  R.chatN = R.chatN || {}; const lines = CHAT[p.who], n = R.chatN[id] = (R.chatN[id] === undefined ? G.day : R.chatN[id] + 1); R.say([p.who.toUpperCase() + ': ' + lines[n % lines.length]]);
}
/** once the people have loaded (src/ui/loading.js) */
function peopleArrive() { for (const id in PLACES) { const q = person(PLACES[id].who); if (!q) continue; const s = spot(id); q.g.position.set(s.x, s.y, s.z); q.yaw = q.g.rotation.y = PLACES[id].face * Math.PI / 2; R.scene.add(q.g); T.folk[id] = Object.assign(q, { id }); } }

/** somebody is somewhere else for a while: at = { x, y, z, yaw }, or null: back to work. (src/world/story.js) */
function placeFolk(id, at) {
  const s = at || { ...spot(id), yaw: PLACES[id].face * Math.PI / 2 }, q = T.folk[id], o = T.poi[id], p = PLACES[id]; if (q && q.g) { q.g.position.set(s.x, s.y, s.z); q.yaw = s.yaw; q.g.rotation.y = s.yaw; q.away = !!at; }
  Object.assign(o, at ? { x: s.x, y: s.y + 0.7, z: s.z } : { x: p.out !== undefined ? s.x : p.x + p.face * (p.d / 2 + 0.2), y: s.y + 0.7, z: s.z });
}

/* ---------- every frame ---------- */
function updateTown(dt) {
  if (!T.lamps) return; const p = G.p, dx = Math.max(TOWN.x0 - p.x, p.x - TOWN.x1, 0), dz = Math.max(TOWN.z0 - p.z, p.z - TOWN.z1, 0), far = Math.hypot(dx, dz);
  T.lamps.emissiveIntensity = nightAmount() * 0.95; const gone = far > 260; if (gone && !Object.keys(PLACES).some(id => T.folk[id] && T.folk[id].away)) { for (const id in PLACES) if (T.folk[id]) T.folk[id].g.visible = false; return; }   // (somebody who is out with you is still there)
  const key = G.day + '|' + Object.keys(G.fish || {}).length + '|' + JSON.stringify(G.glut || {}) + '|' + (G.order ? G.order.id + G.order.got : '') + (R.thanks ? '!' : ''); if (!gone && key !== T.boardKey) { T.boardKey = key; paintBoard(); } if (!gone && (G.story.town || '') !== (T.town || '')) paintSigns();
  for (const id in PLACES) {
    const open = placeOpen(id), q = T.folk[id]; if (T.doors[id]) T.doors[id].visible = !open; if (T.folk[id + '_c']) T.folk[id + '_c'].off = !open || !!(q && q.away); if (!q || !q.g) continue;
    const d = Math.hypot(q.g.position.x - p.x, q.g.position.z - p.z); q.g.visible = (open && !gone || q.away) && !q.hide && d < 70; if (!q.g.visible) continue; q.body.castShadow = d < 16; if (d > 45) continue;   // (a far one's shadow costs time and can't be seen)
    const rest = q.yaw, to = d < 6 ? rest + clamp(angDiff(rest, Math.atan2(p.x - q.g.position.x, p.z - q.g.position.z)), -0.75, 0.75) : rest; q.g.rotation.y += angDiff(q.g.rotation.y, to) * Math.min(1, dt * 4); q.step(dt);
  }
}

export { placeFolk, buildTown, peopleArrive, updateTown, placeOpen, visit, paintBoard, T as TOWNSFOLK };
