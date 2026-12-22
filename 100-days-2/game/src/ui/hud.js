// The HUD: hints, toasts, loot rows, banners, screen flashes, floating numbers, meters, compass, clock.

import '../build/sleep.js';   // load order: runs after this
import * as THREE from 'three';
import { clamp, dist2, rnd, angDiff } from '../core/math.js';
import { $ } from './dom.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { nightAmount } from '../world/sky.js';
import { ITEMS, HOTBAR } from '../data/items.js';
import { NT } from '../world/nodes.js';
import { inv, bestTool, slotTool, slotTools, xpNeed } from '../player/inventory.js';
import { SURV } from '../game/survival.js';
import { readSecs } from '../game/reading.js';
import { tipOnce } from './tips.js';
import { targetPrompt, key } from '../player/targeting.js';
import { selectSlot } from '../input/keyboard.js';
import { drawMinimap } from './map.js';
import { openPanel, renderPanel } from './panels.js';
import { tx } from '../input/touch.js';
import { fishPrompt } from './fishing.js';   // fishing (game 1's FISHING-PLAN.md)


/* =========================================================================
   10_ui: HUD, toasts, panels (pack/crafting, build, fire, chest, journal,
          map, pause), dialogs, morning report, endings, title screen
   ========================================================================= */
let _dirty = true;
function uiDirty() { _dirty = true; }
const icon = id => id === 'hands' ? '✋' : (ITEMS[id] ? ITEMS[id].e[0] : '❔');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---------- small feedback ---------- */
/** one line in the middle, about what you just did. secs: longer than it takes to read, if need be; '' takes it away */
function hint(msg, secs) { const h = $('hint'); clearTimeout(R.hintT); if (!msg) { h.classList.remove('on'); return; } h.innerHTML = tx(msg); h.classList.add('on'); R.hintT = setTimeout(() => h.classList.remove('on'), readSecs(msg, secs) * 1000); }
/* messages at the side. Short good news ('ok') shows at once. Anything to read (tips, warnings, news) comes one at a time, and
   waits while a fish is on or a panel is open: its time only runs while he can read it */
