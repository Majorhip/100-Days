// What the camp shows on screen: the smokehouse page, your skills, and the line under the tide that says which meal is
// helping you and what the sounder sees. What happens when you click is in src/player/crafts.js.
import { G, R } from '../state.js';
import { FISH } from '../data/fish.js';
import { SKILLS, SMOKE, PERKS, skillLevel, canSmoke } from '../game/camp.js';
import { freshWord } from '../game/esky.js';
import { smokeIn, smokeOut, smokeLight } from '../player/crafts.js';
import { holdAt } from '../world/spots.js';
import { seaDepth } from '../world/sea.js';
import { inv } from '../player/inventory.js';
import { closeBtn, renderPanel } from './panels.js';

const row = (q, btn) => '<div class="rec"><span class="ric">' + FISH[q.id].e + '</span><div class="rt"><b>' + FISH[q.id].n + '</b><div class="rd">' + q.cm + ' cm · ' + freshWord(q) + '</div></div>' + btn + '</div>';
const btn = (a, i, words, ok = true) => '<button data-a="' + a + '" data-id="' + i + '"' + (ok ? '' : ' disabled') + '>' + words + '</button>';
R.smokePage = s => {
  const d = s.d, busy = d.left > 0, raw = d.fish.some(q => !q.smoked), can = G.esky.map((q, i) => [q, i]).filter(([q]) => canSmoke(q));
  let h = closeBtn + '<h2>💨 Smokehouse</h2><p class="center">' + (busy ? 'Smoking. Ready in <b>' + Math.ceil(d.left) + (d.left > 1 ? ' hours' : ' hour') + '</b>.' : raw ? 'Ready to light.' : d.fish.length ? '<b>Done!</b> It smells wonderful.' : 'Hang up to ' + SMOKE.room + ' fish. Smoked fish never goes off, and Jo pays a quarter more.') + '</p><div class="cols"><div class="col"><h3>In the smoke (' + d.fish.length + ' of ' + SMOKE.room + ')</h3><div class="recipes">';
  h += d.fish.map((q, i) => row(q, busy ? '' : btn('smokeout', i, 'Take out'))).join('') || '<p class="dim">Empty</p>'; h += '</div>';
  if (raw && !busy) h += '<div class="menu"><button class="big" data-a="smokelight"' + (inv('wood') >= SMOKE.wood ? '' : ' disabled') + '>🔥 Light it <small>(' + SMOKE.wood + ' 🪵, you have ' + inv('wood') + ')</small></button></div>';
  return h + '</div><div class="col"><h3>Your esky</h3><div class="recipes">' + (can.map(([q, i]) => row(q, btn('smokein', i, 'Hang up', !busy && d.fish.length < SMOKE.room))).join('') || '<p class="dim">No fish to smoke.</p>') + '</div></div></div>';
};
/** clicks on that page (src/ui/panels.js). False: not ours */
R.smokeClick = (a, id) => { const s = R.panelArg; if (a === 'smokein') smokeIn(s, +id); else if (a === 'smokeout') smokeOut(s, +id); else if (a === 'smokelight') smokeLight(s); else return false; renderPanel(); return true; };
/** the Stats page of the journal */
R.skillsHTML = () => '<div class="skills">' + Object.keys(SKILLS).map(id => { const n = skillLevel(id, G.skill[id]), s = SKILLS[id]; return '<div><i>' + s.e + '</i><b>' + s.n + '</b><span>' + '★'.repeat(n) + '<u>' + '★'.repeat(5 - n) + '</u></span><small>' + s.d + '</small></div>'; }).join('') + '</div>';

let el = null, was = '', t = 0;
/** every frame; it looks four times a second */
function updateCamp(dt) {
  t -= dt; if (t > 0) return; t = 0.25; if (!el) { el = document.createElement('div'); el.id = 'helping'; document.getElementById('clockbox').insertBefore(el, document.getElementById('minimap')); }
  const k = G.p.perk, out = []; if (k) out.push(PERKS[k.id].e + ' ' + PERKS[k.id].n + ': ' + Math.ceil(k.left) + ' h');
  if (R.aboard && G.boat.kind === 'tinny' && (G.own.fit || {}).sounder) { const b = R.boat.b, d = seaDepth(b.x, b.z); out.push('📟 ' + Math.max(0, d).toFixed(1) + ' m' + (holdAt(b.x, b.z)[0] > 1 ? ' · 🐟 good water' : '')); }
  const s = out.join('<br>'); if (s !== was) { el.innerHTML = s; was = s; }
}

export { updateCamp };
