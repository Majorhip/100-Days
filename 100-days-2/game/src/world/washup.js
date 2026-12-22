// What the tide leaves: old nets, shells and junk, on the beach, in the mangroves and on the islands. Clearing it away
// gives you what lures, fly screens and the rain tank are made of. The list is in src/data/washup.js, the rules in
// src/game/camp.js. G.camp.wash remembers when you last picked each place clean.
import { G, R } from '../state.js';
import { WASH, BEACH, MUDDY, ISLE } from '../data/washup.js';
import { washedUp, washTurn, washLoot } from '../game/camp.js';
import { heap } from '../models/camp-things.js';
import { heightAt, shoreX, mudAt, dryAt } from './terrain.js';
import { depthAt } from './sea.js';
import { puff } from './sky.js';
import { POIS } from '../player/targeting.js';
import { give, addXP } from '../player/inventory.js';
import { sfx } from '../audio/audio.js';
import { hint } from '../ui/hud.js';
import { tipOnce } from '../ui/tips.js';

const WASHED = [];   // { i, kind, x, z, y, m: its model, made when you first come near }
/** the nearest place to x, z where ok(x, z) says it could lie, within 45 m; or null */
function nearest(x, z, ok) { for (let r = 0; r < 45; r += 1.5) for (let k = 0; k < 24; k++) { const a = k * 0.2618, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (ok(X, Z)) return [X, Z]; } return null; }
const flat = (x, z) => Math.abs(heightAt(x + 1, z) - heightAt(x - 1, z)) + Math.abs(heightAt(x, z + 1) - heightAt(x, z - 1)) < 0.9;
/** once, when the world is built (src/boot.js) */
function buildWashup() {
  const put = (kind, at) => { const i = WASHED.length, w = { i, kind, x: at ? at[0] : 0, z: at ? at[1] : 0, y: 0, m: null, lost: !at }; WASHED.push(w); if (!at) return; w.y = heightAt(w.x, w.z);
    POIS.push({ id: 'wash' + i, x: w.x, y: w.y + 0.2, z: w.z, reach: 3.6, on: () => lies(w) && depthAt(w.x, w.z) < 0.7, label: WASH[kind].verb, act: () => clear(w) }); };
  for (const [z, kind] of BEACH) { let x = shoreX(z) + 14; while (x > shoreX(z) - 70 && !(heightAt(x, z) > 1.5 && dryAt(x, z))) x -= 0.5; put(kind, nearest(x, z, (a, b) => heightAt(a, b) > 1.5 && heightAt(a, b) < 2.4 && dryAt(a, b) && flat(a, b))); }
  for (const [x, z, kind] of MUDDY) put(kind, nearest(x, z, (a, b) => mudAt(a, b) > 0.4 && heightAt(a, b) > 0.35 && heightAt(a, b) < 1.9 && flat(a, b)));
  for (const [x, z, kind] of ISLE) put(kind, nearest(x, z, (a, b) => heightAt(a, b) > 1.5 && heightAt(a, b) < 2.6 && dryAt(a, b) && flat(a, b)));
}
const lies = w => !w.lost && washedUp(G.day, w.i, G.camp.wash[w.i]);
function clear(w) {
  if (!lies(w)) return; G.camp.wash[w.i] = washTurn(G.day, w.i); const got = washLoot(w.kind, G.day, w.i); for (const id in got) give(id, got[id]);
  G.stats.cleared = (G.stats.cleared || 0) + (w.kind === 'net' ? 1 : 0); sfx('pickup'); addXP(w.kind === 'net' ? 10 : 4); puff(w.x, w.y + 0.3, w.z, 0xc9b98a, 6, { size: 0.16 }); show(w);
  if (WASH[w.kind].say && !G.flags.say_net) { G.flags.say_net = 1; hint(WASH[w.kind].say, 4.5); }
  tipOnce('wash_' + w.kind, w.kind === 'net' ? 'Old net makes <b>fly screens</b> for your hut (press <b>B</b>).' : w.kind === 'junk' ? 'Bend wire into <b>hooks</b> (press <b>C</b>). Then you can make your own lures.' : 'Shells and feathers make good <b>lures</b> (press <b>C</b>).');
}
function show(w) {
  const on = !w.lost && Math.hypot(w.x - G.p.x, w.z - G.p.z) < 95 && lies(w);
  if (on && !w.m) { w.m = heap(w.kind, (x, z) => heightAt(w.x + x, w.z + z) - w.y, w.i); w.m.position.set(w.x, w.y, w.z); R.scene.add(w.m); } if (w.m) w.m.visible = on;
}
/** once a second (src/boot.js) */
function updateWashup() { for (const w of WASHED) show(w); }

export { WASHED, buildWashup, updateWashup };
