// Crab pots, the cast net and live bait in the running game. The rules are in src/game/estuary.js, the numbers in
// src/data/estuary.js. Older modules ask R: R.usePot and R.useNet (the pack), R.net and R.netClick (a click while the net
// is in your hands), R.boatNear (something to do from the boat) and R.useBaitTank.
import * as THREE from 'three';
import { cyl, sph, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { POTS, NET, LIVE } from '../data/estuary.js';
import { potCatch, crabRule, netOpen, netCatch, mulletRoom } from '../game/estuary.js';
import { recordCatch, weightOf } from '../game/fishing.js';
import { fits } from '../game/esky.js';
import { seasonAt } from '../game/season.js';
import { tidePart } from '../game/tide.js';
import { wildlife } from '../models/wildlife.js';
import { heightAt } from '../world/terrain.js';
import { sight } from '../world/sights.js';
import { depthAt, seaLevel } from '../world/sea.js';
import { spotAt } from '../world/spots.js';
import { puff } from '../world/sky.js';
import { POIS } from './targeting.js';
import { give, take, inv, addXP } from './inventory.js';
import { refreshViewModel } from './viewmodel.js';
import { showMessage } from '../ui/panels.js';
import { hint, toast, uiDirty } from '../ui/hud.js';
import { lesson, tipOnce } from '../ui/tips.js';
import { sfx } from '../audio/audio.js';

const hours = () => G.day * 24 + G.hour, all = () => G.structures.filter(s => s.k === 'baittank').reduce((n, s) => n + (s.d.n || 0), 0);
const say = (msg, secs = 4) => { hint(msg, secs); sfx('deny'); };

/* ---------- crab pots ---------- */
const FLOATS = [];   // what you see of them: a float each
/** what you could put in one: a fish frame is best */
const BAITS = [['frame', '🦴 a fish frame', () => inv('frame') > 0, () => take('frame', 1)], ['raw', '🐟 a piece of raw fish', () => inv('rawfish') > 0, () => take('rawfish', 1)], ['prawns', '🦐 three prawns', () => (G.box.lures.bait || 0) >= 3, () => { G.box.lures.bait -= 3; }]];
const baitNow = () => BAITS.find(b => b[2]()) || null;
/** the water you would drop it in: beside the boat, or in front of you */
function dropAt() {
  if (R.aboard) { const b = G.boat, x = b.x + Math.cos(b.yaw) * 1.9, z = b.z - Math.sin(b.yaw) * 1.9; return depthAt(x, z) >= POTS.deep ? { x, z } : null; }
  const p = G.p; for (const d of [2.4, 3.2, 4, 4.8]) { const x = p.x - Math.sin(p.yaw) * d, z = p.z - Math.cos(p.yaw) * d; if (depthAt(x, z) >= POTS.deep) return { x, z }; } return null;
}
R.usePot = () => {
  if (R.swim) { say('Not while you swim.'); return; }
  if (G.pots.length >= POTS.most) { say('You have ' + POTS.most + ' pots out. That is the most you may have.'); return; }
  const at = dropAt(); if (!at) { say('Look at <b>water</b>, at least knee deep.'); return; }
  if (!POTS.where[spotAt(at.x, at.z)]) { say('No mud crabs here. Try the <b>mangroves</b>, or the river.'); return; }
  if (G.pots.some(q => Math.hypot(q.x - at.x, q.z - at.z) < 6)) { say('Too close to your other pot.'); return; }
  const b = baitNow(); if (!b) { say('It needs bait. A <b>fish frame</b> is best: clean a fish at a table.', 5); return; }
  b[3](); take('pot', 1); G.pots.push({ x: at.x, z: at.z, day: G.day, hour: G.hour }); sfx('splash'); puff(at.x, seaLevel() + 0.1, at.z, 0xe8f4f4, 10, { size: 0.18, speed: 1.2, up: 1.5 }); floats();
  toast('🧺 Pot in, with ' + b[1] + '. Come back in <b>half a day</b>.', 'ok', 5000); lesson('pots', '🦀', 'Your crab pot', 'Leave it for a tide: about <b>6 hours</b>.', 'It is on your map.', 'Press <b>E</b> at the float to lift it.');
};
/** a crab's belly: boys have a narrow flap, girls a wide one */
const belly = m => '<svg viewBox="0 0 40 30" width="58" height="44"><ellipse cx="20" cy="14" rx="18" ry="12" fill="#d9c9a4" stroke="#6a5a3a" stroke-width="1.5"/><path d="' + (m ? 'M15 25 L20 7 L25 25 Z' : 'M8 24 Q10 7 20 6 Q30 7 32 24 Q20 28 8 24 Z') + '" fill="#b79a62" stroke="#6a5a3a" stroke-width="1.5"/></svg>';
/** pull pot number i up and see */
function lift(i) {
  const q = G.pots[i]; if (!q) return; G.pots.splice(i, 1); floats(); give('pot', 1, true); sfx('splash');
  const got = potCatch({ hours: hours() - (q.day * 24 + q.hour), from: q.hour, spot: spotAt(q.x, q.z) }, seasonAt(G.day).water, Math.random); let kept = 0;
  const rows = got.map(c => {
    const r = crabRule(c, R.kept()), room = r.ok && fits(G.esky, R.eskyNow(), weightOf('mudcrab', c.cm)), why = r.why === 'female' ? 'A girl. She goes back.' : r.why === 'small' ? 'Too small. It has to be 15 cm.' : r.why === 'limit' ? 'You have seven. That is the limit.' : !room ? 'No room in the esky.' : 'You keep it!';
    if (room) { G.esky.push({ id: 'mudcrab', cm: c.cm, age: 0 }); kept++; const b = recordCatch(G.fish, 'mudcrab', c.cm); G.fish = b.book; addXP(12); }
    return '<div class="crab' + (room ? ' ok' : '') + '">' + belly(c.male) + '<b>' + c.cm + ' cm</b><span>' + (room ? '✅ ' : '🌊 ') + why + '</span></div>';
  }).join('');
  G.stats.crabs = (G.stats.crabs || 0) + kept; uiDirty();
  if (!got.length) { const h = hours() - (q.day * 24 + q.hour); showMessage('🧺 An empty pot', h < 3 ? 'It has only been in for a little while.<br>Leave it for <b>half a day</b>.' : 'Nobody home this time.<br>Try <b>deeper in the mangroves</b>.', null, 'OK'); return; }
  sfx(kept ? 'catch' : 'splash'); const more = baitNow();
  showMessage('🦀 ' + got.length + (got.length > 1 ? ' crabs!' : ' crab!'), '<div class="crabs">' + rows + '</div>' + (first() ? '<p>Turn a crab over. <b>Boys</b> have a narrow flap. <b>Girls</b> have a wide one, and go back.</p>' : ''), () => { if (more && !R.panel) R.choose('🧺 Put it back in?', [['Yes, with ' + more[1], '', () => again(q)], ['No, take it with me', '', () => { }]]); }, 'OK');
}
const first = () => { if (G.flags.crabsex) return false; G.flags.crabsex = 1; return true; };
function again(q) { const b = baitNow(); if (!b || !inv('pot')) return; b[3](); take('pot', 1); G.pots.push({ x: q.x, z: q.z, day: G.day, hour: G.hour }); sfx('splash'); floats(); uiDirty(); hint('🧺 Back in it goes.', 2.5); }
/** a float for each pot, on the water */
function floats() {
  while (FLOATS.length < POTS.most) {
    const i = FLOATS.length, m = vcMesh([part(sph(0.17, 12, 9), 0xf26a1e, [0, 0.05, 0]), part(cyl(0.172, 0.172, 0.05, 14), 0xf4f1e6, [0, 0.06, 0]), part(cyl(0.02, 0.02, 0.34, 6), 0x3a3a38, [0, 0.28, 0]), part(cyl(0.006, 0.006, 3, 4), 0x9a9482, [0.05, -1.5, 0])]);
    const o = { id: 'pot' + i, x: 0, y: 0, z: 0, reach: 5.6, tall: 0.3, on: () => !!G.pots[i], label: () => 'Lift the crab pot', act: () => lift(i) }; m.castShadow = true; R.scene.add(m); POIS.push(o); FLOATS.push({ m, o });
  }
  FLOATS.forEach((f, i) => { const q = G.pots[i]; f.m.visible = !!q; if (q) { f.o.x = q.x; f.o.z = q.z; } });
}
/** from the boat: is there a float beside you? (src/player/boat.js) */
R.boatNear = () => { const b = G.boat; let best = null, near = 4.2; FLOATS.forEach((f, i) => { const q = G.pots[i]; if (!q) return; const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < near) { near = d; best = f.o; } }); return best && Math.abs(R.boat.b.u) < 2 ? best : null; };

