// The rules of the last ten days: the cyclone's weather, the jobs, what your finished stories change, and the season card.
// Pure rules: plain values in, results out (no three.js, page or R).
import { STORM, LAST, BROWN, JOBS } from '../data/ending.js';
import { STORIES } from '../data/stories.js';
import { FISH } from '../data/fish.js';
import { doneIn, has } from './story.js';

/** the weather that day, whatever the dice say; null: the dice decide */
function stormSky(day, hour) {
  if (day === STORM.swirl) return hour > 15 ? 'cloudy' : null; if (day === STORM.meet) return 'cloudy'; if (day === STORM.ready) return hour < 13 ? 'rain' : 'storm'; if (day === STORM.blow) return 'storm';
  if (day === STORM.flood) return hour < 8 ? 'rain' : 'cloudy'; if (day === STORM.clean) return hour < 12 ? 'cloudy' : 'clear'; if (day === LAST) return 'clear'; return null;
}
/** how much harder the wind blows than in an ordinary storm, 0 to 1 */
const gale = (day, hour) => day === STORM.meet ? 0.15 : day === STORM.ready ? 0.2 + 0.6 * Math.max(0, hour - 8) / 16 : day === STORM.blow ? 1 : day === STORM.flood ? Math.max(0, 0.5 - hour / 24) : 0;
/** how the brown water changes what bites, by the kind of water */
const brown = (day, spot) => day >= BROWN.from && day <= BROWN.to ? BROWN.bites[spot] || 1 : 1;

/* ---------- the jobs ---------- */
const newStorm = () => ({ jobs: {}, tied: 0, kai: 0, junk: {}, in: 0, sky: 0 });
const jobKeys = Object.keys(JOBS).flatMap(k => JOBS[k].at.map((_, i) => k + i));
/** the ones nobody has done. boat: you have one, and it still has to go up the creek */
const jobsLeft = (t, boat) => [...jobKeys.filter(k => !t.jobs[k]), ...(boat && !t.tied ? ['boat'] : [])];
/** Kai turns up and does half of what is left, but never the boat. Returns what he did */
function kaiHelps(t, day) { const left = jobKeys.filter(k => !t.jobs[k]), did = left.filter((_, i) => i % 2 === 0); for (const k of did) t.jobs[k] = day; t.kai = day; return did; }

/* ---------- how the stories you finished help ---------- */
/** { legend, wreck, boat, ranger, comps }: true if that one makes a difference in the storm. s: G.story */
const helps = s => ({ legend: has(s, 'jeanwon'), wreck: has(s, 'pudding'), boat: has(s, 'launched'), ranger: doneIn(s, 'ranger') >= 4, comps: has(s, 'done_c4') || s.is.towby === 1 });
/** how Mick gets home: he hears the bell, waits in the safe bend, or Jo talks him in */
const mickHome = s => { const h = helps(s); return h.wreck ? 'bell' : h.legend ? 'bend' : 'radio'; };

/* ---------- the season card ---------- */
const NAMES = { ranger: 'The Ranger', legend: 'The River Legend', wreck: 'The Wreck', boat: 'The Old Boat', comps: 'The Comps' };
/** everything the card says. g: the saved game. seen: how many kinds of animal are in the journal */
function seasonCard(g, seen = 0) {
  const s = g.story, book = g.fish || {}, kinds = Object.keys(book).filter(id => FISH[id] && FISH[id].cm), big = kinds.map(id => ({ id, n: FISH[id].n, cm: book[id].best })).sort((a, b) => b.cm - a.cm);
  const went = has(s, 'cup') || ['c2', 'c3', 'c4', 'c5'].some(k => has(s, 'done_' + k));   // (the comps go by without you: it is only your story if you fished in one)
  const done = Object.keys(STORIES).filter(k => doneIn(s, k) >= STORIES[k].length && (k !== 'comps' || went)).map(k => NAMES[k]);
  return { days: Math.min(g.day, LAST), kinds: kinds.length, all: Object.keys(FISH).filter(id => FISH[id].cm).length, big, caught: g.stats.fish || 0, freed: g.stats.released || 0, line: (g.stats.line || 0) + (s.cleared || 0), seen, done, buns: s.buns || 0, turtle: s.turtle || '', boat: s.boat.name || '', cups: g.stats.cups || 0, town: s.town || '' };
}

export { stormSky, gale, brown, newStorm, jobKeys, jobsLeft, kaiHelps, helps, mickHome, seasonCard };
