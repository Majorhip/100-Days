// Phone and tablet support: virtual joystick, drag-to-look, on-screen buttons, touch wording.

import '../boot.js';   // load order: runs after this
import { clamp } from '../core/math.js';
import { $ } from '../ui/dom.js';
import { SAVE_KEY } from '../core/constants.js';
import { G, R } from '../state.js';
import { AU, audioInit } from '../audio/audio.js';
import { NT } from '../world/nodes.js';
import { nodeNeeds } from '../world/gathering.js';
import { inv, bestTool, heldId, heldDef } from '../player/inventory.js';
import { quickEat, drinkCanteen } from '../player/health.js';
import { refreshViewModel } from '../player/viewmodel.js';
import { primaryAction, interact } from '../player/targeting.js';
import { STRUCT } from '../build/structures.js';
import { cancelBuild, placeBuild, tryDismantle } from '../build/placement.js';
import { icon, hint } from '../ui/hud.js';
import { openPanel } from '../ui/panels.js';


/* =========================================================================
   12_touch: phone + tablet support — virtual joystick, drag-to-look,
             on-screen buttons, touch-friendly wording, portrait guard
   ========================================================================= */
const IS_TOUCH = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('touch')) return q.get('touch') !== '0';
    return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  } catch (e) { return false; }
})();
R.touch = IS_TOUCH;

/* rewrite keyboard instructions into touch instructions */
const TX_RULES = [
  // whole sentences first: the thumbs do what the keys and the mouse do
  [/<b>W A S D<\/b> to walk\./g, '<b>Left thumb</b> to walk.'], [/Move the <b>mouse<\/b> to look\./g, '<b>Right thumb</b> to look.'], [/Look around with the <b>mouse<\/b>\./g, 'Look around with your <b>right thumb</b>.'],
  [/<b>W<\/b> to paddle\. <b>S<\/b> to go back\./g, '<b>Left thumb</b> up to paddle, down to go back.'], [/<b>W<\/b> to go\. <b>S<\/b> to slow down\./g, '<b>Left thumb</b> up to go, down to slow down.'], [/<b>A<\/b> and <b>D<\/b> to (turn|steer)\./g, 'Push it <b>sideways</b> to $1.'],
  [/<b>W<\/b> swims where you look\./g, '<b>Left thumb</b> up swims where you look.'], [/<b>Space<\/b> takes you up\./g, '<b>⤴</b> takes you up.'], [/Press the <b>letter<\/b> on the arrow\./g, 'Push your <b>left thumb</b> that way.'],
  [/Press <b>E<\/b> to keep it, or <b>R<\/b> to let it go\./g, 'Use the buttons on the card.'], [/Catch a fish\. Press <b>E<\/b> to keep it\./g, 'Catch a fish. Tap <b>Keep</b>.'], [/Press <b>E<\/b> again to keep it anyway, or <b>R<\/b> to let it go/g, 'Tap <b>Keep</b> again to keep it anyway, or let it go'],
  [/CLICK NOW!/g, 'TAP ⚔️ NOW!'], [/ <kbd>[CB]<\/kbd>/g, ''], [/<kbd>E<\/kbd>/g, '<b>✋ USE</b>'], [/<kbd>X<\/kbd>/g, '<b>✕</b>'], [/press <b>C<\/b>/g, 'tap <b>🎒</b>, then <b>Craft</b>'], [/\(J\)/g, '(📓)'],
  [/[Pp]ress <b>5<\/b>( for your rod)?/g, 'tap your <b>🎣</b>'], [/the left mouse button/g, 'the 🎣 button'], [/Click it /g, 'Hold it and tap ⚔️ '],
  [/<b>Q<\/b>|\bQ\b(?= to|$|<|\))/g, '<b>🧰</b>'], [/<(b|kbd)>K<\/\1>/g, '<b>🧊</b>'], [/<b>Z<\/b>/g, '<b>🎏 TOW</b>'], [/<b>C<\/b> to dive/g, '<b>🤿 DIVE</b>'], [/Press B$/g, 'Tap 🔨'], [/<b>J<\/b>|\bJ\b(?=\.|$)/g, '<b>📓</b>'],
  [/<b>WASD<\/b> to walk, <b>mouse<\/b> to look/g, '<b>left thumb</b> to walk, <b>right thumb</b> to look'],
  [/Sprint with SHIFT\. Jump with SPACE\./g, 'Push the joystick all the way to sprint. Tap ⤴ to jump.'],
  [/Left click to place · <b>R<\/b> to rotate · <b>X<\/b> or right click to stop/g, 'Tap ✅ to place · ↻ to rotate · ✕ to stop'],
  [/<b>left click<\/b>|left click/gi, 'tap <b>⚔️</b>'],
  [/Click or press E/g, 'Tap'], [/[Cc]lick now!/g, 'TAP ⚔️ NOW!'], [/then click!/g, 'then tap ⚔️!'],
  [/<b>E<\/b>/g, '<b>✋ USE</b>'], [/<b>C<\/b> to open the Craft menu/g, '<b>🎒</b>, then the <b>Craft</b> tab'], [/\(press <b>C<\/b>\)/g, '(🎒 → Craft)'], [/<b>TAB<\/b>|\bTAB\b/g, '<b>🎒</b>'], [/<b>B<\/b>/g, '<b>🔨</b>'], [/<b>F<\/b>/g, '<b>🍗</b>'],
  [/Press <b>V<\/b> to look through it\./g, 'Tap <b>📷</b> to look through it.'], [/Click to take a picture\./g, 'Tap the big button to take a picture.'],
  [/<b>G<\/b>|\bG to drink/g, m => m.length > 8 ? '💧 to drink' : '<b>💧</b>'], [/<b>T<\/b>/g, '<b>🔥</b>'], [/\(M\)/g, '(🗺️)'],
  [/press X to take/g, 'tap ✕ to take'],
  [/\bPress\b/g, 'Tap'], [/\bpress\b/g, 'tap'], [/\bClick\b/g, 'Tap'], [/\bclick\b/g, 'tap']
];
function tx(s) { if (!R.touch || typeof s !== 'string') return s; for (const [a, b] of TX_RULES) s = s.replace(a, b); return s; }

