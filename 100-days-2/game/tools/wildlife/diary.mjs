// Who does what on each day from 1 to 100, from the rules alone (plain Node, no browser), and whether any two weeks are the same.
//   node tools/wildlife/diary.mjs [names] [--clear] [--years=200] [--short]
// names: only these, such as trevor scout. --clear: a hundred days without a drop of rain (the weather is usually what is usual for the season).
// --years: how many other hundred days, each with weather of its own, are checked as well. --short: leave the days out.
// It ends with an error if two whole weeks are the same, if somebody misses a spell for good, or if one lasts longer than it may.
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SPELLS } from '../../src/data/alive.js';
import { moveOn, noteSky, planned, spellsOf, usualSky } from '../../src/game/alive.js';
import { chance } from '../../src/game/money.js';
import { seasonAt } from '../../src/game/season.js';
import { CROCS } from '../../src/data/estuary.js';
import { MOBS } from '../../src/data/wallabies.js';

const DAYS = 100, WEEK = 7, SRC = resolve(import.meta.dirname, '..', '..', 'src');
/** everybody with weeks of their own: [kind, id]. Read from the game itself (each animal's file says lives('croc', [...])), so a new one can't be forgotten */
export function lives() {
  const out = [], files = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : []);
  for (const f of files(SRC)) for (const [, kind, list] of readFileSync(f, 'utf8').matchAll(/(?<![\w.])lives\('(\w+)', (\[[^\]]*\]|CROCS\.map\([^)]*\)|Object\.keys\(MOBS\))\)/g)) for (const id of list[0] === '[' ? [...list.matchAll(/'(\w+)'/g)].map(m => m[1]) : list[0] === 'C' ? CROCS.map(c => c.id) : Object.keys(MOBS)) out.push([kind, id]);
  const left = Object.keys(SPELLS).filter(k => !out.some(q => q[0] === k)); if (left.length) throw new Error('nobody lives the weeks of: ' + left.join(', '));
  return out;
}
/** the weather of one day. year 0: what is usual for the season; the others have luck of their own */
function weather(year, day) { if (year < 0) return 'clear'; if (!year) return usualSky(day); const s = seasonAt(day), k = chance(day, 'diary' + year), rain = Math.min(0.8, s.rain * 1.6); return k < s.storm * 0.35 ? 'storm' : k < s.storm * 0.35 + rain ? 'rain' : 'clear'; }
/** a hundred days, midnight by midnight, as src/world/alive.js does it: [{ day, sky, who: { id: { s, d, n } } }] */
export function diary(who, year = 0) {
  const out = [], sky = [], now = {};
  for (let day = 1; day <= DAYS; day++) { for (const [kind, id] of who) now[id] = day === 1 ? planned(kind, id, 1) : moveOn(kind, id, day, sky, now[id]); const w = weather(year, day); noteSky(sky, day, w); out.push({ day, sky: w, who: { ...now } }); }
  return out;
}
/** pairs of whole weeks (days 1 to 7, 8 to 14...) that are the same for all of these */
export function sameWeeks(days, who) {
  const seen = {}, out = []; for (let w = 0; (w + 1) * WEEK <= days.length; w++) { const k = who.map(([, id]) => days.slice(w * WEEK, (w + 1) * WEEK).map(q => q.who[id].s).join(',')).join('|'); if (seen[k]) out.push([seen[k], w + 1]); else seen[k] = w + 1; } return out;
}
/** what is wrong with these days: a spell that is missed for good, on the wrong day, or longer than it may be */
export function faults(days, who) {
  const out = [];
  for (const [kind, id] of who) {
    const all = spellsOf(kind, id), did = new Set(days.map(q => q.who[id].s)); for (const n in all) if (!did.has(n)) out.push(`${id} never: ${n}`);
    for (const q of days) { const w = q.who[id], a = all[w.s]; if (q.day - w.d >= a.days[1]) out.push(`${id}, day ${q.day}: ${w.s} for more than ${a.days[1]} days`); if (w.d === q.day && (a.from > q.day || a.to < q.day)) out.push(`${id}, day ${q.day}: ${w.s} is out of season`); }
  } return [...new Set(out)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), names = args.filter(a => a[0] !== '-'), has = k => args.includes('--' + k), years = +((args.find(a => a.startsWith('--years=')) || '=200').split('=')[1]);
  const all = lives(), who = names.length ? all.filter(([k, id]) => names.includes(k) || names.includes(id)) : all; if (!who.length) { console.log('Nobody has that name. These do: ' + all.map(q => q[1]).join(' ')); process.exit(1); }
  const days = diary(who, has('clear') ? -1 : 0), wide = who.map(([kind, id]) => Math.max(id.length, ...Object.keys(spellsOf(kind, id)).map(n => n.length + 1)) + 1); let bad = 0;
  if (!has('short')) { console.log('A dot means: the first day of it.\n\nday sky    ' + who.map(([, id], i) => id.padEnd(wide[i])).join('')); for (const q of days) console.log(String(q.day).padStart(3) + ' ' + q.sky.padEnd(7) + who.map(([, id], i) => (q.who[id].s + (q.who[id].d === q.day ? '.' : '')).padEnd(wide[i])).join('')); console.log(''); }
  console.log('How many of the ' + DAYS + ' days each of them does what, and which of its own weeks are the same:');
  for (const one of who) { const [kind, id] = one, n = {}; for (const q of days) n[q.who[id].s] = (n[q.who[id].s] || 0) + 1; const same = sameWeeks(days, [one]); console.log('  ' + id.padEnd(11) + Object.keys(spellsOf(kind, id)).map(k => k + ' ' + (n[k] || 0)).join(', ').padEnd(48) + (same.length ? '  same: ' + same.map(p => p.join('=')).join(' ') : '')); }
  const tell = (what, days) => { const same = sameWeeks(days, who), wrong = faults(days, who); if (same.length || wrong.length) { bad++; console.log(what + ': ' + [...same.map(p => 'weeks ' + p.join(' and ') + ' are the same'), ...wrong].join('; ')); } return !same.length && !wrong.length; };
  console.log(''); if (tell('These hundred days', days)) console.log(who.length > 1 ? 'No two weeks are the same, all of them together.' : 'No two weeks are the same.');
  if (years > 0 && !has('clear')) { let good = 0; for (let y = 1; y <= years; y++) if (tell('Weather ' + y, diary(who, y))) good++; console.log(`With other weather: ${good} of ${years} are fine.`); }
  process.exitCode = bad ? 1 : 0;
}