const showing = [], waiting = [];
const handsFull = () => !!(R.lesson || R.sleeping || R.cinematic || R.fish && ['bite', 'fight', 'land', 'show'].includes(R.fish.phase));
function toast(msg, kind, ms) {
  const m = { msg, kind: kind || '', t: readSecs(msg, (ms || 0) / 1000), quick: !kind || kind === 'ok' };
  if (![...showing, ...waiting].some(o => o.msg === msg && !o.quick)) waiting[kind === 'warn' ? 'unshift' : 'push'](m);   // (a warning goes to the front)
}
/** is something still waiting to be read? Things that can wait ask first */
/** old news: whatever nobody has read yet is out of date (src/world/cyclone.js) */
R.clearToasts = () => { waiting.length = 0; for (const m of showing.splice(0)) m.d.remove(); };
R.toastBusy = () => waiting.length > 0 || showing.some(o => !o.quick);
function updateToasts(dt) {
  const box = $('toasts'), busy = handsFull(); box.classList.toggle('quiet', busy); $('banner').classList.toggle('quiet', busy || !!R.panel); if (busy) return;
  for (const m of [...showing]) {
    if (R.panel && !m.quick) continue;
    if ((m.t -= dt) <= 0) { showing.splice(showing.indexOf(m), 1); m.d.classList.add('out'); setTimeout(() => m.d.remove(), 600); }
  }
  for (const m of [...waiting]) {
    if (!m.quick && (R.panel || showing.some(o => !o.quick))) continue;
    if (m.quick && showing.filter(o => o.quick).length > 2) { const old = showing.find(o => o.quick); showing.splice(showing.indexOf(old), 1); old.d.remove(); }
    waiting.splice(waiting.indexOf(m), 1); showing.push(m); m.d = document.createElement('div'); m.d.className = 'toast ' + m.kind; m.d.innerHTML = tx(m.msg); box.appendChild(m.d);
  }
}
function lootToast(id, n) {
  const box = $('loot'), now = performance.now();
  let row = [...box.children].find(r => r.dataset.id === id && now - r._t < 2500);
  if (row) { row._n += n; row._t = now; row.querySelector('b').textContent = '+' + row._n; row.classList.remove('bump'); void row.offsetWidth; row.classList.add('bump'); }
  else {
    row = document.createElement('div'); row.className = 'lootrow'; row.dataset.id = id; row._n = n; row._t = now;
    row.innerHTML = '<b>+' + n + '</b> ' + icon(id) + ' ' + ITEMS[id].n; box.appendChild(row);
    while (box.children.length > 6) box.removeChild(box.firstChild);
  }
  clearTimeout(row._k); row._k = setTimeout(() => { row.classList.add('out'); setTimeout(() => row.remove(), 500); }, 4500);
}
function banner(title, sub) {
  const b = $('banner'); b.innerHTML = (title ? '<div class="bt">' + title + '</div>' : '') + (sub ? '<div class="bs">' + sub + '</div>' : '');
  const secs = readSecs(title + ' ' + (sub || '')); b.style.setProperty('--secs', secs + 's');
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(R.bannerT); R.bannerT = setTimeout(() => b.classList.remove('on'), secs * 1000);
}
function uiFlash(color, a) { const f = $('flash'); f.style.transition = 'none'; f.style.background = color; f.style.opacity = a; void f.offsetWidth; f.style.transition = 'opacity .7s'; f.style.opacity = 0; }
function uiDamage() { const v = $('vignette'); v.classList.remove('hit'); void v.offsetWidth; v.classList.add('hit'); }
function uiFade(on, ms, cb) { const f = $('fade'); f.style.transition = 'opacity ' + ms + 'ms'; f.style.opacity = on ? 1 : 0; f.style.pointerEvents = on ? 'all' : 'none'; if (cb) setTimeout(cb, ms + 30); }
function dmgNumber(x, y, z, text, kind) {
  const d = document.createElement('div'); d.className = 'num ' + (kind || ''); d.textContent = text; $('nums').appendChild(d);
  R.nums.push({ d, x, y, z, t: 0, dx: rnd(-0.4, 0.4) });
}
const _pv = new THREE.Vector3();
function updateNums(dt) {
  for (let i = R.nums.length - 1; i >= 0; i--) {
    const n = R.nums[i]; n.t += dt; if (n.t > 1.1) { n.d.remove(); R.nums.splice(i, 1); continue; }
    _pv.set(n.x + n.dx * n.t, n.y + n.t * 1.2, n.z).project(R.camera);
    if (_pv.z > 1) { n.d.style.display = 'none'; continue; }
    n.d.style.display = ''; n.d.style.transform = 'translate(' + ((_pv.x + 1) / 2 * innerWidth) + 'px,' + ((1 - _pv.y) / 2 * innerHeight) + 'px) translate(-50%,-50%) scale(' + (n.t < 0.12 ? 1 + (0.12 - n.t) * 5 : 1) + ')';
    n.d.style.opacity = n.t > 0.75 ? (1.1 - n.t) / 0.35 : 1;
  }
}

