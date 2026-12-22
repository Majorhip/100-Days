// The law on keeping fish, and the esky. Pure rules: plain values in, results out.
// The numbers are Queensland's (src/data/fish.js, `legal`). The take limit is how many you may HAVE, not how many you
// catch in a day, so cleaning or selling some makes room again.
import { FISH, GROUPS } from '../data/fish.js';

/** how many of this kind are in the esky: [{ id, cm, age }] */
const have = (esky, id) => (esky || []).filter(q => q.id === id).length;
/** may you keep it? { ok, why: null, 'small', 'big', 'limit' or 'free' (that kind always goes home), n: how many you have, take: how many you may } */
function mayKeep(id, cm, esky) {
  const L = FISH[id].legal || {}, n = have(esky, id), take = L.take || Infinity;
  const why = L.free ? 'free' : L.min && cm < L.min ? 'small' : L.max && cm > L.max ? 'big' : n >= take ? 'limit' : L.group && (esky || []).filter(q => (FISH[q.id].legal || {}).group === L.group).length >= GROUPS[L.group].take ? 'limit' : null;
  return { ok: !why, why, n, take };
}
/** what happens if you try to keep it anyway: 'no' (the lid stays shut) or 'warn' (your own choice, after a warning) */
const ifWrong = (why, level) => why === 'limit' || why === 'free' || level === 'easy' ? 'no' : 'warn';

export { have, mayKeep, ifWrong };
