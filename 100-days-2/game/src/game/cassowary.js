// What the cassowary does, and what it makes of you. Pure rules: plain values in, results out (no three.js, page or R).
import { CASS_FAR as F, CASS_WAIT as W, CASS_KICK as K, CASS_GO as GO, CASS_DAYS as D, CASS_LONG } from '../data/cassowary.js';
import { chance } from './money.js';

/** which part of its year it is: 'alone', 'pair', 'eggs' or 'chicks' */
const cassStage = day => day >= D.chicks ? 'chicks' : day >= D.eggs[0] ? 'eggs' : day >= D.pair[0] ? 'pair' : 'alone';
/** how big the chicks are, against the day they hatched */
const chickSize = day => 1 + D.grow * Math.max(0, Math.floor((day - D.chicks) / D.every));
/** where it is now: 'bed', 'nest', 'tree', 'drink' or 'walk'. spell: tree, walking, creek */
function cassDay(day, hour, spell) {
  if (cassStage(day) === 'eggs') return 'nest'; if (hour < 5.4 || hour > 18.8) return 'bed';
  if (spell === 'creek') return hour > 9.5 && hour < 15.5 ? 'drink' : 'tree'; if (spell === 'walking') return hour > 6.5 && hour < 17.5 ? 'walk' : 'tree'; return hour > 9.2 && hour < 10.8 ? 'drink' : 'tree';
}
/** and what it does there: early and late it is busy, and in the middle of the day it stands or sits in the shade */
const cassDoes = (day, hour, where, n) => { if (where === 'bed' || where === 'nest') return 'sit'; const k = chance(day * 17 + n, 'cassowary'); if (where === 'drink') return k < 0.6 ? 'drink' : k < 0.8 ? 'look' : 'move'; if (where === 'walk') return n % 3 === 0 ? 'eat' : 'move'; const slow = hour > 10.5 && hour < 15; return slow ? k < 0.4 ? 'sit' : k < 0.6 ? 'look' : k < 0.8 ? 'eat' : 'move' : k < 0.6 ? 'eat' : k < 0.75 ? 'look' : 'move'; };
const cassLong = (day, what, n) => { const [a, b] = CASS_LONG[what]; return a + (b - a) * chance(day * 31 + n, 'cass' + what); };

/* What it makes of you. s: { mode, t (seconds in it), over (seconds until it cares again), best: the farthest you have been since it warned you }
   you: { far, speed (metres a second), facing (you look at it), away (you are getting farther), out (you are off its ground), busy (fishing, in a boat, or in a story) }
     calm    its own business          look    it watches you
     warn    tall, then a rumble       charge  it runs at you, and always stops
     stand   it has stopped, right in front of you. Stay still or step back, and it goes away by itself
     kick    only after all of that, and only if you step even closer    leave   it is over, and it goes back to its fruit
   Returns the next mode, or null to stay as it is; and `well: true` if you did what the sign says */
function cassNext(s, you) {
  const { far } = you;
  if (s.mode === 'calm' || s.mode === 'look') { if (you.busy || s.over > 0) return s.mode === 'look' ? { mode: 'calm' } : null; if (far < F.warn) return { mode: 'warn' }; if (far < F.look) return s.mode === 'look' ? null : { mode: 'look' }; return s.mode === 'look' && far > F.look + 2 ? { mode: 'calm' } : null; }
  if (s.mode === 'warn') { if (you.busy) return { mode: 'leave' }; if (far > F.calm) return { mode: 'leave', well: you.facing && you.speed < GO.fast && !s.ran }; if (s.t < W.warn || you.out) return null; if (far < F.cross || you.speed > GO.fast) return { mode: 'charge' }; return null; }
  if (s.mode === 'charge') { if (you.busy) return { mode: 'leave' }; if (far <= F.stop + 0.1) return { mode: 'stand' }; if (s.t > W.run || you.out || far > F.look) return { mode: 'leave' }; return null; }
  if (s.mode === 'stand') { if (you.busy || far > F.cross + 1.5) return { mode: 'leave', well: you.facing && !s.ran && you.speed < GO.fast }; if (s.t > W.think && far < F.kick) return { mode: 'kick' }; return s.t > W.stare ? { mode: 'leave' } : null; }
  if (s.mode === 'kick') return s.t > 1.1 ? { mode: 'leave' } : null;
  return s.t > 1 ? { mode: 'calm', over: W.over } : null;
}
/** what a kick costs you: never more than you can spare */
const kickCost = (level, hp) => Math.max(0, Math.min(K[level] === undefined ? K.normal : K[level], hp - K.left));
export { cassStage, chickSize, cassDay, cassDoes, cassLong, cassNext, kickCost };
