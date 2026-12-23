// The Mayor: a pelican. He lives at the end of the jetty, judges the Creek Cup, and steals food. His days and weeks: src/game/mayor.js;
// how he moves: pelicans.js. Stories use mayorPost, flyTo, snatch and MAYOR.g, and R.mayorAt (a place for him) and R.mayorSays (his words).
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { PELICAN, MAYOR_SAYS, PLACES } from '../data/town.js';
import { AT, COMPS } from '../data/stories.js';
import { ACTS } from '../data/alive.js';
import { mayorPlace, mayorPose, bitAt } from '../game/mayor.js';
import { nextAct } from '../game/alive.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { sandwich } from '../models/story-things.js';
import { DECKS } from '../player/movement.js';
import { take, inv } from '../player/inventory.js';
import { collide } from './collision.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { lives, spellOf } from './alive.js';
import { sight } from './sights.js';
import { bird, rest, floorAt, barSpot, buildPelicans, pelicansArrive, updatePelicans, FLOAT } from './pelicans.js';
import { MOORING } from './jetty.js';
import { placeOpen } from './town.js';
import { POIS } from '../player/targeting.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { mark } from '../game/story.js';

const M = { g: null, bird: null, poi: null, lunch: null, n: 0, where: 'post', at: null, act: 'stay', t: 0, bits: 0, eye: 1, clock: null, shoo: 0, huff: 0 };
lives('mayor', ['mayor']);
/** his post */
const post = () => { const d = DECKS[0]; return { x: d.x1, y: d.y + 0.75, z: d.z0 + 0.3, yaw: 0 }; };
const ground = (x, z, yaw) => ({ x, y: floorAt(x, z), z, yaw });
/** each place he goes to: { x, y, z, yaw, wet } */
const PLACE = {
  post, jetty: () => { const d = DECKS[0]; return ground(d.x0 + 0.85, d.z0 + 2.2, 0); },
  pile: () => { const d = DECKS[0]; return { x: d.x1, y: d.y + 0.12, z: d.z0 + 4.5, yaw: Math.PI / 2 }; },   // (the second pile, by the boats)
  coop: () => ground(PLACES.coop.x + 5.6, PLACES.coop.z + 2.2, -Math.PI / 2), bait: () => ground(PLACES.bait.x - 5.0, PLACES.bait.z + 2.2, Math.PI / 2),
  roof: () => ground(PLACES.coop.x + 3.75, PLACES.coop.z - 2.9, 0),
  water: () => { const x = MOORING.x + 5.5, z = MOORING.z - 5.5, [y, wet] = rest(x, z); return { x, y, z, yaw: 2.2, wet }; },
  bar: () => { const s = barSpot(0), [y, wet] = rest(s.x, s.z); return { ...s, y, wet }; },
  sky: () => { const d = DECKS[0]; return { x: d.x1 + 18, y: 34, z: d.z0 - 24, r: 24 }; }
};
/** where a story or a comp wants him: the hall, or the judge's table on the day of a cup. null: he does as he likes */
const seat = () => R.mayorAt && R.mayorAt() || (Object.values(COMPS).some(c => c.day === G.day) && G.hour > 5.5 && G.hour < 18 ? { x: AT.cup.x - 0.62, y: R.cupTop || heightAt(AT.cup.x, AT.cup.z) + 0.88, z: AT.cup.z - 0.1, yaw: Math.PI / 2 } : null);
const hotDay = () => seasonAt(G.day).day >= 30;
/** the name of the place he wants to be at now */
function wants() {
  if (R.noAlive || !R.noStory && G.story.week && G.day === 1 && G.story.is.mayor === undefined) return 'post';   // (the first morning: he has to be there for the sandwich)
  const p = post(); if ((inv('pie') || M.huff > 0) && Math.hypot(G.p.x - p.x, G.p.z - p.z) < 26 && G.weather !== 'storm') return 'post';   // (he knows about the pie; or you chased him off the jetty)
  return mayorPlace(G.day, G.hour, spellOf('mayor'), G.weather, hotDay());
}

