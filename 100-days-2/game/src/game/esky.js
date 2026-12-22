// The esky: how much fits, and how fresh it stays. Pure rules: plain values in, results out.
// A fish in it is { id, cm, age }: age is in hours, and runs five times slower on ice. smoked: 1: it never gets older.
import { ESKIES } from '../data/shop.js';
import { weightOf, rawFrom } from './fishing.js';

const ON_ICE = 0.2, FRESH = 6, OFF = 30;   // hours: as good as new, then slowly worse, then only good for bait
const eskyKg = esky => esky.reduce((n, q) => n + weightOf(q.id, q.cm), 0);
/** does this fish fit? One fish always fits in an empty esky, even with its tail out */
const fits = (esky, size, kg) => !esky.length || eskyKg(esky) + kg <= ESKIES[size].kg + 1e-9;
/** time passes. Changes the fish (not the smoked ones), and returns the hours of ice left */
function ageEsky(esky, ice, gh) {
  const cold = Math.min(ice, gh), warm = gh - cold; for (const q of esky) if (!q.smoked) q.age = (q.age || 0) + cold * ON_ICE + warm; return Math.max(0, ice - gh);
}
/** 1 as good as new, down to 0.4; 0 when it is off */
const freshness = age => age >= OFF ? 0 : age <= FRESH ? 1 : 1 - 0.6 * (age - FRESH) / (OFF - FRESH);
const freshWord = q => q.smoked ? '💨 smoked' : wordFor(q.age || 0), wordFor = age => age >= OFF ? '🤢 off' : age > 18 ? '😬 a bit old' : age > FRESH ? '🙂 all right' : '😀 fresh';
/** clean a fish to eat: how many pieces of raw fish it gives */
const pieces = q => freshness(q.age || 0) ? rawFrom(weightOf(q.id, q.cm)) : 0;

export { ON_ICE, FRESH, OFF, eskyKg, fits, ageEsky, freshness, freshWord, pieces };
