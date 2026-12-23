// The croc, the goanna, the wallaby and the mud crab (see kit.mjs).
import { skeleton, V, ss, lerp, TAU, sin, cos, abs, hex, mix, mul, noise, S, E, blade, spike, eye, reach, step, make } from './kit.mjs';
import { GAITS, footAt } from '../../src/data/gaits.js';
const LR = [['L', 1], ['R', -1]], LEGS4 = [['Front', 'L', 1], ['Front', 'R', -1], ['Back', 'L', 1], ['Back', 'R', -1]];
/** the four legs of a reptile, put where the table (src/data/gaits.js) says. o: the pose of the body; at: { Front: [x, y, z], Back: [...] } the middle of
 *  each foot's path; toe: how long the foot is; out: how far the toes turn out; turn: the body turns this way (1: left) and the feet step round it.
 *  A foot rolls up over its toes before it leaves the ground, and comes down heel first */
const stride = (sk, g, u, o, at, { toe = [0.19, 0.25], out = 0.25, knee = [1, 0.55, 0], turn = 0 } = {}) => {
  LEGS4.forEach(([w, s, k], i) => {
    const [up, on, t] = footAt(turn ? { ...g, go: g.turn } : g, u - g.order[i]), p = at[w], roll = t < 0 ? 0 : ss(0.80, 1, t) * 0.45, sw = t < 0 ? (((u - g.order[i]) % 1 + 1) % 1 - g.down) / (1 - g.down) : 0, tilt = t < 0 ? lerp(0.45, -0.12, ss(0, 0.75, sw)) * (1 - ss(0.88, 1, sw)) : roll;
    let x = k * p[0], z = p[2] + (turn ? 0 : on); if (turn) { const a = turn * on, c = cos(a), n = sin(a); [x, z] = [x * c + z * n, z * c - x * n]; }
    sk.plant(o, [w + 'Leg' + s, w + 'Low' + s, w + 'Foot' + s], [x, p[1] + up + toe[i >> 1] * sin(Math.max(0, tilt)) * (t < 0 ? lerp(1, 0.6, ss(0.1, 0.5, sw)) : 1), z], { knee: [k * knee[0], knee[1], (w === 'Back' ? 1 : -1) * (knee[2] || 0.35)], foot: [tilt, k * out + (turn ? turn * on : 0), 0] });
  }); return o;
};
/** a sprawling walk: the legs swing round the body and lift, and the body bends the other way to the tail. sw, li: how far, how high */
const sprawl = (u, sw, li, bend, tail) => {
  const o = { Body: { r: [0, bend * sin(u * TAU), 0.02 * sin(u * TAU)] }, Chest: { r: [0, -bend * 1.6 * sin(u * TAU), 0] }, Neck: { r: [0, -bend * 0.5 * sin(u * TAU), 0] }, Head: { r: [0, bend * 0.9 * sin(u * TAU), 0] } };
  for (let i = 1; i <= tail; i++) o['Tail' + i] = { r: [0, bend * 1.15 * sin(u * TAU - i * 0.55), 0] };
  for (const [leg, at] of [['FrontLeg', 0], ['BackLeg', 0.5]]) for (const [s, k] of LR) { const t = (u + at + (k > 0 ? 0 : 0.5)) % 1, f = t < 0.62 ? 0.5 - t / 0.62 : -0.5 + ss(0, 1, (t - 0.62) / 0.38), up = t < 0.62 ? 0 : sin((t - 0.62) / 0.38 * Math.PI); o[leg + s] = { r: [0, -k * f * sw, k * up * li] }; o[leg.replace('Leg', 'Low') + s] = { r: [0, -k * f * sw * 0.3, -k * up * li * 0.5] }; o[leg.replace('Leg', 'Foot') + s] = { r: [up * 0.5, k * f * sw * 0.9, 0] }; }
  return o;
};

