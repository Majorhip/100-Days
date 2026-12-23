// The fight with a hooked fish. Pure rules: plain values in, results out (no three.js, page or R).
//
// One button: hold to reel (the line gets tighter), let go to give line (it gets slacker). Keep it in the green.
// What makes the fish different is what they do, and what each thing asks of you:
//   swim   hold to reel                 leap   it jumps: let go, or it throws the hook
//   run    let go                       dive   it heads for the snags: hold on tight, or it gets there
//   rest   reel hard                    shake  it shakes its head: short, steady pulls
//   still  a dead weight: reel gently
// You can also lean the rod (A and D). Away from the fish turns it sooner; the wrong way helps it. You never have to.
import { FISH, FIGHT } from '../data/fish.js';
import { lineOf, weightOf } from './fishing.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** how hard this fish pulls on this line, 0.2 (a nibble) to 2.2 (hopeless) */
/* drag (src/data/fish.js): past this length a fish pulls no harder, it only lasts longer. A real reel slips instead of breaking the line */
const pullOn = (id, cm, line) => FISH[id].vig ? clamp(0.15 + 1.15 * FISH[id].vig * Math.pow(weightOf(id, Math.min(cm, FISH[id].drag || 999)), 0.7) / lineOf(line).kg, 0.2, 2.2) : 0.2;

/** what this rod does with a fish of this many kg: what newFight() needs to know. rod: its numbers (src/data/items.js) */
function rodFor(rod, kg) {
  const small = rod.min ? clamp(1 - kg / rod.min, 0, 1) : 0;
  return { rod: rod.pull || 1, grip: rod.grip || 1, load: rod.max ? kg / rod.max : 0, small, wide: kg <= (rod.fine || 0) ? 0.04 : -0.1 * small };
}
/** the green part of the bar: a little wider for a practised hand (f.wide) */
const band = (f, level) => { const k = FIGHT[level] || FIGHT.normal, w = f && f.wide || 0; return w ? { ...k, lo: Math.max(0.1, k.lo - w), hi: Math.min(0.92, k.hi + w) } : k; };
/** o: { line, wide: how much wider the green part is, grip: how much longer it takes to reach the snags (1: as usual), rod: how hard it can pull on this rod (1: Ray's old one), load: the fish's weight against the most the rod can take (over 1: it will break), small: how much too small the fish is for the rod, 0 to 1, cover: how near the snags are, 0 to 1; keen: how lively the water makes it (keenNow): a cold fish pulls less } */
function newFight(id, cm, o = {}) {
  const d = FISH[id];
  return { id, cm, p: pullOn(id, cm, o.line) * (0.75 + 0.25 * (o.keen === undefined ? 1 : o.keen)) * (o.rod || 1), cut: d.teeth && o.line === 'light' ? 2.5 : 1, cover: o.cover || 0, wide: o.wide || 0, load: o.load || 0, creak: 0, small: o.small || 0, grip: o.grip || 1, work: d.work * (d.cm ? Math.pow(cm / d.cm[1], 0.9) : 1), plan: [...(d.first || [])],
    tension: 0.5, left: 1, mode: 'swim', modeT: d.first ? 0.35 : 0.9, rise: 0, hook: 1, dir: 1, flipT: 0.5, over: 0, slack: 0, air: 0, snag: 0, time: 0, end: null, leap: false, tried: false };
}
const FRESH = 45, SPENT = 110;   // seconds: a fish fights this long before it starts to tire, and by then it has hardly half its pull left
const RISE = 0.3;   // the line comes up for a moment before a jump: that is the warning
const MOVES = ['run', 'leap', 'dive', 'shake', 'still'];
function next(f, d, k, rand) {
  if (f.mode === 'dive') { f.over = 0; f.tension = Math.min(f.tension, k.hi - 0.1); }        // you turned it: the line eases
  if (f.mode === 'leap') f.tension = Math.max(f.tension, k.lo + 0.08);                       // it lands, and the line comes tight again
  let m;
  if (f.plan.length) m = f.plan.shift();
  else if (f.mode === 'leap' && rand() < (d.chain || 0)) m = 'leap';
  else if (f.mode === 'swim') { const list = Object.entries(d.moves); let r = rand() * list.reduce((n, q) => n + q[1], 0); m = list[0][0]; for (const [k, w] of list) if ((r -= w) < 0) { m = k; break; } }
  else m = MOVES.includes(f.mode) && f.mode !== 'still' ? 'rest' : 'swim';
  if (m === 'dive' && f.cover < 0.3) m = 'run';   // nowhere to hide
  begin(f, d, m, rand);
}
function begin(f, d, m, rand) {
  f.mode = m; f.rise = m === 'leap' ? RISE : 0; f.air = 0; if (m === 'run' || m === 'dive') f.dir = rand() < 0.5 ? -1 : 1;
  f.hook = 0.85 + rand() * 0.6;   // how well the hook sits this jump: some shake out sooner than others (d.hold: billfish lures have a circle hook, which sits in the corner of the jaw)
  const r = 0.75 + rand() * 0.5;
  f.modeT = m === 'run' ? (d.run || 0.6) * r : m === 'dive' ? (d.dive || 1.2) * r : m === 'leap' ? RISE + 1 : m === 'shake' ? 1.6 * r : m === 'still' ? 2 * r : m === 'rest' ? 0.9 + rand() * 0.8 : 0.7 + rand() * 0.9;
}
/**
 * One small step of the fight. Changes and returns f.
 *   reeling  the button is down       lean  the rod: -1 left, 0 up, 1 right
 *   f.tension  0-1     f.left  how far the fish still has to come (1 at the start, 0: landed)
 *   f.dir   which way it is pulling: -1 left, 1 right      f.leap  true on the step it jumps
 *   f.snag  how near it is to the snags, 0-1               f.end   null, or how it ended:
 *     'land', 'snap' (too tight), 'spit' (too slack), 'threw' (pulled while it jumped), 'cover' (in the snags),
 *     'spool' (it took all your line), 'rod' (the fish was too big for it: it broke)
 */
