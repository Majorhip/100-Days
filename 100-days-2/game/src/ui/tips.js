// Tips and lessons: each shows once in a game.
// A tip is a message at the side. A lesson is a big card in the middle, and the game stands still until it is closed:
// use one for anything that has to be read before going on (Caspar is a slow reader).
import { G, R } from '../state.js';
import { toast, hint } from './hud.js';
import { $ } from './dom.js';
import { tx } from '../input/touch.js';

function tipOnce(id, msg) { if (G.flags['tip_' + id]) return; G.flags['tip_' + id] = 1; toast('💡 ' + msg, 'tip'); }

const queue = []; let card = null, openT = 0;
/** pic: an emoji. title: two to four words. lines: one short sentence each */
function lesson(id, pic, title, ...lines) {
  if (G.flags['tip_' + id] || R.noLessons) return;
  G.flags['tip_' + id] = 1; queue.push({ pic, title, lines }); if (!R.lesson) next();
}
function next() {
  R.lesson = queue.shift() || null; if (!card) { card = document.createElement('div'); card.id = 'lesson'; $('hud').appendChild(card); }
  card.className = R.lesson ? 'on' : ''; if (!R.lesson) return;
  R.keys = {}; R.mouseDown = false; hint(''); openT = performance.now();
  card.innerHTML = '<div><i>' + R.lesson.pic + '</i><h3>' + R.lesson.title + '</h3>' + R.lesson.lines.map(l => '<p>' + tx(l) + '</p>').join('') + '<b class="go">' + (R.touch ? 'Tap when you are ready ▶' : 'Click when you are ready ▶') + '</b></div>';
}
/* any click or key closes it, but not in the first moment: he may still be holding the button from reeling */
function close(e) {
  if (!R.lesson || R.panel || e.code === 'Escape') return;
  e.stopPropagation(); if (e.cancelable && e.type !== 'keydown') e.preventDefault();
  if (!e.repeat && performance.now() - openT > 900) next();
}
for (const t of ['mousedown', 'keydown', 'touchstart']) window.addEventListener(t, close, { capture: true, passive: false });

export { tipOnce, lesson };