// ---------------------------------------------------------------- the saltwater croc: 4.6 m, a big male
{
  const TZ = [-0.62, -0.98, -1.34, -1.70, -2.06, -2.38], bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.38, 0]], ['Chest', 'Body', [0, 0.40, 0.45]], ['Neck', 'Chest', [0, 0.42, 0.88]], ['Head', 'Neck', [0, 0.44, 1.20]], ['Jaw', 'Head', [0, 0.39, 1.22]],
    ...TZ.map((z, i) => ['Tail' + (i + 1), i ? 'Tail' + i : 'Body', [0, 0.38 - i * 0.035, z]]),
    ['FrontLegL', 'Chest', [0.24, 0.36, 0.62]], ['FrontLowL', 'FrontLegL', [0.47, 0.27, 0.54]], ['FrontFootL', 'FrontLowL', [0.50, 0.06, 0.62]], ['BackLegL', 'Body', [0.23, 0.36, -0.44]], ['BackLowL', 'BackLegL', [0.52, 0.30, -0.28]], ['BackFootL', 'BackLowL', [0.54, 0.06, -0.46]], ['LidL', 'Head', [0.127, 0.574, 1.375]]];
  const tailR = [0.205, 0.180, 0.150, 0.118, 0.086, 0.052], tail = TZ.map((z, i) => S('Tail' + (i + 1), [0, 0.385 - i * 0.030, z + 0.02], [0, 0.355 - i * 0.030, (TZ[i + 1] || -2.62)], tailR[i], tailR[i + 1] || 0.026, 'Main', 0.02));
  const toes = (bone, x, z, n, l) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.42 + 0.25; return S(bone, [x, 0.045, z], [x + sin(a) * l, 0.022, z + cos(a) * l], 0.030, 0.018, 'Main', 0.02); });
  const claws = (bone, x, z, n, l) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.42 + 0.25; return spike(bone, [x + sin(a) * l, 0.026, z + cos(a) * l], [x + sin(a) * (l + 0.055), 0.006, z + cos(a) * (l + 0.055)], 0.012, 0.012, 'Claw', 4); });
  /** half the width of the snout at z: broad at the back, pinched behind the nostrils */
  const wide = z => lerp(0.200, 0.122, ss(1.40, 1.82, z)) + 0.016 * Math.exp(-(((z - 1.98) / 0.09) ** 2)) - 0.05 * ss(2.00, 2.10, z), teeth = [];
  for (let i = 0; i < 11; i++) { const z = 1.44 + i * 0.056, x = wide(z) - 0.010, big = [0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0][i], l = 0.032 + big * 0.022; teeth.push(spike('Head', [x, 0.420, z], [x + 0.006, 0.420 - l, z], 0.011, 0.011, 'Tooth', 4)); if (i < 10) teeth.push(spike('Jaw', [x - 0.006, 0.395, z + 0.028], [x + 0.004, 0.395 + 0.026 + (i === 7 ? 0.035 : 0), z + 0.028], 0.010, 0.010, 'Tooth', 4)); }
  const scutes = []; const top = z => z > 0.80 ? 0.60 : z > -0.55 ? 0.655 - 0.10 * ((z - 0.1) / 0.75) ** 2 : 0.565 - (abs(z) - 0.55) * 0.075 - ss(0.6, 2.4, -z) * 0.16;
  for (let i = 0; i < 15; i++) { const z = 0.86 - i * 0.105, b = z > 0.40 ? 'Chest' : z > -0.60 ? 'Body' : 'Tail1'; for (const x of [0.055, 0.145, 0.225]) { const y = top(z) - x * x * 2.3; if (x === 0.225 && (i < 3 || i > 11)) continue; scutes.push(spike(b, [x, y - 0.022, z + 0.030], [x * 1.04, y + 0.020 - x * 0.03, z - 0.035], 0.034, 0.048, 'Scute', 6)); } }
  for (let i = 0; i < 9; i++) { const z = -0.74 - i * 0.105, x = lerp(0.085, 0.018, i / 8), b = 'Tail' + (1 + TZ.filter((q, k) => k && z < q).length); scutes.push(spike(b, [x, top(z) - 0.035, z + 0.035], [x * 1.1, top(z) + 0.050, z - 0.045], 0.018, 0.046, 'Scute', 5)); }
  for (let i = 0; i < 10; i++) { const z = -1.69 - i * 0.088, b = 'Tail' + (1 + TZ.filter((q, k) => k && z < q).length), y = 0.455 - (i * 0.0165); scutes.push(spike(b, [0, y - 0.03, z + 0.035], [0, y + 0.095 - i * 0.004, z - 0.055], 0.014, 0.048, 'Scute', 5)); }
  const DARK = hex(0x2f3022), OLIVE = hex(0x5f5c3f), TAN = hex(0x8a8055), CREAM = hex(0xcfc39a), GUM = hex(0xd8b48c);
  const paint = (p, n, m) => {
    if (m === 'Tooth') return hex(0xe9e2c8); if (m === 'Claw') return hex(0x2a261c); if (m === 'Gold') return hex(0xb99a3a);
    const f = noise(p.x * 7, p.y * 7, p.z * 7), g = noise(p.x * 26, p.y * 26, p.z * 26), band = ss(0.1, 0.8, sin(p.z * 11 + f * 1.6) + f * 0.5) * (p.z < 1.1 ? 1 : 0.25), low = ss(0.10, -0.55, n.y);
    let c = mix(mix(OLIVE, TAN, 0.35 + 0.4 * f), DARK, 0.62 * band); c = mix(c, DARK, 0.30 * ss(0.5, 1, n.y)); c = mix(c, CREAM, low * (p.z < -1.2 ? 0.45 : 0.9)); if (m === 'Scute') c = mul(c, 0.80);
    if (m === 'Up' && n.y < -0.55 && p.y > 0.37 && p.z > 1.42 || m === 'Low' && n.y > 0.55 && p.z > 1.30) c = GUM; return mul(c, 1 + 0.13 * g);
  };
  const sway = (o, a, u, n = 1) => { for (let i = 1; i <= 6; i++) o['Tail' + i] = { r: [0, a * (0.35 + i * 0.13) * sin(u * TAU * n - i * 0.75), 0] }; return o; };
  /** legs folded back along the body, as when it swims: worked out once, then they go with the body */
  const FOLD = {}; { const sk0 = skeleton(bones); for (const [w, s, k] of LEGS4) sk0.plant(FOLD, [w + 'Leg' + s, w + 'Low' + s, w + 'Foot' + s], w === 'Front' ? [k * 0.35, 0.21, 0.20] : [k * 0.37, 0.21, -1.00], { knee: [k, 0.15, 0], foot: [0.15, k * 2.75, 0] }); }
  const tuck = (o, u = 0) => { for (const [w, s, k] of LEGS4) { const r = FOLD[w + 'Leg' + s].r; Object.assign(o, { [w + 'Leg' + s]: { r: [r[0], r[1], r[2] + k * 0.03 * sin(u * TAU + (w === 'Back' ? 1 : 0))] }, [w + 'Low' + s]: FOLD[w + 'Low' + s], [w + 'Foot' + s]: FOLD[w + 'Foot' + s] }); } return o; };
  /* ---- how it moves ---- */
  const sk = skeleton(bones), G = GAITS.Croc, SPREAD = { Front: [0.60, 0.065, 0.72], Back: [0.66, 0.065, -0.26] }, HIGH = { Front: [0.42, 0.065, 0.66], Back: [0.44, 0.065, -0.42] }, EASY = { knee: [1, 0.55, 0.35] };
  /** all four feet flat on the ground here */
  const feet = (o, at, k = 1, to = at) => { for (const [w, s, d] of LEGS4) sk.plant(o, [w + 'Leg' + s, w + 'Low' + s, w + 'Foot' + s], at[w].map((v, i) => (i ? 1 : d) * lerp(v, to[w][i], k)), { knee: [d, 0.55, w === 'Back' ? 0.35 : -0.35], foot: [0, d * lerp(0.5, 0.25, k), 0] }); return o; };
  /** on its belly. down: 1 is flat */
  const belly = (o = {}, down = 1) => { o.Body = { ...(o.Body || {}), t: [0, -0.125 * down, 0] }; return feet(o, SPREAD); };
  /** the tail as a wave that runs back along it. a: how wide; droop: how much it hangs, to keep its tip on the ground when the body is up */
  const tailWave = (o, a, u, droop = 0, lag = 0.62) => { for (let i = 1; i <= 6; i++) o['Tail' + i] = { r: [i === 1 ? -droop : i < 5 ? -droop * 0.75 : 0, a * (0.45 + i * 0.11) * sin(u * TAU - i * lag), 0] }; return o; };
  /** the body swings once a round: a shoulder goes forward with its foot, and the hip across from it does too */
  const swing = (u, chest, hips, up, bob, tail) => { const c = cos((u - 0.03) * TAU); return tailWave({ Body: { r: [0, hips * c, 0.025 * sin(u * TAU)], t: [0, up + bob * cos((u - 0.18) * TAU * 2), 0] }, Chest: { r: [0, -(chest + hips) * c, -0.02 * sin(u * TAU)] }, Neck: { r: [-0.02, chest * 0.55 * c, 0] }, Head: { r: [0.02, chest * 0.5 * c, 0] } }, tail, u + 0.18, up * 0.42 + 0.012); };
  const float = (o = {}, u = 0, a = 0.07) => sway(tuck({ ...o, Body: { r: [-0.05, 0, 0], t: [0, 0.012 * sin(u * TAU), 0], ...(o.Body || {}) }, Head: { r: [0.05, 0, 0], ...(o.Head || {}) } }, u), a, u);
  const breathe = (u, n = 1) => -0.014 * sin(u * TAU * n);
  /** a pose between two others, bone by bone */
  const between = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const p = a[n] || {}, q = b[n] || {}; o[n] = {}; for (const [w, none] of [['r', 0], ['t', 0]]) if (p[w] || q[w]) o[n][w] = [0, 1, 2].map(i => lerp((p[w] || [])[i] ?? none, (q[w] || [])[i] ?? none, k)); } return o; };
  const shut = { LidL: { s: [1, 1, 1] }, LidR: { s: [1, 1, 1] } };
  await make('Croc', { land: 1, bones, paint, lids: ['Lid'], solids: [
    { cell: 0.046, melt: 0.10, warp: p => { p.x *= lerp(1, 0.50, ss(-0.7, -2.0, p.z)); }, shapes: [E('Body', [0, 0.385, -0.08], [0.375, 0.245, 0.64]), E('Chest', [0, 0.40, 0.48], [0.285, 0.205, 0.44]), S('Neck', [0, 0.425, 0.80], [0, 0.440, 1.16], 0.215, 0.180), E('Neck', [0.11, 0.40, 1.05], [0.11, 0.12, 0.18]), ...tail,
      S('FrontLegL', [0.22, 0.36, 0.62], [0.47, 0.27, 0.54], 0.085, 0.062), S('FrontLowL', [0.47, 0.27, 0.54], [0.50, 0.07, 0.61], 0.060, 0.045), S('BackLegL', [0.20, 0.36, -0.46], [0.52, 0.30, -0.28], 0.125, 0.082), S('BackLowL', [0.52, 0.30, -0.28], [0.54, 0.08, -0.45], 0.080, 0.050)] },
    { cell: 0.020, melt: 0.03, shapes: [...toes('FrontFootL', 0.50, 0.62, 5, 0.13), ...toes('BackFootL', 0.54, -0.44, 4, 0.18), E('FrontFootL', [0.50, 0.050, 0.625], [0.055, 0.040, 0.07]), E('BackFootL', [0.54, 0.052, -0.42], [0.062, 0.042, 0.10])] },
    { cell: 0.0235, melt: 0.05, shapes: [E('Head', [0, 0.470, 1.31], [0.225, 0.118, 0.245], 'Up'), E('Head', [0, 0.440, 1.62], [0.155, 0.068, 0.37], 'Up', 0.06), E('Head', [0, 0.436, 1.955], [0.128, 0.058, 0.130], 'Up'), E('Head', [0.092, 0.560, 1.355], [0.050, 0.044, 0.078], 'Up', 0.03), E('Head', [0, 0.488, 1.99], [0.050, 0.026, 0.045], 'Up', 0.03), S('Head', [0.045, 0.505, 1.45], [0.030, 0.480, 1.88], 0.026, 0.018, 'Up', 0.03)] },
    { cell: 0.0235, melt: 0.05, shapes: [E('Jaw', [0, 0.355, 1.33], [0.200, 0.068, 0.21], 'Low'), E('Jaw', [0, 0.360, 1.62], [0.143, 0.044, 0.38], 'Low', 0.06), E('Jaw', [0, 0.366, 1.95], [0.108, 0.036, 0.110], 'Low')] }],
    parts: [...teeth, ...scutes, ...claws('FrontFootL', 0.50, 0.62, 5, 0.13), ...claws('BackFootL', 0.54, -0.44, 4, 0.18)], balls: [{ bone: 'Head', at: [0.122, 0.572, 1.372], r: 0.030, mat: 'Gold' }, { bone: 'Head', at: [0.139, 0.577, 1.382], r: 0.017, mat: 'Black' }, { bone: 'LidL', at: [0.127, 0.574, 1.375], r: 0.0385, mat: 'Main' }],
    clips: {
      // on the bank
      Idle: { sit: 1, secs: 6.5, pose: u => belly(sway({ Chest: { r: [breathe(u, 2), 0, 0] }, Head: { r: [0.02, 0, 0] } }, 0.03, u)) },
      Gape: { sit: 1, secs: 7.5, pose: u => belly(sway({ Neck: { r: [-0.10, 0, 0] }, Head: { r: [-0.40 + breathe(u, 2), 0, 0] }, Jaw: { r: [0.52 + 0.03 * sin(u * TAU), 0, 0] } }, 0.03, u)) },
      Asleep: { sit: 1, secs: 8, pose: u => belly({ ...shut, Chest: { r: [breathe(u, 2) * 1.3, 0, 0] }, Head: { r: [0.05, 0.12, 0.05] }, Neck: { r: [0, 0.10, 0] }, Tail1: { r: [0, 0.10, 0] }, Tail2: { r: [0, 0.16, 0] }, Tail3: { r: [0, 0.2, 0] }, Tail4: { r: [0, 0.2, 0] } }, 1.05) },
      Hiss: { secs: 1.8, pose: u => { const a = ss(0, 0.18, u) * (1 - ss(0.82, 1, u)), w = sin((u - 0.18) * TAU * 1.2) * a; const o = belly(sway({ Body: { r: [-0.05 * a, 0, 0] }, Chest: { r: [-0.10 * a, 0.16 * w, 0] }, Neck: { r: [-0.16 * a, 0.22 * w, 0] }, Head: { r: [-0.30 * a, 0.18 * w, 0] }, Jaw: { r: [0.58 * a, 0, 0] } }, 0.10 + 0.16 * a, u, 1), 1 - 0.30 * a); o.Tail1.r[0] = 0.07 * a; return o; } },
      // up on its feet: front half first, then the back
      Rise: { secs: 1.5, pose: u => { const f = ss(0.05, 0.65, u), b = ss(0.30, 0.95, u), h = (f + b) / 2; const o = tailWave({ Body: { r: [-(f - b) * 0.10, 0, 0], t: [0, lerp(-0.120, 0.05, h), 0] }, Neck: { r: [-0.08 * f * (1 - b), 0, 0] }, Head: { r: [0.05 * f * (1 - b), 0, 0] } }, 0.03, 0, 0.033 * h); o.Tail1.r[0] += (f - b) * 0.13; return feet(o, SPREAD, h, HIGH); } },
      Walk: { secs: G.Walk.secs, fps: 30, pose: u => stride(sk, G.Walk, u, swing(u, 0.13, 0.10, 0.05, 0.010, 0.17), HIGH, EASY) },
      Crawl: { secs: G.Crawl.secs, fps: 30, pose: u => stride(sk, G.Crawl, u, swing(u, 0.17, 0.13, -0.112, 0.006, 0.24), SPREAD, { ...EASY, out: 0.4 }) },
      Haul: { secs: G.Haul.secs, fps: 30, pose: u => { const o = swing(u, 0.18, 0.15, -0.09, 0.008, 0.34); o.Chest.r[0] = -0.09; o.Neck.r[0] = -0.10; o.Head.r[0] = 0.15; return stride(sk, G.Haul, u, o, SPREAD, { ...EASY, out: 0.4 }); } },
      ...Object.fromEntries([['TurnL', 1], ['TurnR', -1]].map(([n, k]) => [n, { secs: G.Turn.secs, fps: 30, pose: u => { const o = tailWave({ Body: { r: [0, 0.03 * sin(u * TAU * 2), 0], t: [0, 0.02 + 0.006 * sin(u * TAU * 2), 0] }, Chest: { r: [0, k * 0.12, 0] }, Neck: { r: [0, k * 0.14, 0] }, Head: { r: [0, k * 0.12, 0] } }, 0.05, u, 0.02); for (let i = 1; i <= 6; i++) o['Tail' + i].r[1] += k * 0.13; return stride(sk, G.Turn, u, o, HIGH, { ...EASY, turn: k }); } }])),
      // down the mud on its belly: the front feet push, the back legs trail
      Slide: { secs: 0.9, pose: u => { const o = sway({ Body: { r: [0, 0.03 * sin(u * TAU), 0], t: [0, -0.125, 0] }, Head: { r: [-0.08, 0, 0] } }, 0.30, u); for (const [w, s, k] of LEGS4) { const p = sin(u * TAU + (k > 0 ? 0 : Math.PI)); sk.plant(o, [w + 'Leg' + s, w + 'Low' + s, w + 'Foot' + s], w === 'Front' ? [k * 0.56, 0.06 + 0.03 * Math.max(0, -p), 0.50 + 0.16 * cos(u * TAU + (k > 0 ? 0 : Math.PI))] : [k * 0.46, 0.075, -0.98 + 0.03 * p], { knee: [k, 0.5, w === 'Front' ? -0.5 : 0.3], foot: [0, k * (w === 'Front' ? 0.3 : 1.9), 0] }); } return o; } },
      // in the water
      Float: { wet: 1, secs: 6, pose: u => float({}, u) },
      Swim: { wet: 1, secs: 1.5, pose: u => sway(tuck({ Body: { r: [0, 0.035 * sin(u * TAU + 0.6), 0] }, Chest: { r: [0, -0.045 * sin(u * TAU + 0.6), 0] }, Head: { r: [0, -0.03 * sin(u * TAU + 0.6), 0] } }, u), 0.355, u) },
      /* the strike: coil, burst, SNAP (at 0.5 s, as it always was), fall on its belly. It moves itself 0.75 m forward; the game does the rest */
      Lunge: { wet: 1, secs: 1.1, fps: 30, pose: u => {
        const c = ss(0, 0.10, u) * (1 - ss(0.12, 0.22, u)), a = ss(0.10, 0.27, u) * (1 - ss(0.42, 0.455, u)), b = ss(0.12, 0.40, u) * (1 - ss(0.56, 0.80, u)), z = ss(0.12, 0.40, u) * (1 - ss(0.62, 1, u)), k = ss(0.55, 0.92, u), hit = Math.exp(-(((u - 0.47) / 0.035) ** 2)), thump = Math.exp(-(((u - 0.80) / 0.05) ** 2));
        const o = sway(tuck({ Body: { r: [-0.34 * b + 0.05 * c, 0, 0.05 * b], t: [0, 0.16 * b - 0.05 * c - 0.02 * thump, -0.12 * c + 0.75 * z] }, Chest: { r: [0.10 * hit, 0, 0] }, Neck: { r: [0.10 * c - 0.12 * b, 0, 0] }, Head: { r: [-0.50 * a + 0.10 * hit, 0, 0] }, Jaw: { r: [0.72 * a, 0, 0] } }), 0.10 + 0.42 * b, u * 1.6 + 0.2);
        return between(o, belly({ Body: { r: [0, 0, 0] }, Head: { r: [0.02, 0, 0] } }), k);
      } }
    } });
}

