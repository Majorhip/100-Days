// The Ranger after the turtle (STORIES.md, section 7): Trevor and the trap, the count, the turtle's nest, and the night the coral
// spawns. The words are in src/data/story-words-mid.js. Ray takes you to all of them, in his boat.
import * as THREE from 'three';
import { angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { AT } from '../data/stories.js';
import { finish, mark } from '../game/story.js';
import { trapCage, peg, paleCoral } from '../models/story-more.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { showChoice } from '../ui/panels.js';
import { hint, toast } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { heightAt } from './terrain.js';
import { seaLevel, waterLevel } from './sea.js';
import { puff } from './sky.js';
import { MORE, scene, jot, on, did, far } from './story.js';
import { TRIPS, OUTINGS, trip, goHome, hold, letGo, fade, put, later, until, tooLate, tripNow } from './tale.js';

const s = () => G.story, Q = { ray: null, trap: null, croc: null, seq: null, pegs: [], pale: null, turtle: null, beads: null, seen: 0 };
const HOME = { x: -226.5, z: 240.5, yaw: Math.PI / 2 };

/* ---------- where Ray can take you ---------- */
/** he asks once; talk to him again and he says the usual things; again, and he asks again */
let asked = 0;
function talk(id) {
  if (id !== 'ranger' || tripNow()) return false; const list = OUTINGS.filter(o => o.ok()); if (!list.length) return false;
  const q = s(), fresh = list.find(o => o.ask && !did(o.ask)); if (!fresh && asked++ % 2) return false; if (fresh) asked = 1;
  const pick = () => showChoice('Go out with Ray?', [...list.map(o => [o.label, o.sub, o.go]), ['Not now', '', () => { }]]); if (fresh) { mark(q, fresh.ask, G.day); scene(fresh.ask, pick); } else pick(); return true;
}
/** Ray stands here for now */
function where(id) { return id === 'ranger' && Q.ray ? { ...Q.ray, y: heightAt(Q.ray.x, Q.ray.z) } : null; }

/* ---------- Trevor ---------- */
const TR = AT.trap, OUT = { x: -Math.cos(TR.to), z: -Math.sin(TR.to) }, trapYaw = Math.atan2(-OUT.x, -OUT.z);   // OUT: from the trap towards the river
const crocSpot = d => ({ x: TR.x + OUT.x * d, z: TR.z + OUT.z * d });
function setTrap() {
  if (!Q.trap) { Q.trap = trapCage(); R.scene.add(Q.trap); } const y = Math.max(heightAt(TR.x, TR.z), heightAt(TR.x + OUT.x * 2.6, TR.z + OUT.z * 2.6), heightAt(TR.x - OUT.x * 2.6, TR.z - OUT.z * 2.6)); Q.trap.position.set(TR.x, y, TR.z); Q.trap.rotation.y = trapYaw; Q.trap.visible = true; Q.trap.userData.door.position.y = Q.trap.userData.up; Q.trap.userData.bait.position.z = -1.7; bait(true);
}
const bait = on => { Q.trap.userData.bait.visible = on; };
/** he walks there: d metres from the middle of the trap, at v, then the rest of the list. A function is just done */
function plays(list, then) { Q.seq = { list: [...list], then, t: 0 }; }
function trapDay() {
  loadWildlife(['Croc']).then(() => fade(() => {
    later(2); put(AT.trapview); setTrap(); Q.ray = { x: AT.trapview.x + 1.9, z: AT.trapview.z - 0.2, yaw: Math.PI }; if (!Q.croc) { Q.croc = wildlife('Croc'); if (Q.croc) { Q.croc.g.rotation.order = 'YXZ'; R.scene.add(Q.croc.g); const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), new THREE.MeshLambertMaterial({ color: 0xffd21e })); m.visible = false; Q.tag = m; Q.croc.g.add(m); m.position.set(0, 0.42, -1.5); } } Q.at = 11; Q.yaw = 0; Q.in = 1; hold({ x: TR.x + OUT.x * 1.6, y: Q.trap.position.y + 0.5, z: TR.z + OUT.z * 1.6 }, 1.6);
  }, () => {
    const visit = [[4.9, 2.4], ['Lunge', 1.3], () => { bait(false); sfx('crocsnap'); }, [11, 2.6]], again = [() => bait(true), ...visit];
    scene('trap1', () => plays(visit, () => scene('trap2', () => plays(again, () => plays(again, () => scene('trap3', () => plays([() => bait(true), [0.2, 1.9], () => { bait(false); sfx('crocsnap'); }, 0.8, () => { Q.door = 1; sfx('thunk'); }, ['Asleep', 1.6]], () => scene('trap4', () => scene('trap5', () => {
      finish(s(), 'ranger', 'r3', G.day); fade(() => { later(1); hold({ x: TR.x + OUT.x * 5, y: Q.trap.position.y + 0.3, z: TR.z + OUT.z * 5 }, 1.6); if (Q.tag) Q.tag.visible = true; Q.trap.userData.door.position.y = Q.trap.userData.up; Q.door = 0; if (Q.croc) Q.croc.play(null); }, () => plays([[12, 1.8]], () => scene('trapend', () => fade(() => { later(2); Q.trap.visible = false; if (Q.croc) Q.croc.g.visible = false; Q.ray = null; hold(); put(HOME); }, () => { letGo(); mark(s(), 'trevor', G.day); G.wild.crocs = { ...G.wild.crocs, trevor: G.wild.crocs && G.wild.crocs.trevor || G.day }; jot('trevor'); addXP(90); saveGame(); })))); }))))))))); }));
}
function trapStep(dt) {
  const c = Q.croc; if (!Q.trap || !Q.trap.visible) return; const u = Q.trap.userData; if (Q.door) u.door.position.y = Math.max(0, u.door.position.y - dt * 3.2); let v = 0;
  const q = Q.seq; if (q) { const a = q.list[0]; if (a === undefined) { Q.seq = null; q.then(); } else if (typeof a === 'function') { a(); q.list.shift(); } else if (typeof a === 'number' || typeof a[0] === 'string') { if (!q.t && c && a[0]) c.play(a[0], a[0] === 'Asleep' ? {} : { once: true }); q.t += dt; if (q.t > (a[1] || a)) { q.t = 0; q.list.shift(); } } else { const way = Math.sign(a[0] - Q.at), want = way < 0 ? 0 : Math.PI; Q.turn = (Q.turn || 0) + angDiff(Q.turn || 0, want) * Math.min(1, dt * 3.5); if (Math.abs(angDiff(Q.turn, want)) < 0.6) { v = a[1]; Q.at += way * v * dt; } if (Math.sign(a[0] - Q.at) !== way) { Q.at = a[0]; q.list.shift(); } } }
  if (!c) return; const p = crocSpot(Q.at), back = Q.trap.position.y, y = Math.abs(Q.at) < 3.4 ? back + 0.02 : heightAt(p.x, p.z), wet = Math.max(y, seaLevel() - 0.38); c.g.visible = true; c.g.position.set(p.x, c.g.position.y + (wet - c.g.position.y) * Math.min(1, dt * 6 || 1), p.z); c.g.rotation.set(0, trapYaw + (Q.turn || 0), 0); c.step(dt, v);
}

