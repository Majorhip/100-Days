// The camera Mags lends you, and the wildlife book in the journal (../ALIVE-PLAN.md, step 5). V lifts it, a click takes the picture, the wheel or R
// zooms. The best picture of each animal is kept in the book. The rules are in src/game/photo.js, the words in src/data/wildbook.js.
// In G.alive: cam: the day you got it; met: { croc: day, 'croc.warm': day }: what you have seen; photos: { croc: { d: day, k: how good, p: the
// picture }, 'croc.gape': { d } }; shown: how many Mags has seen.
import { cassStage } from '../game/cassowary.js';
import * as THREE from 'three';
import { G, R } from '../state.js';
import { CROCS } from '../data/estuary.js';
import { BOOK, CAM, MAGS } from '../data/wildbook.js';
import { judge, page, pages, thisWeek } from '../game/photo.js';
import { addXP } from '../player/inventory.js';
import { groundAt } from '../player/movement.js';
import { heightAt } from '../world/terrain.js';
import { waterLevel } from '../world/sea.js';
import { alive, spellOf } from '../world/alive.js';
import { turtleName } from '../world/turtle.js';
import { sights } from '../world/sights.js';
import { showDialog, renderPanel } from './panels.js';
import { lesson } from './tips.js';
import { hint, toast, uiDirty, esc } from './hud.js';
import { sfx } from '../audio/audio.js';

/* up: is it at your eye; z: which zoom; fov: as it was; best: what is in the picture now; due: 1: take it with this frame; wait: until the next one */
const V = { up: false, z: 0, fov: 0, best: null, due: null, wait: 0, look: 0, el: null, open: null };
const has = () => !!(G.alive && G.alive.cam);
const _p = new THREE.Vector3(), _d = new THREE.Vector3();

/* ---------- what is in the picture ---------- */
/** is there ground, or the top of the water, between the camera and this? */
function hidden(q) {
  const c = R.camera.position, d = Math.hypot(q.x - c.x, q.z - c.z), n = Math.min(60, Math.ceil(d / 1.2)), wet = c.y < waterLevel(c.x, c.z), under = q.y < waterLevel(q.x, q.z) - 0.9; if (wet !== under && (under || q.y < waterLevel(q.x, q.z) - 0.2)) return true;
  let was = 0; for (let i = 0; i <= 24; i++) { const k = i / 24, x = c.x + (q.x - c.x) * k, z = c.z + (q.z - c.z) * k, g = groundAt(x, z), s = g > heightAt(x, z) + 0.3 ? Math.sign(c.y + (q.y - c.y) * k - g + 0.1) : 0; if (s * was < 0) return true; was = s; }   // through a floor or the jetty
  for (let i = 1; i < n; i++) { const k = i / n; if (heightAt(c.x + (q.x - c.x) * k, c.z + (q.z - c.z) * k) > c.y + (q.y - c.y) * k + 0.12) return true; } return false;
}
/** how big it looks: from the front a long one is short. (yaw: which way its body goes, if it says so) */
function size(q, b) { const l = q.long || b.long; if (q.yaw === undefined) return l; const c = R.camera.position, s = Math.sin(Math.atan2(q.x - c.x, q.z - c.z) - q.yaw); return l * Math.hypot(s, 0.3); }
/** the best of all the animals in view: { q, id, ok, why, part, score }, or null */
function inView(fov, list = sights()) {
  const c = R.camera, a = c.aspect, t = Math.tan(fov * Math.PI / 360); let best = null; c.updateMatrixWorld();
  for (const q of list) {
    const b = BOOK[q.id]; if (!b) continue; _p.set(q.x, q.y, q.z); const d = _p.distanceTo(c.position); if (d > b.far * 1.6) continue; _p.applyMatrix4(_mInv.copy(c.matrixWorld).invert()); if (_p.z > -0.2) continue;
    const x = _p.x / (-_p.z * t * a), y = _p.y / (-_p.z * t); if (Math.abs(x) > 1.1 || Math.abs(y) > 1.1) continue; const j = judge({ long: size(q, b), d, x, y, fov, hid: false }); if (j.ok && hidden(q)) Object.assign(j, { ok: false, why: 'hidden', score: 0 }); Object.assign(j, { x, y }); if (!best || (j.ok ? 1 + j.score : j.part / 9) > (best.ok ? 1 + best.score : best.part / 9)) best = { q, id: q.id, ...j };
  } return best;
}
const _mInv = new THREE.Matrix4();
/** twice a second: what you can see with your own eyes goes in the book */
function eyes() {
  const c = R.camera, fov = V.up ? V.fov : c.fov, far = _d; for (const q of sights()) {
    const b = BOOK[q.id]; if (!b) continue; _p.set(q.x, q.y, q.z); const d = _p.distanceTo(c.position); if (d > b.far) continue; far.copy(_p).project(c); if (far.z > 1 || Math.abs(far.x) > 0.95 || Math.abs(far.y) > 0.95) continue; const m = alive().met, was = q.spell && m[q.id + '.' + q.spell]; if (m[q.id] && (!q.spell || was)) continue;
    if (judge({ long: q.long || b.long, d, x: 0, y: 0, fov }).part < CAM.seen || hidden(q)) continue; if (!m[q.id]) m[q.id] = G.day; if (q.spell) m[q.id + '.' + q.spell] = G.day;
  }
}

