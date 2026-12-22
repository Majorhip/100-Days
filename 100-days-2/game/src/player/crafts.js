// Camp and craft rules in the running game: getting better by doing, meals that help, berley, handmade lures, the
// cleaning table, the smokehouse and your own jetty. The rules are in src/game/camp.js, the pages in src/ui/camp.js.
// Older modules don't import this one; they ask R: R.practise, R.goodness, R.campTime, R.useBerley, R.kept, R.hutHere...
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { BUILD_CELL } from '../core/constants.js';
import { SKILLS, practise, handmade, perkStep, PERKS, BERLEY, SMOKE, canSmoke, hutAt, mozzies } from '../game/camp.js';
import { seasonAt } from '../game/season.js';
import { fits } from '../game/esky.js';
import { weightOf } from '../game/fishing.js';
import { ROOFS, WALLS } from '../build/structures.js';
import { nearestFlame } from '../build/update.js';
import { BOATS } from '../data/boats.js';
import { spotAt } from '../world/spots.js';
import { depthAt, seaLevel } from '../world/sea.js';
import { puff } from '../world/sky.js';
import { advanceTime } from '../world/days.js';
import { give, inv, take } from './inventory.js';
import { setBoat } from './boat.js';
import { hint, toast, uiFade, uiDirty } from '../ui/hud.js';
import { tipOnce } from '../ui/tips.js';

/* ---------- getting better ---------- */
R.practise = id => { const up = practise(G.skill, id); if (up) { toast('⭐ <b>' + SKILLS[id].n + ': ' + up + ' of 5.</b> ' + SKILLS[id].up, 'ok', 6000); sfx('levelup'); } };

/* ---------- the tackle ---------- */
const mine = id => (G.box.mine && G.box.mine[id]) || 0;
const berleyAt = f => { const b = G.camp.berley; return !!b && Math.hypot(f.x - b.x, f.z - b.z) < BERLEY.near; };
/** how much livelier it is than usual: a lure you made, and berley in the water */
const QUIET = 1.2;   // a quiet boat: more bites from it (the electric motor, src/data/shop.js)
R.goodness = f => (mine(G.tackle.lure) ? handmade(G.skill) : 1) * (berleyAt(f) ? BERLEY.more : 1) * (R.fitted('electric') ? QUIET : 1);
R.useBerley = () => {
  if (!R.aboard) { hint('Not from the shore! Crocs can smell it too. Use it in your <b>boat</b>, out at sea.', 5); sfx('deny'); return; }
  const b = G.boat; if (!BERLEY.spots.includes(spotAt(b.x, b.z))) { hint('Not in here! Crocs can smell it too. Go <b>out to sea</b> first.', 5); sfx('deny'); return; }
  take('berley', 1); G.camp.berley = { x: b.x, z: b.z, left: BERLEY.hours }; sfx('splash'); puff(b.x + 1.4, seaLevel() + 0.1, b.z, 0xc98a6a, 14, { size: 0.16, speed: 1.4, up: 1.6 }); toast('🪣 <b>Berley in the water.</b> More bites here for 3 hours.', 'ok', 5000);
};

/* ---------- time ---------- */
/** hours go by, awake or asleep (src/player/purse.js) */
R.campTime = gh => {
  const p = G.p, had = p.perk; p.perk = perkStep(had, gh); if (had && !p.perk) toast(PERKS[had.id].e + ' ' + PERKS[had.id].n + ': worn off.', '', 3000);
  const b = G.camp.berley; if (b && (b.left -= gh) <= 0) G.camp.berley = null;
};

/* ---------- where you sleep ---------- */
const at = v => Math.floor(v / BUILD_CELL);
/** what stands on the edge there. Edges are counted in half squares (src/game/camp.js) */
const wallAt = (x, z) => { const w = WALLS.get(x * BUILD_CELL + ',' + z * BUILD_CELL); return w ? w.k : null; };
const hutHere = s => hutAt(at(s.x), at(s.z), wallAt, (x, z) => ROOFS.has(x + ',' + z));
/** the hut round this bed, and how bad the mosquitoes will be */
R.nightAt = (s, hour) => { const h = hutHere(s); return { ...h, bites: mozzies({ dry: seasonAt(G.day).dry, kind: s.k, hut: h.hut, gap: h.gap, fire: !!nearestFlame(s.x, s.z, 6, true), hour }) }; };

/* ---------- the cleaning table and the smokehouse ---------- */
const byTable = R.byTable = () => G.structures.some(s => s.k === 'table' && Math.hypot(s.x - G.p.x, s.z - G.p.z) < 4.5);
/** every fish that is yours: the law counts the ones in the smokehouse too */
R.kept = () => G.esky.concat(...G.structures.filter(s => s.k === 'smokehouse').map(s => s.d.fish || []));
function smokeIn(s, i) { const q = G.esky[i], d = s.d; if (!q || d.left > 0 || d.fish.length >= SMOKE.room || !canSmoke(q)) { sfx('deny'); return; } G.esky.splice(i, 1); d.fish.push(q); sfx('pickup'); }
function smokeOut(s, i) { const q = s.d.fish[i]; if (!q || s.d.left > 0) return; if (!fits(G.esky, R.eskyNow(), weightOf(q.id, q.cm))) { hint('The esky is full.'); sfx('deny'); return; } s.d.fish.splice(i, 1); G.esky.push(q); sfx('pickup'); }
function smokeLight(s) {
  const d = s.d; if (d.left > 0 || !d.fish.some(q => !q.smoked)) { sfx('deny'); return; } if (inv('wood') < SMOKE.wood) { hint('It needs ' + SMOKE.wood + ' wood.'); sfx('deny'); return; }
  take('wood', SMOKE.wood); d.left = SMOKE.hours; sfx('ignite'); tipOnce('smoke', '💨 Come back in ' + SMOKE.hours + ' hours. Smoked fish <b>never goes off</b>.');
}

/* ---------- your own jetty ---------- */
/** where a boat ties up: beside the far end */
function berth(s) { const dx = Math.round(Math.sin(s.ry)), dz = Math.round(Math.cos(s.ry)), n = s.d.len - 1.6; return { x: s.x + dx * n + dz * 1.95, z: s.z + dz * n - dx * 1.95, yaw: Math.atan2(-dx, -dz) }; }
function useLanding(s) {
  if (!G.boat) { hint('Your own jetty. All it needs is a boat.'); return; }
  const b = berth(s), name = G.boat.kind === 'kayak' ? 'kayak' : 'boat';
  if (Math.hypot(G.boat.x - b.x, G.boat.z - b.z) < 6) { hint('Your ' + name + ' is tied up right here.'); return; }
  if (depthAt(b.x, b.z) < BOATS[G.boat.kind].draft + 0.05) { hint('The tide is too low here now. Try again when it comes up.', 4); sfx('deny'); return; }
  R.choose('⚓ Your jetty', [['🚤 Bring my ' + name + ' here', 'Nev brings it round. It takes an hour.', () => { R.cinematic = true; uiFade(true, 600, () => { setBoat(G.boat.kind, b); advanceTime(1, true); R.cinematic = false; uiDirty(); uiFade(false, 600); toast('⚓ Your ' + name + ' is at your own jetty.', 'ok', 4000); }); }], ['Leave it where it is', '', () => {}]]);
}
R.useLanding = useLanding;

export { mine, berleyAt, wallAt, hutHere, byTable, smokeIn, smokeOut, smokeLight, berth, useLanding };
