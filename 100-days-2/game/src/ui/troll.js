// The speed bar while you tow lures: too slow, good or too fast (src/player/troll.js).
import { TROLL } from '../data/troll.js';
import { LURES } from '../data/lures.js';

let bar = null, was = '';
const TOP = TROLL.good[1] * 1.6, pct = v => Math.max(0, Math.min(100, v / TOP * 100)).toFixed(1) + '%';
const SAY = { still: '🐢 Go forward', slow: '🐢 TOO SLOW', good: '👍 GOOD SPEED', fast: '🐇 TOO FAST' };
/** T: R.troll, or null to hide it; v: metres a second */
function trollUI(T, v) {
  if (!bar) { if (!T) return; bar = document.createElement('div'); bar.id = 'troll'; bar.innerHTML = '<div class="tt"></div><div class="tb"><i class="tg"></i><i class="tm"></i></div>'; document.getElementById('hud').appendChild(bar); const g = bar.querySelector('.tg'); g.style.left = pct(TROLL.good[0]); g.style.width = pct(TROLL.good[1] - TROLL.good[0]); }
  const c = T ? 'on ' + T.pace : ''; if (c !== was) { was = bar.className = c; if (T) bar.querySelector('.tt').textContent = LURES[T.lure].e + ' ' + SAY[T.pace]; } if (T) bar.querySelector('.tm').style.left = pct(v);
}
export { trollUI };