function stepFight(f, reeling, lean, level, dt, rand) {
  if (f.end) return f;
  const d = FISH[f.id], k = band(f, level), p = f.p * (0.6 + 0.4 * Math.min(1, f.left)) * (1 - 0.55 * clamp((f.time - FRESH) / (SPENT - FRESH), 0, 1));
  f.time += dt; f.leap = false; f.modeT -= dt;
  if (f.modeT <= 0) next(f, d, k, rand);
  if (f.rise > 0 && (f.rise -= dt) <= 0) f.leap = true;
  if (!f.tried && f.left < 0.2 && d.last && (f.mode === 'swim' || f.mode === 'rest')) { f.tried = true; begin(f, d, d.last, rand); }   // it has seen you
  if (d.flip && (f.flipT -= dt) <= 0) { f.flipT = 0.35 + rand() * 0.5; f.dir = -f.dir; }
  const m = f.mode, help = lean ? (lean === -f.dir ? 1 : -0.4) : 0;
  const tug = m === 'run' ? p * 0.55 * (1 - 0.15 * help) : m === 'dive' ? p * 0.28 : m === 'shake' ? p * 0.1 + Math.sin(f.time * 15) * (0.35 + 0.4 * p) : m === 'rest' ? -0.12 : m === 'leap' ? (reeling ? 0.1 : 0.28) : m === 'still' ? 0.05 : p * 0.1;
  // letting go of a running fish lets the reel slip: the line settles at what the fish itself can pull. On line that
  // is much too thin, that is already more than it can hold
  const settle = clamp((0.22 + 0.52 * p * (1 - 0.15 * help) - f.tension) * 3, -0.5, 1);
  f.tension = clamp(f.tension + (m === 'run' && !reeling ? settle : (reeling ? 0.28 + 0.12 * Math.min(p, 1.2) : -0.5) + tug) * dt, 0, 1);
  const green = f.tension >= k.lo && f.tension <= k.hi; let pace = (green ? (reeling ? 1 : 0.3) : reeling ? 0.4 : 0) * clamp(1.2 - 0.35 * p, 0.45, 1.1);   // too big for the line: slow going
  if (m === 'run') pace = reeling ? pace * 0.3 : -(0.12 + 0.5 * p * p) * (1 - 0.4 * help); else if (m === 'dive') pace = reeling ? 0.1 : -0.3; else if (m === 'rest') pace *= 1.35; else if (m === 'leap') pace = 0; else if (m === 'still') pace *= 0.85;
  if (pace > 0) pace *= f.slow || 1;   // tired arms wind slowly
  f.left = Math.max(0, f.left - pace * dt / f.work);
  // holding on in a dive is what the fish asks for, so line that is strong enough forgives it; thin line doesn't
  const strain = m === 'dive' ? clamp(1.6 * p - 0.7, 0.3, 1) : 1;
  f.over = f.tension > k.hi ? f.over + dt * strain * (f.cut || 1) : Math.max(0, f.over - dt * 1.5);
  if (m === 'leap') { if (f.rise <= 0 && (reeling || f.tension > k.hi)) f.air += dt; f.slack = Math.max(0, f.slack - dt); }   // (slack is just what you want while it is in the air)
  else f.slack = f.tension < k.lo ? f.slack + dt * (m === 'shake' ? 1.5 : 1) * (1 + 0.8 * (f.small || 0)) : Math.max(0, f.slack - dt * 1.5);
  f.snag = m === 'dive' ? f.snag + dt * (reeling && f.tension > 0.42 ? 0.22 : 1) * (0.6 + 0.4 * f.cover) * (1 - 0.35 * help) / (k.snag * (f.grip || 1)) : Math.max(0, f.snag - dt * 0.7);
  if (f.load > 1) f.creak += dt * Math.min(1, f.load - 1) * 0.4 * f.tension;   // much too big for the rod: it lasts about five seconds
  if (f.left <= 0) f.end = 'land'; else if (f.creak >= 1) f.end = 'rod'; else if (f.over >= k.snap) f.end = 'snap'; else if (f.slack >= k.spit) f.end = 'spit'; else if (f.air >= k.air * f.hook * (d.hold || 1)) f.end = 'threw'; else if (f.snag >= 1) f.end = 'cover'; else if (f.left > 1.6) f.end = 'spool';
  return f;
}

export { pullOn, rodFor, band, newFight, stepFight };