/* ---------- the cast net ---------- */
let mesh = null;
/** weights round the edge, and a mesh of thin lines. 1 metre across the middle: scale it */
function netMesh() {
  const v = [], R0 = 1, n = 22, k = 6, y = r => 0.34 * (1 - r * r); for (let j = 1; j <= k; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, r = j / k * R0; v.push(Math.cos(a) * r, y(r), Math.sin(a) * r, Math.cos(b) * r, y(r), Math.sin(b) * r); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = (i + (j % 2) * 0.5) / n * 6.2832, b = (i + ((j + 1) % 2) * 0.5) / n * 6.2832, r = j / k, q = (j + 1) / k; v.push(Math.cos(a) * r, y(r), Math.sin(a) * r, Math.cos(b) * q, y(q), Math.sin(b) * q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xf4f8f4, transparent: true, opacity: 0.8 })); m.frustumCulled = false; m.visible = false; return m;
}
R.useNet = () => {
  if (R.swim) { say('Not while you swim.'); return; } if (R.aboard && G.boat.kind === 'kayak') { say('Not from a kayak. You would go in with it.'); return; }
  if (R.fish) return; G.p.held = 'hands'; refreshViewModel(); R.net = { phase: 'ready', t: 0 }; sfx('swish');
  lesson('net', '🥅', 'Your cast net', 'Look at the water. <b>Click</b> to throw.', '<b>Click again</b> when it is open wide.'); hint('🥅 <b>Click</b> to throw the net.', 4);
};
/** where it would land */
function netAt() { const p = G.p; for (const d of [5.2, 4.2, 3.2]) { const x = p.x - Math.sin(p.yaw) * d, z = p.z - Math.cos(p.yaw) * d, w = depthAt(x, z); if (w > 0.25 && w < 5) return { x, z }; } return null; }
R.netClick = () => {
  const n = R.net; if (!n || n.t < 0.12) return;
  if (n.phase === 'ready') {
    const at = netAt(); if (!at) { say('Look at some <b>water</b> first.'); return; } if (!NET.prawns.where[spotAt(at.x, at.z)]) { say('Nothing small to catch here. Try the <b>river</b> or the <b>beach</b>.'); return; }
    if (!mesh) { mesh = netMesh(); R.scene.add(mesh); } Object.assign(n, { phase: 'fly', t: 0, at, open: 0, from: { x: G.p.x, y: G.p.y + 1.1, z: G.p.z } }); sfx('swish'); R.swing = R.swingDur = 0.42; R.swingHit = true;
  } else if (n.phase === 'fly') { n.open = netOpen(n.t); land(n); hint(n.open >= 1 ? '⭐ <b>Perfect!</b>' : n.open > 0.55 ? '👍 Good throw!' : n.t < NET.open ? 'A bit early. It was still opening.' : 'A bit late. It was closing.', 2.5); if (n.open >= 1) sfx('nibble'); }
};
function land(n) { n.phase = 'sink'; n.t = 0; n.w = 0.5 + n.open * 1.9; sfx('splash'); puff(n.at.x, seaLevel() + 0.1, n.at.z, 0xf0fafa, 12 + n.open * 14, { size: 0.16, speed: 1 + n.open * 1.6, up: 1.6 }); }
function haul(n) {
  const w = G.netted, at = n.at, same = w && Math.hypot(w.x - at.x, w.z - at.z) < NET.patch && hours() - w.at < NET.rest, k = same ? w.n + 1 : 1; G.netted = { x: at.x, z: at.z, at: same ? w.at : hours(), n: k };
  const got = netCatch({ open: n.open, spot: spotAt(at.x, at.z), part: tidePart(G.day, G.hour), hour: G.hour, dry: seasonAt(G.day).dry, tired: k > 3 }, Math.random), room = mulletRoom(G.box.lures.mullet, all()), m = Math.min(got.mullet, room);
  if (got.bait) G.box.lures.bait = (G.box.lures.bait || 0) + got.bait; if (m) { G.box.lures.mullet = (G.box.lures.mullet || 0) + m; G.live = LIVE.hours; } G.stats.net = (G.stats.net || 0) + 1; if (got.bait || m) { addXP(3); sfx('pickup'); }
  toast(got.bait || m ? '🥅 ' + [got.bait && '🦐 <b>+' + got.bait + ' prawns</b>', m && '🐟 <b>+' + m + ' live mullet</b>'].filter(Boolean).join(' · ') : got.mullet ? '🥅 Mullet! But you have ' + LIVE.take + ' already.' : k > 3 ? '🥅 Empty. They have all moved. <b>Try somewhere else.</b>' : n.open < 0.4 ? '🥅 Empty. <b>Click when it is open wide.</b>' : '🥅 A leaf, and some very clean water.', got.bait || m ? 'ok' : '', 4500);
  if (m) tipOnce('mullet', 'Live mullet stay alive for <b>' + LIVE.hours + ' hours</b>. Tie one on with <b>Q</b>. A <b>Bait Tank</b> keeps them for days.');
}
function netStep(dt) {
  const n = R.net; if (!n) return; n.t += dt;
  if (G.p.held !== 'hands' || R.fish || R.swim || R.build || R.cinematic) { R.net = null; if (mesh) mesh.visible = false; return; }
  if (n.phase === 'ready') { if (n.t > 60) { R.net = null; } return; }
  const y = seaLevel(), a = n.at, f = n.from; mesh.visible = true;
  if (n.phase === 'fly') { const k = Math.min(1, n.t / 1.0), o = netOpen(n.t), s = 0.25 + (o >= 1 ? 1 : o) * 2.15; mesh.position.set(f.x + (a.x - f.x) * Math.min(1, 0.15 + k), f.y + (y + 1.15 - f.y) * k + Math.sin(k * 3.1) * 1.0, f.z + (a.z - f.z) * Math.min(1, 0.15 + k)); mesh.scale.set(s, 1.5 - o * 0.7, s); mesh.rotation.y = n.t * 2.4; mesh.material.color.setHex(o >= 1 ? 0xffe27a : 0xf4f8f4); if (n.t > 1.75) { n.open = 0.15; land(n); hint('Too late! It fell in shut.<br><b>Click when it is open wide.</b>', 3); } }
  else if (n.phase === 'sink') { mesh.material.color.setHex(0xf4f8f4); const k = Math.min(1, n.t / 0.5); mesh.position.set(a.x, y + 1.0 * (1 - k) - k * 0.25, a.z); mesh.scale.set(n.w, 0.8, n.w); if (n.t > 1.1) { n.phase = 'pull'; n.t = 0; sfx('paddle'); } }
  else { const k = Math.min(1, n.t / 1.1), s = n.w * (1 - k * 0.85); mesh.position.set(a.x + (G.p.x - a.x) * k * 0.8, y - 0.2 + k * k * 0.9, a.z + (G.p.z - a.z) * k * 0.8); mesh.scale.set(s, 1 + k * 2, s); if (k >= 1) { mesh.visible = false; haul(n); R.net = { phase: 'ready', t: 0 }; } }
}