/* ---------- at your eye ---------- */
function lift() {
  if (!has() || V.up || R.panel || R.cinematic || R.sleeping || R.build || R.fish || R.net || R.ride || R.lesson || R.seat && !R.started) { if (!has()) hint('You haven\'t got a camera. <b>Mags</b> at the museum has one.', 3); return; }
  V.up = true; V.z = 0; V.fov = R.camera.fov; V.best = null; V.look = 0; if (!V.el) { V.el = document.createElement('div'); V.el.id = 'viewer'; V.el.innerHTML = '<i></i><i></i><i></i><i></i><b></b><span></span>'; document.getElementById('hud').appendChild(V.el); } document.body.classList.add('camup'); zoom(0); sfx('click'); hint('');
}
function lower() { if (!V.up) return; V.up = false; V.best = null; R.camera.fov = V.fov; R.camera.updateProjectionMatrix(); R.lookK = 1; document.body.classList.remove('camup'); sfx('click'); }
function zoom(by) { V.z = (V.z + by + CAM.zoom.length) % CAM.zoom.length; const f = 2 * Math.atan(Math.tan(V.fov * Math.PI / 360) / CAM.zoom[V.z]) * 180 / Math.PI; R.camera.fov = f; R.camera.updateProjectionMatrix(); R.lookK = 1.25 / CAM.zoom[V.z]; V.look = 0; if (by) sfx('reel'); }
const DOES = { far: ['🔍 Zoom in', '🔍 Too far away'], edge: ['Put it in the middle', 'Put it in the middle'], hidden: ['Something is in the way', 'Something is in the way'] };
function words() { const b = V.best, k = BOOK[b && b.id], el = V.el; if (!el) return; const t = !b ? ['', ''] : b.ok ? [k.e + ' ' + k.n, 'ok'] : [DOES[b.why][V.z < CAM.zoom.length - 1 ? 0 : 1], '']; if (el.className !== t[1]) el.className = t[1]; const z = '×' + CAM.zoom[V.z]; if (el.children[4].textContent !== t[0]) el.children[4].textContent = t[0]; if (el.children[5].textContent !== z) el.children[5].textContent = z; }
/** click */
function snap() {
  if (!V.up) return false; if (V.wait > 0) return true; const t = R.target; if (t && t.kind === 'poi' && /^shot_/.test(t.ref.id)) { lower(); return false; }   // (a picture for a story: src/world/wreck.js)
  V.wait = 0.7; V.best = inView(R.camera.fov); V.due = V.best && V.best.ok ? V.best : 'none'; return true;
}
/** the picture itself, straight after the game has drawn it (src/boot.js) */
function develop() {
  const b = V.due; if (!b) return; V.due = null; document.body.classList.add('flash'); sfx('click'); setTimeout(() => document.body.classList.remove('flash'), 420); if (b === 'none') { hint(V.best && !V.best.ok ? DOES[V.best.why][1] : 'A nice picture of nobody.', 2.5); return; }
  const id = b.id, k = BOOK[id], ph = alive().photos, old = ph[id], first = !old, better = first || b.score > (old.k || 0) + 0.02, sp = k.special && b.q.doing === k.special[0] ? id + '.' + k.special[0] : null, extra = sp && !ph[sp]; if (!alive().met[id]) alive().met[id] = G.day;
  if (b.q.spell) alive().met[id + '.' + b.q.spell] = G.day; if (better || extra) { const p = shrink(b); ph[id] = { d: first ? G.day : old.d, k: +b.score.toFixed(2), ...(p ? { p } : old && old.p ? { p: old.p } : {}) }; } if (extra) ph[sp] = { d: G.day }; if (first) addXP(CAM.xp); if (extra) addXP(CAM.more);
  if (first || extra) { sfx('discover'); toast(k.e + ' <b>' + k.n + '</b>' + (extra ? '<br>⭐ ' + k.special[1] + '!' : '') + '<br>It is in your book.', 'ok', 5000); } else hint(better ? '📷 Better than the last one!' : '📷 Got it!', 2.5);
}
/** the part of the screen round the animal, small */
function shrink(b) { try { const s = R.renderer.domElement, [w, h] = CAM.size, c = document.createElement('canvas'); c.width = w; c.height = h; const k = Math.min(s.width / w, s.height / h) * Math.max(0.32, Math.min(1, b.part / 1.1)), at = (v, all, one) => Math.max(0, Math.min(all - one, (1 + v) / 2 * all - one / 2)); c.getContext('2d').drawImage(s, at(b.x, s.width, w * k), at(-b.y, s.height, h * k), w * k, h * k, 0, 0, w, h); return c.toDataURL('image/jpeg', CAM.q); } catch (e) { return ''; } }
let slow = 0;
/** every frame, before it is drawn. (R.lookK: how fast the mouse turns you) */
function step(dt) {
  if (V.wait > 0) V.wait -= dt; if (V.up && (R.panel || R.cinematic || R.sleeping || R.fish || R.build || R.ride || R.lesson || !R.started)) lower(); if ((slow -= dt) <= 0) { slow = 0.5; if (R.started && !R.panel && !R.sleeping && !R.cinematic) eyes(); } if (V.up && (V.look -= dt) <= 0) { V.look = 0.12; V.best = inView(R.camera.fov); words(); }
}

