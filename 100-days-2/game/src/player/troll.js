// Towing lures: two rods in the holders behind a boat with a motor. Z puts them out and brings them in. Drive in the
// green, wait for a strike, then click: from there it is an ordinary fight (src/player/fishing.js).
// The numbers are in src/data/troll.js, the rules in src/game/troll.js. R.troll: what is going on, or null.
//   { lure, lines: [{ rod, x, z, mesh, line }], pace, long: seconds the lures have been swimming properly, still: seconds stopped }
import * as THREE from 'three';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { TROLL, TOWED } from '../data/troll.js';
import { LURES } from '../data/lures.js';
import { trollPace, strikeRate, towed } from '../game/troll.js';
import { activity, pickFish, fishLength } from '../game/fishing.js';
import { tidePart, tideSpeed } from '../game/tide.js';
import { spotAt, holdAt } from '../world/spots.js';
import { seaDepth, waterLevel } from '../world/sea.js';
import { puff } from '../world/sky.js';
import { loadWildlife } from '../models/wildlife.js';
import { strike, lureMesh } from './fishing.js';
import { hint } from '../ui/hud.js';
import { lesson } from '../ui/tips.js';
import { trollUI } from '../ui/troll.js';

const LINE_N = 12, _tip = new THREE.Vector3();
const lureFor = () => { const own = id => (G.box.lures[id] || 0) > 0, now = G.tackle.lure; return TOWED.includes(now) && own(now) ? now : TOWED.find(own) || null; };
/** the Z key, or the button on a touch screen. True: it was about towing */
R.trollKey = () => {
  if (R.troll) { bringIn(); hint('You wind the lures in.', 1.5); return true; }
  if (!R.aboard || G.boat.kind === 'kayak') return false;
  if (!R.fitted('rods')) { hint('You need <b>rod holders</b> to tow lures. Nev sells them.', 4); sfx('deny'); return true; }
  if (R.fish) { hint('Finish with this line first.', 2.5); return true; }
  const lure = lureFor(); if (!lure) { hint('You need a lure to tow. Old Mick sells a <b>skirted lure</b>.', 4); sfx('deny'); return true; }
  if (seaDepth(G.boat.x, G.boat.z) < TROLL.deep) { hint('Too shallow here. Find deeper water.', 3); return true; }
  putOut(lure); return true;
};
function putOut(lure) {
  const b = R.boat.b, rods = R.rods(), n = Math.min(rods.length, G.box.lures[lure]); loadWildlife(['Marlin']);   // (the one that might come)
  R.troll = { lure, pace: 'still', long: 0, still: 0, t: 0, lines: rods.slice(0, n).map((rod, i) => {
    const mesh = lureMesh(lure); mesh.scale.setScalar(1.5); R.scene.add(mesh); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE_N * 3), 3));
    const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf2f6f4, transparent: true, opacity: 0.6 })); line.frustumCulled = false; R.scene.add(line);
    return { rod, mesh, line, x: b.x + Math.sin(b.yaw) * 4 + Math.cos(b.yaw) * (i ? 1.5 : -1.5), z: b.z + Math.cos(b.yaw) * 4 - Math.sin(b.yaw) * (i ? 1.5 : -1.5), hop: i * 2 };
  }) };
  sfx('reel', true); lesson('troll', '🎏', 'Towing a lure', 'Drive with the bar in the <b>green</b>.', 'When a rod bends, <b>click!</b>', 'Press <b>Z</b> to wind them in.');
}
function bringIn() { const T = R.troll; if (!T) return; for (const q of T.lines) { R.scene.remove(q.mesh); R.scene.remove(q.line); q.mesh.geometry.dispose(); q.line.geometry.dispose(); q.line.material.dispose(); q.rod.userData.bend(0.12); } R.troll = null; trollUI(null); }
const where = (q, v) => ({ spot: spotAt(q.x, q.z), hour: G.hour, tide: tideSpeed(G.day, G.hour), part: tidePart(G.day, G.hour), lure: R.troll.lure, line: G.tackle.line, good: R.goodness(q), season: R.season, hold: holdAt(q.x, q.z)[0], pace: v });

/** the first time out there: what the rods in the holders are for */
let ask = 0;
function tell(dt) { if ((ask -= dt) > 0) return; ask = 2; if (R.aboard && !R.fish && !R.panel && R.fitted('rods') && G.boat.kind !== 'kayak' && spotAt(G.boat.x, G.boat.z) === 'outer') lesson('troll0', '🎏', 'The outer reef', 'The big fish chase lures towed behind a boat.', lureFor() ? 'Press <b>Z</b> to put them out.' : 'Old Mick sells a <b>skirted lure</b>.'); }
/** every frame (src/boot.js) */
function updateTroll(dt) {
  const T = R.troll; if (!T) { tell(dt); return; } if (!R.aboard || R.fish || G.boat.kind === 'kayak') { bringIn(); return; }
  const b = R.boat.b, v = Math.max(0, b.u || 0); T.pace = trollPace(v); T.long = T.pace === 'good' ? T.long + dt : Math.max(0, T.long - dt * 2); T.still = T.pace === 'still' ? T.still + dt : 0; trollUI(T, v);
  if (T.still > 25) { bringIn(); hint('You wind the lures in.', 2); return; }
  T.lines.forEach((q, i) => {
    [q.x, q.z] = towed(q.x, q.z, b.x, b.z, TROLL.line[i]); const sea = waterLevel(q.x, q.z), go = T.pace === 'good' || T.pace === 'fast'; q.hop += dt * (2 + v * 0.8);
    const up = T.pace === 'still' ? -Math.min(1.5, T.still * 0.4) : T.pace === 'slow' ? -0.35 : Math.sin(q.hop) * 0.09 + (T.pace === 'fast' ? Math.max(0, Math.sin(q.hop * 1.7)) * 0.35 : 0);
    q.mesh.position.set(q.x, sea + up, q.z); q.mesh.rotation.y = Math.atan2(b.x - q.x, b.z - q.z); if (go && Math.random() < dt * 9) puff(q.x, sea + 0.04, q.z, 0xf4faff, 1, { size: 0.13, speed: 0.5, up: 0.5 });
    q.rod.userData.bend(0.14 + Math.min(0.3, v * 0.05) + Math.sin(R.t * 7 + i * 2) * 0.03); q.rod.userData.tip.getWorldPosition(_tip); const pos = q.line.geometry.attributes.position, sag = T.pace === 'still' ? 1.4 : 0.5;
    for (let k = 0; k < LINE_N; k++) { const f = k / (LINE_N - 1); pos.setXYZ(k, _tip.x + (q.x - _tip.x) * f, Math.max(sea + 0.02, _tip.y + (sea + up - _tip.y) * f - Math.sin(f * Math.PI) * sag), _tip.z + (q.z - _tip.z) * f); } pos.needsUpdate = true;
  });
  if ((T.t -= dt) > 0) return; T.t = 1;   // the fish think about it once a second
  const q = T.lines[Math.random() * T.lines.length | 0]; if (seaDepth(q.x, q.z) < TROLL.deep) return; const s = where(q, v); if (Math.random() >= strikeRate(T.pace, activity(s), T.lines.length, T.long)) return; takeIt(q, s);
}
/** something has it: the engine drops, and the rod is in your hands when you click */
function takeIt(q, s) {
  const id = pickFish(s, Math.random); if (!id || id === 'boot') return; const cm = fishLength(id, Math.random, R.season && R.season[id] || undefined), lure = R.troll.lure; bringIn(); strike(q.x, q.z, lure, id, cm, TROLL.time);
}

export { updateTroll, bringIn, takeIt };
