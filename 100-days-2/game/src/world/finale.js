// The end of the hundred days: Tess on the barge (day 98), the ribbon and the Grand Final (day 100), the evening in the street,
// and a few things afterwards, because the game goes on (STORIES.md, sections 11 and 12). Words: src/data/story-words-end.js.
import { G, R } from '../state.js';
import { STORM, LAST, END_AT } from '../data/ending.js';
import { AT } from '../data/stories.js';
import { SCENES } from '../data/story-words.js';
import { mark } from '../game/story.js';
import { person } from '../models/people.js';
import { animal } from '../models/animals.js';
import { ribbon, lanterns, lanternGlow, barbecue, boots, hatchling } from '../models/story-end.js';
import * as THREE from 'three';
import { DECKS } from '../player/movement.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { showDialog } from '../ui/panels.js';
import { banner, hint, toast } from '../ui/hud.js';
import { showSeason } from '../ui/season.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { flyTo, snatch } from './mayor.js';
import { SCOUT, moveScout } from './scout.js';
import { nightAmount } from './sky.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { TOWNSFOLK as T } from './town.js';
import { MORE, scene, jot, did, far, compCard, bargeWay, STORY_THINGS as P, STORY_NOW as N } from './story.js';
import { TRIPS, OUTINGS, trip, tripNow, fade, hold, letGo, talking } from './tale.js';

const s = () => G.story, F = { ribbon: null, lamps: [], glow: null, bbq: null, boots: null, tess: null, tessPoi: null, kai: false, small: null, shark: null, sat: false, lit: false, cut: false };
const last = () => G.day === LAST && !R.noStory, RIB = { x: -222, z: 220.6 };

/* ---------- where everybody is ---------- */
const MORNING = { ranger: [-224.6, 223.4, -2.9], coop: [-223.4, 222.2, 2.9], shed: [-219.8, 223.6, -2.9], museum: [-218.6, 222.2, -2.6], bait: [-226.4, 222.4, 2.6], kai: [-221.4, 224.4, 3.1], tess: [-227.4, 223.6, 2.4] };
const EVENING = { ranger: [-228.7, 250.5, 1.57], coop: [-222.4, 236.9, 0.1], shed: [-217.8, 246.5, -1.4], museum: [-226.4, 243.6, 1.2], bait: [-220.4, 252.6, -2.2], kai: [-224.4, 247.6, 2.0], tess: [-219.2, 253.4, -2.4] };
const spot = a => a && { x: a[0], z: a[1], y: heightAt(a[0], a[1]), yaw: a[2] };
const crowd = () => last() && !did('c5open') && G.hour > 5.8 && G.hour < 11, over = () => { const c = compCard('c5'); return !!(c && c.place) || G.hour >= 18; };
/** the lanterns are on until you have sat down with Ray, or until it is very late */
const party = () => last() && G.hour >= 17 && over();
const where = id => crowd() ? spot(MORNING[id]) : party() ? spot(EVENING[id]) : null;

/* ---------- day 98: somebody gets off the barge ---------- */
const TESS = { x: -216.2, z: 229.6, yaw: -1.4 }, tessHere = () => !R.noStory && did('letter') && (G.day > STORM.tess || G.day === STORM.tess && did('tess'));
const tessTalk = () => { if (!did('tess')) { mark(s(), 'tess', G.day); scene({ say: [SCENES.tess.say[1]] }, () => { jot('tess'); addXP(40); }); return; } showDialog(SCENES.tesstalk.slice(0, 2 + (did('tesstwice') ? 1 : 0))); mark(s(), 'tesstwice', G.day); };
function tessComes() {
  if (G.day !== STORM.tess || !did('letter') || did('tess') || bargeWay() !== 0 || G.hour > 16.5 || far(-222, 205) > 22) return false; mark(s(), 'tess', G.day); const d = DECKS[0]; F.off = { x: d.x0 + 0.9, y: d.y, z: 193.6, yaw: 0.9 }; F.mick = { x: d.x0 + 1.5, z: 197.4, y: d.y, yaw: Math.PI }; if (F.tess) place(F.tess, F.off);
  hold({ x: F.off.x, y: d.y + 1.4, z: F.off.z }); scene('tess', () => scene('tess2', () => { letGo(); jot('tess'); addXP(80); saveGame(); setTimeout(() => fade(() => { F.off = F.mick = null; }), 1200); })); return true;
}
const place = (q, a) => { q.g.position.set(a.x, a.y === undefined ? heightAt(a.x, a.z) : a.y, a.z); q.g.rotation.y = a.yaw; };

