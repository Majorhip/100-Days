// Measures how the feet move in the finished model files: when each lands, how long it is down, how fast it goes and how far it slips.
//   node tools/wildlife/feet.mjs [names] [--json]        (no names: every animal, Scout, the shark and the people; plain Node, no browser)
// How it measures: 120 moments through a movement; a foot is DOWN in the lowest 15% of its own height range. The place is the foot's JOINT
// (the ankle), not the sole, so a foot that rolls over its toes can look a little less still than it is. The crab has no foot joints: there it
// is the tip of the leg. Where it isn't walking or running, a foot is down when its sole is on the ground.
// "sole" is the lowest corner of the foot's skin: below 0 it is in the ground. look.mjs --strip draws its foot charts from the same numbers.
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { GAITS, gaitSpeed } from '../../src/data/gaits.js';

const ROOT = resolve(import.meta.dirname, '..', '..'), GAME1 = resolve(ROOT, '..', '..'), N = 120, LOW = 0.15;
const src = f => readFileSync(join(ROOT, 'src', 'models', f), 'utf8').replace(/\r/g, ''), num = (t, k) => { const m = t && t.match(new RegExp('\\b' + k + ': ([\\d.]+)')); return m ? +m[1] : undefined; };
/** the speeds the game plays these movements at, read from the game itself so they can't go out of date */
const line = (text, name) => (text.match(new RegExp('\\b' + name + ': \\{[^}]*\\}')) || [''])[0], wild = src('wildlife.js'), two = src('animals.js'), SIZE = +src('people.js').match(/SIZE = ([\d.]+)/)[1];
const speeds = name => { if (GAITS[name]) return Object.fromEntries(Object.entries(GAITS[name]).filter(([, g]) => g.go).map(([n, g]) => [n, gaitSpeed(g)])); const t = line(wild, name), go = (t.match(/go: '(\w+)'/) || [])[1], fast = (t.match(/fast: '(\w+)'/) || [])[1]; return { ...(go ? { [go]: num(t, 'walk') } : {}), ...(fast ? { [fast]: num(t, 'run') } : {}) }; };
const own = name => { const t = line(two, name), k = num(t, 'height') / num(t, 'at'); return { height: num(t, 'height'), walk: num(t, 'walk') * k, run: num(t, 'run') * k }; }, dog = line(two, 'scout'), scout = { height: num(dog, 'height') }, shark = own('shark');