function buildMayor(scene) {
  buildPelicans(scene); M.bird = bird(0); M.g = M.bird.g; scene.add(M.g); M.lunch = sandwich(); M.lunch.visible = false; sit(post());
  M.poi = { id: 'pelican', x: 0, y: 0, z: 0, reach: 3, tall: 0.45, on: () => !M.bird.fly && !M.bird.ring, label: 'Greet the Mayor', act: greet }; POIS.push(M.poi);
}
/** once the model has loaded (src/boot.js) */
const mayorArrives = () => pelicansArrive(M.bird).then(() => { const h = M.bird.m && M.bird.m.bone('Head'); if (h) { M.lunch.position.set(0, -0.02, 0.44); M.lunch.scale.setScalar(0.8); h.add(M.lunch); } });
/** there he is, at once */
function sit(s, name = 'post') { M.at = s; M.where = name; M.act = 'stay'; M.t = 0; M.bird.wet = !!s.wet; if (s.r) { M.bird.put(s.x + s.r, s.y, s.z, 0); M.bird.air = true; M.bird.ring = { ...s, a: 0 }; } else M.bird.put(s.x, s.y, s.z, s.yaw); }
/** a story sends him somewhere, in a curve: to = { x, y, z, yaw }, or a function that says where it is now. then() when he gets there */
function flyTo(to, secs, then) { M.where = 'story'; M.act = 'fly'; M.t = 0; sfx('flap'); M.bird.go(to, secs, at => { M.at = { yaw: M.bird.yaw, ...at }; M.act = 'stay'; if (then) then(); }); }
/** he goes to one of his own places */
function move(name, s) {
  if (name === 'jetty' && Math.hypot(s.x - G.p.x, s.z - G.p.z) < 2.5) s = { ...s, z: G.p.z + 4 };   // (you are standing where he wants to land)
  M.act = 'fly'; M.t = 0; M.where = name; M.at = s; if (s.r) { const a = Math.atan2(M.g.position.z - s.z, M.g.position.x - s.x) + 1.2, to = { x: s.x + Math.cos(a) * s.r, y: s.y, z: s.z + Math.sin(a) * s.r }; M.bird.go(to, 13, () => { M.act = 'stay'; M.t = 0; }, { ring: s, arch: 0 }); return; }
  M.bird.go(() => ({ ...s, y: s.wet ? seaLevel() - FLOAT : s.y }), M.bird.secs(s), () => { M.act = 'stay'; M.t = 0; }, { wet: s.wet, arch: M.bird.ring ? 0 : undefined });
}
/** he has it. show: what he carries is a sandwich */
function snatch(show) { M.lunch.visible = !!show; if (!show) { M.bird.bit('Gulp'); sfx('eat'); } }
const asleep = () => M.bird.still === 'Sleep' && !M.bird.air && !M.bird.wet;
function greet() {
  if (R.mayorSays && R.mayorSays()) return; M.t = 0; if (M.act === 'walk') { M.bird.walk = null; M.act = 'stay'; }
  if (inv('pie') && !R.noStory && G.day >= (G.story.is.pie === undefined ? 0 : G.story.is.pie + 4)) {   // (once in a while)
    take('pie', 1); G.story.is.pie = G.day; G.story.buns++; M.bird.bit('Gulp'); sfx('eat'); mark(G.story, 'mayor', G.day); hint('🥧 The Mayor stole your pie, and ate it in one gulp! Now he wants another one.', 5); return;
  }
  const busy = seat() ? null : asleep() ? 'sleep' : M.bird.still === 'Hunched' ? 'rain' : !R.noAlive && spellOf('mayor') === 'sulk' ? 'sulk' : M.where === 'pile' ? 'boat' : M.where, own = busy && (M.n % 2 === 0 || busy === 'sleep' || busy === 'rain') && MAYOR_SAYS[busy];
  const line = own || PELICAN[(M.n >> 1) % PELICAN.length]; M.n++; if (!own && /yawns/.test(line)) M.bird.bit('Gulp'); hint(line, 3.5); sfx('click');
}