const TB = {};   // touch buttons by id
function tbtn(id, label, cls, down, up) {
  const b = document.createElement('div'); b.id = id; b.className = 'tb ' + (cls || ''); b.innerHTML = label;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioWake(); b.classList.add('down'); if (down) down(e); });
  const end = e => { b.classList.remove('down'); if (up) up(e); };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('pointerleave', end);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // stops the ghost click after a tap
  TB[id] = b; return b;
}
function audioWake() { audioInit(); if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); }

function initTouch() {
  document.body.classList.toggle('touch', R.touch);
  if (!R.touch) return;
  if (!localStorage.getItem || !(() => { try { return localStorage.getItem(SAVE_KEY + '_set'); } catch (e) { return null; } })()) R.quality = 1;   // phones start on "Fast"
  const layer = document.createElement('div'); layer.id = 'touchLayer'; document.body.appendChild(layer);
  layer.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  layer.innerHTML = '<div id="joyBase"><div id="joyKnob"></div></div>';
  const base = $('joyBase'), knob = $('joyKnob'), JR = 56;
  let joy = null, look = null;
  layer.addEventListener('pointerdown', e => {
    e.preventDefault(); audioWake();
    if (!R.started || R.panel || R.cinematic) return;
    try { layer.setPointerCapture(e.pointerId); } catch (er) { }
    if (e.clientX < innerWidth * 0.42 && !joy) {
      joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
      base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); knob.style.transform = '';
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  layer.addEventListener('pointermove', e => {
    e.preventDefault();
    if (joy && e.pointerId === joy.id) {
      let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const d = Math.hypot(dx, dy);
      if (d > JR) { dx *= JR / d; dy *= JR / d; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      const m = Math.min(1, d / JR);
      R.joy = m < 0.15 ? null : { x: dx / JR, y: -dy / JR, mag: m };
      knob.classList.toggle('run', m > 0.93);
    } else if (look && e.pointerId === look.id) {
      const s = 0.0055 * R.sens * (R.lookK || 1), p = G.p;
      p.yaw -= (e.clientX - look.x) * s; p.pitch = clamp(p.pitch - (e.clientY - look.y) * s, -1.45, 1.45);
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  const end = e => {
    if (joy && e.pointerId === joy.id) { joy = null; R.joy = null; base.classList.remove('on'); }
    if (look && e.pointerId === look.id) look = null;
  };
  layer.addEventListener('pointerup', end); layer.addEventListener('pointercancel', end);
  R.touchReset = () => { joy = null; look = null; R.joy = null; base.classList.remove('on'); R.tAct = false; R.keys = {}; for (const k in TB) TB[k].classList.remove('down'); };

  const box = document.createElement('div'); box.id = 'tbtns'; document.body.appendChild(box);
  // right-hand action cluster
  box.appendChild(tbtn('tAct', '⚔️', 'big', () => { R.tAct = true; R.tActNew = true; touchAction(); }, () => { R.tAct = false; }));
  box.appendChild(tbtn('tUse', '✋<small>USE</small>', 'mid', () => { if (R.build) { R.build.rot = (R.build.rot + 1) % 4; return; } if (R.camUp()) { R.camZoom(1); return; } interact(); }));
  box.appendChild(tbtn('tJump', '⤴', 'mid', () => { R.keys.Space = true; }, () => { R.keys.Space = false; }));
  box.appendChild(tbtn('tEat', '🍗', 'sm', () => quickEat()));
  box.appendChild(tbtn('tDrink', '💧<i></i>', 'sm', () => drinkCanteen()));
  box.appendChild(tbtn('tTorch', '🔥', 'sm', () => { G.p.held = G.p.held === 'torch' ? 'hands' : (bestTool('torch') ? 'torch' : G.p.held); if (!bestTool('torch')) hint('Craft a Torch first: 2 sticks + 2 fibre.'); refreshViewModel(); }));
  box.appendChild(tbtn('tTake', '✕<small>TAKE APART</small>', 'pill', () => tryDismantle()));
  box.appendChild(tbtn('tCancel', '✕<small>STOP</small>', 'pill', () => cancelBuild()));
  // only when they are any use: under the water, and in a boat with rod holders
  box.appendChild(tbtn('tDive', '🤿<small>DIVE</small>', 'mid', () => { if (R.dive) R.keys.ShiftLeft = true; else if (R.diveKey) R.diveKey(); }, () => { R.keys.ShiftLeft = false; }));
  box.appendChild(tbtn('tCam', '📷', 'sm', () => R.camKey()));   // (once Mags has lent it to you)
  box.appendChild(tbtn('tTow', '🎏<small>TOW</small>', 'pill', () => { if (R.trollKey) R.trollKey(); }));
  // menu column
  const menu = document.createElement('div'); menu.id = 'tmenu'; box.appendChild(menu);
  menu.appendChild(tbtn('tPack', '🎒', 'menu', () => openPanel('inv')));
  menu.appendChild(tbtn('tBuild', '🔨', 'menu', () => { if (R.build) cancelBuild(); else openPanel('build'); }));
  menu.appendChild(tbtn('tTackle', '🧰', 'menu', () => openPanel('tackle')));
  menu.appendChild(tbtn('tEsky', '🧊', 'menu', () => openPanel('esky')));
  menu.appendChild(tbtn('tMap', '🗺️', 'menu', () => openPanel('map')));
  menu.appendChild(tbtn('tJournal', '📓', 'menu', () => openPanel('journal')));
  menu.appendChild(tbtn('tPause', '⏸', 'menu', () => openPanel('pause')));
  // portrait guard
  const rot = document.createElement('div'); rot.id = 'rotate'; rot.innerHTML = '<div><div class="ph">📱</div>Turn your phone sideways to play</div>'; document.body.appendChild(rot);
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
}
function goFullscreen() {
  if (!R.touch) return;
  try {
    const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (f && !document.fullscreenElement) { const p = f.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); }
  } catch (e) { }
}
function touchUsable(t) {
  if (!t) return false;
  if (t.kind === 'water') return true;
  if (t.kind === 'poi') { const l = typeof t.ref.label === 'function' ? t.ref.label() : t.ref.label; return !!l; }
  if (t.kind === 'struct') return !!STRUCT[t.ref.k].use;
  if (t.kind === 'node') return !nodeNeeds(t.ref) && !(NT[t.ref.t].cls === 'stay' && t.ref.gone);
  return false;
}
function touchAction() {
  if (!R.started || R.panel || R.cinematic || R.sleeping) return;
  if (R.build) { placeBuild(); return; }
  primaryAction();
}
let _tState = '';
function updateTouch(dt) {
  if (!R.touch) return;
  if (R.panel && (R.joy || R.tAct)) R.touchReset();
  // hold the action button to keep chopping / mining / attacking / shooting
  if (R.tAct && !R.tActNew && !R.panel && !R.build && !R.fish && !R.cinematic && R.swing <= 0 && heldDef().tool.cls !== 'rod') {
    const t = R.target;
    if (!(t && (t.kind === 'poi' || t.kind === 'struct' || t.kind === 'water'))) primaryAction();
  }
  R.tActNew = false;
  const t = R.target, cls = heldDef().tool.cls;
  const cam = R.camUp(), actIcon = R.build ? '✅' : cam ? '📷' : R.fish ? '🎣' : icon(heldId());
  const use = touchUsable(t), take = !R.build && t && t.kind === 'struct';
  const dive = !!R.swim && R.masked && R.masked(), tow = !!R.aboard && !R.fish && G.boat.kind !== 'kayak' && R.fitted('rods');
  const st = actIcon + '|' + use + '|' + take + '|' + !!R.build + '|' + (G.flags.canteen || 0) + '|' + !!inv('canteen') + '|' + !!bestTool('torch') + '|' + (cls === 'torch') + '|' + !!R.started + '|' + (R.fish && R.fish.phase) + '|' + dive + '|' + !!R.dive + '|' + tow + '|' + !!R.troll + '|' + cam + R.camHas();
  if (st === _tState) return; _tState = st;
  TB.tAct.innerHTML = actIcon; TB.tAct.classList.toggle('bite', !!(R.fish && R.fish.phase === 'bite'));
  TB.tCam.style.display = R.camHas() ? '' : 'none'; TB.tCam.classList.toggle('on', cam); TB.tUse.innerHTML = R.build ? '↻<small>ROTATE</small>' : cam ? '🔍<small>ZOOM</small>' : '✋<small>USE</small>';
  TB.tUse.classList.toggle('on', use || !!R.build || cam);
  TB.tTake.style.display = take ? '' : 'none'; TB.tCancel.style.display = R.build ? '' : 'none';
  TB.tDive.style.display = dive || R.dive ? '' : 'none'; TB.tDive.innerHTML = R.dive ? '⬇<small>DOWN</small>' : '🤿<small>DIVE</small>'; TB.tTow.style.display = tow || R.troll ? '' : 'none'; TB.tTow.innerHTML = R.troll ? '🎏<small>WIND IN</small>' : '🎏<small>TOW</small>';
  TB.tDrink.style.display = inv('canteen') ? '' : 'none'; TB.tDrink.querySelector('i').textContent = G.flags.canteen || 0;
  TB.tTorch.style.display = bestTool('torch') && !dive && !R.dive ? '' : 'none'; TB.tTorch.classList.toggle('on', cls === 'torch');
  document.body.classList.toggle('playing', !!R.started);
}
function touchHelpHTML() {
  return '<table class="help">' + [['Left thumb', 'Walk — push all the way to sprint'], ['Right thumb', 'Drag to look around'], ['⚔️', 'Chop, mine, fish (hold to keep going)'], ['✋ USE', 'Pick up, talk, open, drink, sleep, cook'], ['⤴', 'Jump'], ['🍗 💧 🔥', 'Quick-eat · drink from canteen · hold torch'], ['Hotbar', 'Tap a tool to hold it'], ['🎒 🔨 🧰 🧊', 'Pack and crafting · build · tackle box · esky'], ['🗺️ 📓 ⏸', 'Map · journal · pause'], ['In a boat', 'Left thumb: up to go, down to slow, sideways to steer'], ['A fish on', 'Hold ⚔️ to reel. Left thumb leans the rod'], ['While building', '✅ place · ↻ rotate · ✕ stop']].map(r => '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td></tr>').join('') + '</table>';
}

export { IS_TOUCH, TX_RULES, tx, TB, tbtn, audioWake, initTouch, goFullscreen, touchUsable, touchAction, _tState, updateTouch, touchHelpHTML };