// ---------------------------------------------------------------- the goanna: a lace monitor, 1.5 m, nosy and never in a hurry
{
  const TZ = [-0.17, -0.31, -0.45, -0.59, -0.73, -0.87], TR = [0.047, 0.037, 0.029, 0.022, 0.016, 0.011], bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.115, 0]], ['Chest', 'Body', [0, 0.125, 0.14]], ['Neck', 'Chest', [0, 0.145, 0.255]], ['Head', 'Neck', [0, 0.180, 0.385]], ['Jaw', 'Head', [0, 0.172, 0.395]], ['Tongue', 'Head', [0, 0.170, 0.43]],
    ...TZ.map((z, i) => ['Tail' + (i + 1), i ? 'Tail' + i : 'Body', [0, 0.110 - i * 0.016, z]]), ['FrontLegL', 'Chest', [0.050, 0.115, 0.175]], ['FrontLowL', 'FrontLegL', [0.118, 0.092, 0.150]], ['FrontFootL', 'FrontLowL', [0.130, 0.016, 0.185]], ['BackLegL', 'Body', [0.048, 0.108, -0.115]], ['BackLowL', 'BackLegL', [0.128, 0.098, -0.075]], ['BackFootL', 'BackLowL', [0.140, 0.016, -0.125]]];
  const foot = (b, x, z, l) => [-0.5, -0.12, 0.25, 0.62, 1.0].map((a, i) => spike(b, [x, 0.014, z], [x + sin(a) * l * (1 - abs(i - 2) * 0.1), 0.004, z + cos(a) * l * (1 - abs(i - 2) * 0.1)], 0.0085, 0.0075, 'Dark', 5));
  const paint = (p, n, m) => { if (m === 'Tongue') return hex(0x6a4a86); if (m === 'Dark') return hex(0x23262a); if (m === 'Gold') return hex(0x9a7a2a); const f = noise(p.x * 30, p.y * 30, p.z * 30), g = noise(p.x * 95, p.y * 95, p.z * 95), tail = ss(-0.20, -0.45, p.z), s = sin(p.z * lerp(46, 40, tail) + f * 0.9), band = ss(0.35, 0.8, s) * lerp(0.75 * ss(-0.35, 0.25, g + 0.15), 1, tail); let c = mix(hex(0x2b3036), hex(0x3d444a), 0.5 + 0.5 * f); c = mix(c, hex(0xd8cf9c), band * (p.z > 0.36 ? 0.35 : 0.9)); c = mix(c, hex(0xd9d3b0), 0.75 * ss(-0.15, -0.75, n.y) * (1 - tail)); if (p.z > 0.36 && p.y < 0.178) c = mix(c, hex(0xe2dba8), 0.65); return mul(c, 1 + 0.10 * g); };
  const look = (o, u) => { o.Tongue = { t: [0, 0, 0.075 * Math.max(0, sin(u * TAU * 3)) ** 5 - 0.03], r: [0.25 * sin(u * TAU * 12), 0, 0] }; return o; };
  await make('Goanna', { land: 1, bones, paint, solids: [
    { cell: 0.0128, melt: 0.030, shapes: [E('Body', [0, 0.112, -0.005], [0.074, 0.058, 0.155]), E('Chest', [0, 0.120, 0.155], [0.060, 0.052, 0.11]), S('Neck', [0, 0.135, 0.235], [0, 0.178, 0.375], 0.043, 0.032), ...TZ.map((z, i) => S('Tail' + (i + 1), [0, 0.110 - i * 0.016, z], [0, 0.094 - i * 0.015, TZ[i + 1] || -1.05], TR[i], TR[i + 1] || 0.0085, 'Main', 0.006)),
      S('FrontLegL', [0.045, 0.115, 0.175], [0.118, 0.092, 0.150], 0.024, 0.018), S('FrontLowL', [0.118, 0.092, 0.150], [0.130, 0.018, 0.183], 0.018, 0.012), S('BackLegL', [0.042, 0.108, -0.120], [0.128, 0.098, -0.075], 0.032, 0.022), S('BackLowL', [0.128, 0.098, -0.075], [0.140, 0.018, -0.123], 0.021, 0.013)] },
    { cell: 0.0082, melt: 0.016, shapes: [E('Head', [0, 0.190, 0.410], [0.033, 0.023, 0.050]), S('Head', [0, 0.186, 0.430], [0, 0.181, 0.498], 0.022, 0.0125)] }, { cell: 0.0082, melt: 0.014, shapes: [S('Jaw', [0, 0.170, 0.400], [0, 0.170, 0.490], 0.020, 0.0095)] }],
    parts: [...foot('FrontFootL', 0.130, 0.185, 0.052), ...foot('BackFootL', 0.140, -0.125, 0.064), spike('Tongue', [0, 0.172, 0.46], [0.008, 0.172, 0.545], 0.004, 0.003, 'Tongue', 4), spike('Tongue', [0, 0.172, 0.46], [-0.008, 0.172, 0.545], 0.004, 0.003, 'Tongue', 4)], balls: [{ bone: 'Head', at: [0.0265, 0.198, 0.432], r: 0.0080, mat: 'Gold' }, { bone: 'Head', at: [0.0310, 0.1990, 0.4345], r: 0.0050, mat: 'Black' }],
    clips: {
      Idle: { secs: 5, pose: u => { const a = ss(0.25, 0.33, u) * (1 - ss(0.60, 0.68, u)); return look({ Chest: { r: [-0.05 - 0.01 * sin(u * TAU * 3), 0, 0] }, Neck: { r: [-0.30, 0.25 * a, 0] }, Head: { r: [0.32, 0.45 * a - 0.12, 0] }, Tail3: { r: [0, 0.18, 0] }, Tail4: { r: [0, 0.22, 0] }, Tail5: { r: [0, 0.15 + 0.1 * sin(u * TAU), 0] } }, u); } },
      Walk: { secs: 1.0, pose: u => look(sprawl(u, 0.95, 0.35, 0.16, 6), u) }, Gallop: { secs: 0.30, pose: u => sprawl(u, 1.35, 0.45, 0.20, 6) },
      Eating: { secs: 3, pose: u => { const n = Math.max(0, sin(u * TAU * 4)); return { Chest: { r: [0.10, 0, 0] }, Neck: { r: [0.42, 0.05 * sin(u * TAU), 0] }, Head: { r: [0.10 - 0.25 * n, 0, 0] }, Jaw: { r: [0.35 * n, 0, 0] } }; } },
      Threat: { secs: 2, pose: u => ({ Body: { r: [-0.10, 0, 0] }, Chest: { r: [-0.22, 0, 0], s: [1.12, 1.14, 1] }, Neck: { r: [-0.25, 0, 0], s: [1.15, 1.25, 1] }, Head: { r: [0.50, 0.08 * sin(u * TAU), 0] }, Jaw: { r: [0.35 + 0.05 * sin(u * TAU * 3), 0, 0] }, Tail1: { r: [0.10, 0.3, 0] }, Tail2: { r: [0, 0.35, 0] }, Tail3: { r: [0, 0.35 + 0.2 * sin(u * TAU), 0] } }) } } });
}