/* ---------- day 100: the ribbon ---------- */
function opening() {
  if (!mark(s(), 'c5open', G.day)) return; F.cut = false; hold({ x: RIB.x, y: ribY() + 1.0, z: RIB.z }); const w = SCENES.c5open.say;
  scene({ say: w.slice(0, 2) }, () => flyTo({ x: RIB.x, y: ribY() + 0.9, z: RIB.z + 0.35, yaw: 0 }, 1.8, () => { F.cut = true; snatch(false); setTimeout(() => scene({ say: w.slice(2) }, () => { letGo(); jot('c5'); addXP(30); saveGame(); }), 900); }));
}
const ribY = () => heightAt(RIB.x, RIB.z);

/* ---------- the evening ---------- */
const SAY = { coop: 'e_jo', shed: 'e_nev', museum: 'e_mags', bait: 'e_mick' }, met = () => Object.values(SAY).filter(did).length + (did('e_kai') ? 1 : 0);
function again(key) { const w = SCENES[key].say; showDialog([w[(F.said = (F.said || 0) + 1) % w.length].replace('{name}', s().name)]); }
function bootScene() { mark(s(), 'boots', G.day); const a = EVENING.bait; hold({ x: a[0], y: heightAt(a[0], a[1]) + 1, z: a[1] }); F.boots.visible = true; sfx('splash'); scene(did('letter') ? 'boots' : 'boots0', () => { letGo(); jot('boots'); addXP(30); }); }
function talk(id, go) {
  if (!party()) return false; if (id === 'ranger') { sit(); return true; } const k = SAY[id]; if (!k) return false; if (!mark(s(), k, G.day)) { again(k); return true; }
  return go(k, () => { addXP(20); if (id === 'bait') bootScene(); else if (id === 'coop' && did('jofish') && mark(s(), 'thatwasme', G.day)) scene('thatwasme'); });
}
function kai() { if (!party()) return false; if (mark(s(), 'e_kai', G.day)) scene('e_kai', () => addXP(20)); else again('e_kai'); return true; }
/** the last thing that happens. Then the card; then you just go on */
function sit() {
  if (did('season')) { showDialog(['RAY: Shall we sit here again tomorrow, kiddo? I\'d like that.']); return; } const b = END_AT.bench; hold({ x: b.x + 9, y: heightAt(b.x, b.z) + 2.1, z: b.z - 7 });
  if (SCOUT.m) moveScout({ x: b.x + 1.1, z: b.z - 0.7 }); F.sat = true; scene('last', () => card(() => letGo()));
}
function card(then) {
  mark(s(), 'season', G.day); showSeason(() => { F.sat = false; if (then) then(); jot('season'); addXP(300); banner('100 DAYS', 'You did it!'); sfx('levelup'); saveGame(); setTimeout(() => toast('🌴 The game goes on. Fish, build, explore. Stay as long as you like.', 'tip', 10000), 5000); });
}

