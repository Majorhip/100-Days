// How the stories move. Pure rules: plain values in, results out (no three.js, page or R).
//   - Every chapter has a first day. Before it, nothing happens, however good you are.
//   - Each story moves on by one step a day at most.
//   - Nothing is ever failed: a chapter waits for you. Only a comp has its own day; miss it and the story goes on.
//   - Nobody nags: a hint is only for somebody who has tried, and is still stuck two days later.
// The state is G.story (newStory()); the chapters are in src/data/stories.js.
import { STORIES, CUP, COMPS, TANGLES, NOTES } from '../data/stories.js';
import { STORM } from '../data/ending.js';
import { FISH } from '../data/fish.js';
import { mayKeep } from './limits.js';
import { chance } from './money.js';

/** what is saved. at: { story: [chapters done, the day of the last] }; is: things that have happened, and on which day;
 *  notes: what the journal says, and since when; week: 1 while the guided first week is on */
const newStory = () => ({ name: 'Sam', week: 0, at: {}, is: {}, notes: {}, tried: {}, missed: [], cuts: 0, comps: {}, boat: { jobs: {}, stage: 0, days: 0, name: '' }, trip: null, lent: [], photos: {}, line: 0, cleared: 0, tangles: {}, cup: null, turtle: '', dry: 0, today: [0, 0], buns: 0, storm: null, town: '' });

const doneIn = (s, id) => s.at[id] ? s.at[id][0] : 0;
/** the next chapter of this story, or null: it is finished */
const nextIn = (s, id) => STORIES[id][doneIn(s, id)] || null;
/** can this chapter happen today? all: count the ones that aren't made yet too (for the tests) */
function open(s, id, chapter, day, all) {
  const c = nextIn(s, id); if (!c || c.id !== chapter || !c.made && !all) return false; if (day >= STORM.meet && day <= STORM.clean && !all) return false;   // (nobody has time for anything else while the cyclone is here)
  return (c.on ? day === c.day : day >= c.day) && !(s.at[id] && s.at[id][1] >= day);
}
/** it has happened. False: it can't have, and nothing changes */
function finish(s, id, chapter, day, all) {
  if (!open(s, id, chapter, day, all)) return false; s.at[id] = [doneIn(s, id) + 1, day]; delete s.tried[chapter]; return true;
}
/** a new day: comps you weren't at are over, and the story goes on without them. Returns their names */
function newDay(s, day) {
  const out = []; for (const id in STORIES) { let c; while ((c = nextIn(s, id)) && c.on && c.day < day) { s.at[id] = [doneIn(s, id) + 1, s.at[id] ? s.at[id][1] : 0]; s.missed.push(c.id); out.push(c.id); } }
  if (s.today[0]) s.dry = s.today[1] ? 0 : s.dry + 1; s.today = [0, 0];   // (a day when you fished and caught nothing)
  return out;
}
/** you had a go and it didn't work */
function tried(s, chapter, day) { if (!s.tried[chapter]) s.tried[chapter] = day; }
/** should somebody drop a hint? Two days after you first tried, and then every third day at most */
function hintDue(s, chapter, day) { const t = s.tried[chapter]; if (!t || day < t + 2) return false; s.tried[chapter] = day + 1; return true; }

const has = (s, k) => s.is[k] !== undefined;
/** note down that something happened. True the first time */
function mark(s, k, day) { if (has(s, k)) return false; s.is[k] = day; return true; }
function note(s, k, day) { if (!NOTES[k] || s.notes[k]) return false; s.notes[k] = day; return true; }

/* ---------- what Old Mick notices ---------- */
/** the next thing he has to say about your fishing (a key of MICK_SEES in story-words.js), or null. book: G.fish */
function mickSees(s, book = {}) {
  const b = book.barra ? book.barra.best : 0, all = [['metre', b >= 100], ['eighty', b >= 80], ['barra', b >= FISH.barra.legal.min], ['jack', !!book.jack], ['dry', s.dry >= 3]];
  const hit = all.find(q => q[1] && !has(s, 'mick_' + q[0])); if (!hit) return null;
  if (hit[0] === 'metre') { mark(s, 'mick_eighty', 0); mark(s, 'mick_barra', 0); } if (hit[0] === 'eighty') mark(s, 'mick_barra', 0); return hit[0];   // (the small news is old news then)
}

/* ---------- the Creek Cup ---------- */
/** does this fish count? free: you let it go (then its size doesn't matter: it is on the mat, and Jo saw the photo) */
const counts = (id, cm, spot, hour, free, cup = CUP) => !!cm && cup.spots.includes(spot) && (!cup.ids || cup.ids.includes(id)) && hour >= cup.from && hour < cup.to && (free || !mayKeep(id, cm, []).why);
/** the fish of the day, on the day of a comp. season: from fishSeason() (src/game/season.js) */
function compBites(season, day) { const c = Object.values(COMPS).find(q => q.day === day && q.bite); if (c) for (const id of c.ids) if (season[id]) season[id] = { ...season[id], bite: season[id].bite * c.bite }; return season; }
/** fish: [{ id, cm, free }]. Returns { points, used: the ones that counted, kinds } */
function cupScore(fish, cup = CUP) {
  const pts = q => Math.round(q.cm / cup.per) + (q.free ? cup.free : 0), used = [...fish].sort((a, b) => pts(b) - pts(a)).slice(0, cup.best), kinds = new Set(fish.map(q => q.id)).size;
  return { points: used.reduce((n, q) => n + pts(q), 0) + kinds * cup.kind, used, kinds };
}
/** 1: you won, 2: Kai won, 3: you caught nothing, and the Mayor was second */
const cupPlace = (points, level, cup = CUP) => !points ? 3 : points >= rivalHas(cup, level) - (cup.tie || 0) ? 1 : 2;
/** as good as the same (only in the Grand Final): there is one cup, and you share it */
const cupTie = (points, level, cup) => !!cup.tie && points > 0 && Math.abs(points - rivalHas(cup, level)) <= cup.tie;
/** the other side's points. (short: what the fish that was too short had been worth) */
const rivalHas = (cup, level) => cup.kai[level] - (cup.short || 0);

/* ---------- old line round the jetty ---------- */
/** the places where there is some today. Six when you start; after that one or two wash up on most days */
function tanglesOn(s, day) {
  if (!has(s, 'turtle')) return []; const left = i => s.tangles[i] !== day; if (!has(s, 'line')) return [0, 1, 2, 3, 4, 5].filter(i => !s.tangles[i]);
  return TANGLES.map((_, i) => i).filter(i => chance(day, 'line' + i) < 0.2 && left(i) && day > s.is.line);
}
/** how many of the first six are yours: one for each line you have broken, up to three */
const yours = lost => Math.min(3, lost || 0);

export { newStory, doneIn, nextIn, open, finish, newDay, tried, hintDue, has, mark, note, mickSees, counts, compBites, cupScore, cupPlace, cupTie, rivalHas, tanglesOn, yours };