/* ---------- HUD ---------- */
const METERS = [['hp', '❤️', '#e8473f'], ['food', '🍗', '#e89a3f'], ['water', '💧', '#3fa0e8'], ['rest', '😴', '#b89af0'], ['stam', '⚡', '#8fd45a']];
function buildHUD() {
  $('meters').innerHTML = METERS.map(m => '<div class="meter" id="m_' + m[0] + '"><span class="mi">' + m[1] + '</span><div class="mb"><div class="mf" style="background:' + m[2] + '"></div><div class="mg"></div></div><span class="mv"></span></div>').join('');
  $('hotbar').innerHTML = HOTBAR.map((s, i) => '<div class="slot" id="hb_' + s + '"><span class="k">' + (i + 1) + '</span><span class="ic"></span><span class="c"></span></div>').join('');
  HOTBAR.forEach(s => $('hb_' + s).onclick = () => selectSlot(s));
  $('minimap').onclick = e => { e.stopPropagation(); if (R.started && !R.panel && !R.cinematic && !R.sleeping) openPanel('map'); };
  $('minimap').title = 'Click to open the map (M)';
  const cp = $('compassIn'); cp.innerHTML = '';
  ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((t, i) => { const d = document.createElement('span'); d.className = 'cm' + (t.length === 1 ? ' big' : ''); d.textContent = t; d.dataset.b = i * Math.PI / 4; cp.appendChild(d); });
  for (let i = 0; i < 24; i++) { const d = document.createElement('span'); d.className = 'tick'; d.dataset.b = i * Math.PI / 12 + Math.PI / 24; cp.appendChild(d); }
  R.compWp = document.createElement('span'); R.compWp.className = 'cwp'; R.compWp.innerHTML = '◆<i></i>'; cp.appendChild(R.compWp);
}
function compassPlace(el, bearing) {
  const rel = angDiff(-G.p.yaw, bearing);
  if (Math.abs(rel) > 1.35) { el.style.display = 'none'; return rel; }
  el.style.display = ''; el.style.left = (50 + rel / 1.35 * 50) + '%'; el.style.opacity = 1 - Math.abs(rel) / 1.6; return rel;
}
function wpPos() { const w = R.wp || R.goalWp; return w ? { x: w.x, z: w.z } : null; }
const WEATHER_ICON = { clear: '☀️', cloudy: '⛅', rain: '🌧️', storm: '⛈️' };
function hourStr(h) { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10; return (hh % 12 || 12) + ':' + String(mm).padStart(2, '0') + (hh < 12 ? ' am' : ' pm'); }
function updateHUD(dt) {
  updateToasts(dt);
  const p = G.p;
  // meters
  for (const [k] of METERS) {
    const v = k === 'hp' ? p.hp / p.maxHp * 100 : p[k], el = $('m_' + k);
    el.querySelector('.mf').style.width = clamp(v, 0, 100) + '%';
    el.querySelector('.mv').textContent = k === 'hp' ? Math.ceil(p.hp) : Math.ceil(v);
    el.classList.toggle('low', v < 25 && k !== 'stam'); el.classList.toggle('hide', k === 'stam' && v > 99.5);
  }
  const hot = R.thirst > 1, weary = p.rest < SURV.weary;
  $('m_water').querySelector('.mg').className = 'mg ' + (hot ? 'drain' : '');
  $('temp').textContent = (R.thirst >= 1.3 ? '🥵 ' : '') + Math.round(R.temp) + '°'; $('temp').className = R.thirst >= 1.3 ? 'hot' : '';
  if (p.rest < SURV.tired && !R.panel && !R.sleeping) {   // yawning, more and more often
    R.yawnT = (R.yawnT === undefined ? 3 : R.yawnT) - dt; if (R.yawnT <= 0) { R.yawnT = weary ? 14 : 40; sfx('yawn'); }
    tipOnce('tired', 'You\'re getting tired: you reel more slowly. <b>Sleep</b> in a Lean-to Shelter or a Bed.'); if (weary) tipOnce('weary', '😴 You can hardly see straight. Sleep soon, or you will drop where you stand!');
  }
  // clock
  const night = nightAmount();
  $('day').textContent = 'DAY ' + G.day; $('time').textContent = (night > 0.5 ? '🌙 ' : '☀️ ') + hourStr(G.hour);
  $('weather').textContent = (G.weather === 'clear' && night > 0.5 ? '🌙' : WEATHER_ICON[G.weather]) + (R.sheltered ? ' 🏠' : '');
  $('money').textContent = '$' + G.money;
  $('dayprog').style.width = (G.day / 100 * 100) + '%';
  // compass
  for (const el of $('compassIn').children) if (el.dataset.b !== undefined) compassPlace(el, +el.dataset.b);
  const w = wpPos();
  if (w) { const d = dist2(w.x, w.z, p.x, p.z), rel = compassPlace(R.compWp, Math.atan2(w.x - p.x, -(w.z - p.z))); R.compWp.querySelector('i').textContent = Math.round(d) + 'm'; if (Math.abs(rel) > 1.35) { R.compWp.style.display = ''; R.compWp.style.left = (rel > 0 ? 98 : 2) + '%'; R.compWp.style.opacity = 0.8; } }
  else R.compWp.style.display = 'none';
  // hotbar
  if (_dirty) {
    for (const s of HOTBAR) {
      const id = slotTool(s), el = $('hb_' + s), more = slotTools(s).length > 1;   // the tool picked for the slot; ⇄ when you have more than one
      el.classList.toggle('none', !id); el.classList.toggle('sel', G.p.held === s); el.classList.toggle('multi', more);
      el.querySelector('.ic').textContent = id ? icon(id) : ''; el.querySelector('.c').textContent = '';
      el.title = id ? (id === 'hands' ? 'Hands' : ITEMS[id].n + (more ? ' (choose this slot again to switch)' : '')) : '';
      el.style.background = id && id !== 'hands' && ITEMS[id].bg ? 'linear-gradient(180deg,' + ITEMS[id].bg + '66,#0006)' : '';
    }
    $('canteen').style.display = inv('canteen') ? '' : 'none'; $('canteen').innerHTML = '🧴 <b>' + (G.flags.canteen || 0) + '</b>/5 <kbd>G</kbd>';
    $('lvl').textContent = 'LV ' + p.level; $('xpf').style.width = (p.xp / xpNeed(p.level) * 100) + '%';
    if (R.panel === 'inv' || R.panel === 'craft' || R.panel === 'build' || R.panel === 'chest' || R.panel === 'fire') renderPanel();
    _dirty = false;
  }
  // prompt
  let pr = '';
  if (R.build) pr = R.build.ok ? (R.touch ? '<kbd class="tk">✅</kbd>' : key('Click')) + ' Place ' + R.build.def.n + '  ' + key('R') + ' rotate  ' + key('X') + ' stop' : '❌ ' + (R.build.why || '');
  else if (R.fish) pr = fishPrompt(R.fish);
  else if (!R.cinematic) {
    pr = targetPrompt(R.target);
    const t = R.target; if (t && t.kind === 'node' && NT[t.ref.t].hp && t.ref.hp < NT[t.ref.t].hp) { const k = t.ref.hp / NT[t.ref.t].hp; pr += '<div class="pbar"><div style="width:' + (k * 100) + '%"></div></div>'; }
  }
  if (pr !== R.lastPr) { $('prompt').innerHTML = tx(pr); R.lastPr = pr; }
  $('cross').className = R.target && !R.cinematic ? 'on' : '';
  // vignettes: low health, very tired
  const lowHp = p.hp / p.maxHp < 0.3;
  $('vignette').style.boxShadow = lowHp ? 'inset 0 0 ' + (140 + Math.sin(R.t * 6) * 30) + 'px rgba(200,0,0,.55)' : weary ? 'inset 0 0 ' + (170 + Math.sin(R.t * 1.3) * 60) + 'px ' + (60 + Math.sin(R.t * 1.3) * 40) + 'px rgba(8,6,20,.8)' : 'none';
  drawMinimap();
}

export { _dirty, uiDirty, icon, esc, hint, toast, updateToasts, lootToast, banner, uiFlash, uiDamage, uiFade, dmgNumber, _pv, updateNums, METERS, buildHUD, compassPlace, wpPos, WEATHER_ICON, hourStr, updateHUD };
