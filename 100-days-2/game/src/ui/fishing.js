// What fishing shows on screen: the power bar, the rhythm bar, the tension bar, the measuring card for a catch,
// the tackle box, and the Fish page of the journal.
import { G, R } from '../state.js';
import { $ } from './dom.js';
import { FISH, SPOTS } from '../data/fish.js';
import { LURES, LINES, RIGS, isBait } from '../data/lures.js';
import { band } from '../game/fight.js';
import { levelOf } from '../data/difficulty.js';
import { FISH_KINDS, bestTimes } from '../game/fishing.js';
import { have, ifWrong } from '../game/limits.js';
import { worth } from '../game/money.js';

let bar = null, arrows = null, card = null, chip = null, shown = '', chipWas = '';
const make = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; $('hud').appendChild(d); return d; };
const pct = v => (v * 100).toFixed(1) + '%';
const kgText = kg => kg < 1 ? Math.round(kg * 20) * 50 + ' g' : (Math.round(kg * 10) / 10) + ' kg';

/* what the fish is doing, and what to do about it: the big word under it */
const SAY = {
  swim: ['Reel it in', 'hold'], run: ['💨 It\'s running!', 'let'], rest: ['💤 It\'s tired: reel hard!', 'hold'], leap: ['🌊 It\'s jumping!', 'let'], dive: ['🌿 It\'s diving for the snags!', 'hold'],
  shake: ['〰️ It\'s shaking its head', 'tap'], still: ['🪨 A dead weight', 'tap'], up: ['⬆️ The line is coming up!', 'let'], tight: ['⚠️ Too tight!', 'let'], loose: ['⚠️ Too slack!', 'hold']
};
const DO = { hold: '👇 HOLD', let: '✋ LET GO', tap: '👆 SHORT PULLS' };
/** the big arrow at one side: which way to lean the rod. go: -1 left, 1 right, 0 none; lean: which way it is leaning now */
function leanArrow(go, lean) {
  if (!arrows) { if (!go) return; arrows = make('leanto', '<div class="la"><i></i><b></b></div><span></span>'); }
  const c = go ? (go < 0 ? 'on left' : 'on right') + (lean === go ? ' good' : lean ? ' bad' : '') : ''; if (arrows.className === c) return;
  arrows.className = c; if (!go) return;
  arrows.querySelector('b').textContent = R.touch ? '' : go < 0 ? 'A' : 'D'; arrows.querySelector('span').textContent = lean === go ? '👍 Keep leaning!' : lean ? 'Other way!' : 'Lean the rod';
}
/** the bars for the cast under way (f: R.fish), or null to hide them */
function fishUI(f) {
  const want = !f ? '' : f.phase === 'power' || f.phase === 'work' || f.phase === 'fight' ? f.phase : '';
  if (!bar) { if (!want) return; bar = make('fishbar', '<div class="ft"></div><div class="fdo"></div><div class="fb"><i class="fg"></i><i class="fp"></i><i class="fm"></i></div><div class="fw"><span class="fx">🐟</span><b>🧍</b></div>'); }
  const q = s => bar.querySelector(s), k = band(f && f.fight, levelOf(G)), say = msg => { if (q('.ft').textContent !== msg) q('.ft').textContent = msg; };
  if (want !== shown) { shown = want; bar.className = want; q('.fg').style.left = pct(k.lo); q('.fg').style.width = pct(k.hi - k.lo); if (want !== 'fight') leanArrow(0); }
  if (want === 'power') { say('Let go to throw'); q('.fp').style.width = pct(f.power); }
  if (want === 'work') {
    const s = f.w.score; q('.fp').style.width = pct(s); bar.className = 'work' + (f.chase ? ' chase' : s >= 0.45 ? ' good' : '');
    say(f.chase ? '👀 Something\'s following it!' : LURES[f.lure].e + ' ' + (s > 0.75 ? 'It looks alive!' : s >= 0.45 ? 'That\'s the rhythm' : LURES[f.lure].how));
  }
  if (want === 'fight') {
    const s = f.fight, m = s.mode, tight = s.tension > k.hi && m !== 'dive', loose = s.tension < k.lo && m !== 'leap' && m !== 'run';
    const [what, act] = SAY[m === 'leap' && s.rise > 0 ? 'up' : m === 'leap' || m === 'dive' ? m : tight ? 'tight' : loose ? 'loose' : m]; say(what);
    if (q('.fdo').textContent !== DO[act]) { q('.fdo').textContent = DO[act]; q('.fdo').className = 'fdo ' + act; }
    q('.fm').style.left = pct(s.tension); q('.fx').style.left = pct(Math.max(0, 1 - s.left) * 0.88);
    leanArrow(m === 'run' || m === 'dive' ? -s.dir : 0, f.lean);   // away from the way the fish is pulling
    bar.className = 'fight' + (tight || m === 'dive' && s.tension > k.hi ? ' tight' : loose ? ' loose' : m === 'run' || m === 'leap' || m === 'dive' ? ' run' : '');
  }
}
/** the line under the crosshair (src/ui/hud.js) */
const fishPrompt = f => f.phase === 'bite' ? '<b class="now">🐟 CLICK NOW!</b>' : f.phase === 'wait' || f.phase === 'nibble' ? '🎣 Waiting for a bite...' : '';

