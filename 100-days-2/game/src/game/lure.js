// Working a lure: is it moving the way a fish likes? Pure rules: plain values in, results out.
// Tap the button to twitch it, hold the button to wind. Every lure has its own rhythm (src/data/lures.js).
import { LURES } from '../data/lures.js';

const TAP = 0.24;    // seconds: shorter than this is a tap, longer is winding
const HOP = 0.75;    // metres a tap brings it nearer
/** score: how good the rhythm is, 0 to 1; idle: seconds since the last move; run: how many quick taps so far */
const newWork = id => ({ id, score: 0.15, down: false, held: 0, idle: 0, run: 0, move: 0, did: null });
/**
 * One small step. Changes and returns w: w.move is how many metres nearer it came, and w.did is 'twitch' on the
 * step of a tap, 'good' or 'bad' if that also finished a piece of the rhythm.
 */
function stepWork(w, down, dt) {
  const L = LURES[w.id], add = n => { w.score = Math.max(0, Math.min(1, w.score + n)); }, inside = (t, r) => t >= r[0] && t <= r[1];
  w.move = 0; w.did = null; const gap = w.idle;
  if (down) {
    if (!w.down) { w.held = 0; w.gap = gap; }
    w.held += dt; w.idle = 0;
    if (w.held > TAP) { w.move = L.wind * dt; if (L.way === 'fast') add(dt * 0.55); else if (L.way === 'wind') { if (w.held > L.hold[1]) add(-dt * 0.5); } else add(-dt * 0.35); }
  } else {
    if (w.down) {   // just let go
      if (w.held <= TAP) {
        w.move = HOP; w.did = 'twitch';
        if (L.way === 'tap') { const ok = inside(w.gap, L.gap); add(ok ? 0.26 : -0.22); w.did = ok ? 'good' : 'bad'; }
        else if (L.way === 'pair') {
          if (w.gap < 0.45 && w.run === 1) { w.run = 2; add(0.4); w.did = 'good'; } else if (w.gap < 0.45) { w.run++; add(-0.25); w.did = 'bad'; } else { if (w.run === 1) { add(-0.12); w.did = 'bad'; } if (w.run >= 1 && !inside(w.gap, L.gap)) add(-0.1); w.run = 1; }
        } else add(-0.1);
      } else if (L.way === 'wind') { const ok = inside(w.held, L.hold) && w.gap >= L.gap[0]; add(ok ? 0.3 : -0.15); w.did = ok ? 'good' : 'bad'; }
      w.held = 0;
    }
    w.idle += dt; const late = L.way === 'fast' ? 0.12 : L.gap[1]; if (w.idle > late) add(-dt * (L.way === 'fast' ? 0.8 : 0.3));
  }
  w.down = down; return w;
}
/** the chance each second that a fish starts to follow it */
const followRate = (score, act) => (0.03 + 0.34 * score * score) * act;
/** does the one that is following take it? */
const takesIt = score => score >= 0.45;

export { TAP, HOP, newWork, stepWork, followRate, takesIt };
