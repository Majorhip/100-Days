// The humpback whales in the running game: past the headland, on some of the first thirty days. A blow, a long back, another blow, the tail, and gone for a
// minute; now and then it jumps right out, or waves. From the flat rocks you can wave back. In a boat, keep away: too close, and it dives, and that was it for
// today. Everything it does comes from the day and the hour (src/game/whale.js).
import { angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { WHALE as W, WHALE_FAR as FAR, LOOKOUT } from '../data/whale.js';
import { whaleToday, calfToday, whaleAt, whaleRound } from '../game/whale.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { POIS } from '../player/targeting.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { alive, lives, spellOf } from './alive.js';
import { seaDepth, seaLevel } from './sea.js';
import { sight } from './sights.js';
import { puff } from './sky.js';

lives('whale', ['whale']);
const LONG = { Blow: 6, Wave: 7, Breach: 5.6, Dive: 8 };
/* all: her, and her calf. extra: she waves once more, at this second, because you waved back */
const V = { asked: false, all: [], at: null, act: null, seen: false, extra: null, waved: -99, poi: null, far: 1e9 };
const dist = (x, z) => Math.hypot(G.p.x - x, G.p.z - z);
const today = () => !(R.flood > 0) && G.weather !== 'storm' && whaleToday(G.day, spellOf('whale'), alive().whale && alive().whale.gone);
/** what she is doing at this second: { name, u: seconds into it } or null; hidden: far under */
function doing(at, late = 0) {
  const t = at.t - late, n = Math.floor(t / W.round), u = t - n * W.round; if (t < 0) return { hidden: true }; if (!late && V.extra !== null && at.t >= V.extra && at.t < V.extra + LONG.Wave) return { name: 'Wave', u: at.t - V.extra };
  const mid = whaleRoundPlace(n), l = whaleRound(G.day, n, mid); let q = null; for (const [s, name] of l) if (u >= s && u < s + LONG[name]) q = { name, u: u - s }; if (q) return q; return { name: null, hidden: u > l[l.length - 1][0] + LONG.Dive || u < 0.5 };
}
const PLACES = {};
/** what sort of water round n is in: the same all day */
function whaleRoundPlace(n) { const k = G.day + ':' + n + (G.weather === 'clear'); if (PLACES[k]) return PLACES[k]; const q = whaleAt(G.day, W.start + (n * W.round + 14) / 50); if (!q) return {}; for (const o in PLACES) if (!o.startsWith(G.day + ':')) delete PLACES[o]; return PLACES[k] = { near: Math.hypot(q.x - LOOKOUT[0], q.z - LOOKOUT[1]) < 285, deep: seaDepth(q.x, q.z) > 9.5, windy: G.weather !== 'clear' }; }
function wash(x, y, z, big) { const k = big ? 1 : 0.5; for (let i = 0; i < 3; i++) puff(x + (Math.random() - 0.5) * 6 * k, y + 0.3, z + (Math.random() - 0.5) * 6 * k, 0xffffff, big ? 9 : 4, { size: 1.0 * k, speed: 4 * k, up: 4.5 * k, life: 1.6 }); }
function show(q, i, at, dt) {
  const w = doing(at, i * 3), top = seaLevel(), g = q.m.g, k = i ? W.small : 1, c = Math.cos(at.yaw), s = Math.sin(at.yaw), x = at.x + (i ? c * 6.5 - s * 3 : 0), z = at.z + (i ? -s * 6.5 - c * 3 : 0), d = dist(x, z), name = i && (w.name === 'Breach' || w.name === 'Wave') ? 'Blow' : w.name; g.visible = !w.hidden && d < FAR.see; if (!g.visible) { q.now = null; return; }
  if (q.now !== name) { q.now = name; q.done = false; if (name) q.m.play(name, { once: true, fade: name === 'Breach' ? 0.1 : 0.8 }); else q.m.play(null); }
  const u = name ? Math.min(1, w.u / LONG[name]) : 0, up = Math.sin(u * Math.PI), y = top - W.under * k + (name === 'Blow' ? 1.10 * up ** 0.7 : name === 'Wave' ? 1.45 * up ** 0.5 : name === 'Dive' ? 1.15 * Math.min(1, u * 4) : 0) * k; if (name) q.y = y; else q.y = (q.y || y) + (y - (q.y || y)) * Math.min(1, dt);
  g.position.set(x, name === 'Breach' ? top : q.y, z); g.rotation.set(0, at.yaw, 0); const loud = Math.max(0, 1 - d / 420);
  if (!q.done && name === 'Blow' && w.u > 0.9) { q.done = true; const hx = x + s * 3.6 * k, hz = z + c * 3.6 * k; for (let n = 0; n < 3; n++) puff(hx, top + (0.8 + n * 1.1) * k, hz, 0xf4f8fa, 4, { size: (0.5 + n * 0.22) * k, speed: 0.5, up: 1.6, g: 0.6, life: 2.4 }); sfx('blow', loud * (i ? 0.35 : 0.8)); }
  if (!q.done && name === 'Breach' && w.u > 3.3) { q.done = true; wash(x, top, z, true); sfx('splash', loud * 1.3); if (d < 200) sfx('thunk'); } if (name === 'Breach' && w.u > 0.9 && w.u < 1.5 && Math.random() < dt * 8) wash(x + s * 2, top, z + c * 2, false);
  if (!q.done && name === 'Dive' && w.u > 4.4) { q.done = true; wash(x - s * 4 * k, top, z - c * 4 * k, false); }
  q.m.still(at.t % 26 < 13 ? 'Swim' : 'Glide'); q.m.detail(d); q.m.step(dt, name || at.t % 26 > 13 ? 0 : W.speed);
}
/** you came too close */
function off(at) { alive().whale = { ...alive().whale, gone: G.day }; V.off = { ...at, u: 0 }; V.act = null; hint('🐋 Too close. The whale has gone.', 5); }
function wave() { alive().helped.whale = G.day; R.swing = R.swingDur = 0.7; R.swingHit = true; V.waved = -99; const at = V.at; if (at) { const w = doing(at); V.extra = at.t + (w.name ? LONG[w.name] - w.u : 0) + 1.5; } hint('👋 You wave. The whale waves back!', 4); }
function build() { POIS.push(V.poi = { id: 'whale', x: 0, y: -99, z: 0, reach: 4, tall: 0, on: () => !!V.at && R.t - V.waved < 22 && V.far < FAR.wave && !R.swim, label: 'Wave back', act: wave }); }
function updateWhale(dt) {
  if (!R.started) return; const p = G.p, live = !R.panel && !R.sleeping && !R.cinematic; if (V.off) { V.off.u += live ? dt : 0; if (V.all[0] && V.off.u < LONG.Dive) { const q = V.all[0]; if (q.now !== 'Dive') { q.now = 'Dive'; q.m.play('Dive', { once: true, fade: 0.5 }); for (const o of V.all.slice(1)) o.m.g.visible = false; } q.m.g.visible = true; q.m.g.position.y = seaLevel() - 0.8; q.m.step(live ? dt : 0, 0); return; } V.off = null; for (const q of V.all) { q.m.g.visible = false; q.now = null; } }
  const at = Math.hypot(p.x - 330, p.z - 860) < 900 && today() ? whaleAt(G.day, G.hour) : null; V.at = at; V.far = at ? dist(at.x, at.z) : 1e9; if (!at || V.far > FAR.see) { if (V.seen) { V.seen = false; for (const q of V.all) { q.m.g.visible = false; q.now = null; } } if (!at) V.extra = null; return; }
  if (!V.all.length) { if (V.asked) return; V.asked = true; loadWildlife(['Whale']).then(() => { for (let i = 0; i < 2; i++) { const m = wildlife('Whale'); if (!m) return; m.g.rotation.order = 'YXZ'; m.g.visible = false; if (i) m.g.scale.setScalar(W.small); m.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); R.scene.add(m.g); V.all.push({ m, now: null }); } if (!V.poi) build(); }); return; }
  if (!live) { for (const q of V.all) q.m.step(0, 0); return; } V.seen = true; const w = V.now = doing(at), wet = R.aboard || R.swim || R.dive;
  if (wet && V.far < FAR.no && !w.hidden) { off(at); return; } if (wet && V.far < FAR.slow && V.said !== G.day) { V.said = G.day; hint('🐋 <b>Slow. Give it room.</b>', 5); }
  if (!wet && !w.hidden && V.far < FAR.wave && V.told !== G.day && p.x < 40 && Math.abs(p.z - LOOKOUT[1]) < 120) { V.told = G.day; hint(calfToday(G.day) ? '🐋 A <b>whale</b>, and her baby! Look out to sea.' : '🐋 A <b>whale</b>! Look out to sea.', 5); }
  if (w.name === 'Wave' && (V.extra === null || at.t < V.extra || at.t > V.extra + LONG.Wave)) V.waved = R.t; V.all.forEach((q, i) => { if (i && !calfToday(G.day)) q.m.g.visible = false; else show(q, i, at, dt); });
  const c = R.camera.position, a = Math.atan2(at.x - c.x, at.z - c.z); Object.assign(V.poi, { x: c.x + Math.sin(a) * 2.2, y: c.y, z: c.z + Math.cos(a) * 2.2 }); if (Math.abs(angDiff(p.yaw + Math.PI, a)) > 0.5) V.poi.y = -99;
}
sight('whale', () => !V.at || !V.all.length || !V.all[0].m.g.visible ? null : { x: V.at.x, y: V.all[0].m.g.position.y + (V.now && V.now.name === 'Wave' ? 1.5 : 0.8), z: V.at.z, yaw: V.at.yaw, doing: V.now && V.now.name === 'Wave' ? 'wave' : '', spell: spellOf('whale') });
export { V as WHALE_NOW, updateWhale, wave as waveBack };