/* ---------- the measuring card ---------- */
const lawText = L => !L ? '' : L.free ? 'always let it go' : (L.min && L.max ? L.min + ' to ' + L.max + ' cm' : L.min ? L.min + ' cm or more' : L.max ? 'up to ' + L.max + ' cm' : 'any size') + ' · ' + (L.take === 1 ? 'only 1' : 'up to ' + L.take);
/** a fish on the mat, until hideCatch(). r: from recordCatch(); may: from mayKeep() */
function showCatch(id, cm, kg, r, may, level) {
  const d = FISH[id], L = d.legal; if (!card) { card = make('fishcard', ''); card.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { e.stopPropagation(); R.fishKey(b.dataset.k); } }); }
  let mat = '';
  if (cm) {
    const full = Math.max(cm, L.min || 0, L.max || 0) * 1.12, at = v => pct(v / full), marks = [], step = full > 160 ? 50 : 10; for (let q = step; q < full; q += step) marks.push('<i style="left:' + at(q) + '">' + (full < 75 || step > 10 || q % 20 === 0 ? q : '') + '</i>');
    mat = '<div class="mat"><div class="ok" style="left:' + at(L.min || 0) + ';right:' + (L.max ? pct(1 - L.max / full) : 0) + '"></div><div class="len' + (may.why === 'small' || may.why === 'big' ? ' bad' : '') + '" style="width:' + at(cm) + '"></div>' + marks.join('') + '</div><div class="law">The rule: ' + lawText(L) + '</div>';
  }
  const say = !cm ? '' : may.guest ? '🧳 It\'s your visitor\'s fish. You just helped!' : may.why === 'small' ? '❌ Too small. It has to be ' + L.min + ' cm.' : may.why === 'big' ? '❌ Too big. Over ' + L.max + ' cm goes back.' : may.why === 'limit' ? '❌ You have ' + may.n + ' already. That\'s the limit.' : may.why === 'free' ? '🏷️ A little tag, and off it goes. This kind always goes home.' : '✅ You can keep it' + (may.take < 100 ? ' (' + may.n + ' of ' + may.take + ' so far)' : '') + '<br>💰 about $' + worth({ id, cm, age: 0 }, G.day, G.glut);
  const no = may.why && ifWrong(may.why, level) === 'no', key = k => R.touch ? '' : ' <kbd>' + k + '</kbd>';
  card.innerHTML = '<div class="fn">' + d.e + ' ' + d.n + '</div>' + (cm ? '<div class="fc">' + cm + ' cm · ' + kgText(kg) + '</div>' : '') + mat + (say ? '<div class="fv' + (may.why && may.why !== 'free' ? ' bad' : '') + '">' + say + '</div>' : '') +
    (r.first ? '<div class="fr">New in your fish book!</div>' : r.record ? '<div class="fr">Your biggest yet!</div>' : '') + '<div class="fd">' + d.d + '</div>' +
    '<div class="fk">' + (may && (may.why === 'free' || may.guest) ? '' : '<button data-k="KeyE"' + (no ? ' class="off"' : '') + '>' + (cm ? '🧊 Keep' : '🥾 Take the lace') + key('E') + '</button>') + '<button data-k="KeyR">' + (cm ? '🌊 Let it go' : '🌊 Throw it back') + key('R') + '</button></div>';
  card.className = 'on' + (R.touch || R.dragLook ? ' tap' : '');
}
function hideCatch() { if (card) card.className = ''; }