const FOUR = f => [[f[0], 'front left'], [f[1], 'front right'], [f[2], 'back left'], [f[3], 'back right']], TWO = [['FootL', 'left'], ['FootR', 'right']], REPTILE = FOUR(['FrontFootL', 'FrontFootR', 'BackFootL', 'BackFootR']);
const W = (name, more = {}) => ({ file: join(ROOT, 'assets', 'wildlife', name + '.glb'), speed: speeds(name), feet: [], ...more });
/** feet: [joint, what to call it]; off: movements in water or air, where no foot is on the ground; ball: where the ball of the foot is from the joint, in metres, for feet that roll from heel to toe; sweep: [movement, joint, direction] to measure how far something swings */
const MODELS = {
  Croc: W('Croc', { feet: REPTILE, off: ['Float', 'Swim'], sweep: [['Swim', 'Tail6', 'x'], ['Walk', 'Tail6', 'x'], ['Lunge', 'Body', 'z']] }),
  Goanna: W('Goanna', { feet: REPTILE, sweep: [['Walk', 'Tail6', 'x'], ['Walk', 'Head', 'x']] }),
  Wallaby: W('Wallaby', { feet: TWO, ball: [0, -0.031, 0.248], sweep: [['Hop', 'Body', 'y'], ['Bound', 'Body', 'y']] }),
  Cassowary: W('Cassowary', { feet: TWO }), Chick: W('Chick', { feet: TWO }),
  Hen: W('Hen', { feet: TWO, sweep: [['Walk', 'Head', 'z']] }),
  Pelican: W('Pelican', { feet: TWO, off: ['Fly', 'Glide', 'Land', 'Swim', 'Takeoff', 'Brake', 'Dip', 'Patter', 'Ski'], sweep: [['Fly', 'TipL', 'y']] }),
  SeaEagle: W('SeaEagle', { feet: TWO, off: ['Fly', 'Glide', 'Snatch', 'Carry', 'Brake', 'Takeoff', 'Land'], sweep: [['Fly', 'TipL', 'y'], ['Snatch', 'FootL', 'z']] }), YoungEagle: W('YoungEagle', { feet: TWO, off: ['Fly', 'Glide', 'Snatch', 'Carry', 'Brake', 'Takeoff', 'Land'], sweep: [['Fly', 'TipL', 'y'], ['Snatch', 'FootL', 'z']] }),
  Gull: W('Gull', { feet: TWO, off: ['Fly', 'Glide', 'Takeoff', 'Brake', 'Land'], sweep: [['Fly', 'TipL', 'y']] }), YoungGull: W('YoungGull', { feet: TWO, off: ['Fly', 'Glide', 'Takeoff', 'Brake', 'Land'], sweep: [['Fly', 'TipL', 'y']] }),
  Hermit: W('Hermit', { feet: FOUR(['LowAL', 'LowAR', 'LowBL', 'LowBR']), tips: true, off: ['In', 'Hid', 'Peep', 'Swap', 'Empty'] }), HermitTall: W('HermitTall', { feet: FOUR(['LowAL', 'LowAR', 'LowBL', 'LowBR']), tips: true, off: ['In', 'Hid', 'Peep', 'Swap', 'Empty'] }),
  Goby: W('Goby', { water: true }),
  MudCrab: W('MudCrab', { feet: ['A', 'B', 'C'].flatMap((k, i) => [['LegLow' + k + 'L', 'left ' + (i + 1)], ['LegLow' + k + 'R', 'right ' + (i + 1)]]), tips: true, off: ['Swim', 'Bury', 'Buried'], sideways: true }),
  Turtle: W('Turtle', { water: true, feet: FOUR(['FlipTipL', 'FlipTipR', 'BackL', 'BackR']), off: ['Swim', 'Dive', 'Idle', 'Glide', 'TurnL', 'TurnR', 'Breathe', 'Eating', 'Sleep'], sweep: [['Swim', 'FlipTipL', 'y'], ['Swim', 'FlipTipL', 'x'], ['Swim', 'FlipTipL', 'z']] }),
  Stingray: W('Stingray', { water: true, sweep: [['Swim', 'Edge4L', 'y'], ['Flee', 'Edge4L', 'y']] }),
  Dolphin: W('Dolphin', { water: true, sweep: [['Swim', 'Fluke', 'y']] }),
  Whale: W('Whale', { water: true, sweep: [['Swim', 'Fluke', 'y']] }),
  Marlin: W('Marlin', { water: true, sweep: [['Swim', 'Fluke', 'x'], ['Run', 'Fluke', 'x']] }),
  BoxJelly: W('BoxJelly', { water: true, sweep: [['Swim', 'TA4', 'y']] }),
  Scout: { file: join(ROOT, 'assets', 'animals', 'Scout.glb'), height: scout.height, speed: speeds('Scout'), feet: FOUR(['FF.L', 'FF.R', 'FFB.L', 'FFB.R']) },
  Shark: { file: join(ROOT, 'assets', 'animals', 'Shark.glb'), height: shark.height, speed: { Swim: shark.walk, Fast: shark.run }, feet: [], water: true, sweep: [['Swim', 'Tail4', 'x'], ['Fast', 'Tail4', 'x'], ['Swim', 'Head', 'x']] },
  People: { file: join(ROOT, 'assets', 'people', 'people.glb'), scale: SIZE, speed: {}, feet: [['Foot.L', 'left'], ['Foot.R', 'right']], ball: [0, -0.012, 0.160], people: true, sweep: [['Clap', 'Palm.L', 'x']] },
  Man: { file: join(GAME1, 'assets', 'animals', 'raw', 'Man.glb'), scale: SIZE, speed: {}, feet: [['Foot.L', 'left'], ['Foot.R', 'right']], only: ['Walk', 'Run', 'Sitting', 'Standing'], sweep: [['Sitting', 'Hips', 'y'], ['Standing', 'Hips', 'y'], ['Walk', 'Hips', 'y']] }
};
const GAIT = /^(\w*Walk|WalkR|Gallop|GallopR|Run|Crawl|Haul|Hop|Bound|Trot|Shuffle|Climb)$/, clipName = n => n.replace(/^.*\|(Man_)?/, '');

let io = null;
async function open(file) { if (!io) { await MeshoptDecoder.ready; io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }); } return (await io.read(file)).getRoot(); }

