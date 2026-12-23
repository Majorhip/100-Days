// What the hens mean to do. Pure rules: plain values in, results out (no three.js, page or R).
import { HEN_DAY as D, HEN_LONG } from '../data/hens.js';
import { chance } from './money.js';

const bad = w => w === 'rain' || w === 'storm';
/** what hen i (0 to 2) does now, her n-th thing today. spell: laying, broody, moult. hot: the hot months */
function henDay(day, hour, weather, spell, i, n = 0, hot = false) {
  if (spell === 'broody' && i === 2 && !(hour > 12 && hour < 12.4)) return 'nest';   // (once a day she runs out to eat)
  if (hour < D.up + i * 0.1 || hour > D.bed + i * 0.08) return 'roost'; if (bad(weather)) return 'row';
  if (spell === 'laying' && i === 1 + day % 2 && hour > D.lay[0] && hour < D.lay[1]) return 'nest';
  if (hour > D.dust[0] + i * 0.25 && hour < D.dust[1] - (2 - i) * 0.3) return 'dust'; if (hot && hour > D.hot[0] && hour < D.hot[1]) return 'shade';
  return D.round[(n + i * 4) % D.round.length];
}
const henLong = (day, what, i, n) => { const [a, b] = HEN_LONG[what] || [20, 40]; return a + (b - a) * chance(day * 17 + n, 'hen' + i + what); };
/** is there an egg in the box? One a day, while they lay. took: the day you last took one */
const eggThere = (day, hour, spell, took) => spell === 'laying' && hour >= D.lay[1] && took !== day;
export { henDay, henLong, eggThere };