/* ---------- live mullet ---------- */
const campTime = R.campTime;
R.campTime = gh => {
  campTime(gh); const n = G.box.lures.mullet || 0; if (!n) return; G.live = (G.live === undefined ? LIVE.hours : G.live) - gh; if (G.live > 0) return;
  G.box.lures.mullet = 0; G.box.lures.bait = (G.box.lures.bait || 0) + n; if (G.tackle.lure === 'mullet') G.tackle.lure = 'bait'; toast('🐟 Your live mullet have died. You cut them up: <b>+' + n + ' bait</b>.', 'warn', 5500);
};
R.useBaitTank = s => {
  const n = s.d.n || 0, mine = G.box.lures.mullet || 0, put = Math.min(mine, LIVE.tank - n), out = [];
  if (put) out.push(['🐟 Put ' + put + ' mullet in', 'They stay alive in here.', () => { s.d.n = n + put; G.box.lures.mullet = mine - put; if (G.tackle.lure === 'mullet' && !G.box.lures.mullet) G.tackle.lure = 'bait'; sfx('splash'); show(s); }]);
  if (n) { const some = Math.min(n, 5); out.push(['🪣 Take ' + some + ' with me', 'They last ' + LIVE.hours + ' hours in the bucket.', () => { s.d.n = n - some; G.box.lures.mullet = mine + some; G.live = LIVE.hours; sfx('splash'); show(s); }]); }
  if (!out.length) { hint(mine ? 'It is full: ' + LIVE.tank + ' mullet, all looking at you.' : 'An empty bait tank. Catch some mullet with a <b>cast net</b>.', 4.5); return; }
  out.push(['Leave it', '', () => { }]); R.choose('🐟 Bait tank: ' + n + ' of ' + LIVE.tank, out);
};
/** as many mullet swimming in it as there are, up to four */
function show(s) { const f = s._g && s._g.userData.swim; if (f) f.forEach((m, i) => { m.visible = i < Math.min(4, Math.ceil((s.d.n || 0) / 2.5)); }); }