// ---------------------------------------------------------------- the agile wallaby, sitting up: 80 cm
{
  const FOOT = { hip: [0.30, -0.06], knee: [0.17, 0.075], foot: [0.095, -0.12] }, bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.30, -0.08]], ['Chest', 'Body', [0, 0.46, 0.03]], ['Neck', 'Chest', [0, 0.62, 0.11]], ['Head', 'Neck', [0, 0.715, 0.155]], ['EarL', 'Head', [0.029, 0.796, 0.147]], ['ArmL', 'Chest', [0.062, 0.575, 0.105]], ['HandL', 'ArmL', [0.080, 0.475, 0.115]], ['ThighL', 'Body', [0.085, ...FOOT.hip]], ['ShinL', 'ThighL', [0.110, ...FOOT.knee]], ['FootL', 'ShinL', [0.108, 0.045, -0.125]],
    ['Tail1', 'Body', [0, 0.235, -0.20]], ['Tail2', 'Tail1', [0, 0.120, -0.38]], ['Tail3', 'Tail2', [0, 0.045, -0.57]], ['Tail4', 'Tail3', [0, 0.030, -0.76]]];
  const paint = (p, n, m) => { if (m === 'Dark') return hex(0x2a211b); const f = noise(p.x * 22, p.y * 22, p.z * 22), g = noise(p.x * 120, p.y * 60, p.z * 120); let c = mix(hex(0xa08260), hex(0x87694c), 0.5 + 0.5 * f); c = mix(c, hex(0xe9ddc6), 0.92 * (p.y > 0.22 && p.y < 0.70 ? ss(0.35, 0.80, n.z) * ss(0.085, 0.045, abs(p.x)) : 0)); if (m === 'Ear') c = mix(c, hex(0xd9a890), ss(0.25, 0.7, n.z)); if (m === 'Muzzle') c = mix(c, hex(0xe6d8c0), ss(0.735, 0.715, p.y)); if (p.y > 0.70 && m === 'Main') c = mix(c, hex(0xe6d8c0), 0.7 * ss(0.728, 0.712, p.y) * ss(0.16, 0.20, p.z)); if (p.z < -0.55) c = mix(c, hex(0x4a3828), ss(-0.55, -0.85, p.z)); if (p.y < 0.06 && p.z > 0.02) c = mix(c, hex(0x4a3828), 0.7); return mul(c, 1 + 0.12 * g); };
  const tail = (o, a, b = 0) => { [1, 0.7, 0.5, 0.4].forEach((k, i) => { o['Tail' + (i + 1)] = { r: [a * k, b * k, 0] }; }); return o; };
  /** one hop: it pushes off, flies with its legs trailing, and lands on them. big: how high; lean: how far forward */
  const hop = (big, lean, u) => {
    const fly = sin(ss(0.22, 0.86, u) * Math.PI), push = ss(0.04, 0.26, u) * (1 - ss(0.38, 0.62, u)), fold = ss(0.36, 0.60, u) * (1 - ss(0.72, 0.92, u)), crouch = (1 - ss(0.0, 0.20, u)) + ss(0.86, 1, u), o = { Body: { t: [0, big * fly - 0.050 * crouch, 0], r: [lean + 0.10 * crouch - 0.08 * push, 0, 0] }, Chest: { r: [lean * 0.35, 0, 0] }, Neck: { r: [-lean * 0.55, 0, 0] }, Head: { r: [-lean * 0.75 - 0.06 * crouch, 0, 0] } };
    for (const [s] of LR) { o['Thigh' + s] = { r: [-lean + 0.95 * push - 0.35 * fold - 0.30 * crouch, 0, 0] }; o['Shin' + s] = { r: [0.75 * push - 0.40 * fold + 0.45 * crouch, 0, 0] }; o['Foot' + s] = { r: [-0.90 * push * 0.4 + 0.50 * fold - 0.25 * crouch + 0.55 * push, 0, 0] }; o['Arm' + s] = { r: [-0.45, 0, 0] }; o['Hand' + s] = { r: [-0.5, 0, 0] }; o['Ear' + s] = { r: [-0.25 - 0.2 * fly, 0, 0] }; }
    return tail(o, 0.10 + 0.22 * fly - 0.30 * crouch - lean * 0.2);
  };
  await make('Wallaby', { land: 1, bones, paint, solids: [
    { cell: 0.0155, melt: 0.050, shapes: [E('Body', [0, 0.315, -0.085], [0.112, 0.145, 0.135], 'Main', 0, -0.35), S('Body', [0, 0.38, -0.03], [0, 0.50, 0.045], 0.098, 0.082), E('Chest', [0, 0.555, 0.080], [0.070, 0.085, 0.068]), S('Neck', [0, 0.61, 0.105], [0, 0.705, 0.150], 0.050, 0.040), E('Neck', [0, 0.722, 0.156], [0.038, 0.040, 0.040]),  E('ThighL', [0.092, 0.255, -0.015], [0.050, 0.110, 0.115], 'Main', 0.03, 0.4), { ...S('ShinL', [0.110, 0.185, 0.070], [0.110, 0.060, -0.115], 0.036, 0.020), melt: 0.025 },
      S('Tail1', [0, 0.250, -0.17], [0, 0.120, -0.38], 0.060, 0.044, 'Main', 0.012), S('Tail2', [0, 0.120, -0.38], [0, 0.045, -0.57], 0.044, 0.033, 'Main', 0.012), S('Tail3', [0, 0.045, -0.57], [0, 0.030, -0.76], 0.033, 0.025, 'Main', 0.012), S('Tail4', [0, 0.030, -0.76], [0, 0.024, -0.98], 0.025, 0.012, 'Main', 0.012)] },
    { cell: 0.0095, melt: 0.018, shapes: [S('ArmL', [0.058, 0.580, 0.100], [0.080, 0.475, 0.115], 0.026, 0.018), S('HandL', [0.080, 0.475, 0.115], [0.066, 0.420, 0.190], 0.016, 0.011), E('HandL', [0.064, 0.410, 0.202], [0.012, 0.016, 0.014], 'Dark', 0.01), S('FootL', [0.110, 0.030, -0.125], [0.114, 0.020, 0.030], 0.022, 0.018), S('FootL', [0.114, 0.020, 0.030], [0.116, 0.014, 0.125], 0.017, 0.009, 'Dark', 0.012)] },
    { cell: 0.0088, melt: 0.024, shapes: [E('Head', [0, 0.752, 0.175], [0.042, 0.044, 0.058]), S('Head', [0, 0.742, 0.200], [0, 0.722, 0.282], 0.033, 0.0215, 'Muzzle'), E('Head', [0, 0.728, 0.302], [0.012, 0.009, 0.008], 'Dark', 0.006), S('Head', [0.018, 0.770, 0.160], [0.029, 0.800, 0.146], 0.024, 0.0185, 'Main', 0.020), S('EarL', [0.026, 0.788, 0.150], [0.036, 0.832, 0.140], 0.0185, 0.0180, 'Ear', 0.018), E('EarL', [0.042, 0.848, 0.136], [0.0245, 0.066, 0.0135], 'Ear', 0.016, 0.12), S('EarL', [0.044, 0.870, 0.134], [0.048, 0.915, 0.130], 0.015, 0.0095, 'Ear', 0.012)] }],
    balls: [{ bone: 'Head', at: [0.0375, 0.765, 0.200], r: 0.0110, mat: 'Dark' }],
    clips: {
      Idle: { secs: 6, pose: u => { const l = ss(0.30, 0.36, u) * (1 - ss(0.62, 0.68, u)), tw = p => Math.exp(-(((u - p) * 40) ** 2)), b = sin(u * TAU * 4); return { Chest: { r: [0.008 * b, 0, 0] }, Head: { r: [-0.04 * l, 0.55 * l, 0] }, EarL: { r: [0.1 * l, 0.5 * tw(0.2) + 0.3 * tw(0.8), 0] }, EarR: { r: [0, -0.5 * tw(0.75) - 0.35 * tw(0.24), 0] }, HandL: { r: [0.05 * b, 0, 0] }, Tail4: { r: [0, 0.10 * sin(u * TAU), 0] } }; } },
      Walk: { secs: 0.72, pose: u => hop(0.10, 0.50, u) }, Gallop: { secs: 0.50, pose: u => hop(0.24, 0.85, u) },
      Eating: { secs: 4, pose: u => { const d = ss(0, 0.12, u) * (1 - ss(0.88, 1, u)), n = sin(u * TAU * 14) * d; return tail({ Body: { r: [0.62 * d, 0, 0], t: [0, -0.02 * d, 0] }, Chest: { r: [0.42 * d, 0, 0] }, Neck: { r: [0.52 * d, 0, 0] }, Head: { r: [-0.25 * d + 0.03 * n, 0.15 * sin(u * TAU) * d, 0] }, ThighL: { r: [-0.62 * d, 0, 0] }, ThighR: { r: [-0.62 * d, 0, 0] }, ArmL: { r: [-0.95 * d, 0, 0] }, ArmR: { r: [-0.95 * d, 0, 0] }, HandL: { r: [0.15 * d, 0, 0] }, HandR: { r: [0.15 * d, 0, 0] } }, -0.45 * d); } }
    } });
}

