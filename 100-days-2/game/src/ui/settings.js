// How to play and the settings panel.

import './panels.js';   // load order: runs after this
import { G, R } from '../state.js';
import { setVolume } from '../audio/audio.js';
import { GFXQ } from '../gfx/quality.js';
import { GFX } from '../gfx/textures.js';
import { saveSettings } from '../save.js';
import { setQuality } from '../boot.js';
import { touchHelpHTML } from '../input/touch.js';

function helpHTML() {
  if (R.touch) return touchHelpHTML() + '<p><b>Staying alive:</b> keep ❤️ health, 🍗 food, 💧 water and 😴 rest up. If health hits zero you black out and drop your pack.</p><p><b>Sleep</b> in a shelter or a bed about every second night. You have to be tired first.</p>';
  return '<table class="help">' + [['W A S D', 'Walk'], ['Mouse', 'Look around'], ['Arrow keys', 'Look around (no mouse needed)'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['Left click', 'Chop, mine, fish'], ['V', 'Camera (Mags lends you one)'], ['E', 'Pick up, talk, use, open, drink'], ['1 – 5  or  mouse wheel', 'Switch tool'], ['TAB', 'Your pack'], ['C', 'Craft tools and gear'], ['B', 'Build things in the world'], ['F', 'Quick-eat the best food'], ['G', 'Drink from canteen'], ['T', 'Hold your torch'], ['Q', 'Tackle box: lures and line'], ['A and D, with a fish on', 'Lean the rod: follow the big arrow'], ['W A S D, in a kayak', 'Paddle (your rod goes away)'], ['Z, in a boat', 'Tow lures, or wind them in'], ['K', 'The esky: your catch'], ['M', 'Map'], ['N', 'Weather and tides, 5 days ahead'], ['J', 'Journal'], ['X', 'Take apart something you built'], ['Esc', 'Pause and settings']].map(r => '<tr><td><kbd>' + r[0] + '</kbd></td><td>' + r[1] + '</td></tr>').join('') + '</table>' +
    '<p><b>Staying alive:</b> keep ❤️ health, 🍗 food, 💧 water and 😴 rest up. If food or water hit zero you lose health. If health hits zero you black out and drop your pack.</p><p><b>Sleep</b> in a shelter or a bed about every second night. You have to be tired first. If you never sleep, you drop where you stand.</p><p><b>Hands:</b> you can\'t fish while you swim or paddle. Both take two hands.</p><p><b>Fishing:</b> hold the left button to throw. A lure needs its own rhythm: the tackle box says how. When a fish runs or jumps, let go. When it dives for the snags, hold on.</p><p><b>Money:</b> keep your fish on ice and sell them to Jo at the co-op, from 6 am to 6 pm (Sundays only until 10 am). The board outside shows today\'s prices. Nev sells boats and motors, Old Mick sells bait and lures.</p><p><b>Camp:</b> four walls and a roof make a hut, and you sleep better in it. Fly screens or a fire keep mosquitoes off.</p><p><b>Making tackle:</b> look for wire, shells and feathers on the beach. Press C to make lures.</p>';
}
function settingsHTML() {
  return '<div class="settings"><label>🖱️ Mouse speed <input type="range" min="0.3" max="2.5" step="0.1" value="' + R.sens + '" data-a="set" data-id="sens"></label>' +
    '<label>🔊 Volume <input type="range" min="0" max="1" step="0.05" value="' + R.vol + '" data-a="set" data-id="vol"></label>' +
    '<label>🎵 Music <input type="checkbox" ' + (R.music ? 'checked' : '') + ' data-a="set" data-id="music"></label>' +
    '<label>🖥️ Graphics <select data-a="set" data-id="quality">' +
      // Auto : the game steps down while it runs slowly; picking a level turns it off
      '<option value="0" ' + (!R.gfxManual ? 'selected' : '') + '>Auto (now ' + GFXQ[R.quality].n + ')</option>' +
      [1, 2, 3, 4].map(q => '<option value="' + q + '" ' + (R.gfxManual && R.quality === q ? 'selected' : '') + '>' + GFXQ[q].n + '</option>').join('') + '</select></label>' +
    (R.touch ? '' : '<label>👀 Look mode <select data-a="set" data-id="look"><option value="lock" ' + (!R.dragLook ? 'selected' : '') + '>Mouse look (click to lock)</option><option value="drag" ' + (R.dragLook ? 'selected' : '') + '>Click and drag to look</option></select></label>') + '<button data-a="about">ℹ️ About</button></div>';
}
function bindSetting(el) {
  const id = el.dataset.id; el.onclick = e => e.stopPropagation();
  const apply = () => {
    if (id === 'sens') R.sens = +el.value; if (id === 'vol') setVolume(+el.value); if (id === 'music') R.music = el.checked;
    if (id === 'quality') {
      if (+el.value === 0) { R.gfxManual = false; R.gfxTuned = false; GFX.fpsT = 0; GFX.fpsN = 0; }   // Auto: watch the frame rate again
      else { setQuality(+el.value); R.gfxManual = true; }
    } if (id === 'look') R.dragLook = el.value === 'drag';
    saveSettings();
  };
  el.oninput = apply; el.onchange = apply;
}
function bindSettingsInputs(root) { root.querySelectorAll('[data-a="set"]').forEach(bindSetting); }

export { helpHTML, settingsHTML, bindSetting, bindSettingsInputs };
