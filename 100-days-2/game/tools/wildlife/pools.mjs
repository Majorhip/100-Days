// The two small ones of the rockpools: the hermit crab, in two shells, and the goby (see kit.mjs). Both are drawn here twice as big as they are.
import { ss, lerp, TAU, sin, cos, abs, hex, mix, mul, noise, S, E, blade, loft, spike, strand, chain, skeleton, make } from './kit.mjs';
import { GAITS, footAt } from '../../src/data/gaits.js';
const LR = [['L', 1], ['R', -1]], K = 0.5, bell = (u, at, w) => Math.exp(-(((u - at) / w) ** 2));

// ---------------------------------------------------------------- the hermit crab: a round shell, and a long one
{
  const TIP = { A: [0.125, 0.003, 0.118], B: [0.140, 0.003, 0.030] };
  const bones = [['Root', '', [0, 0, 0]], ['Shell', 'Root', [0, 0.070, -0.060]], ['Body', 'Root', [0, 0.058, 0.040]], ['EyeL', 'Body', [0.014, 0.072, 0.075]], ['FeelL', 'Body', [0.010, 0.062, 0.084]], ['ClawL', 'Body', [0.034, 0.050, 0.074]], ['PincerL', 'ClawL', [0.034, 0.043, 0.128]],
    ['LegAL', 'Body', [0.038, 0.052, 0.056]], ['LowAL', 'LegAL', [0.092, 0.082, 0.090]], ['FootAL', 'LowAL', TIP.A], ['LegBL', 'Body', [0.040, 0.052, 0.036]], ['LowBL', 'LegBL', [0.104, 0.080, 0.036]], ['FootBL', 'LowBL', TIP.B]], SK = skeleton(bones);
  const GH = GAITS.Hermit, ORDER = ['AL', 'AR', 'BL', 'BR'];
  /** the feet where they belong, for wherever the body is. move(leg, k): [x, y, z] more */
  const feet = (o, move = () => [0, 0, 0]) => { for (const n of ORDER) { const k = n[1] === 'L' ? 1 : -1, t = TIP[n[0]], m = move(n, k); SK.plant(o, ['Leg' + n, 'Low' + n, 'Foot' + n], [t[0] * k + m[0], t[1] + m[1], t[2] + m[2]], { knee: [k * 0.5, 1, 0] }); } return o; };
  const feel = (o, u, much = 1) => { for (const [s, k] of LR) { o['Feel' + s] = { r: [-0.25 + 0.30 * much * sin(u * TAU * 5 + k), k * (0.35 + 0.25 * much * sin(u * TAU * 3 + k * 2)), 0] }; o['Eye' + s] = { r: [0.10 * sin(u * TAU + k), 0, -k * 0.12 * (1 + sin(u * TAU * 2 + k))] }; } return o; };
  const claw = (o, s, dip, open = 0) => { const k = s === 'L' ? 1 : -1; o['Claw' + s] = { r: [dip, -k * 0.10, 0] }; o['Pincer' + s] = { r: [-open, 0, 0] }; return o; };
  const HIDE = { AL: [0, 0, 0] };
  /** d: 0 it is out, 1 it is right inside, with a claw for a door. lift: how far the shell is off the ground */
  const inside = (d, u = 0, lift = 1 - d) => {
    const o = { Shell: { t: [0, 0.010 * lift, 0], r: [0.10 * (1 - lift), 0, 0] }, Body: { t: [0, lerp(0.006, -0.002, d), -0.080 * d], s: [1 - 0.42 * d, 1 - 0.42 * d, 1 - 0.30 * d] } }; feel(o, u, 1 - d);
    for (const [s, k] of LR) { claw(o, s, 0.15 + 0.10 * d, 0.05); o['Claw' + s].r[1] = -k * lerp(0.10, 0.45, d); o['Feel' + s].r[0] = lerp(o['Feel' + s].r[0], -1.6, d); o['Feel' + s].s = [1 - 0.6 * d, 1 - 0.6 * d, 1 - 0.8 * d]; o['Eye' + s].r[0] += -1.0 * d; }
    if (d < 0.02) return feet(o); const a = feet({ Body: { t: o.Body.t } }), fold = { A: [0.5, -1.35, 0.2], B: [0.3, -1.9, 0.2] };
    for (const n of ORDER) { const k = n[1] === 'L' ? 1 : -1; for (const p of ['Leg', 'Low', 'Foot']) { const r = a[p + n].r, f = p === 'Leg' ? [fold[n[0]][0], fold[n[0]][1] * k, 0] : p === 'Low' ? [0.3, -0.9 * k, 0] : [0, 0, 0]; o[p + n] = { r: r.map((v, i) => lerp(v, f[i], d)) }; } } return o;
  };
  const common = {
    Idle: { secs: 6, pose: u => { const o = inside(0, u); o.Body.t[1] += 0.0015 * sin(u * TAU * 2); feet(o); return claw(o, 'L', 0.15 + 0.05 * sin(u * TAU * 2), 0.10 * Math.max(0, sin(u * TAU * 3))); } },
    // one claw after the other taps the rock in front, and brings what it finds to its mouth
    Feel: { secs: 2.4, pose: u => { const o = inside(0, u); o.Body.r = [0.10, 0.10 * sin(u * TAU), 0]; for (const [s, k] of LR) { const v = (u + (k > 0 ? 0 : 0.5)) % 1; claw(o, s, 0.10 + 0.17 * abs(sin(v * TAU * 2)) * ss(0, 0.06, v) * (1 - ss(0.44, 0.5, v)) - 0.45 * bell(v, 0.72, 0.10), 0.35 * bell(v, 0.42, 0.05)); } return feet(o); } },
    // the front legs pull; the shell comes after with a bump, and tips from side to side
    Walk: { secs: GH.Walk.secs, fps: 60, pose: u => { const o = inside(0, u); o.Shell = { t: [0, 0.006 + 0.007 * abs(sin(u * TAU)), -0.006 * cos(u * TAU * 2)], r: [0.05 + 0.05 * cos(u * TAU * 2), 0.05 * sin(u * TAU), 0.09 * sin(u * TAU)] }; o.Body = { t: [0, 0.010 + 0.002 * cos(u * TAU * 2), 0.004 * cos(u * TAU * 2)], r: [0, 0, 0.03 * sin(u * TAU)] }; return feet(o, n => { const [y, on] = footAt(GH.Walk, u - GH.Walk.order[ORDER.indexOf(n)]); return [0, y / K, on / K]; }); } },
    ...Object.fromEntries(LR.map(([e, w]) => ['Turn' + e, { secs: GH.Turn.secs, fps: 60, pose: u => { const o = inside(0, u); o.Shell.r = [0.05, 0, 0.07 * sin(u * TAU)]; return feet(o, (n, k) => { const [y, on] = footAt({ ...GH.Turn, go: GH.Turn.turn }, u - GH.Turn.order[ORDER.indexOf(n)]), a = w * on, t = TIP[n[0]], x = t[0] * k; return [x * cos(a) + t[2] * sin(a) - x, y / K, t[2] * cos(a) - x * sin(a) - t[2]]; }); } }])),
    // pop!
    In: { secs: 0.3, fps: 60, pose: u => { const o = inside(ss(0, 0.55, u), 0); o.Shell.t[1] = 0.010 * (1 - ss(0.2, 0.6, u)); o.Shell.r[2] = 0.10 * sin(u * TAU * 1.5) * (1 - u); return o; } },
    Hid: { secs: 2, pose: () => inside(1, 0) },
    // out again, slowly: feelers, eyes, claws; it waits; and only then the legs and the shell
    Peep: { secs: 3.2, fps: 30, pose: u => { const d = 1 - 0.42 * ss(0.02, 0.25, u) - 0.12 * ss(0.45, 0.6, u) - 0.46 * ss(0.74, 0.95, u), o = inside(d, u, ss(0.82, 0.97, u)); for (const [s, k] of LR) { const e = ss(0, 0.18, u) * (1 - ss(0.80, 1, u)); o['Feel' + s] = { r: [lerp(o['Feel' + s].r[0], -0.3 + 0.35 * sin(u * TAU * 7 + k), e), k * lerp(0.35, 0.5 + 0.3 * sin(u * TAU * 5 + k), e), 0], s: [1, 1, 1].map((v, i) => lerp((o['Feel' + s].s || [1, 1, 1])[i], 1.5, e)) }; o['Eye' + s].r[0] = lerp(o['Eye' + s].r[0], 0, e); } return o; } },
    // the other shell stands beside it, on its left (SWAP metres away, src/data/poolfolk.js): out, across, and in, bottom first
    Swap: { secs: 1.5, fps: 40, pose: u => { const out = ss(0, 0.26, u) - ss(0.66, 0.95, u), side = 0.24 * ss(0.24, 0.66, u), o = inside(0, u); o.Shell = { t: [0, 0, 0], r: [0.10 * ss(0, 0.2, u), 0, 0.12 * sin(u * TAU * 3) * (1 - ss(0.1, 0.4, u))] }; o.Body = { t: [side, 0.004 + 0.006 * abs(sin(u * TAU * 4)), 0.115 * out], r: [0.05, 0.25 * bell(u, 0.45, 0.12), 0.06 * sin(u * TAU * 4)] }; const g = { ...GH.Walk, lift: 0.006 }; return feet(o, n => { const [y] = footAt(g, u * 6 - g.order[ORDER.indexOf(n)]); return [side, u < 0.02 || u > 0.98 ? 0 : y / K, 0.115 * out]; }); } },
    // only the shell, with nobody in it
    Empty: { secs: 1, pose: () => { const o = inside(1, 0); o.Body.s = [0.02, 0.02, 0.02]; return o; } }
  };
  const crab = [E('Body', [0, 0.058, 0.040], [0.033, 0.024, 0.042], 'Crab'), E('Body', [0, 0.056, -0.012], [0.024, 0.021, 0.046], 'Soft', 0.02)], legs = [];
  for (const n of 'AB') { const at = b => bones.find(q => q[0] === b + n + 'L')[2]; legs.push(S('Leg' + n + 'L', at('Leg'), at('Low'), 0.010, 0.0085, 'Crab', 0.008), S('Low' + n + 'L', at('Low'), TIP[n], 0.0085, 0.0028, 'Leg', 0.006)); }
  const paint = band => (p, n, m) => {
    const f = noise(p.x * 60, p.y * 60, p.z * 60), g = noise(p.x * 170, p.y * 170, p.z * 170); if (m === 'Lip') return mul(hex(0xf2e2c6), 1 + 0.05 * f); if (m === 'Hole') return hex(0x3a2418); if (m === 'Tip') return hex(0x3b2a22);
    if (m === 'Shell') { const c = band(p, f), low = ss(0.030, 0.004, p.y); return mul(mix(c, hex(0x7c8a5a), 0.35 * ss(0.05, 0.35, f) * ss(0.3, 0.9, n.y) + 0.3 * low), 1 + 0.10 * g); }
    if (m === 'Soft') return mul(hex(0xe8b89a), 1 + 0.08 * f); let c = m === 'Claw' ? mix(hex(0xb4452a), hex(0xd9774a), 0.5 + 0.7 * f) : mix(hex(0xa63c28), hex(0xc8623c), 0.5 + 0.7 * f); if (m === 'Leg') c = mix(c, hex(0xf0d8b0), 0.75 * ss(0.4, 0.8, 0.5 + 0.5 * sin(p.y * 260))); return mul(mix(c, hex(0xf6e6cc), 0.8 * ss(0.22, 0.40, g)), 1);
  };
  const parts = [strand({ pts: [[0.010, 0.062, 0.084], [0.022, 0.080, 0.125], [0.036, 0.086, 0.170], [0.052, 0.078, 0.215]], r0: 0.0024, r1: 0.0008, mat: 'Crab', sides: 4, hold: () => ({ FeelL: 1 }) }), spike('FeelL', [0.0101, 0.062, 0.084], [0.014, 0.070, 0.112], 0.0022, 0.0022, 'Leg', 4), spike('EyeL', [0.014, 0.068, 0.072], [0.019, 0.098, 0.090], 0.0050, 0.0050, 'Leg', 5)];
  const flip = ([G]) => [G, { P: G.P.map(p => p.clone().setX(-p.x)), N: G.N.map(p => p.clone().setX(-p.x)), T: G.T.map(t => [t[0], t[2], t[1]]), M: G.M, W: G.W.map(w => Object.fromEntries(Object.entries(w).map(([b, k]) => [b.replace(/L$/, 'R'), k]))) }]; parts[0] = flip(parts[0]);
  const one = (name, whorls, band) => make(name, { scale: K, bones, paint: paint(band), parts, balls: [{ bone: 'EyeL', at: [0.0192, 0.0985, 0.0905], r: 0.0062, mat: 'Black' }],
    solids: [{ cell: 0.0125, melt: 0.004, shapes: [...whorls.map(([y, z, r, s = 1]) => E('Shell', [0, y, z], [r, r * 0.97, r * s], 'Shell')), E('Shell', [0, 0.060, 0.004], [0.050, 0.046, 0.016], 'Lip', 0.012)] }, { cell: 0.0075, melt: 0.003, shapes: [E('Shell', [0, 0.060, 0.017], [0.038, 0.034, 0.007], 'Hole')] },
      { cell: 0.0072, melt: 0.010, shapes: crab }, { cell: 0.0046, melt: 0.006, shapes: legs }, { cell: 0.0062, melt: 0.007, shapes: [S('ClawL', [0.032, 0.050, 0.070], [0.038, 0.044, 0.100], 0.012, 0.014, 'Claw'), E('ClawL', [0.037, 0.040, 0.122], [0.018, 0.017, 0.028], 'Claw'), S('ClawL', [0.040, 0.034, 0.138], [0.026, 0.030, 0.166], 0.0085, 0.0030, 'Claw')] }, { cell: 0.0048, melt: 0.004, shapes: [S('PincerL', [0.034, 0.047, 0.134], [0.024, 0.038, 0.166], 0.0080, 0.0028, 'Claw')] }], clips: common });
  await one('Hermit', [[0.070, -0.052, 0.068], [0.098, -0.108, 0.050], [0.118, -0.148, 0.035], [0.132, -0.177, 0.023], [0.142, -0.197, 0.012]], (p, f) => mix(hex(0xc9a36a), hex(0x6f4326), ss(0.35, 0.75, 0.5 + 0.5 * sin(Math.atan2(p.x, p.y - 0.09) * 7 + p.z * 90 + f * 1.5))));
  await one('HermitTall', [[0.062, -0.045, 0.058, 1.05], [0.074, -0.098, 0.047], [0.086, -0.142, 0.037], [0.097, -0.180, 0.029], [0.107, -0.212, 0.021], [0.115, -0.237, 0.014], [0.121, -0.255, 0.008]], (p, f) => mix(hex(0xe9ddc6), hex(0x6d5a6e), 0.85 * ss(0.45, 0.8, 0.5 + 0.5 * sin(p.z * 150 + p.x * 40 + f * 2))));
}