/* ---------- every frame (src/boot.js) ---------- */
let crab = null, crabAt = null, crabT = 0;
/** a mud crab on the mangrove mud near you now and then. It puts its claws up, and leaves */
function crabStep(dt) {
  const p = G.p; if (!crab) { crab = wildlife('MudCrab'); if (!crab) return; crab.g.visible = false; crab.g.scale.setScalar(1.15); R.scene.add(crab.g); }
  if (!crabAt) { if ((crabT -= dt) > 0) return; crabT = 5; if (p.x > -262) return; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, x = p.x + Math.cos(a) * 9, z = p.z + Math.sin(a) * 9, d = depthAt(x, z); if (spotAt(x, z) === 'mangrove' && d < 0.05 && d > -0.6) { crabAt = { x, z, yaw: a, t: 0 }; break; } } if (!crabAt) return; }
  const c = crabAt, d = Math.hypot(p.x - c.x, p.z - c.z); c.t += dt; let v = 0; if (d > 26 || c.gone && depthAt(c.x, c.z) > 0.35) { crabAt = null; crab.g.visible = false; crabT = 14; return; }
  if (d < 3.2 && !c.up) { c.up = 1; crab.play('Threat'); c.t = 0; } if (c.up && c.t > 1.8 && !c.gone) { c.gone = 1; crab.play(null); let best = 0, a0 = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, w = depthAt(c.x + Math.cos(a) * 5, c.z + Math.sin(a) * 5) - (Math.cos(a) * (p.x - c.x) + Math.sin(a) * (p.z - c.z)) * 0.1; if (w > best || !i) { best = w; a0 = a; } } c.dir = a0; }
  if (c.gone) { v = 0.9; c.x += Math.cos(c.dir) * v * dt; c.z += Math.sin(c.dir) * v * dt; if (c.t > 14) { crabAt = null; crab.g.visible = false; crabT = 14; return; } }
  crab.g.visible = true; crab.g.position.set(c.x, heightAt(c.x, c.z), c.z); crab.g.rotation.y = c.gone ? -c.dir : Math.atan2(p.x - c.x, p.z - c.z); crab.step(dt, v * 0.4);   // (it runs sideways)
}
function updatePots(dt) {
  if (!R.started) return; if (!FLOATS.length) floats(); netStep(dt); crabStep(dt);
  FLOATS.forEach((f, i) => { const q = G.pots[i]; if (f.m.visible !== !!q) floats(); if (!q) return; const w = Math.max(seaLevel(), heightAt(q.x, q.z)) + Math.sin(R.t * 1.7 + i) * 0.03; f.m.position.set(q.x, w, q.z); f.m.rotation.set(Math.sin(R.t * 1.1 + i) * 0.12, i, Math.cos(R.t * 1.3 + i) * 0.12); f.o.y = w + 0.1; f.m.visible = Math.hypot(q.x - G.p.x, q.z - G.p.z) < 170; });
}
sight('crab', () => !crabAt || !crab || !crab.g.visible ? null : { x: crabAt.x, y: crab.g.position.y + 0.06, z: crabAt.z, doing: crabAt.up && !crabAt.gone ? 'claws' : '' });
const potMarks = () => G.pots.map(q => ['🧺', q.x, q.z]); R.potMarks = potMarks;
export { lift as liftPot, floats as potFloats, updatePots, show as showTank, FLOATS as POT_FLOATS, netAt };
