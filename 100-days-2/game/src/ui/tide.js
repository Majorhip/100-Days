// The line under the clock that says what the tide is doing, and how fast the boat is going.
import { G, R } from '../state.js';
import { nextTurn, tideTable, nextBigTide, tideRange } from '../game/tide.js';
import { seasonAt } from '../game/season.js';
import { waterAt, keenAt } from '../game/fishing.js';
import { BOATS } from '../data/boats.js';
import { hourStr } from './hud.js';

let el = null, was = '';
function updateTide() {
  if (!el) { el = document.createElement('div'); el.id = 'tide'; const c = document.getElementById('clockbox'); c.insertBefore(el, document.getElementById('minimap')); }
  const t = nextTurn(G.day, G.hour), s = '🌊 ' + (t.high ? '▲ high' : '▼ low') + ' at ' + hourStr(Math.round(t.hour * 2) / 2 % 24) + (!R.aboard ? '' : '<br>' + (G.boat.kind === 'kayak' ? '🛶 ' : '🛥️ ') + Math.round(Math.abs(R.boat.b.u || 0) * 3.6) + ' km/h' + (G.boat.hp ? ' · ' + G.boat.hp + ' hp<br><span id="fuel"' + (G.boat.fuel <= 5 ? ' class="low"' : '') + '>⛽ ' + (G.boat.fuel > 9 ? Math.round(G.boat.fuel) : (Math.ceil(G.boat.fuel * 10) / 10).toFixed(1)) + ' of ' + BOATS.tinny.tank + ' L</span>' : ''));
  if (s !== was) { el.innerHTML = s; was = s; }
}
/** the Tides page of the journal: three days of highs and lows, the next very big one, and the time of year */
function tidesHTML() {
  const big = nextBigTide(G.day), when = big - G.day, s = seasonAt(G.day), deg = waterAt(s.water, 'river', G.hour), keen = keenAt('barra', deg);
  const row = d => '<tr><td>' + (d === G.day ? 'Today' : d === G.day + 1 ? 'Tomorrow' : 'Day ' + d) + '</td><td>' + tideTable(d).map(t => '<span class="tide ' + (t.high ? 'hi' : 'lo') + (d === G.day && t.hour < G.hour ? ' past' : '') + '">' + (t.high ? '▲' : '▼') + ' ' + hourStr(t.hour) + ' <small>' + (t.y >= 0 ? '+' : '−') + Math.abs(t.y).toFixed(1) + ' m</small></span>').join('') + '</td></tr>';
  return '<p class="dim">Fish bite best when the water is moving, between a high and a low.</p><table class="stats tides">' + [0, 1, 2].map(i => row(G.day + i)).join('') + '</table>' +
    (big === null ? '' : '<p>🌕 ' + (when === 0 ? '<b>Very big tides today.</b> The low one uncovers a lot of sand.' : 'Next very big tides: <b>Day ' + big + '</b> (in ' + when + (when === 1 ? ' day' : ' days') + ').') + '</p>') + '<p>🌿 The season: <b>' + s.n + '</b>. About ' + Math.round(s.day) + '° by day and ' + Math.round(s.night) + '° at night.</p><p>🌡️ The river is <b>' + Math.round(deg) + '°</b> now. ' + (keen < 0.25 ? 'Barra are half asleep.' : keen < 0.7 ? 'Barra are waking up.' : 'Barra are wide awake!') + '</p>';
}

export { updateTide, tidesHTML };
