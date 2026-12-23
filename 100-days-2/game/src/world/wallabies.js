// The agile wallabies in the running game. They graze in threes, look up when you come, tap, thump and are gone; stand still, and they come back.
// Their days and what frightens them: src/game/wallabies.js; how they move: walker.js. R.noAlive (tests): they stay where they are, and graze.
import { G, R } from '../state.js';
import { MOBS, WALLABY_FAR as FAR, WALLABY_GO as GO } from '../data/wallabies.js';
import { wallabyDay, wallabyLong, wallabyFear } from '../game/wallabies.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { angDiff } from '../core/math.js';
import { lives, spellOf } from './alive.js';
import { ring, softly, scared } from './used.js';
import { walker } from './walker.js';
import { SH } from './collision.js';
import { sight } from './sights.js';
import { SCOUT } from './scout.js';
import { sfx } from '../audio/audio.js';

lives('wallaby', Object.keys(MOBS));
const M = {}, YOU = { x: 0, z: 0, still: 0 };
/** the trunks round here, nearest first */
function trunks(x, z, far) { const out = new Set(); for (const c of SH.values()) for (const o of c.cols) if (o.r > 0.14 && o.r < 0.9 && Math.hypot(o.x - x, o.z - z) < far) out.add(o); return [...out].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); }
function buildWallabies() {
  for (const id in MOBS) {
    const m = M[id] = { id, fear: 0, mode: 'day', t: 0, quiet: 0, all: [], at: null, shade: [] };
    for (let i = 0; i < 3; i++) { const w = walker('Wallaby', { wide: 0.3, seen: 75, round: 4.2, speed: 6, slope: true, size: [1, 0.86, 0.94][i] }); m.all.push({ w, i, n: i * 3, what: null, left: 0, at: null, wait: 0 }); }
  }
}
const grass = m => MOBS[m.id][spellOf(m.id) === 'newgrass' && !R.noAlive ? 'away' : 'home'];
/** a new place to eat: they are there already, unless you are looking */
function settle(m) {
  const [x, z] = m.at = grass(m); m.shade = trunks(x, z, 45).slice(0, 3); m.mode = 'day'; m.fear = 0;
  for (const q of m.all) { const a = q.i * 2.1 + 0.7, w = q.w; let r = 2.5; while (r < 9 && !w.free(x + Math.sin(a) * r, z + Math.cos(a) * r)) r += 0.7; w.put(x + Math.sin(a) * r, z + Math.cos(a) * r, a + 2); w.m && w.m.gait(null); q.what = null; q.at = null; }
}
const STAND = { graze: 'Eating', move: 'Idle', look: 'Idle', lick: 'Lick', lie: 'Lie', sit: 'Idle' };
/** its place in the shade: beside a trunk, or in the grass if there is no tree */
const cool = (m, q) => { const t = m.shade[q.i], a = q.i * 2.4 + 0.5; return t ? { x: t.x + Math.sin(a) * (t.r + 0.9), z: t.z + Math.cos(a) * (t.r + 0.9) } : { x: m.at[0] + q.i * 2, z: m.at[1] }; };
function think(m, q, dt) {
  const w = q.w; q.wait -= dt;
  if (m.mode === 'bolt') { if (q.wait > 0) { w.still('Alert'); w.v = 0; return; } const [x, z] = MOBS[m.id].cover, a = q.i * 2.1; w.m && w.m.gait(w.v > 1.4 ? 'Bound' : null); if (w.walk(x + Math.sin(a) * 2.6, z + Math.cos(a) * 2.6, GO.bolt, dt, 0.8)) { q.there = true; w.m && w.m.gait(null); w.still('Alert'); w.face(w.you(), dt, 0.5); } return; }
  if (m.mode === 'hide') { w.m && w.m.gait(null); w.still('Alert'); w.v = 0; w.face(w.you(), dt, 0.5); return; }
  if (m.fear && q.what !== 'back' && !R.noAlive) {   // heads up, one after the other; then tap, tap, tap
    if (q.wait > 0) return; w.v = 0; const lying = w.m && w.m.now().name === 'Lie'; if (lying && m.fear < 2) return; if (!w.busy && !w.face(w.you(), dt, 0.45)) return; w.still('Alert'); if (m.fear === 2 && q.i === m.lead && !w.busy && (m.tap -= dt) <= 0) { m.tap = 2.2 + Math.random() * 2; w.once('Tap'); if (w.near < 30) for (const t of [0.1, 0.46, 0.82]) sfx('tap', t); } q.at = null; return;
  }
  if (q.what === 'back') { if (w.walk(q.at.x, q.at.z, GO.hop, dt, 0.6)) { q.what = null; q.at = null; } return; }
  const what = R.noAlive ? 'graze' : wallabyDay(G.day, G.hour, G.weather, q.i, q.n, seasonAt(G.day).day >= 30), rest = what === 'lie' || what === 'sit' || what === 'lick' && q.what === 'lie';
  if (!q.what || (q.left -= dt) <= 0 || rest !== !!q.rest) { q.n++; q.what = what; q.rest = rest; q.left = wallabyLong(G.day, what, q.i, q.n); q.at = rest ? { ...cool(m, q), go: true } : what === 'move' ? spot(m, q) : null; }
  if (R.noAlive) { w.still('Eating'); return; }
  if (q.at && !q.at.there) { if (w.walk(q.at.x, q.at.z, w.far(q.at.x, q.at.z) > 4 ? GO.hop : GO.graze, dt, 0.3)) q.at.there = true; return; }
  w.still(STAND[q.what]);
}
function spot(m, q) { const k = G.day * 50 + q.n, a = chance(k, 'wa' + q.i + m.id) * 6.28, r = Math.sqrt(chance(k, 'wr' + q.i + m.id)) * FAR.roam, x = m.at[0] + Math.sin(a) * r, z = m.at[1] + Math.cos(a) * r, w = q.w, d = Math.hypot(x - w.x, z - w.z), l = Math.min(d, d > 6 ? d : 2.4) / (d || 1); return { x: w.x + (x - w.x) * l, z: w.z + (z - w.z) * l }; }
function updateWallabies(dt) {
  const p = G.p, moved = Math.hypot(p.x - YOU.x, p.z - YOU.z); YOU.still = moved > dt * 0.6 ? 0 : YOU.still + dt; YOU.x = p.x; YOU.z = p.z; const live = R.started && !R.panel && !R.sleeping && !R.cinematic;
  for (const id in M) {
    const m = M[id], [gx, gz] = grass(m), d = Math.min(Math.hypot(p.x - gx, p.z - gz), m.at ? Math.hypot(p.x - m.at[0], p.z - m.at[1]) : 1e9); if (d > 150) { if (m.on) { m.on = false; for (const q of m.all) { q.w.near = 1e9; if (q.w.g) q.w.g.visible = false; } } m.at = null; continue; }
    m.on = true; if (!m.at || (m.at[0] !== gx || m.at[1] !== gz) && d > 80) settle(m); const jumpy = spellOf(id) === 'jumpy', dog = SCOUT.g && SCOUT.g.visible ? SCOUT : null; let near = 1e9, lead = 0;
    for (const q of m.all) { q.w.begin(); let n = q.w.near; if (dog) n = Math.min(n, q.w.far(dog.x, dog.z) + 6); if (n < near) { near = n; lead = q.i; } }
    if (live) {
      m.t += dt; const fear = R.noAlive ? 0 : wallabyFear(near / ring(id), near < m.all[lead].w.near - 0.01 ? 0 : YOU.still, jumpy); if (fear && !m.fear) { m.lead = lead; m.tap = 0.8; for (const q of m.all) q.wait = Math.abs(q.i - lead) * 0.35; } if (!fear && m.fear) for (const q of m.all) q.wait = 1 + q.i; m.fear = fear;
      if (m.mode === 'day' && fear < 3 && near < FAR.see * 1.3 && moved < dt * 3) softly(id, dt); if (fear === 3 && moved > dt * 4 && m.mode === 'day') scared(id);
      if (m.mode === 'day' && fear === 3) { m.mode = 'thump'; m.t = 0; m.lead = lead; m.all[lead].w.busy = false; m.all[lead].w.once('Thump'); if (near < 45) sfx('thump', 0.33); }
      if (m.mode === 'thump' && m.t > 0.5) { m.mode = 'bolt'; m.t = 0; for (const q of m.all) { q.there = false; q.what = null; q.w.busy = false; q.wait = q.i === m.lead ? 0 : 0.10 + 0.13 * q.i; } }
      if (m.mode === 'bolt' && (m.all.every(q => q.there) || m.t > 14)) { m.mode = 'hide'; m.quiet = 0; }
      if (m.mode === 'hide') { m.quiet = fear < 2 ? m.quiet + dt : 0; if (m.quiet > FAR.back * (jumpy ? 2 : 1)) { m.mode = 'day'; for (const q of m.all) { q.what = 'back'; q.at = spot(m, { w: q.w, i: q.i, n: q.n++ }); q.at.x = m.at[0] + Math.sin(q.i * 2.1) * 3; q.at.z = m.at[1] + Math.cos(q.i * 2.1) * 3; } } }
      for (const q of m.all) if (m.mode !== 'thump') think(m, q, dt); else { q.w.v = 0; if (q.i !== m.lead) q.w.still('Alert'); }
    } else for (const q of m.all) q.w.v = 0;
    const eyes = m.fear || m.mode !== 'day'; for (const q of m.all) { const w = q.w, n = w.m && w.m.now().name; w.show(dt, { look: eyes && (n === 'Alert' || n === 'Lie' || n === 'Tap' || n === 'Idle') && Math.abs(angDiff(w.yaw, w.you())) < 1.6 ? { x: p.x, y: p.y + 1.2, z: p.z } : null }); }
  }
}
sight('wallaby', () => Object.values(M).filter(m => m.on).flatMap(m => m.all.filter(q => q.w.g && q.w.g.visible).map(q => ({ x: q.w.x, y: q.w.y + 0.4, z: q.w.z, yaw: q.w.yaw, doing: q.w.v > 1.4 ? 'hop' : '', spell: spellOf(m.id) }))));
export { M as WALLABIES, buildWallabies, updateWallabies, settle as settleWallabies };
