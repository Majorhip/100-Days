// The stingers: box jellyfish, from day 60 on. You are always told first: Ray on the radio, the signs on the beaches, and a
// shout when one is near you. A stinger suit stops them. Vinegar at once saves you, and there is a bottle at every sign.
// The numbers are in src/data/reef.js, the rules in src/game/dive.js.
import * as THREE from 'three';
import { box, cyl, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { STING, SIGNS } from '../data/reef.js';
import { stingers, nextStinger, jellyLine, jellyRests, stung } from '../game/dive.js';
import { levelOf } from '../data/difficulty.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { heightAt } from './terrain.js';
import { seaLevel, seaDepth } from './sea.js';
import { spotAt } from './spots.js';
import { addCollider } from './collision.js';
import { sight } from './sights.js';
import { lives, spellOf } from './alive.js';
import { inv, take } from '../player/inventory.js';
import { hurtPlayer } from '../player/health.js';
import { POIS } from '../player/targeting.js';
import { showMessage, showChoice } from '../ui/panels.js';
import { hint, toast, uiDamage } from '../ui/hud.js';
import { tipOnce } from '../ui/tips.js';
import { sfx } from '../audio/audio.js';

lives('jelly', ['jelly']);
/* j: the jellyfish near you { m, on, x, y, z, yaw, past: it has stung you, or gone by }. wait: seconds in the water until the next. hurt: seconds of pain left */
const J = { j: null, wait: null, hurt: 0, tick: 0, asked: false, signs: [] };

/* ---------- the signs ---------- */
function signPicture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d'), draw = () => {
    g.fillStyle = '#ffd21f'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#c8281e'; g.fillRect(0, 0, 256, 62); g.fillStyle = '#fff'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.fillText('STINGERS', 128, 45);
    g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(128, 142, 46, Math.PI, 0); g.lineTo(174, 156); g.lineTo(82, 156); g.closePath(); g.fill(); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(90 + i * 19, 156); g.bezierCurveTo(80 + i * 22, 180, 104 + i * 16, 200, 88 + i * 20, 226); g.stroke(); }
    g.font = 'bold 27px sans-serif'; g.fillText('Wear a suit', 128, 266); g.fillText('Vinegar here ▼', 128, 302); }; draw(); c.addEventListener('contextrestored', draw); return c;
}
function buildStingers(scene) {
  let tex = null; for (const s of SIGNS) {
    let x = s.x, z = s.z; const dx = Math.cos(s.to), dz = Math.sin(s.to); for (let d = 0; d < 260; d++) { const h = heightAt(x + dx, z + dz); if (h < 1.75) break; x += dx; z += dz; }
    const y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(-dx, -dz);   // its face is to the land: you read it on your way to the water
    g.add(vcMesh([part(cyl(0.045, 0.05, 2.1, 7), 0x8c9296, [0, 1.05, -0.05]), part(box(0.86, 1.06, 0.03), 0xd8dcde, [0, 1.62, -0.02]), part(box(0.34, 0.42, 0.2), 0xc8281e, [0, 0.78, 0.08]), part(box(0.06, 0.05, 0.03), 0xf0f0ea, [0.1, 0.8, 0.19])]));
    tex = tex || new THREE.CanvasTexture(signPicture()); const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), J.paint = J.paint || new THREE.MeshLambertMaterial({ map: tex })); face.position.set(0, 1.62, 0.005); g.add(face); g.traverse(o => { if (o.isMesh) o.castShadow = o !== face; }); scene.add(g); addCollider({ x, z, r: 0.25 }); J.signs.push({ id: s.id, x, z });
    POIS.push({ id: 'stinger_' + s.id, x, y: y + 0.9, z, reach: 3.6, tall: 0.9, label: () => J.hurt > 0 ? '<b>Pour on the vinegar!</b>' : 'Read the sign', act: () => J.hurt > 0 ? soothe() : read() });
  }
}
const read = () => showMessage('🪼 STINGERS', stingers(G.day) ? '<b>They are here now.</b> Wear a stinger suit in the sea.<br><br>Stung? Pour on <b>vinegar</b>. There is a bottle in this box.' : 'They come with the hot, wet weather, <b>after day ' + (STING.day - 1) + '</b>.<br><br>Now the water is fine. In you go.', null, 'OK');

/* ---------- being stung ---------- */
function soothe() { J.hurt = 0; hint(''); sfx('drink'); toast('🍶 <b>Vinegar!</b> Lots of it. You smell like chips. It stops.', 'ok', 5000); }
function sting() {
  const what = stung(inv('suit') > 0, inv('vinegar')); if (what === 'suit') { if (!G.flags.suitok) { G.flags.suitok = 1; toast('🪼 It bumped into you. Your <b>stinger suit</b> did its job.', 'ok', 6000); } return; }
  sfx('hurt'); uiDamage(); R.shake = 0.35; G.stats.stung = (G.stats.stung || 0) + 1;
  if (what === 'vinegar') { hurtPlayer(STING.vinegar, 'sting'); if (!R.cinematic) ask(); }
  else { J.hurt = STING.secs; J.tick = 0; hint('🪼 <b>STUNG!</b> Get to the red box by a sign, quick!', 5); }
}
/** you have vinegar. Everything waits while you choose */
function ask() {
  showChoice('🪼 STUNG! What do you put on it?', [['🍶 Vinegar', 'Lots of it', () => { take('vinegar', 1); soothe(); }], ['💧 Fresh water', 'From the canteen', () => wrong('Fresh water makes it worse! Now the vinegar.')], ['✋ Rub it', 'With sand', () => wrong('Ow! Never rub it. Now the vinegar.')]], false);
}
const wrong = words => { hurtPlayer(8, 'sting'); if (R.cinematic) return; showMessage('😖 Ouch', words, () => { take('vinegar', 1); soothe(); }, '🍶 Vinegar!'); };

