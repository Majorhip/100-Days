// The Old Boat after the first look (STORIES.md, section 5): Nev's drawing, five jobs in the mud, the big tide, the slipway, the
// secret, her name and the trial. The words are in src/data/story-words-mid.js. Do one job or five, in any order, whenever you like.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { AT } from '../data/stories.js';
import { BOATS_CALLED } from '../data/story-words.js';
import { HULLS } from '../data/shop.js';
import { ITEMS } from '../data/items.js';
import { finish, mark } from '../game/story.js';
import { tideTable } from '../game/tide.js';
import { putMotor, putFuel, motorOn, fuelIn } from '../game/fleet.js';
import { oldBoat } from '../models/old-boat.js';
import { crab } from '../models/story-things.js';
import { nameBoard } from '../models/story-more.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { earn, spend } from '../player/purse.js';
import { setBoat } from '../player/boat.js';
import { showChoice, showAsk, showDialog } from '../ui/panels.js';
import { hint, toast, banner, hourStr } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { MOORING } from './jetty.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { puff } from './sky.js';
import { addCollider } from './collision.js';
import { MORE, scene, jot, on, did, far, STORY_THINGS as P } from './story.js';
import { SCENES } from '../data/story-words.js';
import { fade, hold, letGo, put, later, use, talking } from './tale.js';

const s = () => G.story, B = () => s().boat, L = { slip: null, stage: -1, poi: null, box: [], y: 0, heave: false, rise: 0, board: null, said: '', crab: null };
/* what each job takes, and how long. low: only when the mud is dry */
const JOBS = {
  plugs: { n: 'Plug the little holes', cost: { stick: 4 }, h: 1 }, planks: { n: 'Nail on new planks', cost: { wood: 6 }, h: 2 }, mud: { n: 'Dig out the mud', cost: {}, h: 2 },
  bail: { n: 'Pump out the water', cost: {}, h: 1 }, drums: { n: 'Tie on two drums', cost: { drum: 2, rope: 3 }, h: 1 }
};
/* on the slipway: each stage is a few goes, and she looks different after the last one */
const STAGES = [{ n: 'Put new planks on', cost: { wood: 8, rope: 1 }, h: 3, goes: 3 }, { n: 'Paint her', pay: 40, h: 2, goes: 2 }, { n: 'Build the roof', cost: { wood: 8, rope: 2 }, h: 3, goes: 2 }];
const LOW = -0.25, BIG = 0.9, WAIT = 1.6;   // the sea has to be below LOW to work in the mud; a tide over BIG lifts her, in daylight, for WAIT hours each side of the top
const need = c => Object.keys(c).map(k => c[k] + ' ' + ITEMS[k].n.toLowerCase()).join(', '), jobsLeft = () => Object.keys(JOBS).filter(k => !B().jobs[k]), ready = () => did('jobsdone') && !did('heave');
/** the next tide that is big enough: { day, hour }. This one counts until it has gone */
function bigTide() { for (let d = G.day; d < G.day + 30; d++) for (const t of tideTable(d)) if (t.high && t.y > BIG && t.hour > 6.5 && t.hour < 16 && (d > G.day || t.hour + WAIT > G.hour)) return { day: d, hour: t.hour }; return null; }
const tideNow = () => { const t = bigTide(); return !!t && t.day === G.day && Math.abs(t.hour - G.hour) < WAIT; };