/** a skeleton that can be put at any moment of a movement */
function rig(root) {
  const nodes = root.listNodes(), at = new Map(nodes.map((n, i) => [n, i])), bone = nodes.map(n => ({ name: n.getName(), up: -1, rest: [n.getTranslation(), n.getRotation(), n.getScale()], t: new THREE.Vector3(), r: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4() }));
  nodes.forEach((n, i) => { for (const c of n.listChildren()) bone[at.get(c)].up = i; });
  const order = [], go = i => { order.push(i); bone.forEach((b, k) => { if (b.up === i) go(k); }); }; bone.forEach((b, i) => { if (b.up < 0) go(i); });
  const clips = {}; for (const a of root.listAnimations()) {
    const ch = []; let secs = 0; for (const c of a.listChannels()) { const s = c.getSampler(), T = s.getInput(), V = s.getOutput(), times = [], vals = []; for (let i = 0; i < T.getCount(); i++) times.push(T.getScalar(i)); for (let i = 0; i < V.getCount(); i++) vals.push(V.getElement(i, [])); secs = Math.max(secs, times[times.length - 1]); if (c.getTargetNode()) ch.push({ b: at.get(c.getTargetNode()), path: c.getTargetPath(), step: s.getInterpolation() === 'STEP', cubic: s.getInterpolation() === 'CUBICSPLINE', times, vals }); }
    clips[clipName(a.getName())] = { secs, ch };
  }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const pose = (clip, time) => {
    for (const b of bone) { b.t.fromArray(b.rest[0]); b.r.fromArray(b.rest[1]); b.s.fromArray(b.rest[2]); }
    if (clip) for (const c of clip.ch) {
      const T = c.times; let i = 0; while (i < T.length - 1 && T[i + 1] <= time) i++; const j = Math.min(i + 1, T.length - 1), k = c.step || j === i ? 0 : Math.min(1, Math.max(0, (time - T[i]) / (T[j] - T[i]))), of = n => c.vals[c.cubic ? n * 3 + 1 : n], A = of(i), B = of(j), b = bone[c.b];
      if (c.path === 'rotation') b.r.copy(qa.fromArray(A).normalize().slerp(qb.fromArray(B).normalize(), k)); else if (c.path === 'translation' || c.path === 'scale') { const v = c.path === 'scale' ? b.s : b.t; v.set(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); }
    }
    for (const i of order) { const b = bone[i]; b.m.compose(b.t, b.r, b.s); if (b.up >= 0) b.m.premultiply(bone[b.up].m); }
  };
  return { nodes, bone, clips, pose, at };
}
/** every third corner of the skin, in the pose the skeleton is in now. each(point, strongest bone) */
function corners(g, each, every = 3) {
  const v = new THREE.Vector3(), w = new THREE.Vector3(), o = new THREE.Vector3(), el = [], J = [], K = [];
  for (const n of g.nodes) {
    const skin = n.getSkin(), mesh = n.getMesh(); if (!mesh || !skin || n.getName() === 'Far') continue; const joints = skin.listJoints().map(j => g.at.get(j)), ib = skin.getInverseBindMatrices(), IB = joints.map((_, i) => new THREE.Matrix4().fromArray(ib.getElement(i, []))), M = joints.map((j, i) => new THREE.Matrix4().multiplyMatrices(g.bone[j].m, IB[i]));
    for (const p of mesh.listPrimitives()) { const P = p.getAttribute('POSITION'), A = p.getAttribute('JOINTS_0'), Q = p.getAttribute('WEIGHTS_0'); for (let i = 0; i < P.getCount(); i += every) { v.fromArray(P.getElement(i, el)); A.getElement(i, J); Q.getElement(i, K); o.set(0, 0, 0); let sum = 0, top = 0; for (let k = 0; k < 4; k++) if (K[k]) { o.addScaledVector(w.copy(v).applyMatrix4(M[J[k]]), K[k]); sum += K[k]; if (K[k] > K[top]) top = k; } if (sum && isFinite(o.x + o.y + o.z)) each(o.divideScalar(sum), joints[J[top]], K[top] / sum, () => [0, 1, 2, 3].filter(k => K[k]).map(k => [g.bone[joints[J[k]]].m.elements, v.clone().applyMatrix4(IB[J[k]]), K[k] / sum])); } }
  }
}
const box = g => { const b = new THREE.Box3(); corners(g, p => b.expandByPoint(p)); return b; };