/* ---------- afterwards: the nest ---------- */
TRIPS.hatch = { at: { x: AT.nestboat.x, z: AT.nestboat.z, yaw: 2.2 }, you: { x: AT.nest.x + 2.4, z: AT.nest.z + 2.6, yaw: 0.6 }, who: 'ranger', hour: 17.6, back: 1.5, stay: () => !did('hatch') };
const sixty = 60, WHITE = new THREE.Color(1, 1, 1), HM = new THREE.Object3D();
/** the way down to the sea from the nest: straight down the slope */
function downhill() { const n = AT.nest; let best = 0, low = 99; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, h = heightAt(n.x + Math.sin(a) * 26, n.z + Math.cos(a) * 26); if (h < low) { low = h; best = a; } } return best; }
function hatchGo() {
  trip('hatch', () => { const a = F.sea = downhill(); hold({ x: AT.nest.x, y: heightAt(AT.nest.x, AT.nest.z), z: AT.nest.z }, 2.2); if (!F.small) { const m = hatchling(); F.small = new THREE.InstancedMesh(m.geometry, m.material, sixty); F.small.frustumCulled = false; for (let i = 0; i < sixty; i++) F.small.setColorAt(i, WHITE);   /* (always with colours: the grass has them too, and r128 mixes the two kinds up) */ R.scene.add(F.small); } F.small.visible = true; F.out = { t: 0, a };
    setTimeout(() => scene('hatch', () => { letGo(); hold({ x: AT.nest.x + Math.sin(a) * 16, y: heightAt(AT.nest.x + Math.sin(a) * 16, AT.nest.z + Math.cos(a) * 16) + 0.4, z: AT.nest.z + Math.cos(a) * 16 }); setTimeout(() => scene('hatchend', () => { letGo(); mark(s(), 'hatch', G.day); jot('hatch'); addXP(120); saveGame(); }), 9000); }), 5000); });
}
function hatchStep(dt) {
  const o = F.out; if (!o) return; o.t += dt; if (o.t > 60 || !tripNow()) { F.out = null; F.small.visible = false; return; }
  for (let i = 0; i < sixty; i++) { const go = Math.max(0, o.t - 1.5 - i * 0.16), d = go * (0.62 + (i * 7 % 10) * 0.028), a = o.a + ((i * 37 % 60) / 60 - 0.5) * 0.7, x = AT.nest.x + Math.sin(a) * d + (i % 7 - 3) * 0.05, z = AT.nest.z + Math.cos(a) * d + (i % 5 - 2) * 0.05, y = heightAt(x, z), sea = seaLevel(); HM.position.set(x, go ? Math.max(y, sea - 0.05) + 0.025 : y - 0.2, z); HM.rotation.set(0, a + Math.sin(o.t * 9 + i) * 0.22, 0); HM.scale.setScalar(y < sea - 0.35 || !go ? 0.001 : 0.17); HM.updateMatrix(); F.small.setMatrixAt(i, HM.matrix); } F.small.instanceMatrix.needsUpdate = true;
}
const hatchReady = () => !R.noStory && did('nest') && G.day > LAST && !did('hatch') && did('season');
OUTINGS.push({ ok: () => hatchReady() && G.hour < 21, ask: 'hatchask', label: '🐢 To see the nest', sub: 'On the island, just before dark', go: hatchGo });
/** the little shark from the net, a long way from home, with a roof */
function sharkStep(dt) {
  const here = !R.noStory && did('net') && G.day > LAST, a = END_AT.hat, d = far(a.x, a.z); if (!here || d > 60) { if (F.shark) F.shark.g.visible = false; return; }
  if (!F.shark) { F.shark = animal('shark'); if (!F.shark) return; const m = new THREE.MeshLambertMaterial({ color: 0x80613a }), h = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 18), m), c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.36, 16, 1, true), m); c.position.y = 0.2; h.add(b, c); h.rotation.set(0.9, 0, 0.2); h.position.set(0, 0.32, -0.3); F.hat = new THREE.Group(); F.hat.add(h); F.hat.position.set(a.x, heightAt(a.x, a.z), a.z); R.scene.add(F.shark.g, F.hat); }
  F.shark.g.visible = true; F.shark.g.position.set(a.x, heightAt(a.x, a.z) + 0.16 + Math.sin(R.t * 0.8) * 0.02, a.z + 0.15); F.shark.g.rotation.y = 0.3 + Math.sin(R.t * 0.5) * 0.1; F.shark.still('Rest'); F.shark.step(dt, 0); if (d < 5 && R.dive && mark(s(), 'sharkhat', G.day)) { hint(SCENES.sharkhat[0], 5); jot('sharkhat'); addXP(60); }
}

/** the last evening doesn't end until you say so (src/world/cyclone.js sets R.waits) */
R.partyWaits = () => party() && !did('season') && G.hour > 21 && far(-222, 240) < 120;

/* ---------- once a second ---------- */
function slow() {
  if (tessComes()) return;
  if (last() && G.hour > 5.9 && G.hour < 11 && mark(s(), 'r_last', G.day)) { sfx('radio'); toast('📻 <b>JO:</b> It\'s Day 100. Everybody is on the jetty. Bring your rod.', 'tip', 10000); }
  if (crowd() && far(RIB.x, RIB.z) < 11) { opening(); return; }
  if (party() && !did('party') && far(-222, 242) < 17) { mark(s(), 'party', G.day); scene('party'); return; }
  if (!did('season') && (last() && G.hour > 22.2 && far(-222, 242) > 60 || G.day === LAST + 1 && G.hour > 5)) { sfx('radio'); scene('lastradio', () => card()); return; }
  if (hatchReady() && G.hour > 6 && G.hour < 18 && mark(s(), 'r_hatch', G.day)) { sfx('radio'); toast('📻 <b>RAY:</b> Kiddo! The turtle eggs are hatching! Come and find me, quick!', 'tip', 11000); }
}
function goal() {
  if (!last()) return null; if (!did('c5open') && G.hour < 15 && G.hour > 5.8) return ['final', RIB]; if (did('season') || G.hour < 17) return null;
  if (!over()) return null; if (!did('party')) return ['party', { x: -222, z: 242 }]; return ['sit', met() > 2 ? END_AT.bench : null];
}