/* ---------- what he does from moment to moment ---------- */
const onDeck = p => { const d = DECKS[0]; return p.x > d.x0 - 0.3 && p.x < d.x1 + 0.3 && p.z > d.z0 - 0.3 && p.z < d.z1; };
/** the next stop of his walk along the jetty: behind whoever is fishing, or the next place to look at the water from */
function stroll() {
  const d = DECKS[0], p = G.p, n = M.bits, side = x => clamp(x, d.x0 + 0.45, d.x1 - 0.45); if (onDeck(p) && p.held === 'rod' && p.y > d.y - 0.5) return { x: side(p.x + Math.sin(p.yaw) * 1.7), z: clamp(p.z + Math.cos(p.yaw) * 1.7, d.z0 + 0.7, d.z1 - 1.5), look: 1 };
  const k = chance(G.day * 60 + n, 'stroll'); const to = { x: side((d.x0 + d.x1) / 2 + (k - 0.5) * 1.5), z: d.z0 + 1.6 + (n % 2 ? 0.55 + k * 0.4 : k * 0.45) * (d.z1 - d.z0 - 4) }, m = M.g.position; if (onDeck(p) && (to.z - p.z) * (m.z - p.z) < 2) to.z = p.z + Math.sign(m.z - p.z) * Math.max(1.8, Math.min(5, Math.abs(m.z - p.z))); return to;   // (not through you)
}
function near(dt) {
  const b = M.bird, p = M.g.position, y = G.p, dx = p.x - y.x, dz = p.z - y.z, d = Math.hypot(dx, dz), foot = ['jetty', 'coop', 'bait', 'roof'].includes(M.where); 
  if (foot && d < 1.05 && Math.abs(y.y - p.y) < 1.5 && (M.act !== 'aside' || M.t > 0.7) && !R.aboard) {   // you came too close: he steps aside, offended
    M.act = 'aside'; M.t = 0; const a = Math.atan2(dx, dz); let best = null, most = -1; for (let i = 0; i < 9; i++) { const t = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = p.x + Math.sin(t) * 1.3, z = p.z + Math.cos(t) * 1.3, ok = M.where === 'jetty' ? onDeck({ x: x + Math.sign(x - DECKS[0].x0 - 1.3) * 0.7, z }) : Math.hypot(x - M.at.x, z - M.at.z) < 3 && Math.abs(floorAt(x, z) - p.y) < 0.4 && Math.hypot(collide(x, z, 0.25)[0] - x, collide(x, z, 0.25)[1] - z) < 0.02, v = ok ? Math.hypot(x - y.x, z - y.z) : -1; if (v > most) { most = v; best = [x, z]; } }
    if (best && most > 1.1) b.to(best[0], best[1], 1.7, () => { M.act = 'stay'; M.t = 0; }); else if (M.where === 'jetty') { M.huff = 25; move('post', post()); } else M.act = 'stay';
  }
}
function updateMayor(dt) {
  if (!M.g || !R.started) return; const b = M.bird, p = M.g.position, y = G.p; updatePelicans(dt);
  const now = G.day * 24 + G.hour, jump = M.clock === null || Math.abs(now - M.clock) > 0.8; M.clock = now; M.t += dt; M.shoo -= dt; M.huff -= dt;
  const s = seat(), hall = R.mayorAt && R.mayorAt(), want = s ? 'seat' : wants(), free = !R.cinematic && !(b.fly && M.where === 'story');
  if (free) {
    const there = M.where === want && !(s && M.at && Math.hypot(s.x - M.at.x, s.z - M.at.z) + Math.abs(s.y - M.at.y) > 0.5);
    if (!there && (jump || !b.fly)) { const to = s || PLACE[want](), a = Math.hypot(y.x - p.x, y.z - p.z), c = Math.hypot(y.x - to.x, y.z - to.z); if (jump || hall || M.hall || Math.min(a, c) > 170) sit(to, want); else if (!(b.shown === 'Land')) move(want, to); }
    M.hall = !!hall; if (M.act === 'fly' && M.t > ACTS.mayor.fly.most) sit(s || PLACE[want](), want);
  }
  const rainy = G.weather === 'rain' || G.weather === 'storm', sulk = want === 'post' && !R.noAlive && spellOf('mayor') === 'sulk' && G.hour > 5.2 && G.hour < 18.2;
  if (!b.air) {
    if (M.at && M.at.wet !== undefined) { const [h, wet] = rest(p.x, p.z); p.y = h; b.wet = wet; }   // (the tide)
    b.still = M.where === 'seat' || M.where === 'story' ? 'Idle' : R.noAlive ? 'Idle' : mayorPose(G.hour, b.wet ? 'water' : M.where, G.weather, hotDay());
    if (free) {
      near(dt); const act = nextAct('mayor', M.act, M.t);
      if (act === 'bit' && M.act === 'stay') {   // time for something
        M.act = 'bit'; M.t = 0; M.bits++; M.eye = -M.eye; const q = !rainy && !b.walk && M.where === 'jetty' && M.bits % 4 ? stroll() : null; if (q && Math.hypot(q.x - p.x, q.z - p.z) > 0.8) { M.act = 'walk'; b.to(q.x, q.z, 1, () => { M.act = 'stay'; M.t = 7; }); } else if (b.wet) b.bit('Dip'); else if (b.still === 'Idle') b.bit(bitAt(G.day, 'mayor', M.bits));
        if (b.shown !== 'Land' && b.still === 'Idle' && M.where === 'coop' && placeOpen('coop') && M.shoo <= 0 && Math.hypot(y.x - p.x, y.z - p.z) < 12) { M.shoo = 400; hint('Jo: “Shoo! Go away! Shoo!” The Mayor does not go away.', 3.5); }
      } else if (act !== M.act) { M.act = act; M.t = 0; }
      const rest0 = sulk ? Math.PI : M.at && M.at.yaw; if (!b.walk && M.act !== 'aside' && ['post', 'seat', 'pile', 'coop', 'bait', 'roof'].includes(M.where) && rest0 !== undefined) { const a = angDiff(b.yaw, rest0); if (Math.abs(a) > 0.06) b.yaw += clamp(a, -1.1 * dt, 1.1 * dt); }
    }
  }
  /* he looks at you with one eye, then the other */
  const d = Math.hypot(y.x - p.x, y.z - p.z), a = Math.atan2(y.x - p.x, y.z - p.z) + M.eye * 0.95, watch = d < 7 && !sulk && !R.cinematic;
  b.step(dt, watch ? { x: p.x + Math.sin(a) * 4, y: y.y + 1.2, z: p.z + Math.cos(a) * 4 } : M.where === 'pile' ? { x: MOORING.x + 6, y: 1.4, z: MOORING.z - 3 } : null);
  Object.assign(M.poi, { x: p.x, y: p.y + (b.wet ? 0.7 : 0.6), z: p.z });
}
sight('pelican', () => !M.bird || !M.g.visible ? null : { x: M.g.position.x, y: M.g.position.y + 0.45, z: M.g.position.z, doing: M.bird.air ? 'fly' : '', spell: spellOf('mayor') });
export { M as MAYOR, buildMayor, mayorArrives, updateMayor, flyTo, snatch, sit as mayorSits, post as mayorPost, wants as mayorWants, PLACE as MAYOR_PLACE };
