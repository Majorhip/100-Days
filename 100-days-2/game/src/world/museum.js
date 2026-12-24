// The museum's big room: you walk in from the street, look at things, and Mags is pleased. What is in it: src/data/museum.js.
// It stands where no tree ever grew (TOWN in src/data/town.js), so old saves are as they were.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { ROOM, SHOW, CASE, MAGS } from '../data/museum.js';
import { PLACES } from '../data/town.js';
import { CARDS } from '../data/story-words.js';
import { SHOWN, seenCount, lookAt, caseOf, caseWords, inRoom, isIn } from '../game/museum.js';
import { museumRoom, museumRamp, framed, flat, hangs, MUSEUM_MAKE } from '../models/museum.js';
import { priceTag } from '../models/story-things.js';
import { heightAt } from './terrain.js';
import { addCollider } from './collision.js';
import { placeOpen } from './town.js';
import { DECKS } from '../player/movement.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { showMessage } from '../ui/panels.js';
import { hint, toast, esc } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';

const PHOTOS = Object.fromEntries(Object.entries(import.meta.glob('../../assets/museum/*.jpg', { eager: true, query: '?url', import: 'default' })).map(([k, url]) => [k.slice(k.lastIndexOf('/') + 1, -4), url]));
const M = { g: null, y: 0, door: null, box: null, k: 0, wren: null, was: '', leant: 0 }, Q = Math.PI / 2;
const inside = m => isIn(G.p.x, G.p.z, m) && G.p.y > M.y - 0.5, open = () => placeOpen('museum') || inside(-0.6);

/* ---------- looking at things ---------- */
/** the panel for one thing */
function look(id) {
  const q = SHOW[id], seen = (G.museum || (G.museum = { seen: {} })).seen, got = lookAt(seen, id, G.day), n = seenCount(seen), all = SHOWN.length, lines = q.story ? caseWords(G.story.is, CARDS[(G.story.is.card || 1) - 1]) : q.say;
  const pic = q.kind === 'photo' && PHOTOS[id] ? '<img src="' + PHOTOS[id] + '" alt="">' : q.pic && !q.list ? '<div class="mpic">' + q.pic + '</div>' : '', small = q.story ? CASE.note : q.note || (q.from ? (q.kind === 'photo' ? 'A real photo: ' : 'From: ') + q.from + '.' : q.copy ? 'This one is a copy.' : ''), list = q.list ? '<div class="mlist">' + q.list.map(r => '<div><i>' + r[0] + '</i><span>' + esc(r[1]) + '</span><b>' + esc(r[2]) + '</b>' + (r[3] ? '<em>' + esc(r[3]) + '</em>' : '') + '</div>').join('') + '</div>' : '';
  sfx('page'); showMessage(q.t, '<div class="museum">' + pic + lines.map(l => '<p>' + esc(l) + '</p>').join('') + list + (small ? '<p class="msmall">' + esc(small) + '</p>' : '') + '<p class="mcount">🏛️ ' + (n === all ? MAGS.every : MAGS.left.replace('{n}', n).replace('{all}', all)) + '</p></div>', () => {
    if (got.all) { addXP(60); toast('🏛️ ' + MAGS.every, 'ok', 5000); R.say(MAGS.all); saveGame(); return; }
    if (id === 'anchors' && placeOpen('museum') && ++M.leant === 2) { sfx('thunk'); R.shake = 0.2; R.say([MAGS.lean]); }
  });
}

