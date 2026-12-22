// The camp: how well you sleep there, mosquitoes, the smokehouse, meals that help, what the tide brings in, and getting
// better at things by doing them. Pure rules: plain values in, results out (no three.js, page or R).
// src/build/, src/player/crafts.js and src/world/washup.js connect them.
import { chance } from './money.js';
import { SKILLS, STEPS } from '../data/skills.js';
import { WASH } from '../data/washup.js';

/* ---------- a hut: a floor plan of 3 m squares, with walls on their edges ---------- */
const ROOM = 16;   // squares: a bigger room than this is a shed, not a bedroom
/**
 * Is the bed in square cx, cz inside a hut? wall(x, z): what stands on the edge there ('wall', 'screen', 'door',
 * 'sdoor' or null); x, z count in half squares, so the edge right of square 0, 0 is (2, 1). roof(cx, cz): is there one.
 * Returns { roof: over the bed, hut: walls all round and a roof on it all, gap: there is a doorway with no screen }
 */
function hutAt(cx, cz, wall, roof) {
  const out = { roof: !!roof(cx, cz), hut: false, gap: false }, seen = new Set([cx + ',' + cz]), todo = [[cx, cz]];
  while (todo.length) {
    const [x, z] = todo.pop(); if (!roof(x, z) || seen.size > ROOM) return out;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const w = wall(x * 2 + 1 + dx, z * 2 + 1 + dz); if (w) { if (w === 'door') out.gap = true; continue; }
      const k = (x + dx) + ',' + (z + dz); if (!seen.has(k)) { seen.add(k); todo.push([x + dx, z + dz]); }
    }
  }
  out.hut = true; return out;
}
/** how much of your rest the mosquitoes take tonight, 0 to 0.25. There are more of them as it gets wetter (dry: from seasonAt) */
function mozzies({ dry, kind, hut, gap, fire, hour }) {
  if (kind === 'swag' || fire || hut && !gap || hour > 5 && hour < 16.5) return 0; return 0.1 + 0.15 * (1 - dry);
}
const HUT = 1.2;   // you sleep a fifth better inside walls
/** how fast this night fills you up, against the bed by itself */
const nightRate = (hut, bites) => (hut ? HUT : 1) * (1 - bites);

/* ---------- the smokehouse ---------- */
const SMOKE = { room: 6, hours: 6, wood: 2, pays: 1.25 };
/** fish going in: fresh enough to eat, not smoked before */
const canSmoke = q => q.id !== 'mudcrab' && !q.smoked && (q.age || 0) < 30;
/** time passes in the smokehouse d ({ fish, left }). True when a load has just finished */
function smokeStep(d, gh) {
  if (!(d.left > 0)) return false; d.left = Math.max(0, d.left - gh); if (d.left) return false;
  for (const q of d.fish) q.smoked = 1; return true;
}

/* ---------- meals: one helps at a time ---------- */
const PERKS = { steady: { n: 'Steady hands', e: '💪', wide: 0.04 }, cool: { n: 'Not so thirsty', e: '🥥', thirst: 0.6 } };
const perkStep = (perk, gh) => perk && perk.left > gh ? { id: perk.id, left: perk.left - gh } : null;

/* ---------- skills ---------- */
/** 0 to 5, from how many times you have done it */
const skillLevel = (id, n) => STEPS[id].filter(s => (n || 0) >= s).length;
/** one more time. Changes skill; returns the new level if you have just got better, or 0 */
function practise(skill, id) { const was = skillLevel(id, skill[id]); skill[id] = (skill[id] || 0) + 1; const now = skillLevel(id, skill[id]); return now > was ? now : 0; }
const castMore = skill => 1 + 0.03 * skillLevel('cast', skill && skill.cast);
/** how much wider the green part of the line is, at each end */
const greener = (skill, perk) => 0.01 * skillLevel('line', skill && skill.line) + (perk && PERKS[perk.id].wide || 0);
/** how much better a lure you made yourself is than one from the shop */
const handmade = skill => 1.05 + 0.03 * skillLevel('lure', skill && skill.lure);

/* ---------- what the tide leaves ---------- */
const WASH_DAYS = 3;
/** which delivery place i is on today: a new one every third day, and not everywhere at once */
const washTurn = (day, i) => Math.floor((day + i) / WASH_DAYS);
/** is something lying at place i? taken: the turn you last picked it up there */
const washedUp = (day, i, taken) => washTurn(day, i) !== taken && chance(washTurn(day, i), 'wash' + i) < 0.65;
/** what you get out of it: { id: n } */
function washLoot(kind, day, i) { const w = WASH[kind], out = { ...w.gives }; if (w.or) { const id = w.or[Math.floor(chance(day, 'find' + i) * w.or.length)]; if (id) out[id] = 1; } return out; }

/* berley: chopped-up fish in the water. Only from a boat, well away from the river: crocodiles smell it too */
const BERLEY = { near: 30, hours: 3, more: 1.35, spots: ['reef', 'deep', 'outer', 'headland'] };

export { ROOM, hutAt, mozzies, HUT, nightRate, SMOKE, canSmoke, smokeStep, PERKS, perkStep, SKILLS, skillLevel, practise, castMore, greener, handmade, WASH_DAYS, washTurn, washedUp, washLoot, BERLEY };