/* ---------- in the mangroves ---------- */
/** E on the old boat in the mud (story.js). True: it was about this */
function hull() {
  if (!did('drawing')) return false; if (ready()) { pushHer(); return true; }
  if (did('heave')) return false; if (seaLevel() > LOW) { hint('The boat is full of water. Come back at <b>low tide</b> to work on her.', 4); return true; }
  const left = jobsLeft(); showChoice('🔨 The old boat: ' + (5 - left.length) + ' of 5 jobs done', [...left.map(k => [JOBS[k].n, (need(JOBS[k].cost) || 'You need nothing') + ' · ' + JOBS[k].h + (JOBS[k].h > 1 ? ' hours' : ' hour'), () => work(k)]), ['Not now', '', () => { }]]); return true;
}
const hullLabel = () => !did('drawing') || did('heave') ? null : ready() ? tideNow() && on('boat', 'b3') ? 'Push her!' : 'Look at the old boat' : 'Work on the old boat';
function work(k) {
  const j = JOBS[k]; if (!use(j.cost)) { hint('You need <b>' + need(j.cost) + '</b>.', 3.5); sfx('deny'); return; }
  fade(() => { later(j.h); sfx('build'); }, () => { B().jobs[k] = G.day; addXP(15); showDialog(SCENES['job_' + k], () => { if (!jobsLeft().length && mark(s(), 'jobsdone', G.day)) scene('alldone', () => { jot('ready'); saveGame(); }); else saveGame(); }); });
}
function pushHer() {
  if (!on('boat', 'b3')) { hint('The boat is ready to float, but not today.<br>Come back in a few days.', 4); return; }
  if (!tideNow()) { const t = bigTide(); hint('She needs a <b>very big tide</b>.<br>The next one is ' + (t.day === G.day ? 'today' : t.day === G.day + 1 ? 'tomorrow' : 'on Day ' + t.day) + ', at ' + hourStr(t.hour) + '.', 6); return; }
  if (R.aboard) R.leaveBoat(); hold({ x: AT.hull.x, y: P.hull.position.y + 0.8, z: AT.hull.z }); L.rise = 0.001; sfx('growl');
  setTimeout(() => scene('lift', () => { sfx('bubbles'); L.heave = true; scene('ropes', () => fade(() => { sfx('thunk'); later(1); }, () => scene('heave', () => { finish(s(), 'boat', 'b3', G.day); mark(s(), 'heave', G.day); L.heave = false; fade(() => { later(2); putSlip(); put({ x: AT.slip.x - 6.4, z: AT.slip.z + 3.5, yaw: -Math.PI / 2 + 0.3 }); hold({ x: AT.slip.x, y: L.y + 1.4, z: AT.slip.z }); }, () => { letGo(); jot('lifted'); addXP(80); scene('slipnow', () => { jot('slip'); saveGame(); }); }); }))); }), 2600);
}
/** everybody comes. Where each of them stands, round her */
const ROUND = { ranger: [-3.4, 1.2], coop: [-3.1, -1.4], bait: [3.2, 1.8], museum: [3.5, -0.6], shed: [0.9, 5.0] };
function where(id) {
  if (!L.heave || !ROUND[id]) return null; const [a, b] = ROUND[id], yaw = P.hull.rotation.y, x = AT.hull.x + Math.cos(yaw) * a + Math.sin(yaw) * b, z = AT.hull.z - Math.sin(yaw) * a + Math.cos(yaw) * b; return { x, z, y: Math.max(heightAt(x, z), seaLevel() - 0.75), yaw: Math.atan2(AT.hull.x - x, AT.hull.z - z) };
}