/* ---------- building it ---------- */
/** a poster drawn on a canvas: a big picture, a big word and three short lines */
function poster(q) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 640; const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
  const draw = () => { const c = cv.getContext('2d'); c.fillStyle = '#fbf4dc'; c.fillRect(0, 0, 512, 640); c.fillStyle = '#24404c'; c.fillRect(0, 0, 512, 24); c.fillRect(0, 616, 512, 24); c.textAlign = 'center'; c.textBaseline = 'middle'; if (q.map) coast(c, q); else { c.fillStyle = '#1c2a30'; c.font = '190px "Segoe UI Emoji", sans-serif'; c.fillText(q.pic, 256, 150); } c.fillStyle = '#b8401c'; c.font = '900 88px Impact, "Arial Black", sans-serif'; c.fillText(q.big, 256, q.map ? 82 : 315, 470); c.fillStyle = '#1c2a30'; c.font = 'bold 42px "Trebuchet MS", sans-serif'; q.lines.forEach((l, i) => c.fillText(l, 256, 410 + i * 66, 480)); t.needsUpdate = true; };
  cv.addEventListener('contextrestored', draw); draw(); return t;
}
/** the coast from Cooktown down to Cairns, only roughly, with the people of each part */
function coast(c, q) {
  c.fillStyle = '#8fc6d8'; c.fillRect(330, 140, 182, 476); c.fillStyle = '#cfdcae'; c.beginPath(); c.moveTo(0, 140); for (const [x, y] of [[330, 140], [352, 190], [322, 250], [346, 320], [330, 390], [372, 450], [350, 520], [392, 616], [0, 616]]) c.lineTo(x, y); c.fill();
  c.textAlign = 'left'; q.list.forEach((r, i) => { const y = 200 + i * 112; c.fillStyle = '#1c2a30'; c.font = 'bold 44px "Trebuchet MS", sans-serif'; c.fillText(r[2], 22, y, 330); c.fillStyle = '#4c5a44'; c.font = '28px "Trebuchet MS", sans-serif'; c.fillText(r[1], 22, y + 40, 330); }); c.textAlign = 'center';
}
/** brown paper, for a photo that isn't there */
function paper(q) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 180; const t = new THREE.CanvasTexture(cv), draw = () => { const c = cv.getContext('2d'); c.fillStyle = '#b89a6c'; c.fillRect(0, 0, 256, 180); c.fillStyle = '#4a3620'; c.textAlign = 'center'; c.font = 'bold 22px Georgia, serif'; c.fillText(q.t, 128, 96, 236); t.needsUpdate = true; }; cv.addEventListener('contextrestored', draw); draw(); return t; }
function hang(id) {
  const q = SHOW[id], [x, z] = q.at; let o;
  if (q.kind === 'photo') { const [w, h] = hangs(q.size), t = PHOTOS[id] ? new THREE.TextureLoader().load(PHOTOS[id]) : paper(q); t.anisotropy = 4; o = framed(t, w, h); }
  else if (q.kind === 'poster') o = framed(poster(q), 1.08, 1.35);
  else { o = MUSEUM_MAKE[id](); if (id === 'wren') M.wren = o; }
  const wall = q.kind !== 'thing' || id === 'saw'; o.position.set(x, wall ? q.up : 0, z); o.rotation.y = wall ? (q.turn || 0) * Q : id === 'cannon' ? 0.9 : 0; M.g.add(o);
  const a = inRoom(x, z); POIS.push({ id: 'museum_' + id, x: a.x, y: M.y + q.up, z: a.z, reach: 3.0, tall: q.kind === 'thing' ? 0.5 : 0.7, on: () => inside(0), label: () => 'Look at: ' + q.t, act: () => look(id) });
  if (q.r) addCollider({ x: a.x, z: a.z, r: q.r }); if (id === 'wren') addCollider({ x: a.x, z: a.z, hw: 0.46, hd: 0.97 });
}
/** (src/boot.js, after the trees) */
function buildMuseum(scene) {
  const { x, z, w, d, h, door } = ROOM; let y = -9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.max(y, heightAt(x + a * d / 2, z + b * w / 2)); M.y = y + 0.1;
  const g = M.g = museumRoom(ROOM); g.position.set(x, M.y, z); g.rotation.y = Q; g.name = 'museum'; scene.add(g); M.door = g.userData.door;
  DECKS.push({ x0: x - d / 2, x1: x + d / 2 + 0.1, z0: z - w / 2, z1: z + w / 2, y: M.y });
  // the ramp: many low steps to walk on, so nobody has to jump
  const f = x + d / 2 + 0.1; let long = 0.9, down = 0; for (let i = 0; i < 4; i++) { down = Math.max(0.05, M.y - heightAt(f + long, z)); long = Math.max(0.9, down * 3.4); } const n = Math.ceil(down / 0.03), r = museumRamp(door + 0.3, long, down); r.position.set(0, 0, d / 2 + 0.1); g.add(r);
  for (let i = 0; i < n; i++) DECKS.push({ x0: f + i / n * long, x1: f + (i + 1) / n * long, z0: z - door / 2 - 0.15, z1: z + door / 2 + 0.15, y: M.y - (i + 0.5) / n * down });
  const wall = (a, b, along, thick) => { const q = inRoom(a, b); return addCollider({ x: q.x, z: q.z, hw: thick / 2, hd: along / 2 }); }, side = (w - door) / 2;
  wall(0, -d / 2, w, 0.2); for (const s of [-1, 1]) { wall(s * w / 2, 0, 0.2, d); wall(s * (door / 2 + side / 2), d / 2, side, 0.2); } M.box = wall(0, d / 2, door, 0.2);
  for (const id of SHOWN) hang(id);
  const sign = priceTag('COME IN!', 'It is free. The good stuff is in here', 2.0, 0.62, '#ffe9a0'); sign.position.set(0, 2.82, d / 2 + 0.12); g.add(sign);
  for (const [a, b] of [[0, -3.3], [0, 0.2], [0, 3.4]]) { const q = inRoom(a, b); R.lamps.push({ x: q.x, y: M.y + 2.7, z: q.z }); }
  { const q = inRoom(0, d / 2 + 0.1); POIS.push({ id: 'museumshut', x: q.x, y: M.y + 1.2, z: q.z, reach: 3.2, tall: 1, on: () => !open(), label: 'Museum: shut', act: () => { sfx('deny'); hint(MAGS.shut.replace('{h}', PLACES.museum.hours[0]), 3.5); } }); }
}
function updateMuseum(dt) {
  if (!M.g) return; const p = G.p; M.g.visible = Math.hypot(p.x - ROOM.x, p.z - ROOM.z) < 160; if (!M.g.visible) return;
  const o = open(), was = M.k; M.box.off = o; M.k = Math.max(0, Math.min(1, M.k + (o ? dt : -dt) * 1.4)); if (M.k !== was) M.door.rotation.y = -M.k * 1.75; const c = caseOf(G.story.is); if (c !== M.was) M.wren.userData.show(M.was = c);
  if (inside(0)) { R.indoors = R.sheltered = true; if (!M.told && !(G.museum && seenCount(G.museum.seen)) && !R.panel && !R.cinematic) { M.told = true; hint(MAGS.first, 5); } }
}

export { M as MUSEUM_NOW, buildMuseum, updateMuseum, look as lookMuseum };
