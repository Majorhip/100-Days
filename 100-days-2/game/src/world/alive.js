// Connects the animals' weeks (src/game/alive.js) to the running game: it notes the weather, moves everybody on at midnight, and keeps
// it all in G.alive: { v, day: worked out up to here, who: { id: spell }, sky: the last seven days, and met, photos, helped for later steps }.
// R.noAlive (tests): nobody drifts, wanders or changes place.
import '../player/purse.js';   // first: it makes R.newDay and R.timePassed, which this adds to
import { G, R } from '../state.js';
import { noteSky, usualSky, moveOn, planned, packWeek, openWeek } from '../game/alive.js';

const LIVES = [];   // [kind, id]
const lives = (kind, ids) => { for (const id of ids) LIVES.push([kind, id]); };
/* who is doing what. In a save each one is a few letters (packWeek) */
const WHO = { toJSON() { const out = {}; for (const [kind, id] of LIVES) if (this[id] && this[id].s) out[id] = packWeek(kind, this[id]); return out; } };
function weeks(was) { const who = Object.create(WHO); for (const [kind, id] of LIVES) { const q = was && was[id] ? openWeek(kind, id, was[id]) : null; if (q) who[id] = q; } return who; }
/** G.alive with nothing missing: an old save has none, or only a part of it */
function alive() { const a = G.alive = G.alive && typeof G.alive === 'object' ? G.alive : {}; for (const k of ['met', 'photos', 'helped']) if (!a[k] || typeof a[k] !== 'object') a[k] = {}; if (!a.who || Object.getPrototypeOf(a.who) !== WHO) a.who = weeks(a.who); if (!Array.isArray(a.sky)) a.sky = []; return a; }
const BEFORE = 10;   // an old save: pretend this many days, so everybody is in the middle of something
function catchUp() {
  const a = alive(), day = G.day; if (a.day === day && LIVES.every(q => a.who[q[1]])) return a;
  if (a.day > day) { a.who = weeks(); a.sky = []; a.day = undefined; }   // (the clock was turned back: only tests do that)
  const first = a.day === undefined, from = Math.max(1, day - BEFORE), skies = {};
  if (first && day > 1 && !a.sky.length) for (let d = from; d < day; d++) { const w = usualSky(d); noteSky(a.sky, d, w); skies[d] = w; }
  for (const [kind, id] of LIVES) {
    const known = a.who[id] && !first, start = known ? a.day : from; let w = known ? a.who[id] : planned(kind, id, start); const sky = known ? a.sky : [];
    for (let d = start + 1; d <= day; d++) { if (!known) noteSky(sky, d - 1, skies[d - 1] || 'clear'); w = moveOn(kind, id, d, sky, w); } a.who[id] = w;
  }
  a.day = day; return a;
}
/** what this one is busy with, these days */
const spellOf = id => { const q = catchUp().who[id]; return q ? q.s : null; };
let last = '';
const passed = R.timePassed; R.timePassed = gh => { if (passed) passed(gh); const k = G.day + G.weather; if (k !== last) { last = k; noteSky(alive().sky, G.day, G.weather); } };
const midnight = R.newDay; R.newDay = quiet => { if (midnight) midnight(quiet); catchUp(); };

export { lives, alive, catchUp, spellOf };