/* ---------- the count ---------- */
const C = AT.count, pegAt = i => ({ x: C.x + Math.cos(C.to) * (i - 2) * C.gap, z: C.z + Math.sin(C.to) * (i - 2) * C.gap }), FISH_AT = [14, 17, 12, 1, 16], PALE = pegAt(3);
const counts = () => Object.keys(s().counted || {}).length;
TRIPS.count = { at: { x: AT.countboat.x, z: AT.countboat.z, yaw: 1.9 }, you: { x: AT.countboat.x - 4.5, z: AT.countboat.z - 2.5, yaw: 0.6 }, who: 'ranger', hours: 1.5, back: 1.5, lend: ['mask', 'suit'],
  leave() { if (counts() < 5 || !on('ranger', 'r4')) return false; finish(s(), 'ranger', 'r4', G.day); scene('countend', () => { mark(s(), 'counted', G.day); addXP(110); goHome(() => { jot('counted'); }); }); return true; } };
function countHere(i) {
  s().counted = { ...s().counted, [i]: G.day }; sfx('till'); addXP(8); if (i === 3) { scene('pale', () => hint('You count <b>1</b> fish.', 3)); return; } const n = counts(); hint('You count <b>' + FISH_AT[i] + '</b> fish.' + (n < 5 ? ' ' + (5 - n) + ' floats to go.' : ' That is all five. Swim back to Ray.'), 4);
}
/** near the pale patch no coloured coral grows (src/world/reef.js) */
R.paleAt = (x, z) => Math.hypot(x - PALE.x, z - PALE.z) < 6.5;

