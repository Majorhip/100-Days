// The museum's rules: what you have looked at, and what is in the Wren's case. Plain values in, results out (no three.js, page or R).
import { ROOM, SHOW, CASE } from '../data/museum.js';

const SHOWN = Object.keys(SHOW);
/** how many different things you have looked at. seen: { id: the day } */
const seenCount = seen => SHOWN.filter(id => seen && seen[id]).length;
/** looks at one thing. m: G.museum. Gives { first: never seen before, all: that makes everything, so Mags pays } and writes it down in m.
 *  She pays once (m.done). Saves from before m.done: a poster ('turtles') was taken down on 24 Dec 2026. Somebody who had seen that one and everything
 *  else has been paid; somebody who had seen all but that one is paid at the next look */
function lookAt(m, id, day) { const { seen } = m, first = !seen[id]; if (first) seen[id] = Math.max(1, day); const all = !m.done && seenCount(seen) === SHOWN.length && (first || !seen.turtles); if (all) m.done = Math.max(1, day); return { first, all }; }
/** what is in the case: 'none', 'spoon' or 'all'. is: G.story.is */
const caseOf = is => is && is.pudding ? 'all' : is && is.spoon ? 'spoon' : 'none';
/** the case's words. card: which card you chose, as words */
const caseWords = (is, card) => CASE[caseOf(is)].map(l => l.replace('{card}', card));
/** from the room's own directions to the world, and is this spot inside? m: this far from the walls */
const inRoom = (x, z) => ({ x: ROOM.x + z, z: ROOM.z - x });
const isIn = (x, z, m = 0) => Math.abs(x - ROOM.x) < ROOM.d / 2 - m && Math.abs(z - ROOM.z) < ROOM.w / 2 - m;

/* ---------- the ground it stands on. You can build anywhere, so an old save may have a camp there ---------- */
const HUT = ['floor', 'wall', 'door', 'screen', 'sdoor', 'roof'], CELL = 3, FAR = 42;
/** too close to the room, or in front of its door? */
const inWay = (x, z, m = 1.7) => isIn(x, z, -m) || x > ROOM.x && x < ROOM.x + ROOM.d / 2 + 4 && Math.abs(z - ROOM.z) < 1.6;
const off = step => { const o = [], n = Math.floor(FAR / step); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i || j) o.push([i * step, j * step]); return o.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); };
/** where everything in the way goes: [{ s, x, y, z }], or null when there is no room for it. A hut moves in one piece, with what stands in it, and stays on the building grid.
    list: G.structures; clear(x, z, r): nothing solid there, and good ground; height(x, z): of the ground */
function moveCamp(list, clear, height) {
  const hit = list.filter(s => inWay(s.x, s.z)); if (!hit.length) return [];
  const grid = s => HUT.includes(s.k), hut = hit.filter(grid), out = [], near = (a, b, d) => Math.abs(a.x - b.x) < d && Math.abs(a.z - b.z) < d;
  for (let i = 0; i < hut.length; i++) for (const s of list) if (grid(s) && !hut.includes(s) && near(s, hut[i], CELL + 0.1)) hut.push(s);
  if (hut.length) {
    const all = hut.concat(list.filter(s => !grid(s) && hut.some(h => (h.k === 'floor' || h.k === 'roof') && near(s, h, CELL / 2 + 0.2)))), stay = list.filter(s => !all.includes(s) && !hit.includes(s)), was = Math.max(...hut.map(s => height(s.x, s.z)));
    const to = off(CELL).find(([x, z]) => { const h = hut.map(s => height(s.x + x, s.z + z)); return Math.max(...h) - Math.min(...h) < 0.8 && all.every(s => !inWay(s.x + x, s.z + z) && clear(s.x + x, s.z + z, 1.6) && !stay.some(q => near(q, { x: s.x + x, z: s.z + z }, 2.8))); }); if (!to) return null;
    const up = Math.max(...hut.map(s => height(s.x + to[0], s.z + to[1]))) - was; for (const s of all) out.push({ s, x: s.x + to[0], y: s.y + up, z: s.z + to[1] });
  }
  for (const s of hit) { if (out.some(o => o.s === s)) continue;
    const others = list.filter(q => !hit.includes(q) && !out.some(o => o.s === q)).concat(out), to = off(CELL / 2).find(([x, z]) => { const a = { x: s.x + x, z: s.z + z }; return !inWay(a.x, a.z) && clear(a.x, a.z, 1.4) && !others.some(q => near(q, a, 2.4)); }); if (!to) return null;
    out.push({ s, x: s.x + to[0], y: height(s.x + to[0], s.z + to[1]), z: s.z + to[1] });
  }
  return out;
}

export { inWay, moveCamp, SHOWN, seenCount, lookAt, caseOf, caseWords, inRoom, isIn };
