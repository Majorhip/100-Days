// What fishing shows on screen (added after the migration; FISHING-PLAN.md): the power bar, the
// tension bar, the card for a catch, and the Fish page of the journal.
import { G, R } from '../state.js';
import { $ } from './dom.js';
import { FISH, FIGHT } from '../data/fish.js';
import { levelOf } from '../data/difficulty.js';
import { FISH_KINDS } from '../game/fishing.js';

let bar = null, card = null, shown = '';
const make = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; $('hud').appendChild(d); return d; };
const pct = v => (v * 100).toFixed(1) + '%';

/** the bars for the cast under way (f: R.fish), or null to hide them */
function fishUI(f) {
  const want = !f ? '' : f.phase === 'power' ? 'power' : f.phase === 'fight' ? 'fight' : '';
  if (!bar) { if (!want) return; bar = make('fishbar', '<div class="ft"></div><div class="fb"><i class="fg"></i><i class="fp"></i><i class="fm"></i></div><div class="fw"><span class="fx">🐟</span><b>🧍</b></div>'); }
  const q = s => bar.querySelector(s), k = FIGHT[levelOf(G)];
  if (want !== shown) { shown = want; bar.className = want; q('.fg').style.left = pct(k.lo); q('.fg').style.width = pct(k.hi - k.lo); }
  if (want === 'power') { q('.ft').textContent = 'Let go to throw'; q('.fp').style.width = pct(f.power); }
  if (want === 'fight') {
    const s = f.fight, tight = s.tension > k.hi, loose = s.tension < k.lo;
    const msg = tight ? '⚠️ TOO TIGHT: let go!' : loose ? '⚠️ TOO SLACK: hold to reel!' : s.mode === 'run' ? '💨 It\'s running: let go!' : s.mode === 'rest' ? '💤 It\'s tired: reel hard!' : 'Hold to reel it in';
    if (q('.ft').textContent !== msg) q('.ft').textContent = msg;
    q('.fm').style.left = pct(s.tension); q('.fx').style.left = pct((1 - s.left) * 0.88);
    bar.className = 'fight' + (tight ? ' tight' : loose ? ' loose' : s.mode === 'run' ? ' run' : '');
  }
}
/** the line under the crosshair (src/ui/hud.js) */
const fishPrompt = f => f.phase === 'bite' ? '🐟 <b>CLICK NOW!</b>' : f.phase === 'wait' || f.phase === 'nibble' ? '🎣 Waiting for a bite...' : '';

/** what you caught, until hideCatch() (it stays while you hold the fish up). r: from recordCatch() in src/game/fishing.js */
function showCatch(id, cm, r) {
  const d = FISH[id]; if (!card) card = make('fishcard', '');
  card.innerHTML = '<div class="fe">' + d.e + '</div><div class="fn">' + d.n + '</div>' + (cm ? '<div class="fc">' + cm + ' cm</div>' : '') +
    (r.first ? '<div class="fr">New in your fish book!</div>' : r.record ? '<div class="fr">Your biggest yet!</div>' : '') + '<div class="fd">' + d.d + '</div>' +
    '<div class="fv">' + (d.raw ? '+' + d.raw + ' raw fish' : '+1 rope') + '</div><div class="fk">' + (R.touch ? 'Tap 🎣' : 'Click') + ' when you\'ve had a good look</div>';
  card.className = 'on' + (d.legend ? ' legend' : '');
}
function hideCatch() { if (card) card.className = ''; }

const WHERE = { mirror: 'Mirror Lake', pond: 'The pond', oasis: 'The oasis', sea: 'The sea', ice: 'The ice hole' };
const whereOf = d => d.water.length > 2 ? 'Any lake' : d.water.map(w => WHERE[w]).join(' · ');
/** the Fish page of the journal: "???" until you catch one */
function fishHTML() {
  const book = G.fish || {}, n = FISH_KINDS.filter(k => book[k]).length;
  return '<p class="dim">Fish caught: <b>' + n + ' / ' + FISH_KINDS.length + '</b>. Different fish bite in different water, and at different times of day.</p><div class="badges">' + FISH_KINDS.map(k => {
    const d = FISH[k], c = book[k];
    if (!c) return '<div class="badge"><span>❔</span><b>???</b><small>' + (d.legend ? 'A legend. Some say it\'s only a story...' : whereOf(d)) + '</small></div>';
    return '<div class="badge got"><span>' + d.e + '</span><b>' + d.n + '</b><small>Biggest ' + c.best + ' cm · caught ' + c.n + '<br>' + whereOf(d) + '</small></div>';
  }).join('') + (book.boot ? '<div class="badge got"><span>🥾</span><b>Old Boot</b><small>Caught ' + book.boot.n + '</small></div>' : '') + '</div>';
}

export { fishUI, fishPrompt, showCatch, hideCatch, fishHTML };