/* ---------- the nest ---------- */
function nestNight() {
  loadWildlife(['Turtle']).then(() => fade(() => {
    until(20.6); const n = AT.nest, sea = Math.atan2(170 - n.x, -330 - n.z); /* from the sea, inland */ put({ x: n.x + Math.cos(sea) * 3.4, z: n.z - Math.sin(sea) * 3.4 }); Q.ray = { x: n.x - Math.sin(sea) * 2.1, z: n.z - Math.cos(sea) * 2.1, yaw: sea }; if (!Q.turtle) { Q.turtle = wildlife('Turtle'); if (Q.turtle) { Q.turtle.g.rotation.order = 'YXZ'; R.scene.add(Q.turtle.g); } }
    Q.crawl = { sea, d: -5.5, to: 0, dig: false }; hold({ x: n.x, y: heightAt(n.x, n.z) + 0.3, z: n.z }); G.weather = 'clear';
  }, () => scene('nest1', () => { Q.crawl.go = () => { Q.crawl.dig = true; setTimeout(() => scene('nest2', () => { fade(() => { later(1); Q.crawl.dig = false; }, () => scene('nest3', () => { finish(s(), 'ranger', 'r5', G.day); Q.crawl.back = true; Q.crawl.to = -5.5; Q.crawl.go = () => fade(() => { later(1); Q.crawl = null; if (Q.turtle) Q.turtle.g.visible = false; Q.ray = null; hold(); put(HOME); }, () => { letGo(); mark(s(), 'nest', G.day); jot('nest'); addXP(120); saveGame(); }); })); }), 3800); }; })));
}
/* one heave up the beach: metres, seconds (with the rest after it), and when in the movement she really moves */
const HEAVE = { go: 0.55, secs: 1.2, from: 0.38, to: 0.64 };
function nestStep(dt) {
  const k = Q.crawl, t = Q.turtle; if (!k) return; const way = Math.sign(k.to - k.d), n0 = t && t.now(), u = n0 && n0.name === 'Crawl' ? n0.u : 0.5; if (k.go && k.d !== k.to) { k.d += way * HEAVE.go / HEAVE.secs * dt * (u > HEAVE.from && u < HEAVE.to ? 1 / (HEAVE.to - HEAVE.from) : 0.02); if (Math.sign(k.to - k.d) !== way) { k.d = k.to; const f = k.go; k.go = null; f(); } }
  if (!t) return; const n = AT.nest, x = n.x + Math.sin(k.sea) * k.d, z = n.z + Math.cos(k.sea) * k.d, moving = !!k.go && k.d !== k.to; t.g.visible = true; t.g.position.set(x, Math.max(heightAt(x, z), seaLevel() - 0.15) + 0.02, z); t.g.rotation.y = k.sea + (k.back ? Math.PI : 0) + (k.dig ? Math.sin(R.t * 2) * 0.06 : 0); t.still(k.dig ? 'Crawl' : 'Rest'); if (moving) t.play('Crawl'); else t.play(null); t.step(dt * (moving ? 2.4 / HEAVE.secs : 1.2), 0);
  if (k.dig && Math.random() < dt * 9) puff(x - Math.sin(k.sea) * 0.7, t.g.position.y + 0.2, z - Math.cos(k.sea) * 0.7, 0xd9c59a, 5, { size: 0.09, speed: 1.6, up: 2.2 });
}

/* ---------- the coral ---------- */
const CO = AT.coral;
TRIPS.coral = { at: { x: CO.x, z: CO.z, yaw: 2.4 }, you: { x: CO.x + 5.5, z: CO.z - 4.5, yaw: 0.4, pitch: -0.6 }, who: 'ranger', hour: 1.6, lend: ['mask', 'suit'], stay: () => !did('coral') && Q.seen < 14, next: () => true,
  leave() { if (did('coral')) return false; coralOver(); return true; }, home: () => { if (did('coral') && mark(s(), 'badge', G.day)) setTimeout(() => scene('badge', () => { sfx('levelup'); toast('🎖️ <b>Honorary ranger.</b> Ray means it.', 'ok', 8000); G.ranger.trust = Math.min(20, G.ranger.trust + 5); addXP(200); saveGame(); }), 500); } };