/** everything this file knows about one animal: { name, size, clips: { Walk: { secs, gait, off, feet: [{ joint, name, down, lands, share, speed, ... }], ... } }, sweeps } */
async function measure(name, file) {
  const k = MODELS[name], g = rig(await open(file || k.file)), find = n => { const i = g.bone.findIndex(b => b.name === n); if (i < 0) throw new Error(name + ' has no joint ' + n); return i; };
  g.pose(g.clips.Idle || Object.values(g.clips)[0], 0); const B = box(g), scale = k.height ? k.height / (B.max.y - B.min.y) : k.scale || 1, size = B.getSize(new THREE.Vector3()).multiplyScalar(scale), base = k.height ? B.min.y * scale : 0;   // (as src/models/animals.js does: the lowest point is put on the ground)
  const feet = k.feet.map(([joint, what]) => ({ joint, what, i: find(joint), tip: new THREE.Vector3() }));
  if (k.ball) { g.pose(null, 0); for (const f of feet) { const m = g.bone[f.i].m, p = new THREE.Vector3().setFromMatrixPosition(m).add(new THREE.Vector3(...k.ball).divideScalar(scale)); f.tip.copy(p.applyMatrix4(m.clone().invert())); } }
  if (k.tips) { const best = new Map(); corners(g, (p, b, w) => { const f = feet.find(f => f.i === b); if (!f || w < 0.5) return; const l = p.clone().applyMatrix4(g.bone[b].m.clone().invert()), d = l.length(); if (d > (best.get(f) || 0)) { best.set(f, d); f.tip.copy(l); } }); }
  /* the sole: the corners of the skin that hang on the foot (or, if none do, on the leg it ends). The lowest of them is what touches the ground */
  const soles = feet.map(() => []); corners(g, (p, b, w, hold) => { const q = feet.findIndex(f => f.i === b); if (q >= 0) soles[q].push(hold()); }, 1);
  const lowest = q => { if (!soles[q].length) return NaN; let y = 1e9; for (const c of soles[q]) { let s = 0; for (const [m, x, w] of c) s += w * (m[1] * x.x + m[5] * x.y + m[9] * x.z + m[13]); y = Math.min(y, s); } return y * scale - base; };
  const place = f => f.tip.clone().applyMatrix4(g.bone[f.i].m).multiplyScalar(scale), out = { name, size, scale, base, water: !!k.water, clips: {}, sweeps: [] };
  const names = Object.keys(g.clips).filter(n => !k.only || k.only.includes(n)), path = {}, under = {}; for (const n of names) { const c = g.clips[n], P = path[n] = feet.map(() => []), U = under[n] = feet.map(() => []); for (let i = 0; i <= N; i++) { g.pose(c, c.secs * i / N); feet.forEach((f, q) => { P[q].push(place(f)); U[q].push(lowest(q)); }); } }
  for (const n of names) {
    const secs = g.clips[n].secs, off = (k.off || []).includes(n), gait = feet.length > 0 && GAIT.test(n), c = out.clips[n] = { secs, gait, off: off || !feet.length, game: k.speed[n], feet: [] }; if (c.off) continue;
    feet.forEach((f, q) => {
      const P = path[n][q], U = under[n][q], y = P.map(p => p.y), lo = Math.min(...y), hi = Math.max(...y), high = gait && Math.min(...U) > Math.min(...under[n].flat().filter(isFinite)) + 0.15 * size.y;
      const down = P.slice(0, N).map((p, i) => gait && k.ball ? p.y <= lo + 0.007 : gait ? !high && p.y <= lo + (hi - lo) * LOW : U[i] < 0.07 * Math.min(size.y, size.z)); c.feet.push({ joint: f.joint, tip: (k.tips || k.ball) && f.tip.toArray(), name: f.what, down, high, share: down.filter(Boolean).length / N, P, sole: under[n][q] });
    });
    if (!gait) continue;
    const step = f => f.P.slice(0, N).map((p, i) => f.down[i] && (i + 1 === N ? f.down[0] : f.down[i + 1]) ? [(f.P[i + 1].x - p.x), (f.P[i + 1].z - p.z)] : null), all = c.feet.flatMap(f => step(f).filter(Boolean)), mean = q => all.reduce((s, v) => s + v[q], 0) / (all.length || 1), axis = Math.abs(mean(0)) > Math.abs(mean(1)) ? 0 : 1, dt = secs / N;
    c.axis = 'xz'[axis]; c.way = mean(axis) > 0 ? -1 : 1; const go = v => -c.way * v[axis];
    for (const f of c.feet) {
      const s = step(f), on = s.filter(Boolean).map(go), v = on.map(d => d / dt); f.lands = f.down.flatMap((d, i) => d && !f.down[(i + N - 1) % N] ? [i / N] : []); f.speed = v.reduce((a, b) => a + b, 0) / (v.length || 1); f.slowest = v.length ? Math.min(...v) : 0; f.fastest = v.length ? Math.max(...v) : 0;
      const along = f.P.map(p => p.getComponent(axis ? 2 : 0)); f.reach = Math.max(...along) - Math.min(...along); f.covers = on.reduce((a, b) => a + b, 0) / Math.max(1, f.lands.length);
    }
    c.speed = c.feet.reduce((a, f) => a + f.speed * f.share, 0) / (c.feet.reduce((a, f) => a + f.share, 0) || 1); c.air = [...Array(N).keys()].filter(i => c.feet.every(f => !f.down[i])).length / N;
    // slip: with the body moving evenly, how far a standing foot gets from the spot it landed on (the most, in one step)
    const slip = (f, speed) => { const s = step(f), from = f.down.findIndex((d, i) => d && !f.down[(i + N - 1) % N]); let at = 0, lo = 0, hi = 0, most = 0; for (let i = 0; i < N; i++) { const d = s[((from < 0 ? 0 : from) + i) % N]; if (d) { at += speed * dt - go(d); lo = Math.min(lo, at); hi = Math.max(hi, at); most = Math.max(most, hi - lo); } else at = lo = hi = 0; } return most; };
    for (const f of c.feet) { f.slip = slip(f, c.speed); if (c.game) f.slipGame = slip(f, c.game); }
  }
  const len = Math.max(size.z, size.x); for (const [n, joint, dir] of k.sweep || []) { const c = g.clips[n], v = []; if (!c || !g.bone.some(b => b.name === joint)) continue; const i = find(joint);   // (an old model may have other joints)
    for (let q = 0; q <= N; q++) { g.pose(c, c.secs * q / N); v.push(new THREE.Vector3().setFromMatrixPosition(g.bone[i].m).multiplyScalar(scale)[dir] - (dir === 'y' ? base : 0)); } const lo = Math.min(...v), hi = Math.max(...v); out.sweeps.push({ clip: n, joint, dir, by: hi - lo, lo, hi, first: v[0], last: v[N], part: (hi - lo) / len }); }
  return out;
}

