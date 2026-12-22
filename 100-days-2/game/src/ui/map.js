// Fog of war, the minimap and the big map.

import { ISLANDS } from '../data/coast.js';
import { NAMES } from '../data/names.js';
import './hud.js';   // load order: runs after this
import { TAU, clamp } from '../core/math.js';
import { $ } from './dom.js';
import { hash2 } from '../core/noise.js';
import { WORLD, HALF } from '../core/constants.js';
import { G, R } from '../state.js';
import { heightAt, terrainColor, pondAt } from '../world/terrain.js';
import { NT, NODES } from '../world/nodes.js';
import { wpPos } from './hud.js';
import { PLACES } from '../data/town.js';
import { bindPanel, renderPanel } from './panels.js';


/* ---------- map ---------- */
const FOG_N = 150;   // squares of 16 m
const MAP_PX = 800, METRE = MAP_PX / WORLD;   // the picture of the map, and how much of it is one metre
function fogArr() { if (!R.fog) { R.fog = new Uint8Array(FOG_N * FOG_N); if (G.fog) for (let i = 0; i < G.fog.length; i++) { const c = G.fog.charCodeAt(i) - 48; for (let b = 0; b < 6; b++) { const j = i * 6 + b; if (j < R.fog.length) R.fog[j] = (c >> b) & 1; } } } return R.fog; }
function fogSave() { const f = fogArr(); let s = ''; for (let i = 0; i < f.length; i += 6) { let c = 0; for (let b = 0; b < 6; b++) c |= (f[i + b] || 0) << b; s += String.fromCharCode(48 + c); } G.fog = s; }
function revealFog() {
  const f = fogArr(), cx = Math.floor((G.p.x + HALF) / WORLD * FOG_N), cz = Math.floor((G.p.z + HALF) / WORLD * FOG_N), r = R.aboard ? 9 : 6;   // you see further from a boat
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { if (x * x + z * z > r * r) continue; const i = cx + x, j = cz + z; if (i >= 0 && j >= 0 && i < FOG_N && j < FOG_N && !f[j * FOG_N + i]) { f[j * FOG_N + i] = 1; R.fogDirty = true; } }
}
/** show the map round a far-off place (the lookout) */
R.reveal = (x, z, r) => { const f = fogArr(), cx = Math.floor((x + HALF) / WORLD * FOG_N), cz = Math.floor((z + HALF) / WORLD * FOG_N); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r) { const a = cx + i, b = cz + j; if (a >= 0 && b >= 0 && a < FOG_N && b < FOG_N) f[b * FOG_N + a] = 1; } R.fogDirty = true; };
/** a tiny FOG_N×FOG_N parchment mask; drawn scaled-up with smoothing so the explored edge fades softly */
function fogCanvas() {
  if (!R.fogCv) { R.fogCv = document.createElement('canvas'); R.fogCv.width = R.fogCv.height = FOG_N; R.fogDirty = true; }
  if (R.fogDirty) {
    R.fogDirty = false; const f = fogArr(), ctx = R.fogCv.getContext('2d'), img = ctx.createImageData(FOG_N, FOG_N);
    for (let i = 0; i < f.length; i++) { const n = hash2(i, 7) * 18; img.data[i * 4] = 226 + n * 0.5; img.data[i * 4 + 1] = 212 + n * 0.4; img.data[i * 4 + 2] = 180 + n * 0.2; img.data[i * 4 + 3] = f[i] ? 0 : 255; }
    ctx.putImageData(img, 0, 0);
    // blur a 4x copy so explored edges fade softly instead of looking blocky
    if (!R.fogSoft) { R.fogSoft = document.createElement('canvas'); R.fogSoft.width = R.fogSoft.height = FOG_N * 4; R.fogSoft.addEventListener('contextrestored', () => { R.fogDirty = true; redrawOpenMap(); }); }
    const sc = R.fogSoft.getContext('2d'); sc.clearRect(0, 0, FOG_N * 4, FOG_N * 4); sc.imageSmoothingEnabled = true;
    try { sc.filter = 'blur(5px)'; } catch (e) { }
    sc.drawImage(R.fogCv, -2, -2, FOG_N * 4 + 4, FOG_N * 4 + 4); sc.filter = 'none';
  }
  return R.fogSoft;
}
const fogAt = (x, z) => { const i = Math.floor((x + HALF) / WORLD * FOG_N), j = Math.floor((z + HALF) / WORLD * FOG_N); return i >= 0 && j >= 0 && i < FOG_N && j < FOG_N && fogArr()[j * FOG_N + i] === 1; };
function prerenderMap() {
  const S = MAP_PX, cv = document.createElement('canvas'); cv.width = cv.height = S; const ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), c = [0, 0, 0];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = -HALF + (i + 0.5) * WORLD / S, z = -HALF + (j + 0.5) * WORLD / S, h = heightAt(x, z), o = (j * S + i) * 4;
    if (h < -0.3) { const d = clamp(-h / 12, 0, 1), s = Math.sqrt(d); img.data[o] = 96 - s * 78; img.data[o + 1] = 176 - s * 112; img.data[o + 2] = 200 - s * 72; img.data[o + 3] = 255; continue; }
    if (pondAt(x, z) > h) { img.data[o] = 96; img.data[o + 1] = 178; img.data[o + 2] = 190; img.data[o + 3] = 255; continue; }   // the creek, where it is above the sea
    const sh = clamp(1 + (heightAt(x - 2, z - 2) - h) * 0.12, 0.7, 1.25); terrainColor(x, z, h, 1, c);
    img.data[o] = clamp(c[0] * 255 * sh, 0, 255); img.data[o + 1] = clamp(c[1] * 255 * sh, 0, 255); img.data[o + 2] = clamp(c[2] * 255 * sh, 0, 255); img.data[o + 3] = 255;
  }
  const paint = () => {
    ctx.putImageData(img, 0, 0);
    // forests as darker dots
    ctx.fillStyle = 'rgba(20,60,25,.55)'; for (const n of NODES) if (NT[n.t].tall) { ctx.fillRect((n.x + HALF) * METRE - 1, (n.z + HALF) * METRE - 1, 2, 2); }
  };
  paint(); R.mapImg = cv;
  // when the PC resets its graphics chip (after sleep, or under load), the
  // browser wipes this picture: the map was blank and the minimap all blue until the game was reloaded
  cv.addEventListener('contextrestored', () => { paint(); redrawOpenMap(); });
}
function redrawOpenMap() { setTimeout(() => { if (R.panel === 'map') renderPanel(); }, 100); }
const toMap = (v, S) => (v + HALF) / WORLD * S;
function drawMarkers(ctx, S, scale, mini) {
  const p = G.p;
  for (const s of G.structures) if (s.k === 'flag' || s.k === 'bed' || s.k === 'campfire' || s.k === 'landing') { ctx.font = (mini ? 11 : 18) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.k === 'flag' ? '🚩' : s.k === 'bed' ? '🛏️' : s.k === 'landing' ? '⚓' : '🔥', toMap(s.x, S), toMap(s.z, S)); }
  ctx.fillStyle = '#7a5632'; for (const s of G.structures) if (s.k === 'floor' || s.k === 'wall' || s.k === 'roof') ctx.fillRect(toMap(s.x, S) - 1.5 * scale, toMap(s.z, S) - 1.5 * scale, 3 * scale, 3 * scale);
  if (!mini || Math.hypot(p.x + 222, p.z - 240) < 130) for (const id in PLACES) mark(ctx, id, toMap(PLACES[id].x, S), toMap(PLACES[id].z, S), mini ? 11 : 16);
  if (G.boat && !R.aboard) { ctx.font = (mini ? 13 : 20) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(G.boat.kind === 'kayak' ? '🛶' : '🛥️', toMap(G.boat.x, S), toMap(G.boat.z, S)); }
  if (G.pack) { ctx.font = (mini ? 13 : 20) + 'px sans-serif'; ctx.fillText('🎒', toMap(G.pack.x, S), toMap(G.pack.z, S)); }
  for (const [e, x, z] of R.storyMarks ? R.storyMarks() : []) if (!mini || Math.hypot(p.x - x, p.z - z) < 130) { ctx.font = (mini ? 12 : 19) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(e, toMap(x, S), toMap(z, S)); }   // places you have seen or heard of (src/world/story.js)
  const w = wpPos();
  if (w) { let x = toMap(w.x, S), z = toMap(w.z, S); if (mini) { x = clamp(x, -1e9, 1e9); } ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; star(ctx, x, z, mini ? 6 : 10); }
  // player arrow
  const px = toMap(p.x, S), pz = toMap(p.z, S), a = -p.yaw;
  ctx.save(); ctx.translate(px, pz); ctx.rotate(a); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d9342b'; ctx.lineWidth = mini ? 2 : 3;
  const k = mini ? 6 : 10; ctx.beginPath(); ctx.moveTo(0, -k); ctx.lineTo(k * 0.7, k * 0.7); ctx.lineTo(0, k * 0.3); ctx.lineTo(-k * 0.7, k * 0.7); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
}
const MARK = { coop: '⚖️', bait: '🦐', shed: '🔧', ranger: '🧢', museum: '🏛️' };
function mark(ctx, id, x, z, px) { ctx.font = px + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(MARK[id], x, z); }
function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.stroke(); ctx.fill(); }
function drawMinimap() {
  if (!R.mapImg) return;
  R.mmT = (R.mmT || 0) - 1; if (R.mmT > 0) return; R.mmT = 3;
  const cv = $('minimap'), ctx = cv.getContext('2d'), W = cv.width, S = WORLD, p = G.p;   // S: map drawn at 1px = 1m
  ctx.save(); ctx.clearRect(0, 0, W, W); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, TAU); ctx.clip();
  ctx.fillStyle = '#1d4f78'; ctx.fillRect(0, 0, W, W);
  ctx.translate(W / 2 - toMap(p.x, S), W / 2 - toMap(p.z, S)); ctx.imageSmoothingEnabled = true; ctx.drawImage(R.mapImg, 0, 0, S, S); ctx.drawImage(fogCanvas(), 0, 0, S, S);
  drawMarkers(ctx, S, 1, true);
  ctx.restore();
  // waypoint arrow on the rim when off the minimap
  const w = wpPos();
  if (w) { const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz); if (d > W / 2 - 8) { const a = Math.atan2(dz, dx), r = W / 2 - 9; ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; star(ctx, W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r, 6); } }
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', W / 2, 12);
}
function mapView() {
  if (R.mapAll) return { x0: -HALF, z0: -HALF, span: WORLD };
  const f = fogArr(); let i0 = FOG_N, j0 = FOG_N, i1 = -1, j1 = -1;
  for (let j = 0; j < FOG_N; j++) for (let i = 0; i < FOG_N; i++) if (f[j * FOG_N + i]) { if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
  if (i1 < 0) return { x0: G.p.x - 100, z0: G.p.z - 100, span: 200 };
  const c = WORLD / FOG_N, pad = 24;
  let x0 = -HALF + i0 * c - pad, x1 = -HALF + (i1 + 1) * c + pad, z0 = -HALF + j0 * c - pad, z1 = -HALF + (j1 + 1) * c + pad;
  const span = clamp(Math.max(x1 - x0, z1 - z0, 200), 200, WORLD), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return { x0: clamp(cx - span / 2, -HALF, HALF - span), z0: clamp(cz - span / 2, -HALF, HALF - span), span };
}
function renderMap(box) {
  const S = Math.min(640, innerHeight - (R.touch ? 92 : 190), innerWidth - 80), v = mapView(), k = S / v.span;
  box.innerHTML = '<h2>🗺️ The coast <button class="mini" data-a="mapall">' + (R.mapAll ? '🔍 Zoom to where I\'ve explored' : '🗺️ Show the whole map') + '</button></h2><canvas id="bigmap" width="' + S + '" height="' + S + '"></canvas><div class="mapkey">➤ you &nbsp; 🛥️ your boat &nbsp; ⚖️ co-op &nbsp; 🦐 bait &nbsp; 🔧 boat shed &nbsp; 🧢 ranger &nbsp; 🎒 your dropped pack &nbsp;·&nbsp; The map fills in as you explore.</div>';
  const ctx = $('bigmap').getContext('2d'), C = (x, z) => [(x - v.x0) * k, (z - v.z0) * k];
  ctx.fillStyle = '#e2d4b4'; ctx.fillRect(0, 0, S, S);
  ctx.imageSmoothingEnabled = true;
  const m = METRE; ctx.drawImage(R.mapImg, (v.x0 + HALF) * m, (v.z0 + HALF) * m, v.span * m, v.span * m, 0, 0, S, S);
  // grid every 200 m
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
  for (let g = -1000; g <= 1000; g += 200) { const [gx] = C(g, 0), [, gz] = C(0, g); ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, S); ctx.moveTo(0, gz); ctx.lineTo(S, gz); ctx.stroke(); }
  // fog of war, soft-edged
  const fc = fogCanvas(), fm = FOG_N * 4 / WORLD; ctx.drawImage(fc, (v.x0 + HALF) * fm, (v.z0 + HALF) * fm, v.span * fm, v.span * fm, 0, 0, S, S);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // your base
  for (const s of G.structures) if (s.k === 'floor' || s.k === 'wall' || s.k === 'roof') { const [px, pz] = C(s.x, s.z), w = Math.max(3, 3 * k); ctx.fillStyle = '#7a5632'; ctx.fillRect(px - w / 2, pz - w / 2, w, w); }
  ctx.font = '18px sans-serif';
  for (const s of G.structures) if (s.k === 'flag' || s.k === 'bed' || s.k === 'campfire' || s.k === 'shelter' || s.k === 'landing') { const [px, pz] = C(s.x, s.z); ctx.fillText({ flag: '🚩', bed: '🛏️', campfire: '🔥', shelter: '⛺', landing: '⚓' }[s.k], px, pz); }
  ISLANDS.forEach((o, i) => { const [px, pz] = C(o.x, o.z); if (px < 0 || px > S || pz < 0 || pz > S) return; ctx.font = 'italic bold 17px Georgia,serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,248,225,.85)'; ctx.fillStyle = '#4a3216'; ctx.strokeText(NAMES.islands[i], px, pz); ctx.fillText(NAMES.islands[i], px, pz); });
  if (v.span < 900) for (const id in PLACES) { const [px, pz] = C(PLACES[id].x, PLACES[id].z); mark(ctx, id, px, pz, 15); } else { const [px, pz] = C(-222, 240); ctx.font = '18px sans-serif'; ctx.fillText('🏘️', px, pz); }
  ctx.font = '20px sans-serif';
  if (G.boat && !R.aboard) { const [px, pz] = C(G.boat.x, G.boat.z); ctx.fillText(G.boat.kind === 'kayak' ? '🛶' : '🛥️', px, pz); }
  if (G.pack) { const [px, pz] = C(G.pack.x, G.pack.z); ctx.fillText('🎒', px, pz); }
  const w = wpPos();
  if (w) { let [px, pz] = C(w.x, w.z); px = clamp(px, 12, S - 12); pz = clamp(pz, 12, S - 12); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; star(ctx, px, pz, 11); }
  const [px, pz] = C(G.p.x, G.p.z);
  ctx.save(); ctx.translate(px, pz); ctx.rotate(-G.p.yaw); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d9342b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 3); ctx.lineTo(-8, 8); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, S - 4, S - 4);
  ctx.fillStyle = '#5a4630'; ctx.font = 'bold 18px Georgia,serif'; ctx.fillText('N ▲', S - 30, 22);
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(Math.round(v.span) + ' m across', 10, S - 12);
  bindPanel(box);
}

export { FOG_N, fogArr, fogSave, revealFog, fogCanvas, fogAt, prerenderMap, toMap, drawMarkers, star, drawMinimap, mapView, renderMap };
