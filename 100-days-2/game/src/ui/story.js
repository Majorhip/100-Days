// The stories on the page: "Things I've seen" in the journal, the one line at the top in the first week, and Finch's recipe.
import { G } from '../state.js';
import { NOTES, COMPS } from '../data/stories.js';
import { RECIPE } from '../data/story-words.js';
import { $ } from './dom.js';
import { esc } from './hud.js';
import { tx } from '../input/touch.js';

const PLACE = ['First', 'Second', 'Third'];
/** what a note says: most are always the same, two depend on how it went */
function noteText(id) {
  const s = G.story; if (id === 'cup') return s.cup && s.cup.place ? PLACE[s.cup.place - 1] + ' in the Creek Cup, with ' + s.cup.points + ' points. ' + (s.cup.place === 1 ? 'I beat Kai!' : 'Kai came first. He has told me nine times.') : 'I missed the Creek Cup. Kai told me all about it. It took a very long time.';
  if (id === 'turtle') return s.turtle + ' the turtle is with the vet. She is getting better. I held the torch.';
  if (id === 'town') return 'Our town has a name now: ' + s.town + '. It took eleven years to choose one.';
  if (id === 'hall') return 'Everybody slept in the hall. ' + ['Mick got home safely in the storm.', 'Mick was lost in the dark. I rang the Wren\'s bell until he found us.', 'Mick waited safely behind the big log. We found that spot together.', 'Mick was lost in the dark. Jo helped him home on the radio.'][s.is.mickhow || 0];
  if (id === 'named') return s.boat.name + ' is my boat now! Nev carved her name on the back. The crab lives on her, too.';
  if (id === 'nest') return s.turtle + ' came up the beach and laid a hundred eggs. She threw sand at Ray.';
  if (id.startsWith('r_')) { const c = COMPS[id.slice(2)], q = s.comps[id.slice(2)] || {}; return PLACE[(q.place || 3) - 1] + ' in the ' + c.n + (id === 'r_c4' ? ', with Kai' : '') + ': ' + (q.points || 0) + ' points.'; }
  return NOTES[id][1];
}
/** the journal page: the newest first, in big letters */
function notesHTML() {
  const s = G.story, ids = Object.keys(s.notes).reverse(); if (!ids.length) return '<p class="center dim">Nothing yet. This page fills up by itself, when you see something worth remembering.</p>';
  return '<div class="notes">' + ids.map(id => '<div class="noteone"><i>' + NOTES[id][0] + '</i><div><small>Day ' + s.notes[id] + '</small><p>' + esc(noteText(id)) + '</p>' + (id === 'bottle' ? '<button data-a="recipe">Look at it</button>' : id === 'season' ? '<button data-a="season">Look back</button>' : '') + '</div></div>').join('') + '</div>';
}
/** the paper from the bottle: the map on one side, the recipe on the other */
const MAP = '<svg viewBox="0 0 300 170" width="100%" style="max-height:150px"><path d="M8 10 L210 6 L198 34 L214 60 L196 92 L212 120 L200 162 L10 160 Z" fill="#ead6a4" stroke="#8a6a3a" stroke-width="2"/><g fill="none" stroke="#5a3a1a" stroke-width="3" stroke-linecap="round"><path d="M40 14 C60 40 30 60 52 84 C70 104 96 100 104 118 C100 136 66 134 54 158"/><path d="M112 118 L196 96" stroke-dasharray="3 9"/><path d="M150 26 l0 26 m-7 -18 l7 -9 l7 9"/><path d="M118 40 q8 -8 16 0 M128 64 q8 -8 16 0 M150 140 q8 -8 16 0"/></g><g fill="#5a3a1a" font-family="Georgia,serif" font-style="italic" font-size="15"><text x="16" y="116">headland</text><text x="160" y="44" font-size="13">N</text><text x="98" y="152" font-size="12">out here somewhe</text></g></svg>';
const recipeHTML = () => '<div class="paper">' + MAP + '<h2>' + RECIPE.t + '</h2><div class="pbody">' + RECIPE.lines.map(l => '<p>' + l + '</p>').join('') + '<p><b>' + RECIPE.end + '</b></p></div></div>';

let line = null, said = '';
/** the first week's one line, or '' */
function showGoal(text) {
  if (!line) { line = document.createElement('div'); line.id = 'goal'; $('hud').appendChild(line); }
  if (text === said) return; said = text; line.textContent = tx(text).replace(/<[^>]+>/g, ''); line.className = text ? 'on' : '';
}
export { noteText, notesHTML, recipeHTML, showGoal };