/* ---------- the tackle box ---------- */
/** the little line that says what is tied on, while you hold the rod */
function updateTackle() {
  if (!chip) { chip = make('tackle', ''); chip.onclick = e => { e.stopPropagation(); if (R.openTackle) R.openTackle(); }; }
  const on = G.p.held === 'rod' && !(R.fish && R.fish.phase !== 'power') && !R.build, s = on ? ((G.box.mine || {})[G.tackle.lure] ? '✋ ' : '') + LURES[G.tackle.lure].e + ' ' + LURES[G.tackle.lure].n + (isBait(G.tackle.lure) && RIGS[G.tackle.rig] && G.tackle.rig !== 'float' ? ' (' + RIGS[G.tackle.rig].n.toLowerCase() + ')' : '') + ' ×' + (G.box.lures[G.tackle.lure] || 0) + ' · 🧵 ' + LINES[G.tackle.line].n + (R.touch ? ' ⚙️' : ' <kbd>Q</kbd>') : '';
  if (s !== chipWas) { chip.innerHTML = s; chip.className = on ? 'on' : ''; chipWas = s; }
}
function tackleHTML() {
  const own = G.box.mine || {}, one = (act, id, d, small, now, n, get = 'Old Mick sells these.') => '<div class="lure' + (now ? ' sel' : '') + (n ? '' : ' none') + '" data-a="' + act + '" data-id="' + id + '"><span>' + d.e + '</span><div><b>' + d.n + (n > 1 ? ' ×' + n : '') + '</b><small>' + (n ? small : small + '<br><b>' + get + '</b>') + '</small></div></div>';
  return '<h2>🧰 Tackle box</h2><h3>What to tie on</h3><div class="lures">' + Object.keys(LURES).map(id => one('lure', id, LURES[id], LURES[id].how + '<br><i>' + LURES[id].for + '</i>' + (own[id] ? '<br><b>✋ ' + own[id] + ' you made. Fish like it more.</b>' : ''), G.tackle.lure === id, G.box.lures[id] || 0, LURES[id].live ? 'Throw a cast net.' : undefined)).join('') +
    '</div><h3>Which line</h3><div class="lures">' + Object.keys(LINES).map(id => one('line', id, { e: '🧵', n: LINES[id].n + ' (' + LINES[id].kg + ' kg)' }, LINES[id].d, G.tackle.line === id, G.box.lines[id] || 0)).join('') +
    '</div><h3>How to tie on bait</h3><div class="lures">' + Object.keys(RIGS).map(id => one('rig', id, RIGS[id], RIGS[id].d, (G.tackle.rig || 'float') === id, G.box.rigs[id] || 0, 'Make it once (press C).')).join('') + '</div>';
}

/* ---------- the Fish page of the journal: "???" until you catch one ---------- */
const whereOf = d => d.pot ? 'Crab pots, in the mangroves' : Object.keys(d.spots).filter(s => d.spots[s] >= 2).map(s => SPOTS[s].n).join(' · ');
function fishHTML() {
  const book = G.fish || {}, n = FISH_KINDS.filter(k => book[k]).length, esky = G.esky;
  return '<p class="dim">Fish caught: <b>' + n + ' / ' + FISH_KINDS.length + '</b>. Different fish like different places, tides, lures and times of day.</p><div class="badges fishbook">' + FISH_KINDS.map(k => {
    const d = FISH[k], c = book[k];
    if (!c) return '<div class="badge"><span>❔</span><b>???</b><small>' + whereOf(d) + '</small></div>';
    return '<div class="badge got"><span>' + d.e + '</span><b>' + d.n + '</b><small><i>🏆 Biggest: ' + c.best + ' cm. Caught: ' + c.n + '</i><i>📍 ' + whereOf(d) + '</i><i>📏 ' + lawText(d.legal) + (have(esky, k) ? ' (you have ' + have(esky, k) + ')' : '') + '</i><i>⏰ Best: <b>' + bestTimes(k) + '</b></i><i>💡 ' + d.tip + '</i></small></div>';
  }).join('') + (book.boot ? '<div class="badge got"><span>🥾</span><b>Old Boot</b><small>Caught ' + book.boot.n + '</small></div>' : '') + '</div>';
}

export { fishUI, fishPrompt, showCatch, hideCatch, updateTackle, tackleHTML, fishHTML };