/* ---------- Mags ---------- */
/** at her counter, when no story has anything to say */
function mags() {
  if (G.day < CAM.from) return false; const a = alive(); if (!a.cam) { a.cam = G.day; showDialog(MAGS.lend, () => { uiDirty(); lesson('camera', '📷', 'Mags\' camera', 'Press <b>V</b> to look through it.', 'Click to take a picture.', 'Your book is in the journal: <b>J</b>.'); }); return true; }
  const n = Object.keys(a.photos).filter(k => BOOK[k]).length; if (n <= (a.shown || 0)) return false; a.shown = n; const all = pages(a).every(id => a.photos[id]); showDialog([all ? MAGS.all : MAGS.show[n % MAGS.show.length]]); return true;
}

/* ---------- the book: a tab in the journal ---------- */
const WHO = { croc: () => CROCS.map(c => ({ name: c.n || c.name || c.id, s: spellOf(c.id) })), pelican: () => [{ s: spellOf('mayor') }], scout: () => [{ s: spellOf('scout') }], hen: () => [{ s: spellOf('hens') }], wallaby: () => [{ s: spellOf('mob1') }], goanna: () => [{ s: spellOf('goanna') }], crab: () => [{ s: spellOf('crabs') }], ray: () => [{ s: spellOf('ray') }], eagle: () => [{ s: spellOf('eagles') }], gull: () => [{ s: spellOf('gulls') }], hermit: () => [{ s: spellOf('hermits') }], goby: () => [{ s: spellOf('gobies') }], turtle: () => [{ name: turtleName() || 'The turtle', s: spellOf('turtle') }], dolphin: () => [{ s: spellOf('dolphins') }], whale: () => [{ s: spellOf('whale') }], jelly: () => [{ s: spellOf('jelly') }], whitetip: () => [{ s: spellOf('whitetip') }], blacktip: () => [{ s: spellOf('blacktip') }], cassowary: () => [{ s: cassStage(G.day) === 'eggs' ? 'eggs' : spellOf('cassowary') }] };
const weekOf = id => { const w = WHO[id] && page(id, alive()).seen ? thisWeek(id, WHO[id](), G.day) : ''; return w ? 'This week: ' + w : ''; };
const pic = (id, cls) => { const p = alive().photos[id]; return p && p.p && /^data:image\/jpeg;base64,[\w+/=]+$/.test(p.p) ? '<img class="' + cls + '" alt="" src="' + p.p + '">' : '<i class="' + cls + '">' + BOOK[id].e + '</i>'; };
function bookHTML() {
  const a = alive(), list = pages(a), id = V.open; if (id && BOOK[id]) return onePage(id); const n = list.filter(i => a.photos[i]).length;
  return '<p class="wcount">' + (has() ? '📷 ' + n + ' of ' + list.length + ' photos' : 'Mags at the museum has a camera for you.') + '</p><div class="wbook">' + list.map(i => { const p = page(i, a); return '<div class="wcard' + (p.seen ? '' : ' no') + '" data-a="wpage" data-id="' + i + '">' + pic(i, 'wpic') + '<b>' + (p.seen ? esc(BOOK[i].n) : '???') + '</b><span>' + '★'.repeat(p.done) + '<u>' + '★'.repeat(p.of - p.done) + '</u></span></div>'; }).join('') + '</div>';
}
function onePage(id) {
  const b = BOOK[id], p = page(id, alive()), tick = ([t, d]) => '<li class="' + (d ? 'yes' : '') + '">' + (d ? '✅' : '⬜') + ' ' + esc(t) + '</li>', wk = weekOf(id);
  return '<div class="wpage"><button data-a="wpage" data-id="">◀ All animals</button><div class="wtop">' + pic(id, 'wbig') + '<div><h3>' + (p.seen ? esc(b.n) : '???') + '</h3>' + (p.seen ? '<ul class="wfacts">' + b.facts.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' : '<p class="wwhere">' + esc(b.where) + '</p>') + '</div></div>' + (wk ? '<p class="wweek">' + esc(wk) + '</p>' : '') + '<ul class="wticks">' + p.ticks.map(tick).join('') + '</ul>' + (p.seen && p.weeks.length ? '<ul class="wticks">' + p.weeks.map(tick).join('') + '</ul>' : '') + '</div>';
}
R.bookHTML = bookHTML; R.bookClick = (a, id) => { if (a === 'jtab' && id === 'wild') V.open = null; if (a !== 'wpage') return false; V.open = id || null; sfx('page'); renderPanel(); return true; };
R.camKey = () => { if (V.up) lower(); else lift(); }; R.camUp = () => V.up; R.camZoom = zoom; R.camSnap = snap; R.camStep = step; R.camShot = develop; R.camDown = lower; R.camHas = has; R.magsCam = mags;
export { V as CAMERA, inView, lift as cameraUp, lower as cameraDown, bookHTML };
