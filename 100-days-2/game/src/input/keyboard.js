// Keyboard and mouse input, pointer lock, hotbar selection.

import '../player/fishing.js';   // load order: runs after this
import { clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { audioInit, sfx } from '../audio/audio.js';
import { ITEMS, HOTBAR } from '../data/items.js';
import { bestTool, switchTool, slotTools, slotTool, pickTool, allTools, heldId } from '../player/inventory.js';
import { quickEat, drinkCanteen } from '../player/health.js';
import { refreshViewModel } from '../player/viewmodel.js';
import { primaryAction, interact } from '../player/targeting.js';
import { stopFishing, tryCast } from '../player/fishing.js';
import { cancelBuild, tryDismantle } from '../build/placement.js';
import { hint } from '../ui/hud.js';
import { openPanel, closePanel, switchInvTab } from '../ui/panels.js';


/* ---------- input ---------- */
function setupInput(canvas) {
  window.addEventListener('keydown', e => {
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return; R.keys[e.code] = true; audioInit();
    if (!R.started) return;
    if (e.code === 'Escape' && R.camUp()) { R.camDown(); return; }   // (the camera: src/ui/camera.js)
    if (e.code === 'Escape') { if (R.build) { cancelBuild(); return; } if (R.panel) { if (R.panel !== 'pause' || !document.pointerLockElement) closePanel(); } else if (!R.cinematic && !R.sleeping) openPanel('pause'); return; }
    if (R.panel) {
      const invP = R.panel === 'inv' || R.panel === 'craft' || R.panel === 'build';
      if (invP && (e.code === 'Tab' || e.code === 'KeyI')) switchInvTab('inv');
      else if (invP && e.code === 'KeyC') switchInvTab('craft');
      else if (invP && e.code === 'KeyB') switchInvTab('build');
      else if (e.code === 'KeyE' && invP) closePanel();
      else if ((e.code === 'Tab' || e.code === 'KeyI' || e.code === 'KeyE') && (R.panel === 'fire' || R.panel === 'chest' || R.panel === 'smoke')) closePanel(); else if ((e.code === 'KeyJ' || e.code === 'KeyN') && R.panel === 'journal') closePanel(); else if (e.code === 'KeyM' && R.panel === 'map') closePanel(); else if (e.code === 'KeyQ' && R.panel === 'tackle') closePanel();
      else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') && R.panelNext) R.panelNext();
      return;
    }
    if (R.cinematic || R.sleeping) return;
    if (R.fishKey && R.fishKey(e.code)) return;   // a fish on the measuring mat: src/player/fishing.js
    switch (e.code) {
      case 'KeyV': R.camKey(); break;
      case 'KeyE': interact(); break;
      case 'Tab': case 'KeyI': openPanel('inv'); break;
      case 'KeyC': if (R.diveKey && R.diveKey()) break; if (R.build) cancelBuild(); openPanel('craft'); break;
      case 'KeyB': if (R.build) cancelBuild(); else openPanel('build'); break;
      case 'KeyJ': openPanel('journal'); break;
      case 'KeyM': openPanel('map'); break;
      case 'KeyN': R.jTab = 'tides'; openPanel('journal'); break;   // the forecast
      case 'KeyQ': openPanel('tackle'); break;
      case 'KeyZ': if (R.trollKey) R.trollKey(); break;
      case 'KeyF': quickEat(); break;
      case 'KeyG': drinkCanteen(); break;
      case 'KeyK': openPanel('esky'); break;
      case 'KeyR': if (R.camUp()) { R.camZoom(1); break; } if (R.build) R.build.rot = (R.build.rot + 1) % 4; break;
      case 'KeyX': if (R.build) cancelBuild(); else tryDismantle(); break;
      case 'KeyT': {
        const lights = slotTools('torch'), i = G.p.held === 'torch' ? lights.indexOf(slotTool('torch')) : -1;
        if (!lights.length) break;
        if (R.swim) { hint('You need both hands to swim.'); sfx('deny'); break; }
        if (i < 0) G.p.held = 'torch'; else if (i + 1 < lights.length) pickTool(lights[i + 1]); else { G.p.held = 'hands'; if (lights.length > 1) pickTool(lights[0]); }
        refreshViewModel(); break;
      }
      default: if (e.code.startsWith('Digit')) { const i = +e.code.slice(5) - 1; if (i >= 0 && i < HOTBAR.length) selectSlot(HOTBAR[i]); }
    }
  });
  window.addEventListener('keyup', e => { R.keys[e.code] = false; });
  window.addEventListener('blur', () => { R.keys = {}; });
  canvas.addEventListener('mousedown', e => {
    audioInit(); if (!R.started || R.panel) return;
    if (!document.pointerLockElement && !R.dragLook) { lockPointer(); return; }
    if (e.button === 0) { R.mouseDown = true; R.dragMoved = 0; if (!R.dragLook) primaryAction(); else { if (G.p.held === 'rod' && !R.camUp() && !R.fish && !R.build && !R.cinematic && !R.sleeping && R.started) tryCast(); R.fishPress = !!R.fish; } }
    if (e.button === 2 && R.camUp()) R.camDown(); else if (e.button === 2 && R.build) cancelBuild();
  });
  window.addEventListener('mouseup', e => { if (e.button === 0) { if (R.dragLook && R.mouseDown && R.dragMoved < 6 && !R.panel && !R.fishPress) primaryAction(); R.mouseDown = false; } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('mousemove', e => {
    if (!R.started || R.panel || R.cinematic) return;
    const locked = document.pointerLockElement === canvas;
    if (locked || (R.dragLook && R.mouseDown)) {
      const s = 0.0023 * R.sens * (R.lookK || 1); R.dragMoved += Math.abs(e.movementX) + Math.abs(e.movementY);
      G.p.yaw -= clamp(e.movementX, -120, 120) * s; G.p.pitch = clamp(G.p.pitch - clamp(e.movementY, -120, 120) * s, -1.45, 1.45);
    }
  });
  // the wheel steps through every tool you own, so both the torch and
  // the lantern, or both axes, come round in turn
  window.addEventListener('wheel', e => {
    if (!R.started || R.panel) return; if (R.camUp()) { R.camZoom(e.deltaY < 0 ? 1 : -1); return; } if (R.swim) return;
    const own = allTools(HOTBAR); let i = own.indexOf(heldId()); i = (i + (e.deltaY > 0 ? 1 : own.length - 1)) % own.length;
    if (R.fish) stopFishing(); G.p.held = pickTool(own[i]); refreshViewModel(); sfx('click');
  }, { passive: true });
  document.addEventListener('pointerlockchange', () => { R.locked = document.pointerLockElement === canvas; if (R.locked) R.lockOk = true; if (!R.locked && R.started && !R.panel && !R.cinematic && !R.dragLook && !R.suppressPause) openPanel('pause'); });
  document.addEventListener('pointerlockerror', () => { R.lockErr = (R.lockErr || 0) + 1; if (!R.lockOk && R.lockErr >= 3) { R.dragLook = true; hint('Mouse-look is blocked here: hold the left mouse button and drag to look around, or use the arrow keys.', 6); } else if (R.started && !R.panel) hint('Click the game to look around with the mouse.', 3); });
}
function lockPointer() { if (R.dragLook || R.touch) return; try { const pr = R.renderer.domElement.requestPointerLock(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { R.dragLook = true; } }
function selectSlot(s) {
  if (!bestTool(s)) { hint('You don\'t have that tool yet.'); return; }
  if (R.swim && s !== 'hands') { hint('You need both hands to swim.'); sfx('deny'); return; }
  // choosing the slot you already hold switches to your next tool of
  // that kind: the torch and the crystal lantern, the stone and iron axes...
  const next = G.p.held === s ? switchTool(s) : null;
  if (R.fish) stopFishing(); G.p.held = s; refreshViewModel(); sfx('click');
  if (next) hint(ITEMS[next].n + ' — choose this slot again to switch.', 2.5);
}

export { setupInput, lockPointer, selectSlot };