function coralNight() { G.weather = 'clear'; G.weatherHrs = 30; trip('coral', () => { Q.seen = 0; scene('coral1'); }); }
function coralOver() { if (did('coral') || !on('ranger', 'r6')) return; finish(s(), 'ranger', 'r6', G.day); mark(s(), 'coral', G.day); scene('coral2', () => { jot('coral'); addXP(150); goHome(); }); }
/** tiny pink beads, floating up from the reef */
const MANY = 900, WIDE = 15;
function beads(dt) {
  const show = s().trip === 'coral' && G.hour < 6; if (!Q.beads) { if (!show) return; const g = new THREE.BufferGeometry(), a = new Float32Array(MANY * 3); for (let i = 0; i < MANY; i++) { a[i * 3] = CO.x + (Math.random() - 0.5) * WIDE * 2; a[i * 3 + 1] = -7 + Math.random() * 8; a[i * 3 + 2] = CO.z + (Math.random() - 0.5) * WIDE * 2; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); Q.beads = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xff9ec4, size: 0.075, transparent: true, opacity: 0.95, depthWrite: false })); Q.beads.frustumCulled = false; R.scene.add(Q.beads); }
  Q.beads.visible = show; if (!show) return; const a = Q.beads.geometry.attributes.position, p = G.p, top = waterLevel(p.x, p.z) + 0.02;
  for (let i = 0; i < MANY; i++) { let x = a.getX(i) + Math.sin(R.t * 0.5 + i) * dt * 0.12, y = a.getY(i) + dt * (0.22 + i % 7 * 0.03), z = a.getZ(i) + Math.cos(R.t * 0.4 + i * 2) * dt * 0.12; if (y > top) y = top - 0.0; if (y >= top && Math.random() < dt * 0.12 || Math.abs(x - p.x) > WIDE || Math.abs(z - p.z) > WIDE) { x = p.x + (Math.random() - 0.5) * WIDE * 2; z = p.z + (Math.random() - 0.5) * WIDE * 2; y = Math.min(top, heightAt(x, z) + 0.2 + Math.random() * 2); } a.setXYZ(i, x, y, z); } a.needsUpdate = true;
  if (!R.panel && !R.cinematic) { Q.seen += dt * (R.dive ? 1.6 : 1); if (Q.seen > 32 && !R.dive && on('ranger', 'r6')) coralOver(); }
}

/* ---------- putting it together ---------- */
OUTINGS.push(
  { ok: () => on('ranger', 'r3') && !tooLate(6, 15), ask: 'trapask', label: '🐊 To see Trevor', sub: 'Up the river. You stand a long way back', go: trapDay },
  { ok: () => on('ranger', 'r4') && !tooLate(6, 14), ask: 'countask', label: '🐟 To count fish', sub: 'At the first island. Ray lends you a mask', go: () => { s().counted = {}; trip('count', () => scene('countgo')); } },
  { ok: () => on('ranger', 'r5') && !tooLate(12, 21), ask: 'nestask', label: '🐢 To see the turtles', sub: 'On the island, when it is dark', go: nestNight },
  { ok: () => on('ranger', 'r6') && !tooLate(12, 23), ask: 'coralask', label: '🌊 To the outer reef', sub: 'You sleep on his boat', go: coralNight });
function build(sceneNow) {
  Q.pale = paleCoral((x, z) => heightAt(PALE.x + x, PALE.z + z)); Q.pale.position.set(PALE.x, 0, PALE.z); Q.pale.visible = false; sceneNow.add(Q.pale);
  for (let i = 0; i < 5; i++) { const p = pegAt(i), h = heightAt(p.x, p.z); POIS.push({ id: 'peg' + (i + 1), x: p.x, y: h + 0.9, z: p.z, reach: 5, tall: 2.4, on: () => s().trip === 'count' && !(s().counted || {})[i] && (R.swim || R.dive), label: 'Look down and count the fish', act: () => countHere(i) }); }
}
function step(dt, live) {
  if (!live) dt = Math.min(dt, 0.05);   // (these go on while somebody is talking)
  trapStep(dt); nestStep(dt); beads(live ? dt : 0); Q.pale.visible = far(PALE.x, PALE.z) < 45; const show = s().trip === 'count' && !R.noStory;
  if (show && !Q.pegs.length) for (let i = 0; i < 5; i++) { const p = pegAt(i), g = peg(i + 1, seaLevel() - heightAt(p.x, p.z) + 0.6); g.position.set(p.x, 0, p.z); R.scene.add(g); Q.pegs.push(g); } Q.pegs.forEach((g, i) => { g.visible = show; if (show) { g.position.y = seaLevel() + Math.sin(R.t * 1.3 + i) * 0.04; g.rotation.y = Math.atan2(G.p.x - g.position.x, G.p.z - g.position.z); } });
}
MORE.push({ talk, where, build, step });

export { Q as RANGER_NOW, trapDay, nestNight, coralNight, countHere, pegAt };