// ---------------------------------------------------------------- the mud crab: a big male, 18 cm across the shell
{
  const bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.10, 0]]], legs = [], N = 'ABCD', Z = [0.045, 0.010, -0.030, -0.066], OUTZ = [0.075, 0.015, -0.055, -0.090];
  Z.forEach((z, i) => { const last = i === 3, hip = [0.118, 0.090, z], knee = [0.205 - i * 0.006, 0.140 - i * 0.008, z + OUTZ[i] * 0.5], end = last ? [0.262, 0.075, z - 0.105] : [0.285 - i * 0.012, 0.004, z + OUTZ[i]]; bones.push(['Leg' + N[i] + 'L', 'Body', hip], ['LegLow' + N[i] + 'L', 'Leg' + N[i] + 'L', knee]); legs.push(S('Leg' + N[i] + 'L', hip, knee, 0.020, 0.016, 'Leg', 0.012), ...(last ? [S('LegLow' + N[i] + 'L', knee, [0.226, 0.104, z - 0.060], 0.015, 0.012, 'Leg', 0.010), E('LegLow' + N[i] + 'L', [0.236, 0.096, z - 0.092], [0.030, 0.012, 0.042], 'Paddle', 0.012)] : [ S('LegLow' + N[i] + 'L', knee, end, 0.014, 0.0055, 'Leg', 0.010)])); });
  bones.push(['ArmL', 'Body', [0.120, 0.095, 0.075]], ['HandL', 'ArmL', [0.215, 0.105, 0.120]], ['PincerL', 'HandL', [0.170, 0.128, 0.232]]);
  const spines = []; for (let i = 0; i < 8; i++) { const a = 0.22 + i * 0.165, x = cos(a) * 0.170, z = sin(a) * 0.118 - 0.005; spines.push(spike('Body', [x, 0.108, z], [x * 1.085, 0.112, z * 1.12 + 0.006], 0.011, 0.008, 'Shell', 4)); }
  const teeth = []; for (let i = 0; i < 5; i++) teeth.push(spike('HandL', [0.150 - i * 0.013, 0.112, 0.246 + i * 0.012], [0.146 - i * 0.013, 0.127, 0.244 + i * 0.012], 0.007, 0.007, 'Tip', 4));
  const paint = (p, n, m) => { const f = noise(p.x * 24, p.y * 24, p.z * 24), g = noise(p.x * 80, p.y * 80, p.z * 80); if (m === 'Tip') return hex(0xe8dcc0); let c = m === 'Shell' ? mix(hex(0x4a5236), hex(0x2f3626), 0.5 + 0.6 * f) : m === 'Claw' ? mix(hex(0x5c6b48), hex(0x7a6238), ss(0.10, 0.20, p.z)) : m === 'Paddle' ? mix(hex(0x5d6a4c), hex(0x3c4a48), 0.5 + f) : mix(hex(0x5b6244), hex(0x6e5a3a), 0.5 + 0.5 * f); if (m === 'Claw') { c = mix(c, hex(0xc4793a), 0.55 * ss(0.25, -0.5, n.y)); c = mix(c, hex(0xe3b98a), ss(0.268, 0.295, p.z)); } c = mix(c, hex(0xd8c9a0), 0.85 * ss(-0.25, -0.8, n.y) * (m === 'Shell' ? 1 : 0.4)); return mul(c, 1 + 0.12 * g); };
  const claws = (o, up, open, out = 0) => { for (const [s, k] of LR) { o['Arm' + s] = { r: [-up, k * out, 0] }; o['Hand' + s] = { r: [-up * 0.5, k * out * 0.5, 0] }; o['Pincer' + s] = { r: [-open, 0, 0] }; } return o; };
  const L = (o, u, sw, li) => { for (let i = 0; i < 4; i++) for (const [s, k] of LR) { const t = (u + (i % 2 ? 0.5 : 0) + (k > 0 ? 0 : 0.25)) % 1, f = t < 0.6 ? 0.5 - t / 0.6 : -0.5 + ss(0, 1, (t - 0.6) / 0.4), up = t < 0.6 ? 0 : sin((t - 0.6) / 0.4 * Math.PI); o['Leg' + N[i] + s] = { r: [0, 0, f * sw * 0.55 + k * up * li] }; o['LegLow' + N[i] + s] = { r: [0, 0, f * sw * 0.75 - k * up * li * 0.4] }; } return o; };
  await make('MudCrab', { land: 1, scale: 0.52, bones, paint, solids: [{ cell: 0.0105, melt: 0.024, shapes: [E('Body', [0, 0.100, 0], [0.172, 0.036, 0.112], 'Shell'), E('Body', [0, 0.112, -0.005], [0.125, 0.038, 0.084], 'Shell'), E('Body', [0, 0.082, -0.005], [0.120, 0.034, 0.085], 'Shell')] }, { cell: 0.0088, melt: 0.014, shapes: legs },
    { cell: 0.0090, melt: 0.020, shapes: [S('ArmL', [0.110, 0.095, 0.070], [0.215, 0.105, 0.115], 0.026, 0.030, 'Claw'), E('HandL', [0.200, 0.105, 0.180], [0.048, 0.043, 0.072], 'Claw'), S('HandL', [0.188, 0.092, 0.225], [0.090, 0.098, 0.302], 0.025, 0.007, 'Claw')] }, { cell: 0.0078, melt: 0.010, shapes: [S('PincerL', [0.180, 0.128, 0.225], [0.130, 0.136, 0.272], 0.020, 0.014, 'Claw'), S('PincerL', [0.130, 0.136, 0.272], [0.088, 0.112, 0.306], 0.014, 0.006, 'Claw')] }],
    parts: [...spines, ...teeth, spike('Body', [0.045, 0.118, 0.098], [0.052, 0.142, 0.118], 0.008, 0.008, 'Leg', 5)], balls: [{ bone: 'Body', at: [0.0525, 0.143, 0.1185], r: 0.0080, mat: 'Black' }],
    clips: {
      Idle: { secs: 4, pose: u => claws({ Body: { t: [0, 0.003 * sin(u * TAU * 2), 0] } }, 0.03 + 0.04 * sin(u * TAU * 2), 0.30 * Math.max(0, sin(u * TAU * 3)) ** 4) },
      Walk: { secs: 0.55, pose: u => claws(L({ Body: { t: [0, 0.004 * sin(u * TAU * 2), 0] } }, u, 0.75, 0.38), 0.10, 0.1) }, Gallop: { secs: 0.32, pose: u => claws(L({ Body: { t: [0, 0.006 * sin(u * TAU * 2), 0] } }, u, 0.95, 0.42), 0.20, 0.25) },
      Threat: { secs: 1.6, pose: u => claws({ Body: { r: [-0.32, 0.05 * sin(u * TAU), 0], t: [0, 0.018, 0] } }, 0.70 + 0.06 * sin(u * TAU * 2), 0.55 + 0.1 * sin(u * TAU * 2), 0.55) },
      Attack: { secs: 0.5, pose: u => { const w = ss(0, 0.35, u) * (1 - ss(0.45, 0.58, u)), h = ss(0.45, 0.58, u) * (1 - ss(0.7, 1, u)); return claws({ Body: { r: [-0.25 * w + 0.1 * h, 0, 0], t: [0, 0.012 * w, 0.05 * h] } }, 0.8 * w, 0.7 * w, 0.4 * w - 0.2 * h); } },
      Swim: { wet: 1, secs: 0.5, pose: u => { const o = claws({}, -0.05, 0.05, -0.2), a = sin(u * TAU); for (const [s, k] of LR) { for (const n of 'ABC') { o['Leg' + n + s] = { r: [0, k * 0.4, -k * 0.35] }; o['LegLow' + n + s] = { r: [0, 0, k * 0.6] }; } o['LegD' + s] = { r: [0, k * 0.35 * a, k * (0.45 + 0.35 * a)] }; o['LegLowD' + s] = { r: [0.7 * cos(u * TAU), k * 0.5 * a, 0] }; } return o; } }
    } });
}