/* ---------- on the slipway ---------- */
const onSlip = () => did('heave') && !did('launched') && !R.noStory;
function putSlip() {
  const st = B().stage; if (L.stage === st && L.slip) return; if (L.slip) { R.scene.remove(L.slip); L.slip.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  L.slip = oldBoat(st); let y = -9; for (let z = -7; z <= 7; z += 2) for (const x of [-1.8, 0, 1.8]) y = Math.max(y, heightAt(AT.slip.x + x, AT.slip.z + z)); L.y = y; L.slip.position.set(AT.slip.x, y - 0.02, AT.slip.z); R.scene.add(L.slip); L.stage = st; for (const b of L.box) b.off = false;
  if (!L.crab) L.crab = crab(1); const at = [[0.9, 1.5, 2.4], [-0.9, 1.72, -1.2], [0.6, 1.72, 3.2], [-0.4, 2.62, -1.42]][Math.min(3, st)]; L.crab.position.set(...at); L.slip.add(L.crab);   // (it picks a new spot each time)
}
function slipAct() {
  if (on('boat', 'b4')) { finish(s(), 'boat', 'b4', G.day); hold(L.slip.position.clone().add(new THREE.Vector3(0, 1.4, 0))); scene('secret', () => { letGo(); mark(s(), 'secret', G.day); jot('secret'); addXP(60); saveGame(); }); return; }
  const st = B().stage; if (st >= 3) { if (on('boat', 'b5')) launch(); else hint(did('secret') ? 'The paint is still wet. Come back in a few days.' : 'The boat is nearly ready. Come back in a few days.', 4); return; }
  const j = STAGES[st], left = j.goes - B().days; showChoice('🛠️ ' + j.n + ' (' + (B().days + 1) + ' of ' + j.goes + ')', [[left > 1 ? 'Do some of it' : 'Finish it', (j.pay ? 'Paint: $' + j.pay : need(j.cost)) + ' · ' + j.h + ' hours', () => fix(j)], ['Not now', '', () => { }]]);
}
function fix(j) {
  if (j.pay ? !spend(j.pay) : !use(j.cost)) { hint(j.pay ? 'The paint costs <b>$' + j.pay + '</b>.' : 'You need <b>' + need(j.cost) + '</b>.', 3.5); sfx('deny'); return; }
  const b = B(); fade(() => { later(j.h); sfx('build'); if (++b.days >= j.goes) { b.stage++; b.days = 0; putSlip(); } }, () => { addXP(20); if (b.days) hint('Good work! There is a bit more to do.', 2.5); else showDialog(SCENES['stage' + b.stage]); saveGame(); });
}
function launch() {
  scene('launch', () => { const pick = n => { const b = B(); b.name = n; finish(s(), 'boat', 'b5', G.day); mark(s(), 'launched', G.day); const had = G.own.reefer; G.own.reefer = 1; if (motorOn(G.own, 'reefer') < 60) putMotor(G.own, 'reefer', 60); if (fuelIn(G.own, 'reefer') < 60) putFuel(G.own, 'reefer', 60);
    fade(() => { later(2); L.slip.visible = false; for (const o of L.box) o.off = true; if (!(G.boat && G.boat.kind === 'reefer')) setBoat('reefer'); sign(); put({ x: MOORING.x - 2.3, z: MOORING.z + 3.5, yaw: -Math.PI / 2 }); }, () => { sfx('levelup'); banner(n.toUpperCase(), 'floats!'); scene('carved', () => { const done = () => { jot('named'); addXP(120); toast('⛴️ The <b>' + n + '</b> is yours. She goes all the way to the outer reef.', 'ok', 8000); saveGame(); }; if (had) { earn(HULLS.reefer.cost / 2); scene('plainback', done); } else done(); }); }); };
    showChoice('✏️ What is her name?', [...BOATS_CALLED.map(n => [n, '', () => pick(n)]), ['✏️ Something else', '', () => showAsk('✏️ What is her name?', BOATS_CALLED[0], pick)]], true); });
}
/** the name on her back, and the crab on her wheel */
function sign() {
  const b = B(); if (!did('launched') || !b.name || L.said === b.name && L.board || !G.boat || G.boat.kind !== 'reefer' || !R.boatModel) return; if (L.board) R.boatModel.remove(L.board); L.board = nameBoard(b.name); L.said = b.name; L.board.position.set(-0.66, 0.86, 4.6); L.board.scale.setScalar(0.62); R.boatModel.add(L.board);
  const c = crab(0.8); c.position.set(0.3, 1.5, -1.62); c.rotation.y = 2.6; if (!L.mate) R.boatModel.add(L.mate = c);
}

/* ---------- talking to Nev ---------- */
function talk(id, go, shop) {
  if (id !== 'shed') return false; const q = s();
  if (on('boat', 'b2') && did('hull')) { finish(q, 'boat', 'b2', G.day); return go('patch', () => scene('drawing', () => { mark(q, 'drawing', G.day); jot('drawing'); jot('jobs'); addXP(25); saveGame(); })); }
  if (on('boat', 'b4')) { slipAct(); return true; } if (did('heave') && !did('launched') && B().stage >= 3 && on('boat', 'b5')) { launch(); return true; }
  return false;
}

/* ---------- every frame, and once a second ---------- */
function build() {
  POIS.push(L.poi = { id: 'slip', x: AT.slip.x - 2.2, y: 0, z: AT.slip.z, reach: 5.4, tall: 1.6, on: onSlip, label: () => on('boat', 'b4') ? 'Look at the round holes' : B().stage >= 3 ? on('boat', 'b5') ? 'She is ready!' : 'Look at the boat' : STAGES[B().stage].n, act: slipAct });
  for (let i = -3; i <= 3; i++) { const b = addCollider({ x: AT.slip.x, z: AT.slip.z + i * 1.4, r: 1.3 }); b.off = true; L.box.push(b); }
}
function step(dt) {
  const here = onSlip(); if (here && (!L.slip || L.stage !== B().stage) && !R.cinematic) putSlip(); if (L.slip) { L.slip.visible = here && far(AT.slip.x, AT.slip.z) < 170; for (const b of L.box) b.off = !here; } if (here) L.poi.y = L.y + 0.9;
  if (L.rise > 0) { L.rise += dt; const k = L.rise < 2.2 ? Math.sin(L.rise / 2.2 * 1.57) : L.rise < 2.6 ? 1 - (L.rise - 2.2) / 0.4 : 0, h = L.h === undefined ? L.h = P.hull.position.y : L.h; P.hull.position.y = h + k * 0.32; P.hull.rotation.z = 0.17 - k * 0.1; if (Math.random() < dt * 14) puff(AT.hull.x + Math.random() * 3 - 1.5, seaLevel() + 0.05, AT.hull.z + Math.random() * 3 - 1.5, 0xcfd8c8, 2, { size: 0.2, speed: 0.8, up: 0.8 }); if (L.rise > 3) { L.rise = 0; P.hull.position.y = h; P.hull.rotation.z = 0.17; } }
  sign();
}
function slow() {
  const q = s(); if (ready() && on('boat', 'b3') && G.hour > 6 && G.hour < 16) { const t = bigTide(); if (t && t.day === G.day && t.hour > G.hour && q.is.tidesaid !== G.day && !(q.is.tidesaid >= G.day - 3)) { q.is.tidesaid = G.day; sfx('radio'); toast('📻 <b>NEV:</b> There\'s a very big tide today, at ' + hourStr(t.hour) + '. It\'s big enough to float the old boat!', 'tip', 10000); } }
}
/** past the swell line for the first time: story.js doesn't ask slow() while you are in a boat, so this looks by itself */
let wait = 0;
function trial(dt) {
  if ((wait -= dt) > 0) return; wait = 1; if (!R.aboard || G.boat.kind !== 'reefer' || !did('launched') || talking() || G.boat.x < 700 || !on('boat', 'b6')) return;
  finish(s(), 'boat', 'b6', G.day); sfx('radio'); scene('trial', () => { mark(s(), 'trial', G.day); addXP(100); toast('⛴️ There is a bunk on board. You can sleep out here, and wake up on the reef.', 'ok', 6000); saveGame(); });
}
const marks = () => [ready() && ['🌊', AT.hull.x, AT.hull.z], onSlip() && ['🛠️', AT.slip.x, AT.slip.z]];
MORE.push({ talk, where, build, step: (dt, live) => { step(live ? dt : 0); if (live) trial(dt); }, slow, marks, hull, hullLabel });

export { L as OLDBOAT_NOW, JOBS as BOAT_JOBS, STAGES as BOAT_STAGES, bigTide, tideNow as liftTide };
