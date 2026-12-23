// Which animals are getting used to you (src/game/used.js), kept in G.alive.used: { id: { n, d, s } }.
import { G } from '../state.js';
import { USED, ringOf, calmDay, chased } from '../game/used.js';
import { hint } from '../ui/hud.js';
import { alive } from './alive.js';

const T = {}, all = () => { const a = alive(); return a.used && typeof a.used === 'object' ? a.used : a.used = {}; };
/** its rings, 1 to 0.6 */
const ring = id => ringOf(all()[id], G.day);
/** every frame while you are near it and it doesn't mind you: after a while that makes a calm day */
function softly(id, dt) { const q = all()[id]; if (q && q.d === G.day) return; const t = T[id] = T[id] && T[id].d === G.day ? T[id] : { d: G.day, t: 0 }; if ((t.t += dt) > USED.calm) { const o = all()[id] = calmDay(q, G.day); if (o.n > ((q && q.n) || 0)) hint('💛 It is getting used to you.', 4); } }
/** you frightened it */
const scared = id => { all()[id] = chased(all()[id], G.day); };
export { ring, softly, scared };
