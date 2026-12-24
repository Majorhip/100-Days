// Two small stories near the end of the middle: the first flood, when Scout runs off and you find out where everything went
// (day 73 on), and Jo's marlin (day 80 on, in your own boat). STORIES.md, section 9.
import { G, R } from '../state.js';
import { SCENES } from '../data/story-words.js';
import { AT } from '../data/stories.js';
import { PLACES } from '../data/town.js';
import { FLOOD } from '../data/ending.js';
import { mark } from '../game/story.js';
import { loft, pawPrints } from '../models/story-more.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { DECKS } from '../player/movement.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { strike } from '../player/fishing.js';
import { bringIn } from '../player/troll.js';
import { showChoice } from '../ui/panels.js';
import { hint, toast } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { SCOUT, moveScout } from './scout.js';
import { TOWNSFOLK as T } from './town.js';
import { MOORING } from './jetty.js';
import { heightAt } from './terrain.js';
import { spotAt } from './spots.js';
import { MORE, scene, jot, did, far } from './story.js';
import { fade, hold, letGo, put, inMyBoat, talking } from './tale.js';

const s = () => G.story, F = { loft: null, prints: [], pals: [], deck: null, poi: null, out: 0, jo: null, keep: null };

/* ---------- the first flood ---------- */
const SHED = PLACES.shed, FLOOR = 2.35, TOP = { x: SHED.x + SHED.d / 2 - 1.45, z: SHED.z };   // TOP: the middle of the loft, at the back of the shed
const PRINTS = [{ x: -224, z: 236.5 }, { x: -219.5, z: 239.5 }, { x: -216, z: 241.5 }], LADDER = { x: TOP.x - 1.9, z: TOP.z - 2.7 };
const lost = () => did('bolt') && !did('stash') && !did('stashhome');
/** the first big storm of the wet: a rule of the story, so everybody gets it. It is an ordinary storm in every other way */
function flood() { if (G.day !== FLOOD || G.hour < 13 || did('flood') || !mark(s(), 'flood', G.day)) return; if (G.weather !== 'storm') { G.weather = 'storm'; toast('⛈️ The first big storm of the wet! Find shelter.', 'warn'); sfx('thunder'); } G.weatherHrs = Math.max(G.weatherHrs, 9); }
function bolt() {
  if (G.day < FLOOD || G.day > 88 || G.weather !== 'storm' || did('bolt') || !did('flood') || !SCOUT.m || far(SCOUT.x, SCOUT.z) > 40 || talking() || R.aboard || G.hour < 6 || G.hour > 21) return;
  mark(s(), 'bolt', G.day); sfx('thunder'); sfx('bark'); SCOUT.loft = spotIn(1.3, 0.1); scene('bolt', saveGame);
}
/** x, z in the loft model's own directions (it faces the door, which is to the west) */
const spotIn = (x, z) => ({ x: TOP.x - z, y: SHED.y + FLOOR, z: TOP.z + x, yaw: -Math.PI / 2 });
function buildLoft() {
  const g = F.loft = loft(7, 2.6); g.position.set(TOP.x, SHED.y + FLOOR, TOP.z); g.rotation.y = -Math.PI / 2; R.scene.add(g); PRINTS.forEach((p, i) => { const n = PRINTS[i + 1] || LADDER, m = pawPrints(9); m.position.set(p.x, heightAt(p.x, p.z) + 0.02, p.z); m.rotation.y = Math.atan2(p.x - n.x, p.z - n.z); R.scene.add(m); F.prints.push(m); });
  loadWildlife(['Wallaby', 'Hen']).then(() => { for (const [k, x, z] of [['Wallaby', 2.3, -0.2], ['Hen', -0.1, -0.6]]) { const m = wildlife(k); if (!m) continue; const p = spotIn(x, z); m.g.position.set(p.x, p.y, p.z); m.g.rotation.y = p.yaw; R.scene.add(m.g); F.pals.push(m); } });
}
function climb() {
  hold({ x: TOP.x, y: SHED.y + FLOOR, z: TOP.z + 0.4 }); F.deck = { x0: LADDER.x - 1, x1: LADDER.x + 0.7, z0: TOP.z - 1.2, z1: TOP.z + 1.2, y: SHED.y + 1.5 };
  fade(() => { T.box.shed.off = true; /* (you can't walk in there, but you can climb) */ DECKS.push(F.deck); put({ x: LADDER.x - 0.2, z: TOP.z + 0.3, yaw: -Math.PI / 2 }); }, () => { sfx('bark'); scene('stash', () => fade(() => { DECKS.splice(DECKS.indexOf(F.deck), 1); hold(); T.box.shed.off = false; put({ x: SHED.x - SHED.d / 2 - 1.2, z: SHED.z, yaw: Math.PI / 2 }); mark(s(), 'stash', G.day); down(); }, () => { letGo(); jot('stash'); addXP(60); saveGame(); })); });
}
/** he comes down, and follows you home */
function down() { SCOUT.loft = null; moveScout({ x: SHED.x - SHED.d / 2 - 2.4, z: SHED.z + 1 }); }
function stashSlow() {
  flood(); bolt(); if (!lost()) return; if (!SCOUT.loft) SCOUT.loft = spotIn(1.3, 0.1);   // (a saved game)
  PRINTS.forEach((p, i) => { if (far(p.x, p.z) < 3.6 && !talking() && mark(s(), 'print' + i, G.day)) { hint('🐾 ' + SCENES.prints[i], 5); if (i === 2) sfx('bark'); } });
  if (G.day >= s().is.bolt + 2 && G.hour > 6 && !talking() && !R.aboard) { mark(s(), 'stashhome', G.day); SCOUT.loft = null; moveScout({ x: G.p.x + 2, z: G.p.z }); scene('stashhome', () => { jot('stash'); saveGame(); }); }
}
const goal = () => lost() ? ['scoutgone', PRINTS[Math.min(2, [0, 1, 2].filter(i => did('print' + i)).length)]] : null;