/* ---------- every frame ---------- */
function build(scn) {
  F.ribbon = ribbon(2.7); F.ribbon.position.set(RIB.x, ribY(), RIB.z); F.glow = lanternGlow(); for (const z of [232.4, 239.6, 246.6, 253.6]) { const m = lanterns(15.4, F.glow); m.position.set(-230, Math.max(heightAt(-230, z), heightAt(-214.6, z)) + 3.5, z); F.lamps.push(m); scn.add(m); }
  F.bbq = barbecue(); F.bbq.position.set(END_AT.fire.x, heightAt(END_AT.fire.x, END_AT.fire.z), END_AT.fire.z); F.boots = boots(); { const a = EVENING.bait; F.boots.position.set(a[0] - 0.9, heightAt(a[0] - 0.9, a[1] - 0.5), a[1] - 0.5); } scn.add(F.ribbon, F.bbq, F.boots);
  POIS.push(F.tessPoi = { id: 'tess', x: 0, y: -50, z: 0, reach: 3.6, tall: 0.9, on: () => !!F.tess && F.tess.g.visible, label: 'Talk to Tess', act: () => { if (party()) { if (mark(s(), 'e_tess', G.day)) scene('tesstalk'); else showDialog([SCENES.tesstalk[2]]); } else tessTalk(); } });
}
function step(dt, live) {
  const p = party(), near = far(-222, 240) < 120;
  for (const m of F.lamps) m.visible = p && near; F.bbq.visible = p && near; F.boots.visible = p && near && did('boots'); F.ribbon.visible = crowd() || last() && !F.cut && N.cine && did('c5open') && G.hour < 11; F.ribbon.userData.ribbon.visible = !F.cut; if (F.ribbon.visible && !did('c5open')) F.cut = false;
  if (p && near) F.glow.emissiveIntensity = 0.35 + nightAmount() * 0.9; if (p !== F.lit) { F.lit = p; for (const m of F.lamps) for (const k of [0.25, 0.5, 0.75]) { const q = m.userData.g || (m.userData.g = {}); if (p) { q[k] = { x: -230 + 15.4 * k, y: m.position.y - 0.9, z: m.position.z }; R.lamps.push(q[k]); } else if (q[k]) { R.lamps.splice(R.lamps.indexOf(q[k]), 1); delete q[k]; } } R.thanks = p; }
  const k = crowd() ? spot(MORNING.kai) : p ? spot(EVENING.kai) : null; if (k) { N.kaiAt = k; F.kai = true; if (P.kai && P.kai.g.visible) P.kai.g.position.set(k.x, k.y, k.z); } else if (F.kai) { F.kai = false; N.kaiAt = null; }
  const t = tessHere() || !!F.off; if (t && !F.tess) { F.tess = person('Tess'); if (F.tess) R.scene.add(F.tess.g); } if (F.tess) { const g = F.tess.g, a = F.off || (crowd() ? spot(MORNING.tess) : p ? spot(EVENING.tess) : TESS); g.visible = t && far(a.x, a.z) < 90; if (g.visible) { place(F.tess, a); const e = Math.hypot(G.p.x - a.x, G.p.z - a.z); if (e < 5) g.rotation.y = Math.atan2(G.p.x - a.x, G.p.z - a.z); F.tess.step(dt); Object.assign(F.tessPoi, { x: a.x, y: g.position.y + 0.7, z: a.z }); } else F.tessPoi.y = -50; }
  if (live) hatchStep(dt); sharkStep(dt);
}
MORE.unshift({ build, step, slow, first: talk, firstKai: kai, where: id => id === 'bait' && F.mick || where(id), goal });

export { F as FINALE_NOW, party as partyOn, opening as finalOpening, sit as sitWithRay, hatchGo, tessComes };
