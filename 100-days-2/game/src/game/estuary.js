// Crocs, crab pots and the cast net. Pure rules: plain values in, results out (no three.js, page or R).
// src/world/crocs.js and src/player/pots.js connect them. Anything that needs luck takes `rand`.
import { CROC, POTS, NET, LIVE } from '../data/estuary.js';
import { FISH } from '../data/fish.js';
import { planned } from './alive.js';
import { mayKeep } from './limits.js';
import { partOfDay, fishLength } from './fishing.js';

/* ---------- crocs ---------- */
/** where croc c is now: 'bank' in the sun, 'water', or 'away' (somewhere up the creek today).
 *  They come out at low water, longest in the mild months; on hot days only early and late.
 *  spell: what it is busy with these days (src/data/alive.js). In the game that also goes by the weather; without one, it is the
 *  spell it would be in if the sky had stayed clear */
function crocAt(c, day, hour, tide, dry, spell = planned('croc', c.id, day).s) {
  if (spell === 'roam') return 'away'; if (hour < 7 || hour >= 17.5 || tide > 0.25) return 'water'; if (spell === 'hungry') return hour >= 8 && hour < 10 ? 'bank' : 'water';
  return dry > 0.5 || hour < 10 || hour >= 15 ? 'bank' : 'water';
}
/** how interested it gets in a second, 0 to 1. s: { edge: metres from the water (0: in it), deep: how deep you stand,
 *  croc: metres to the nearest one in the water or on the bank, wild: this is croc water, boat, smell: you carry fish frames, level } */
function crocNotice(s) {
  if (s.boat || !s.wild) return -1 / CROC.forget; const k = (CROC.level[s.level] || 1) * (s.smell ? CROC.smell : 1), by = s.croc < CROC.home;
  if (s.deep > 0.3) return k / (by ? CROC.water : s.deep > 1.1 ? CROC.swim : CROC.wade);
  if (by && s.edge < CROC.near) return k / CROC.edge;
  return s.edge < CROC.safe && by ? 0 : -1 / CROC.forget;
}
/** one step. w: { m: how interested, 0 to 1, said: warnings given, t: seconds since the last } (changed).
 *  Returns 1, 2 or 3 for a warning, 'strike', or null */
function crocStep(w, s, dt) {
  const up = crocNotice(s); w.m = Math.max(0, Math.min(1, w.m + up * dt)); w.t += dt; if (!w.m) { w.said = 0; return null; }
  if (up <= 0) return null;
  if (w.said < 3 && w.m >= CROC.warn[w.said]) { w.said++; w.t = 0; return w.said; }
  return w.said === 3 && w.m >= 1 && w.t >= CROC.last ? 'strike' : null;
}

/* ---------- crab pots ---------- */
/** how hungry the water makes the crabs: they hardly move below about 16 degrees */
const crabKeen = deg => Math.max(0.25, Math.min(1, (deg - 14) / 13));
/** how much of the time from hour h to h + n was dark */
function darkShare(h, n) { let k = 0; const steps = Math.max(1, Math.ceil(n)); for (let i = 0; i < steps; i++) { const p = partOfDay((h + i) % 24); if (p === 'night' || p === 'dusk') k++; } return k / steps; }
/** what is in the pot: [{ cm, male }]. pot: { hours: in the water, from: the hour it went in, spot }; water: degrees */
function potCatch(pot, water, rand) {
  const m = POTS.many * (POTS.where[pot.spot] || 0) * (1 - Math.exp(-pot.hours / POTS.fill)) * crabKeen(water) * (0.8 + 0.5 * darkShare(pot.from, pot.hours)), n = Math.min(POTS.room, Math.floor(m) + (rand() < m % 1 ? 1 : 0));
  return Array.from({ length: n }, () => ({ cm: fishLength('mudcrab', rand), male: rand() < 0.55 }));
}
/** may you keep this crab? Males only, and big enough. { ok, why: null, 'female', 'small' or 'limit' } */
const crabRule = (c, esky) => c.male ? mayKeep('mudcrab', c.cm, esky) : { ok: false, why: 'female', n: 0, take: FISH.mudcrab.legal.take };

/* ---------- the cast net ---------- */
/** how wide the net is t seconds after you threw it, 0 to 1: open for a moment, then it falls shut */
function netOpen(t) { const d = Math.abs(t - NET.open) - NET.hit; return d <= 0 ? 1 : Math.max(0, 1 - d / 0.55); }
/** what comes up. s: { open: 0 to 1, spot, part: of the tide, hour, dry: from the season, tired: this water was netted a moment ago } */
function netCatch(s, rand) {
  const wet = 0.55 + 0.75 * (1 - s.dry), out = {}, when = partOfDay(s.hour);
  for (const [id, k] of [['bait', wet], ['mullet', 1]]) { const q = NET[id === 'bait' ? 'prawns' : id], m = q.many * (q.where[s.spot] || 0) * q.part[s.part] * q.when[when] * k * Math.max(NET.least, s.open) ** 1.5 * (s.tired ? 0.25 : 1) * (0.5 + rand()); out[id] = Math.floor(m) + (rand() < m % 1 ? 1 : 0); }
  return out;
}
/** how many more live mullet you may take */
const mulletRoom = (box, tank) => Math.max(0, LIVE.take - (box || 0) - (tank || 0));

export { crocAt, crocNotice, crocStep, crabKeen, darkShare, potCatch, crabRule, netOpen, netCatch, mulletRoom };