/* ---------- the jellyfish ---------- */
function updateStingers(dt) {
  if (J.hurt > 0) { J.hurt -= dt; J.tick += dt; if (J.tick >= 1) { J.tick -= 1; hurtPlayer(STING.pain, 'sting'); } if (R.cinematic) J.hurt = 0; if (J.hurt <= 0 && !R.cinematic) hint('The sting is wearing off. Next time: <b>vinegar</b>, or a <b>stinger suit</b>.', 5); }
  if (G.day >= STING.warn && !G.flags.stingcall && G.hour > 6.5 && G.hour < 19 && !R.fish && !R.cinematic) { G.flags.stingcall = G.day; sfx('radio'); toast('📻 <b>RAY:</b> Stingers are coming, kiddo. Wear a <b>stinger suit</b> in the sea. Mick has them.', 'tip', 12000); }
  if (!stingers(G.day)) return; if (!J.file) J.file = loadWildlife(['BoxJelly']).then(() => { const m = wildlife('BoxJelly'); if (m) { m.g.visible = false; R.scene.add(m.g); J.j = { m, on: false, x: 0, y: 0, z: 0 }; } });
  const p = G.p, wet = !R.aboard && seaDepth(p.x, p.z) > 0.5 && p.y < seaLevel() - 0.4, j = J.j; if (!j) return;
  if (!j.on) {
    if (!wet) { if (!inv('suit') && !R.aboard && seaDepth(p.x, p.z) > -0.4 && seaDepth(p.x, p.z) < 0.5 && STING.where[spotAt(p.x, p.z)]) tipOnce('stingers', '🪼 <b>Stingers</b> are in the sea now. Old Mick sells <b>stinger suits</b>.'); return; }
    if (due(dt)) come(j); return;
  }
  const eye = level(), dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, eye - j.y, dz) || 1, b = j.m.now(); j.life -= dt;
  /* its own straight line, quicker just after each squeeze. It never turns towards you */
  if (!j.rests) { const v = STING.drift * (b.name === 'Swim' ? 0.55 + 0.9 * Math.exp(-(((b.u + 0.72) % 1) * 2.2)) : 1), nx = j.x + Math.sin(j.yaw) * v * dt, nz = j.z + Math.cos(j.yaw) * v * dt; if (seaDepth(nx, nz) < 0.45) j.yaw = beachAt(j.x, j.z, j.yaw); else { j.x = nx; j.z = nz; } }
  j.y = Math.min(seaLevel() - 0.25, Math.max(heightAt(j.x, j.z) + (j.rests ? 0.27 : 0.4), j.y)); j.m.g.position.set(j.x, j.y, j.z); j.m.g.rotation.y = j.yaw; j.m.still(j.rests ? 'Rest' : 'Idle'); j.m.step(dt, j.rests ? 0 : STING.drift); if (!j.rests) j.m.rate(1);
  if (wet && d < STING.see && !j.told) { j.told = true; sfx('nibble'); hint(inv('suit') ? '🪼 A <b>jellyfish</b>. Your suit keeps you safe.' : '🪼 <b>JELLYFISH!</b> Swim away from it!', 4); }
  if (wet && !j.past && d < STING.touch) { sting(); j.past = true; J.wait = STING.every[1]; }
  if (Math.sin(j.yaw) * dx + Math.cos(j.yaw) * dz < -1.5 || j.life < 0) j.past = true;
  if (Math.hypot(dx, dz) > 16) { j.on = false; j.m.g.visible = false; } else if (j.past && wet && Math.hypot(dx, dz) > 9 && due(dt)) come(j);
}
/** how deep your eyes are (or your chest, when you stand in it) */
const level = () => R.dive ? G.p.y + 0.1 : Math.min(seaLevel() - 0.35, G.p.y + 0.9);
/** is it time for the next one? */
function due(dt) { if (J.wait === null) J.wait = nextStinger(G.day, spotAt(G.p.x, G.p.z), levelOf(G), Math.random()) * (STING.week[spellOf('jelly')] || 1); if ((J.wait -= dt) > 0) return false; J.wait = null; return true; }
/** along the beach at x, z: the way nearest to yaw */
function beachAt(x, z, yaw) { const e = 3, gx = heightAt(x + e, z) - heightAt(x - e, z), gz = heightAt(x, z + e) - heightAt(x, z - e); if (Math.hypot(gx, gz) < 0.02) return yaw; const a = Math.atan2(gz, -gx); return Math.cos(a - yaw) >= 0 ? a : a + Math.PI; }
function come(j) {
  const p = G.p, l = jellyLine(beachAt(p.x, p.z, p.yaw), p.yaw + Math.PI, Math.random());   // (the camera looks along -yaw)
  for (const yaw of [l.yaw, l.yaw + Math.PI]) for (const k of [l.side, -l.side]) { const s = Math.sin(yaw), c = Math.cos(yaw), x = p.x - s * l.back + c * k, z = p.z - c * l.back - s * k; if (seaDepth(x, z) < 0.6) continue; const rests = jellyRests(G.hour); Object.assign(j, { on: true, x, z, yaw, rests, y: rests ? heightAt(x, z) + 0.27 : level(), life: 45, told: false, past: false }); j.m.g.visible = true; return; }
}

sight('jelly', () => !J.j || !J.j.on || !J.j.m.g.visible ? null : { x: J.j.m.g.position.x, y: J.j.m.g.position.y - 0.3, z: J.j.m.g.position.z, yaw: J.j.yaw, doing: J.j.rests ? 'rest' : '', spell: spellOf('jelly') });
export { J as STING_NOW, buildStingers, updateStingers, sting };
