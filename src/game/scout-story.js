// Scout's story, "The Storm Dog" (MIDDLE-DAYS-PLAN.md): when each chapter is due, which evenings
// Scout howls at Frostpeak, and which Wolf Moons have a twist. Pure rules: plain values in, a
// result out (no three.js, page or R).

/** the first day each chapter can start (index = chapter). Chapters 1-6: the morning after a Wolf
 *  Moon. Chapter 7 is the Great Storm, from Day 85. (Chapter 8, the dawn after it, follows the
 *  storm itself: src/story/scout-story.js.) */
const CHAPTER_DAY = [0, 21, 31, 41, 51, 61, 71, 85];
/** the fewest days between the start of one chapter and the next, for a player who is catching
 *  up; the Great Storm can come the day after the stones are back */
const MIN_GAP = 3, STORM_GAP = 1;

/**
 * The chapter that is due now, or 0.
 *   s.day          today
 *   s.stayed       Ray is free and the player chose to stay until Day 100
 *   s.scoutFriend  Scout is with the player
 *   s.chapter      the last chapter started (0 for none)
 *   s.chapterDay   the day it started
 *   s.chapterDone  whether its goal is done
 *   s.built        how many chapters exist in the game so far
 */
function chapterDue(s) {
  if (!s.stayed || !s.scoutFriend) return 0;
  const n = s.chapter + 1;
  if (n > s.built || n >= CHAPTER_DAY.length) return 0;
  if (s.day < CHAPTER_DAY[n]) return 0;
  if (s.chapter > 0 && (!s.chapterDone || s.day - s.chapterDay < (n === 7 ? STORM_GAP : MIN_GAP))) return 0;
  return n;
}

/** does Scout howl at Frostpeak this evening? Every third evening at first, every other one once
 *  Ray has told the story of how he found him */
function howlsTonight(day, chapter) {
  return chapter >= 1 ? day % 2 === 0 : day % 3 === 0;
}

/** what tonight's Wolf Moon is like, once the story has begun: from Day 60 the mountain stirs. A
 *  Snow Moon brings snow wolves down from Frostpeak; a Storm Moon brings a thunderstorm too.
 *  'none': the Great Storm blows tonight, and even the wolves hide (stormNight: greatStormDue) */
function moonKind(day, chapter, stormNight) {
  if (day % 10 !== 0) return 'red';
  if (stormNight) return 'none';
  if (chapter < 1) return 'red';
  return day === 60 || day === 80 ? 'snow' : day === 70 || day === 90 ? 'storm' : 'red';
}
/** is the Great Storm (chapter 7) under way on this day, or due to start at its dawn?
 *  st: { ch, day, done } (G.story) */
function greatStormDue(day, st) {
  if (!st) return false;
  if (st.ch === 7) return !st.done;
  return st.ch === 6 && !!st.done && day >= CHAPTER_DAY[7] && day - st.day >= STORM_GAP;
}
/** a Snow Moon's pack: 8 snow wolves on Day 60 and 12 on Day 80 (a snow wolf has 66 health and
 *  bites for 13; a Wolf Moon red wolf about 48 and 9) */
const SNOW_MOON_WOLVES = 8, SNOW_MOON_WOLVES_LATE = 12;
const snowMoonWolves = day => day >= 80 ? SNOW_MOON_WOLVES_LATE : SNOW_MOON_WOLVES;
/** an ordinary Wolf Moon's pack: 6 on Day 10, two more each time, 14 on Day 50 (as the original)
 *  and on to 22 on Day 90 (the original stopped at 14) */
const moonWolves = day => Math.min(22, 4 + Math.floor(day / 10) * 2);
/** how many Wolf Moon wolves can be out at once: 4, and 5 from Day 80 */
const moonPack = day => day >= 80 ? 5 : 4;

/** Scout's small finds in the middle days: on every fourth morning once the story has begun he
 *  brings you something better than the usual stick or stone. Same day, same find */
const SCOUT_FINDS = [['iron', 1], ['arrow', 4], ['crystal', 1], ['herb', 2], ['flint', 3], ['hide', 1]];
function scoutFind(day) {
  if (day % 4 !== 2) return null;
  return SCOUT_FINDS[Math.floor(day / 4) % SCOUT_FINDS.length];
}
/** Ray's campfire tales: a new one is ready 3 days after the last (heard: how many so far) */
const TALE_GAP = 3;
const taleReady = (day, heard, lastDay, count) => heard < count && day - (lastDay || 0) >= TALE_GAP;

/** Tomas's box (chapter 3): three picture dials, marked with a tree, dunes and a snowflake. The
 *  answer is the three guardians Caspar fought himself: Old Grizzle in the woods, the Dune King in
 *  the sands and Frostclaw on the ice */
const LOCK_DIALS = [['tree', '🌲'], ['dunes', '🏜️'], ['snowflake', '❄️']];
const LOCK_PICTURES = [['bear', '🐻', 'Bear'], ['scorpion', '🦂', 'Scorpion'], ['whitebear', '🐻‍❄️', 'White bear'], ['wolf', '🐺', 'Wolf'], ['rabbit', '🐇', 'Rabbit']];
const LOCK_ANSWER = ['bear', 'scorpion', 'whitebear'];
/** how many of the three dials are right */
const lockRight = picks => LOCK_ANSWER.filter((a, i) => picks[i] === a).length;

/** the Great Storm blows from 20:00 until dawn */
const isStormHour = hour => hour >= 20 || hour < 5.5;

/** the story's day starts at dawn, not at midnight: chapters, reminders and Scout's warnings come
 *  in the morning, never in the middle of the night (or of a Wolf Moon) */
const DAWN = 6;
const storyDay = (day, hour) => hour >= DAWN ? day : day - 1;

export { CHAPTER_DAY, MIN_GAP, STORM_GAP, chapterDue, howlsTonight, moonKind, greatStormDue, SNOW_MOON_WOLVES, SNOW_MOON_WOLVES_LATE, snowMoonWolves, moonWolves, moonPack, SCOUT_FINDS, scoutFind, TALE_GAP, taleReady, LOCK_DIALS, LOCK_PICTURES, LOCK_ANSWER, lockRight, isStormHour, DAWN, storyDay };
