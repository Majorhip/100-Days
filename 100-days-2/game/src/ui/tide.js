// The line under the clock that says what the tide is doing, and how fast the boat is going.
import { G, R } from '../state.js';
import { nextTurn } from '../game/tide.js';
import { hourStr } from './hud.js';

let el = null, was = '';
function updateTide() {
  if (!el) { el = document.createElement('div'); el.id = 'tide'; const c = document.getElementById('clockbox'); c.insertBefore(el, document.getElementById('minimap')); }
  const t = nextTurn(G.day, G.hour), s = '🌊 ' + (t.high ? '▲ high' : '▼ low') + ' at ' + hourStr(Math.round(t.hour * 2) / 2 % 24) + (R.touch ? '' : ' <kbd>N</kbd>') + (!R.aboard ? '' : '<br>' + (G.boat.kind === 'kayak' ? '🛶 ' : '🛥️ ') + Math.round(Math.abs(R.boat.b.u || 0) * 3.6) + ' km/h' + (G.boat.hp ? ' · ' + G.boat.hp + ' hp<br><span id="fuel"' + (G.boat.fuel <= 5 ? ' class="low"' : '') + '>⛽ ' + (G.boat.fuel > 9 ? Math.round(G.boat.fuel) : (Math.ceil(G.boat.fuel * 10) / 10).toFixed(1)) + ' of ' + R.tankSize() + ' L</span>' : ''));
  if (s !== was) { el.innerHTML = s; was = s; }
}

export { updateTide };
