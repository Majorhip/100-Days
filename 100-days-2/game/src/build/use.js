// Using structures: roofs, prompts, fire (empty / loaded / lit), fuel.

import './placement.js';   // load order: runs after this
import { dist2 } from '../core/math.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { biomeAt } from '../world/terrain.js';
import { puff } from '../world/sky.js';
import { BUILD_BY_ID } from '../data/buildings.js';
import { inv, give, take } from '../player/inventory.js';
import { drinkHere } from '../player/health.js';
import { key } from '../player/targeting.js';
import { ROOFS, cellKey } from './structures.js';
import { trySleep } from './sleep.js';
import { hint, toast } from '../ui/hud.js';
import { openPanel } from '../ui/panels.js';


/* ---------- using structures ---------- */
function isRoofed(x, z) { return ROOFS.has(cellKey(x, z)); }
function structPrompt(s) {
  const d = s.d, x = '  <span class="dim">' + key('X') + ' take apart</span>';
  switch (s.k) {
    case 'campfire': return key('E') + (d.lit ? ' Campfire — cook / add fuel (' + d.fuel.toFixed(1) + 'h left)' : ' Campfire — add fuel and light');
    case 'swag': return key('E') + ' Sleep  <span class="dim">' + key('X') + ' roll it up</span>';
    case 'table': return key('E') + ' Clean fish' + x;
    case 'smokehouse': return key('E') + (d.left > 0 ? ' Smokehouse: ready in ' + Math.ceil(d.left) + ' h' : d.fish.length && d.fish.every(q => q.smoked) ? ' Smokehouse: <b>done!</b>' : ' Smokehouse') + x;
    case 'baittank': return key('E') + ' Bait tank (' + (d.n || 0) + ' mullet)' + x;
    case 'landing': return key('E') + ' Your jetty' + x;
    case 'shelter': case 'bed': return key('E') + ' Sleep' + x;
    case 'chest': return key('E') + ' Open Chest' + x;
    case 'collector': case 'tank': return key('E') + ' Drink (' + Math.floor(d.water) + ' drinks stored)' + x;
    case 'garden': return (d.berries > 0 ? key('E') + ' Pick ' + d.berries + ' berries' : '🌱 Berry Garden — growing...') + x;
    default: return BUILD_BY_ID[s.k].n + x;
  }
}
function useStructure(s) {
  switch (s.k) {
    case 'campfire': openPanel('fire', s); break;
    case 'chest': openPanel('chest', s); break;
    case 'smokehouse': openPanel('smoke', s); break;
    case 'table': openPanel('esky'); break;
    case 'landing': R.useLanding(s); break;
    case 'baittank': R.useBaitTank(s); break;
    case 'shelter': case 'bed': case 'swag': trySleep(s); break;
    case 'collector': case 'tank': if (s.d.water >= 1) { s.d.water -= 1; drinkHere(34); } else { hint('It is empty. It fills when it rains.'); sfx('deny'); } break;
    case 'garden': if (s.d.berries > 0) { give('berries', s.d.berries); s.d.berries = 0; s._g.userData.berries.visible = false; sfx('pickup'); } else hint('The berries are still growing. Check back tomorrow.'); break;
  }
}
function lightFire(s) {
  if (s.d.fuel <= 0) { hint('Add some sticks or wood first.'); sfx('deny'); return; }
  if ((G.weather === 'rain' || G.weather === 'storm') && !isRoofed(s.x, s.z) && biomeAt(s.x, s.z) !== 'snow') { hint('It\'s too wet! Build a roof over the fire.'); sfx('deny'); return; }
  s.d.lit = true; s._g.userData.flame.visible = true; sfx('ignite'); puff(s.x, s.y + 0.5, s.z, 0xffa040, 8, { size: 0.15, up: 3 });
  if (!G.flags.fireLit) { G.flags.fireLit = true; }
}
function douse(s, why) { s.d.lit = false; s._g.userData.flame.visible = false; if (dist2(s.x, s.z, G.p.x, G.p.z) < 25 && !R.sleeping) { sfx('hiss'); toast(why, 'warn'); } puff(s.x, s.y + 0.5, s.z, 0x888888, 6, { size: 0.3, up: 2.5, g: -1 }); }
function addFuel(s, id) {
  if (inv(id) < 1) return; if (s.d.fuel >= 11.5) { hint('The fire can\'t hold any more fuel.'); return; }
  take(id, 1); s.d.fuel = Math.min(12, s.d.fuel + (id === 'wood' ? 3 : 0.75)); sfx('thunk');
}

export { isRoofed, structPrompt, useStructure, lightFire, douse, addFuel };