export { MODELS, GAIT, clipName, measure, open, rig, corners, N };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2).filter(a => !a.startsWith('--')), f2 = v => v.toFixed(2), cm = v => (v * 100).toFixed(1) + ' cm', DIR = { x: 'side to side', y: 'up and down', z: 'forward and back' }, all = [];
  for (const n of only) if (!MODELS[n]) { console.error('No animal called ' + n + '. There are: ' + Object.keys(MODELS).join(', ')); process.exit(1); }
  for (const name of Object.keys(MODELS).filter(n => !only.length || only.includes(n))) {
    if (!existsSync(MODELS[name].file)) { console.log('\n' + name + ': no file ' + MODELS[name].file); continue; }
    const m = await measure(name); all.push(m); if (process.argv.includes('--json')) continue;
    console.log(`\n${name}: ${f2(m.size.z)} m long, ${f2(m.size.y)} m high, ${f2(m.size.x)} m wide. ` + Object.entries(m.clips).map(([n, c]) => n + ' ' + f2(c.secs) + ' s').join(', '));
    for (const [n, c] of Object.entries(m.clips)) {
      if (!c.gait || c.off) continue; console.log(`  ${n}: feet go ${f2(c.speed)} m/s${c.axis === 'x' ? ' sideways' : ''}, so ${f2(c.speed * c.secs)} m each round${c.game ? `; the game plays it for ${f2(c.game)} m/s` : ''}; ${Math.round(c.air * 100)}% of the time no foot is down`);
      for (const f of c.feet) console.log(`    ${f.name.padEnd(12)} lands ${(f.high ? 'never down' : f.lands.map(f2).join(' and ') || 'never lifts').padEnd(13)} down ${String(Math.round(f.share * 100)).padStart(3)}%  speed ${f2(f.speed)} (${f2(f.slowest)} to ${f2(f.fastest)})  slip ${cm(f.slip)}${c.game ? `, in the game ${cm(f.slipGame)}` : ''}  reach ${f2(f.reach)} m  sole ${cm(Math.min(...f.sole))} to ${cm(Math.max(...f.sole))} high`);
    }
    for (const s of m.sweeps) console.log(`  ${s.clip}: ${s.joint} moves ${s.by.toFixed(3)} m ${DIR[s.dir]}, ${Math.round(s.part * 100)}% of its length${s.dir === 'y' ? ` (from ${f2(s.lo)} to ${f2(s.hi)} m; starts ${f2(s.first)}, ends ${f2(s.last)})` : ''}`);
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(all, (k, v) => k === 'P' || k === 'down' || k === 'sole' ? undefined : typeof v === 'number' ? +v.toFixed(4) : v, 1));
}
