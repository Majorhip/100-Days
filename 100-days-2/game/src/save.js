// Saving and loading: settings, the game save, merging old saves, restoring the world.

import './ui/settings.js';   // load order: runs after this
import { SAVE_KEY, SAVE_VERSION, MAP_VERSION } from './core/constants.js';
import { newGameState, G, R } from './state.js';
import { applyNodeState } from './world/gathering.js';
import { groundAt } from './player/movement.js';
import { rebuildStructures } from './build/structures.js';
import { refreshPack } from './player/pack.js';
import { fogArr, fogSave } from './ui/map.js';
import { keepBackup } from './backups.js';   // backup saves

function saveSettings() { try { localStorage.setItem(SAVE_KEY + '_set', JSON.stringify({ sens: R.sens, vol: R.vol, music: R.music, quality: R.quality, drag: R.dragLook, gfxV: 2, gfxManual: !!R.gfxManual })); } catch (e) { } }
function loadSettings() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY + '_set') || 'null'); if (s) { R.sens = s.sens || 1; R.vol = s.vol === undefined ? 0.7 : s.vol; R.music = s.music !== false; R.quality = s.gfxV ? (s.quality || 3) : (s.quality === 1 ? 1 : 3); R.gfxManual = !!s.gfxManual; R.dragLook = !!s.drag; } } catch (e) { } }


/* ---------- save / load ---------- */
function saveGame() {
  if (!R.started) return;
  fogSave(); G.p.y = Math.max(G.p.y, groundAt(G.p.x, G.p.z));
  const json = JSON.stringify(G, (k, v) => k[0] === '_' ? undefined : v);
  R.memSave = json;
  try { keepBackup(localStorage.getItem(SAVE_KEY), G.day); localStorage.setItem(SAVE_KEY, json); } catch (e) { }
  R.lastSave = R.t;
}
function readSave() {
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { }
  raw = raw || R.memSave; if (!raw) return null;
  try { const s = JSON.parse(raw); if (!s || s.v !== SAVE_VERSION) return null; return s; } catch (e) { return null; }
}
function mergeSave(s) {
  if (s.map !== MAP_VERSION) { s.nodeState = {}; s.map = MAP_VERSION; }   // saved on an older map: what was picked or cut down has grown back, because the numbers of the trees have changed
  const d = newGameState();
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  for (const k of ['p', 'stats', 'story', 'tackle', 'box', 'skill', 'camp']) for (const q in d[k]) if (s[k][q] === undefined) s[k][q] = d[k][q];
  return s;
}
/** bring the already-built world in line with a loaded save */
function applyWorldState() {
  applyNodeState(); if (R.clearRoom) R.clearRoom(); rebuildStructures();   /* (src/world/museum.js: an old camp where the big room now stands) */ refreshPack();
  R.fog = null; fogArr();
}

export { saveSettings, loadSettings, saveGame, readSave, mergeSave, applyWorldState };