// ---------------------------------------------------------------- the goby: a fish that sits. 15 cm
{
  const bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.034, 0.030]], ['Head', 'Body', [0, 0.036, 0.078]], ['Tail1', 'Body', [0, 0.034, -0.020]], ['Tail2', 'Tail1', [0, 0.034, -0.070]], ['Fan', 'Tail2', [0, 0.034, -0.112]], ['FinL', 'Body', [0.030, 0.030, 0.062]], ['EyeL', 'Head', [0.015, 0.060, 0.106]]];
  const hold = z => chain([['Head', 0.090], ['Body', 0.040], ['Tail1', -0.035], ['Tail2', -0.080], ['Fan', -0.118]], z), T = ['Tail1', 'Tail2', 'Fan'];
  const rows = [[0.150, 0.030, 0.006, 0.005, 0.005], [0.146, 0.030, 0.018, 0.012, 0.012], [0.128, 0.033, 0.030, 0.021, 0.020], [0.100, 0.035, 0.036, 0.027, 0.026], [0.066, 0.035, 0.034, 0.028, 0.027], [0.020, 0.035, 0.028, 0.027, 0.026], [-0.030, 0.035, 0.021, 0.023, 0.021], [-0.075, 0.035, 0.013, 0.017, 0.016], [-0.108, 0.035, 0.008, 0.014, 0.014], [-0.122, 0.035, 0.004, 0.012, 0.012]];
  const paint = (p, n, m) => { const f = noise(p.x * 40, p.y * 40, p.z * 26), g = noise(p.x * 130, p.y * 130, p.z * 130); if (m === 'Eye') return hex(0xd9b24a); if (m === 'Fin') { const r = 0.5 + 0.5 * sin(p.z * 210 + p.y * 160); return mix(hex(0xb39a6c), hex(0x5d4a32), 0.75 * r * (0.7 + f)); } let c = mix(hex(0xb7a273), hex(0x7f6a45), 0.5 + 0.7 * f); c = mix(c, hex(0x3f3222), 0.85 * ss(0.10, 0.34, noise(p.x * 34 + 9, p.y * 22, p.z * 34))); c = mix(c, hex(0xe9e0c4), ss(-0.15, -0.7, n.y)); if (p.z > 0.12) c = mix(c, hex(0x4a3826), 0.6 * ss(0.006, 0.001, abs(p.y - 0.028))); return mul(c, 1 + 0.10 * g); };
  const wave = (o, u, a, rounds = 1, lag = 0.95) => { T.forEach((b, i) => { o[b] = { r: [0, a * (0.6 + 0.35 * i) * sin(u * rounds * TAU - (i + 1) * lag), 0] }; }); return o; }, fins = (o, out, a = 0) => { for (const [s, k] of LR) o['Fin' + s] = { r: [0, k * out, k * a] }; return o; };
  const eyes = (o, a, b) => { o.EyeL = { r: [a, b, 0] }; o.EyeR = { r: [b * 0.7, a, 0] }; return o; };
  await make('Goby', { scale: K, bones, paint, parts: [loft({ rows, fine: 5, seg: 28, hold, square: 2.2 }),
    blade({ two: false, across: 6, fine: 2, mat: 'Fin', st: [{ a: [0, 0.058, 0.050], b: [0, 0.058, 0.010], th: 0.004, w: { Body: 1 } }, { a: [0, 0.076, 0.034], b: [0, 0.074, 0.004], th: 0.0025, w: { Body: 1 } }, { a: [0, 0.088, 0.016], b: [0, 0.086, -0.002], th: 0.001, w: { Body: 1 } }] }),
    blade({ two: false, across: 7, fine: 2, mat: 'Fin', st: [{ a: [0, 0.056, -0.002], b: [0, 0.048, -0.090], th: 0.004, w: { Body: 0.3, Tail1: 0.7 } }, { a: [0, 0.071, -0.016], b: [0, 0.066, -0.100], th: 0.0025, w: { Body: 0.2, Tail1: 0.8 } }, { a: [0, 0.079, -0.036], b: [0, 0.074, -0.108], th: 0.001, w: { Tail1: 1 } }] }),
    blade({ two: false, across: 6, fine: 2, mat: 'Fin', st: [{ a: [0, 0.018, -0.016], b: [0, 0.022, -0.088], th: 0.003, w: { Tail1: 1 } }, { a: [0, 0.008, -0.034], b: [0, 0.010, -0.098], th: 0.001, w: { Tail1: 1 } }] }),
    blade({ two: false, across: 6, fine: 2, mat: 'Fin', st: [{ a: [0, 0.058, -0.150], b: [0, 0.060, -0.162], th: 0.001, w: { Fan: 1 } }, { a: [0, 0.049, -0.112], b: [0, 0.048, -0.174], th: 0.003, w: { Fan: 1 } }, { a: [0, 0.034, -0.108], b: [0, 0.034, -0.178], th: 0.004, w: { Fan: 1 } }, { a: [0, 0.020, -0.112], b: [0, 0.020, -0.174], th: 0.003, w: { Fan: 1 } }, { a: [0, 0.010, -0.150], b: [0, 0.009, -0.162], th: 0.001, w: { Fan: 1 } }] }),
    blade({ across: 6, fine: 3, mat: 'Fin', st: [{ a: [0.030, 0.036, 0.064], b: [0.030, 0.020, 0.060], th: 0.004, w: { FinL: 1 } }, { a: [0.052, 0.036, 0.046], b: [0.046, 0.008, 0.036], th: 0.003, w: { FinL: 1 } }, { a: [0.066, 0.026, 0.022], b: [0.058, 0.005, 0.014], th: 0.001, w: { FinL: 1 } }] }),
    loft({ up: true, seg: 10, fine: 1, mat: 'Fin', hold: () => ({ Body: 1 }), rows: [[0.002, 0.052, 0.018, 0.022, 0.022], [0.008, 0.052, 0.014, 0.018, 0.018], [0.016, 0.052, 0.010, 0.014, 0.014]] })],   // (the sucker it holds on with)
    balls: [{ bone: 'EyeL', at: [0.0155, 0.0595, 0.107], r: 0.0105, mat: 'Eye' }, { bone: 'EyeL', at: [0.0215, 0.0630, 0.111], r: 0.0064, mat: 'Black' }],
    clips: {
      // like a stone. Only its gills go, and its eyes, each by itself
      Idle: { secs: 7, pose: u => { const o = { Head: { s: [1 + 0.030 * sin(u * TAU * 9), 1, 1] } }; fins(o, 0.10, 0.06 * bell(u, 0.62, 0.02)); wave(o, u, 0.03); return eyes(o, 0.35 * (ss(0.12, 0.15, u) - ss(0.40, 0.43, u)), -0.40 * (ss(0.52, 0.55, u) - ss(0.83, 0.86, u))); } },
      // up on its fins for a better look
      Look: { secs: 3, pose: u => { const o = { Body: { r: [-0.20, 0, 0], t: [0, 0.018, 0] }, Tail1: { r: [0.16, 0, 0] }, Head: { r: [-0.05, 0.16 * sin(u * TAU), 0], s: [1 + 0.035 * sin(u * TAU * 5), 1, 1] } }; fins(o, 0.45, -0.25); wave(o, u, 0.04); return eyes(o, 0.25 * sin(u * TAU), 0.25 * sin(u * TAU + 1)); } },
      // one flick, and then it glides (the game moves it)
      Dart: { secs: 0.7, fps: 60, pose: u => { const o = { Body: { t: [0, 0.018 * ss(0, 0.2, u) * (1 - ss(0.7, 1, u)), 0], r: [0, 0.16 * sin(u * TAU * 2.5) * (1 - ss(0.1, 0.45, u)), 0] } }; fins(o, -0.55 * ss(0, 0.1, u) * (1 - ss(0.6, 0.85, u)) + 0.5 * bell(u, 0.88, 0.08), 0); return wave(o, u, 0.75 * ss(0, 0.05, u) * (1 - ss(0.15, 0.55, u)), 2.5); } },
      ...Object.fromEntries(LR.map(([e, k]) => ['Turn' + e, { secs: 0.6, fps: 40, pose: u => { const o = {}; fins(o, 0.3, 0.2 * sin(u * TAU)); o['Fin' + e] = { r: [0, k * 0.1, 0.5 * k * sin(u * TAU)] }; T.forEach((b, i) => { o[b] = { r: [0, -k * 0.35 * sin(u * TAU - i * 0.4), 0] }; }); return o; } }])),
      // bent like a C, and then straight as a spring: that throws it
      Hop: { secs: 0.45, fps: 60, pose: u => { const c = 1.0 * bell(u, 0.10, 0.09), f = sin((u - 0.2) * TAU * 3) * ss(0.2, 0.3, u) * (1 - ss(0.75, 1, u)), o = { Body: { r: [-0.35 * ss(0.15, 0.3, u) + 0.75 * ss(0.45, 0.9, u) - 0.40 * ss(0.93, 1, u), 0.35 * c, 0.25 * f] }, Head: { r: [0, 0.30 * c, 0] } }; fins(o, 0.6 * ss(0.2, 0.4, u) * (1 - ss(0.85, 1, u)), -0.2); T.forEach((b, i) => { o[b] = { r: [0, -0.55 * c + 0.30 * f * (i % 2 ? -1 : 1), 0] }; }); return o; } }
    } });
}