/* ---------- Jo's marlin ---------- */
const BOATS = { console: 1, reefer: 1 }, GIANT = 392, EAST = AT.jofish.east;
const along = () => s().is.jotrip === G.day && !!G.boat && !!BOATS[G.boat.kind];
function talk(id, go, shop) {
  if (id !== 'coop' || G.day < 80 || did('jofish') || along() || !G.boat || !BOATS[G.boat.kind] || G.hour < 6 || G.hour > 13 || G.weather === 'storm') return false; const q = s(); if (q.is.joasked === G.day) return false; q.is.joasked = G.day;
  const ask = () => showChoice('Take Jo to the outer reef?', [['🚤 Hop in, Jo', 'She sits in your boat. You drive', () => { q.is.jotrip = G.day; F.out = 0; hint('Jo is in your boat.', 3); }], ['Not today', '', () => shop()]]);
  if (mark(q, 'joask', G.day)) return go('joask', ask); ask(); return true;
}
function where(id) { return id === 'coop' && along() && R.boat ? inMyBoat(1) : null; }
/** what she takes hold of is hers: her rod, her line. Yours go back in the box afterwards */
function bite() {
  scene('jobite', () => { const b = R.boat.b, t = G.tackle; if (R.troll) bringIn(); F.keep = { lure: t.lure, line: t.line, n: G.box.lures.skirt }; t.line = 'game'; G.box.lures.skirt = (G.box.lures.skirt || 0) + 1; strike(b.x + Math.sin(b.yaw) * 26, b.z + Math.cos(b.yaw) * 26, 'skirt', 'marlin', GIANT, 8); if (R.fish) { R.fish.jo = 1; F.jo = R.fish; } });
}
function back() { const k = F.keep, t = G.tackle; if (!k) return; t.line = k.line; t.lure = k.lure; if (k.n === undefined) delete G.box.lures.skirt; else G.box.lures.skirt = k.n; F.keep = null; }
function fish(what, f) {
  if (!f.jo || what !== 'kept' && what !== 'free') return false; F.jo = null; back(); mark(s(), 'jofish', G.day); setTimeout(() => scene('jogo', () => { jot('jofish'); addXP(250); saveGame(); }), 700); return false;
}
function joStep(dt, live) {
  if (F.jo && R.fish !== F.jo) { F.jo = null; back(); s().is.jotried = G.day; setTimeout(() => scene('jooff'), 900); }
  if (!along()) return; const q = T.folk.coop, a = R.boat && inMyBoat(1); if (q && q.away && a) q.g.position.set(a.x, a.y, a.z);
  if (!live || !R.aboard) return; if (far(MOORING.x, MOORING.z) < 22 && (did('jofish') || s().is.jotried === G.day || s().is.joback === G.day) && Math.abs(R.boat.b.u) < 1) { delete s().is.jotrip; hint('Jo climbs out. "Thank you! That was fun. Now I have to go and open the shop."', 4); return; }
  if (R.fish || talking() || did('jofish') || s().is.jotried === G.day || G.boat.x < EAST || spotAt(G.boat.x, G.boat.z) !== 'outer') return; s().is.joback = G.day;
  if (mark(s(), 'joout', G.day)) { F.out = 0; const a = inMyBoat(1); hold({ x: a.x, y: a.y + 1.45, z: a.z }); scene('joout', () => { letGo(); jot('jo'); }); return; } if ((F.out += dt * (R.boat.b.u > 1.5 ? 1 : 0.35)) > 22) { F.out = 0; bite(); }
}

/* ---------- putting it together ---------- */
function build() { POIS.push(F.poi = { id: 'loft', x: SHED.x - SHED.d / 2, y: SHED.y + 0.6, z: SHED.z - 1.8, reach: 4.2, tall: 1.6, on: lost, label: 'Climb up to the loft', act: climb }); }
function step(dt, live) {
  const show = !R.noStory && did('bolt') && (lost() || G.day <= s().is.bolt + 2) && far(SHED.x, SHED.z) < 90; if (show && !F.loft) buildLoft(); if (F.loft) { F.loft.visible = show; for (const m of F.prints) m.visible = show; for (const m of F.pals) { m.g.visible = show && lost(); if (m.g.visible) m.step(dt, 0); } }
  joStep(dt, live);
}
MORE.push({ build, step, slow: stashSlow, talk, where, fish, goal });

export { F as FRIENDS_NOW, bite as joBite, climb as climbLoft, flood };
