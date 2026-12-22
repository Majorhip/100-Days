// The season report card: three short pages after a hundred days, and again whenever you like from the journal. Nothing on it
// is a mark out of ten. The numbers come from src/game/ending.js. It asks R nothing; src/world/finale.js shows it.
import { G, R } from '../state.js';
import { LAST_WORDS } from '../data/story-words-end.js';
import { seasonCard } from '../game/ending.js';
import { showMessage } from './panels.js';
import { esc } from './hud.js';
import { sfx } from '../audio/audio.js';

const row = (icon, words, n) => '<div class="srow"><i>' + icon + '</i><span>' + words + '</span><b>' + n + '</b></div>';
/** the pages, as [title, html] */
function seasonPages() {
  const c = seasonCard(G, Object.keys(G.reef.met || {}).length + Object.keys(G.wild.met || {}).length), top = c.big.slice(0, 4), one = (n, a, b) => n === 1 ? a : b;
  const fish = row('🐟', 'Kinds of fish', c.kinds + ' of ' + c.all) + row('🎣', 'Fish landed', c.caught) + row('🌊', 'Fish let go', c.freed) + (top.length ? '<h4>Your biggest</h4>' + top.map(q => row('📏', esc(q.n), Math.round(q.cm) + ' cm')).join('') : '');
  const rest = (c.line ? row('🧵', 'Old line picked up', c.line) : '') + (c.seen ? row('🐢', 'Animals you met', c.seen) : '') + (c.cups ? row('🏆', one(c.cups, 'Comp won', 'Comps won'), c.cups) : '') + row('🥪', 'Food the Mayor stole', c.buns) + (c.turtle ? row('💚', 'You named a turtle', esc(c.turtle)) : '') + (c.boat ? row('⚓', 'You named a boat', esc(c.boat)) : '') + (c.town ? row('🪧', 'You live in', esc(c.town)) : '') + (c.done.length ? '<h4>Stories you finished</h4><p>' + c.done.join('<br>') + '</p>' : '');
  const said = ['Ray', 'Jo', 'Mick', 'Nev'], more = ['Mags', 'Kai', 'Mayor', 'Scout'], words = l => l.map(k => '<div class="ssay"><b>' + (k === 'Mayor' ? 'The Mayor' : k) + '</b><span>' + esc(LAST_WORDS[k]) + '</span></div>').join('');
  return [['🎣 Your hundred days', fish], ['🌴 And the rest', rest], ['💬 What they say about you', words(said)], ['💬 And the others', words(more)]];
}
/** one page after another; then() at the end */
function showSeason(then) { const p = seasonPages(), go = i => { if (i >= p.length) { if (then) then(); return; } sfx('page'); showMessage(p[i][0], '<div class="season">' + p[i][1] + '</div>', () => go(i + 1), i < p.length - 1 ? 'Next' : 'Keep playing'); }; go(0); }
R.showSeason = showSeason;

export { seasonPages, showSeason };
