// The fish you catch : each kind has its own shape, fins and markings,
// because the player holds it up for a good look (src/player/fishing.js).
//
// A fish is 1 long, nose towards +z, and is built here from the numbers in LOOK. Its picture is
// painted here too, and kept. The picture: the body in the lower part (u from nose to tail, v from
// belly to back, the same on both sides), the fins above it, and the eye in the top right corner.
import * as THREE from 'three';
import { litMat, MAT_VC_TOOL } from '../gfx/core.js';
import { wildlife } from './wildlife.js';

/* shape: [along the body, half height above, half height below, half width], nose to tail
   fins: what it has; mark: how it is painted; c: back, side, belly, fins */
const SLIM = [[0, .006, .006, .006], [.03, .026, .024, .022], [.1, .058, .052, .042], [.22, .092, .088, .06], [.38, .112, .112, .066], [.55, .1, .1, .056], [.72, .064, .062, .034], [.85, .036, .036, .017], [.93, .034, .034, .011]];
const DEEP = [[0, .01, .01, .01], [.03, .036, .032, .03], [.1, .088, .07, .056], [.22, .15, .118, .078], [.38, .176, .142, .082], [.55, .146, .124, .066], [.72, .084, .074, .038], [.85, .046, .044, .02], [.93, .044, .044, .012]];
const CAT = [[0, .012, .014, .03], [.03, .03, .034, .066], [.1, .058, .06, .098], [.22, .086, .096, .108], [.38, .092, .1, .084], [.55, .074, .078, .056], [.72, .052, .052, .033], [.85, .036, .036, .018], [.93, .034, .034, .011]];
const DART = [[0, .005, .005, .005], [.03, .02, .02, .018], [.1, .048, .048, .038], [.22, .08, .082, .057], [.38, .094, .096, .062], [.55, .08, .082, .05], [.72, .044, .044, .026], [.85, .018, .018, .012], [.93, .016, .016, .009]];
const FLAT = [[0, .012, .012, .02], [.03, .022, .02, .055], [.1, .04, .034, .095], [.22, .056, .048, .108], [.38, .058, .052, .084], [.55, .048, .044, .056], [.72, .036, .034, .034], [.85, .027, .027, .019], [.93, .028, .028, .012]];
const BARRA = [[0, .012, .014, .012], [.03, .026, .034, .028], [.1, .05, .062, .05], [.22, .108, .1, .074], [.38, .142, .118, .08], [.55, .12, .108, .066], [.72, .078, .07, .042], [.85, .05, .048, .024], [.93, .05, .05, .014]];
const JACKFISH = [[0, .016, .014, .012], [.03, .06, .04, .03], [.1, .122, .08, .052], [.22, .16, .13, .064], [.38, .158, .15, .064], [.55, .112, .108, .048], [.72, .052, .05, .026], [.85, .02, .02, .014], [.93, .018, .018, .01]];
const MAHI = [[0, .03, .02, .014], [.03, .085, .04, .03], [.1, .118, .062, .044], [.22, .118, .08, .05], [.38, .098, .08, .048], [.55, .074, .064, .038], [.72, .048, .044, .026], [.85, .026, .026, .014], [.93, .022, .022, .01]];
const TUNA = [[0, .008, .008, .008], [.03, .036, .036, .032], [.1, .082, .08, .066], [.22, .122, .122, .092], [.38, .138, .138, .1], [.55, .11, .112, .08], [.72, .056, .058, .042], [.85, .018, .018, .018], [.93, .014, .014, .012]];
const EEL = [[0, .006, .006, .008], [.03, .016, .015, .016], [.1, .024, .024, .022], [.22, .029, .03, .026], [.38, .029, .031, .026], [.55, .026, .028, .022], [.72, .02, .022, .016], [.85, .013, .014, .01], [.93, .006, .006, .005]];
const LOOK = {
  sooty: { shape: DEEP, mark: 'plain', c: [0x2f302c, 0x5a5a4e, 0x8d8a78, 0x26261f], scale: 44, spiny: 1, fork: .15 },
  eel: { shape: EEL, mark: 'mottle', c: [0x4a4228, 0x7d7044, 0xd9cfa6, 0x5d5232], eel: 1, fork: 0 },
  tarpon: { shape: SLIM, mark: 'scales', c: [0x4f6a72, 0xd2dcdf, 0xf8faf8, 0xb9b48a], scale: 26, fork: 1 },
  mackerel: { shape: DART, mark: 'dots', c: [0x35525e, 0xb9c8cd, 0xf4f7f6, 0x3a4a50], finlets: 1, fork: 1 },
  whiting: { shape: SLIM, mark: 'plain', c: [0xa99a6c, 0xd8d3b4, 0xf7f6ee, 0xe0c35c], scale: 60, spiny: 1, fork: .45 },
  flathead: { shape: FLAT, mark: 'mottle', c: [0x7c6a48, 0xa08c64, 0xefe8d8, 0x8f7a54], spiny: 1, fork: .1 },
  jungleperch: { shape: BARRA, mark: 'patch', c: [0x5a6448, 0xc2c49c, 0xf4f3e6, 0x9c8c60], scale: 38, spiny: 1, fork: .4 },
  barra: { shape: BARRA, mark: 'plain', c: [0x59635c, 0xbcc6c4, 0xf5f6f2, 0x4c4a40], scale: 42, spiny: 1, fork: 0 },
  jack: { shape: DEEP, mark: 'plain', c: [0x6e2f20, 0xa8583c, 0xd89a78, 0x7a3326], scale: 40, spiny: 1, fork: .1 },
  gt: { shape: JACKFISH, mark: 'plain', c: [0x47565c, 0xaab6ba, 0xeef1f0, 0x2f363a], sail: 1, fork: 1 },
  queenfish: { shape: DART, mark: 'dots', c: [0x3f6a66, 0xc4d2d0, 0xf6f8f4, 0x9ca48a], sail: 1, fork: 1 },
  golden: { shape: DEEP, mark: 'plain', c: [0x9a6e34, 0xd9aa62, 0xf4e6c6, 0xb98544], scale: 42, spiny: 1, fork: .2 },
  threadfin: { shape: SLIM, mark: 'plain', c: [0x5d6c74, 0xc9cfc6, 0xf6f2e2, 0xd6b646], scale: 50, spiny: 1, fork: 1, barbels: .9 },
  grunter: { shape: DEEP, mark: 'patch', c: [0x77806f, 0xc4c8bb, 0xf4f2e8, 0xb6a55c], scale: 46, spiny: 1, fork: .4 },
  cod: { shape: BARRA, mark: 'mottle', c: [0x5a4832, 0x8d7552, 0xdccbaa, 0x6c583e], spiny: 1, fork: 0 },
  bream: { shape: DEEP, mark: 'plain', c: [0x69705c, 0xc3c6b4, 0xf8f6ec, 0xe2b93a], scale: 38, spiny: 1, fork: .7 },
  coraltrout: { shape: SLIM, mark: 'blue', c: [0xb8341e, 0xd8502e, 0xf09a78, 0xb03a22], spiny: 1, fork: .15 },
  spangled: { shape: DEEP, mark: 'blue', c: [0x8f7f42, 0xc8b56a, 0xf2ead0, 0xc9a850], scale: 40, spiny: 1, fork: .7 },
  redthroat: { shape: DEEP, mark: 'patch', c: [0x5f6a5c, 0xb5bba8, 0xf0ece0, 0xc8452e], scale: 40, spiny: 1, fork: .6 },
  tuskfish: { shape: DEEP, mark: 'patch', c: [0x3f7f74, 0x8fc0a6, 0xe6efdc, 0x3a78b8], scale: 24, spiny: 1, fork: 0 },
  nannygai: { shape: DEEP, mark: 'plain', c: [0xb02a22, 0xdc4c3a, 0xf4b8a4, 0xc03428], scale: 42, spiny: 1, fork: .3 },
  cobia: { shape: DART, mark: 'stripe', c: [0x33291f, 0x6d5a45, 0xefe8d8, 0x2c241c], fork: .8 },
  spanish: { shape: DART, mark: 'bars', c: [0x2f5a72, 0xb4c6ce, 0xf4f7f6, 0x35505e], finlets: 1, fork: 1 },
  redemperor: { shape: DEEP, mark: 'plain', c: [0x9c2f24, 0xc8503e, 0xf0b8a4, 0xa8362c], scale: 40, spiny: 1, fork: .25 },
  mahi: { shape: MAHI, mark: 'dots', c: [0x1f9a84, 0xc9c83c, 0xf6e88a, 0x2a74c0], sail: 2.2, fork: 1 },
  wahoo: { shape: DART, mark: 'bars', c: [0x24506e, 0xa8c0cc, 0xf0f4f4, 0x2c4456], finlets: 1, fork: 1 },
  yellowfin: { shape: TUNA, mark: 'plain', c: [0x1c2f52, 0xb8c4cc, 0xf4f4ee, 0xf2cc2c], finlets: 1, fork: 1 },
  sailfish: { shape: DART, mark: 'dots', c: [0x1c2c58, 0x9fb0c8, 0xf0f2f2, 0x24387c], sail: 3, bill: .2, fork: 1 },
  marlin: { shape: DART, mark: 'plain', c: [0x1a2844, 0x9caab8, 0xf0f2f2, 0x1c2840], sail: 1, bill: .2, fork: 1 },   // (until the big one has loaded: below)
  // only to look at, on the reef
  parrot: { shape: BARRA, mark: 'scales', c: [0x1f8f8a, 0x35b8a4, 0xe88fae, 0x3f6fd0], scale: 20, fork: .1 },
  surgeon: { shape: DEEP, mark: 'none', c: [0x1a2f8a, 0x2f5fd0, 0x2a4fb8, 0xf0c22c], fork: .4 },
  wrasse: { shape: DEEP, mark: 'waves', c: [0x2f6f60, 0x4f9f80, 0x9fd0a8, 0x3f7f8f], scale: 22, fork: 0 },
  barracod: { shape: BARRA, mark: 'spots', c: [0xd8d6cc, 0xf0eee6, 0xfaf8f2, 0xe6e2d6], spiny: 1, fork: 0 }
};

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
/** [above, below, width] at s (0 nose, 1 tail), smoothly between the numbers of a shape */
function section(shape, s) {
  let k = 0; while (k < shape.length - 2 && s > shape[k + 1][0]) k++;
  const a = shape[Math.max(0, k - 1)], b = shape[k], c = shape[k + 1], d = shape[Math.min(shape.length - 1, k + 2)], t = clamp((s - b[0]) / (c[0] - b[0])), t2 = t * t, t3 = t2 * t, w = c[0] - b[0];
  return [1, 2, 3].map(i => {
    const m0 = k ? (c[i] - a[i]) / (c[0] - a[0]) * w : (c[i] - b[i]) * 1.6, m1 = d === c ? 0 : (d[i] - b[i]) / (d[0] - b[0]) * w;
    return Math.max(.004, (2 * t3 - 3 * t2 + 1) * b[i] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[i] + (t3 - t2) * m1);
  });
}
const EYE = .1, BODY_V = .74, FIN_V0 = .77, FIN_V1 = .97, FIN_U = .84;
const eyeY = L => section(L.shape, EYE)[0] * (L.barbels >= 1 ? .55 : .34);

/* ---------- the picture ---------- */
const W = 384, H = 192;
/** paint the rows from 'from' on, until 'until' (a time); returns how far it got */
function paintRows(L, d, from, until) {
  const rgb = h => [h >> 16, h >> 8 & 255, h & 255], [back, side, belly, fin] = L.c.map(rgb), col = [0, 0, 0];
  const to = (c, k) => { for (let i = 0; i < 3; i++) col[i] += (c[i] - col[i]) * k; }, dim = k => { for (let i = 0; i < 3; i++) col[i] *= k; };
  const DARK = [22, 22, 18], ey = eyeY(L), ghost = L.mark === 'ghost', cols = L.cols || (L.cols = Array.from({ length: W }, (_, i) => section(L.shape, (i + .5) / W)));
  for (let py = from; py < H; py++) { if (performance.now() > until) return py; for (let px = 0; px < W; px++) {
    const u = (px + .5) / W, v = (py + .5) / H, grain = noise(u * 150, v * 95);
    if (v > BODY_V + .015) {
      if (u > FIN_U + .02) {   // the eye: black in the middle, a ring of colour round it
        const r = Math.hypot((u - .93) / .07, (v - .87) / .1), ring = ghost ? [120, 220, 255] : L.mark === 'old' || L.mark === 'mottle' ? [196, 168, 84] : [232, 198, 92];
        col[0] = col[1] = col[2] = 8; to(ring, sstep(.5, .56, r)); dim(1 - .75 * sstep(.82, 1, r));
      } else {                  // the fins: rays from the body outwards
        const a = u / FIN_U, t = clamp((v - FIN_V0) / (FIN_V1 - FIN_V0)), ray = .5 + .5 * Math.cos(a * 92 + t * t * 3);
        col[0] = fin[0]; col[1] = fin[1]; col[2] = fin[2]; dim(.72 + .42 * ray * (1 - t * .4) + .12 * t); dim(.88 + .24 * grain);
        if (L.mark === 'spots' || L.mark === 'mottle' || L.mark === 'old') to(DARK, .5 * sstep(.62, .72, noise(a * 26, t * 7)));
        if (L.edge) to([250, 248, 240], sstep(.86, .93, 1 - a) * .9);   // the char's white edge
      }
    } else {
      const s = u, b = clamp(v / BODY_V), [up, dn] = cols[px], ang = (b - .5) * Math.PI, y = Math.sin(ang) * (ang > 0 ? up : dn), hgt = .13;
      const h = y / hgt;   // how high on the fish, about -1 to 1
      const wob = (noise(s * 14, b * 5) - .5) * .25;
      col[0] = belly[0]; col[1] = belly[1]; col[2] = belly[2]; to(side, sstep(.2, .46, b + wob * .4)); to(back, sstep(.6, .88, b + wob * .5));
      const head = sstep(.235, .2, s);
      // scales: rows of little arcs, dark at the edge
      if (L.scale) {
        const n = L.scale, X = s * n, Y = b * n * .42, row = Math.floor(Y), fx = X + (row & 1) * .5, cx = fx - Math.floor(fx) - .5, cy = Y - row - .5, rr = Math.hypot(cx - .28, cy) / .62;
        const big = L.mark === 'scales' ? .55 : .2; dim(1 + (1 - head) * (big * .42 * (1 - rr) - big * sstep(.72, .98, rr) * .75));
      }
      const spot = (n, m, size, seed) => { const X = s * n, Y = y * n / 1.0 * m, i = Math.floor(X), j = Math.floor(Y); let best = 9; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const a = i + q, c = j + r; if (hash(a * 7 + seed, c * 13) < .42) continue; const ddx = X - a - .25 - .5 * hash(a, c + seed), ddy = Y - c - .25 - .5 * hash(a + seed, c); best = Math.min(best, Math.hypot(ddx, ddy) / (.7 + .6 * hash(a + 3, c + 5))); } return best / size; };
      if (L.mark === 'blue') to([70, 150, 235], .95 * sstep(1.05, .75, spot(44, 1, .2, 21)));
      if (L.mark === 'patch') { to([60, 44, 26], .5 * sstep(1.15, .8, spot(26, 1, .3, 11)) * sstep(.42, .52, b)); to([40, 34, 24], .6 * sstep(.86, .92, s)); }
      if (L.mark === 'dots') to([54, 74, 78], .7 * sstep(.022, .015, Math.hypot(((s * 10) % 1 - .5) * .1, y - .028)) * sstep(.25, .28, s) * sstep(.78, .74, s));
      if (L.mark === 'stripe') { to([52, 62, 58], .75 * sstep(.035, .02, Math.abs(b - .56 + (s - .5) * .03)) * sstep(.14, .24, s)); to([235, 240, 225], .5 * sstep(.04, .02, Math.abs(b - .63))); }
      if (L.mark === 'bars') { const q = s * 8.6 + (noise(s * 6, b * 4) - .5) * .7, k = Math.abs(q - Math.floor(q) - .5); to([38, 46, 20], .82 * sstep(.3, .16, k) * sstep(.26, .5, b) * sstep(.23, .28, s)); }
      if (L.mark === 'spots') { to(DARK, .85 * sstep(1.1, .8, spot(34, 1, .26, 5)) * sstep(.42, .55, b)); const r = spot(20, 1, .2, 17), on = sstep(.3, .42, b) * sstep(.68, .58, b) * (1 - head); to([246, 226, 190], .7 * sstep(1.9, 1.5, r) * on); to([206, 54, 30], .95 * sstep(1.1, .85, r) * on); }
      if (L.mark === 'pale') to([246, 214, 176], .85 * sstep(1.1, .8, spot(30, 1, .22, 9)) * sstep(.34, .46, b) * (1 - head * .7));
      if (L.mark === 'mottle' || L.mark === 'old') { to([20, 20, 14], .55 * sstep(.5, .68, noise(s * 22, b * 9) * .65 + noise(s * 50 + 9, b * 22) * .35) * sstep(.26, .5, b)); }
      if (L.mark === 'old') { to([214, 200, 160], .75 * sstep(.0075, .004, Math.abs(y - .03 - (s - .42) * .55)) * sstep(.34, .36, s) * sstep(.49, .47, s)); to([214, 200, 160], .6 * sstep(.006, .003, Math.abs(y - .055 + (s - .6) * .7)) * sstep(.55, .57, s) * sstep(.66, .64, s)); to([120, 130, 70], .35 * sstep(.62, .75, noise(s * 9, b * 4 + 30)) * sstep(.55, .8, b)); }
      if (L.mark === 'waves') { const q = s * 27 + Math.sin(b * 16 + noise(s * 12, 3) * 5) * .42, k = Math.abs(q - Math.floor(q) - .5); to([10, 26, 34], .88 * sstep(.3, .18, k) * sstep(.58, .64, b) * (1 - head * .6)); to([190, 232, 214], .35 * sstep(.1, .02, Math.abs(b - .52))); }
      if (L.mark === 'scales') to([255, 226, 120], .28 * sstep(.62, .8, noise(s * 18, b * 7)));
      if (ghost) { to([150, 206, 236], .4 * sstep(.5, .7, noise(s * 16, b * 8))); to([255, 255, 255], .7 * sstep(1.1, .7, spot(30, 1, .2, 3))); }
      if (L.mark === 'plain' || L.mark === 'spots') to([60, 60, 52], .35 * sstep(.012, .006, Math.abs(b - .6 + (s - .2) * .06)) * sstep(.24, .28, s));
      // the head: the gill cover's edge, the mouth, the nostril, and a dark ring round the eye
      const gill = s - (.225 - Math.abs(h + .02) * Math.abs(h + .02) * .075); dim(1 - .5 * sstep(.011, .003, Math.abs(gill)) * sstep(.95, .7, b)); dim(1 + .12 * sstep(.04, .01, Math.abs(gill + .03)) * sstep(.7, .5, b));
      const jaw = y + .012 + s * (L.barbels ? .1 : .2); to([40, 22, 20], .85 * sstep(.005, .0022, Math.abs(jaw)) * sstep(L.barbels >= 1 ? .1 : .075, L.barbels >= 1 ? .09 : .062, s));
      to(DARK, .7 * sstep(.005, .003, Math.hypot(s - .045, y - ey * .75))); dim(1 - .4 * sstep(.036, .022, Math.hypot(s - EYE, y - ey)));
      dim(.9 + .2 * grain);
    }
    const o = (py * W + px) * 4; for (let i = 0; i < 3; i++) d[o + i] = clamp(col[i], 0, 255); d[o + 3] = 255;
  } }
  return H;
}
const pictures = {};   // kind -> { d: the picture, row: how far it is painted }
/** paint this kind's picture for at most ms milliseconds (it takes a few tenths of a second in all, so it is
 *  done bit by bit while you wait for a bite). Returns whether it is finished */
function paintFish(kind, ms) {
  const L = LOOK[kind]; if (!L || made[kind]) return true;
  const p = pictures[kind] || (pictures[kind] = { d: new Uint8Array(W * H * 4), row: 0 });
  if (p.row < H) p.row = paintRows(L, p.d, p.row, performance.now() + ms);
  return p.row >= H;
}
function pictureOf(kind) {
  paintFish(kind, 1e9);
  const t = new THREE.DataTexture(pictures[kind].d, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- the shape ---------- */
const FRONT = .5;   // the nose is at z = FRONT, the tail's root near -.43
function buildFish(L) {
  const P = [], N = [], U = [], I = [], v3 = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(u, v); return P.length / 3 - 1; };
  const S = 34, A = 20; const row = [];   // (row: the corners of the two side fins, and where they are fixed on)
  for (let i = 0; i <= S; i++) {
    const s = Math.pow(i / S, 1.25) * .93, [up, dn, w] = section(L.shape, s), e = section(L.shape, Math.min(.93, s + .01)), q = section(L.shape, Math.max(0, s - .01)), slope = k => (e[k] - q[k]) / .02;
    for (let j = 0; j <= A; j++) {
      const a = j / A * Math.PI * 2 - Math.PI / 2, sn = Math.sin(a), cs = Math.cos(a), hh = sn > 0 ? up : dn, x = cs * w, y = sn * hh, n = new THREE.Vector3(cs / w, sn / hh, (slope(2) * cs * cs / w + slope(sn > 0 ? 0 : 1) * sn * sn / hh)).normalize();
      const b = Math.asin(clamp(sn, -1, 1)) / Math.PI + .5; v3(x, y, FRONT - s, n.x, n.y, n.z, s, .006 + b * (BODY_V - .012));
    }
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  /** a fin: base and tip are lists of points [x, y, z]; both its sides are made, so it needs no special material */
  const fin = (base, tip, out = [1, 0, 0]) => {
    const n = base.length, M = 4, mid = n >> 1, e = [0, 1, 2].map(c => base[mid][c] - base[mid - 1][c]), q = [0, 1, 2].map(c => tip[mid][c] - base[mid][c]);
    const turn = (e[1] * q[2] - e[2] * q[1]) * out[0] + (e[2] * q[0] - e[0] * q[2]) * out[1] + (e[0] * q[1] - e[1] * q[0]) * out[2];   // which way round its corners go
    for (const f of [1, -1]) {
      const o = P.length / 3;
      for (let i = 0; i < n; i++) for (let k = 0; k <= M; k++) { const t = k / M, q = [0, 1, 2].map(c => base[i][c] + (tip[i][c] - base[i][c]) * t); v3(q[0] + f * .0012 * out[0], q[1] + f * .0012 * out[1], q[2], out[0] * f, out[1] * f, out[2] * f, i / (n - 1) * (FIN_U - .03) + .01, FIN_V0 + t * (FIN_V1 - FIN_V0)); }
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < M; k++) { const a = o + i * (M + 1) + k, b = a + M + 1; f * turn > 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  };
  const at = (s, k) => section(L.shape, s)[k], range = (a, b, n, f) => Array.from({ length: n }, (_, i) => f(a + (b - a) * i / (n - 1), i / (n - 1)));
  const along = (s0, s1, high, lean, sign, n = 12) => fin(range(s0, s1, n, s => [0, sign * at(s, sign > 0 ? 0 : 1) * .9, FRONT - s]), range(s0, s1, n, (s, t) => [0, sign * (at(s, sign > 0 ? 0 : 1) * .9 + high(t)), FRONT - s - lean * (.3 + .7 * t)]));
  // back
  if (L.eel) { along(.3, .92, t => .022 * sstep(0, .12, t), .01, 1, 26); along(.45, .92, t => .02 * sstep(0, .12, t), .01, -1, 22); }
  else if (L.spiny) { along(.27, .5, t => (.1 + (Math.round(t * 14) & 1 ? -.02 : 0)) * Math.sin(Math.PI * Math.pow(t * .92 + .06, .6)) + .006, .05, 1, 15); along(.53, .72, t => .075 * Math.sin(Math.PI * (t * .8 + .16)), .05, 1); }
  else if (L.sail) along(L.sail > 2 && L.sail < 3 ? .1 : L.sail > 2.5 ? .2 : .3, L.sail > 1 ? .8 : .72, t => (L.sail > 2.5 ? .24 * (1 - t * .35) * Math.sin(Math.PI * (.18 + t * .74)) + .01 : L.sail > 1 ? .075 * (1 - t * .5) : .1 * (1 - t * .62)) * sstep(-.1, .12, t), .05, 1, 16);
  else if (L.finlets) { along(.3, .42, t => .07 * (1 - t), .05, 1); along(.55, .64, t => .045 * (1 - t), .04, 1); for (let i = 0; i < 5; i++) for (const q of [1, -1]) along(.68 + i * .042, .7 + i * .042, t => .022 * (1 - t), .022, q, 3); }
  else if (L.barbels >= 1) along(.27, .35, t => .115 * (1 - t * .7), .05, 1);
  else along(.4, .55, t => .095 * (1 - t * .6) * sstep(-.1, .15, t), .05, 1);
  if (L.adipose) along(.76, .79, t => .028 * (1 - t * .3), .03, 1, 4);
  // belly: behind the gills in pairs, then the one before the tail
  if (L.eel) { /* one long fin, above */ } else if (L.long) along(.52, .52 + .33 * Math.min(1, L.long * .95), t => .062 * Math.sin(Math.PI * (t * .86 + .1)), .03, -1, 16); else if (!L.finlets) along(.64, .76, t => .08 * (1 - t * .65), .05, -1); else along(.56, .64, t => .045 * (1 - t), .04, -1);
  for (const q of [1, -1]) {
    const w = at(.25, 2), dn = at(.25, 1), big = L.barbels >= 1 ? 1.25 : 1;
    const p0 = P.length / 3; fin(range(0, 1, 7, t => [q * w * .93, -dn * (.3 + .2 * t), FRONT - .245 - t * .012]), range(0, 1, 7, t => [q * (w + .05 * big), -dn * .42 - (.02 + .07 * t) * big, FRONT - .245 - (.15 - .07 * t) * big]), [q * .8, .6, 0]); row.push([p0, P.length / 3, q, q * w * .93, -dn * .4, FRONT - .25]);
    const w2 = at(.46, 2), d2 = at(.46, 1);
    if (!L.eel) fin(range(0, 1, 6, t => [q * w2 * .4, -d2 * .88, FRONT - .45 - t * .03]), range(0, 1, 6, t => [q * (w2 * .4 + .03), -d2 * .88 - .055 + .015 * t, FRONT - .45 - .09 + t * .02]), [q * .9, .4, 0]);
  }
  // a bill
  if (L.bill) { const o = P.length / 3, n = 6, m = 7, w = at(.03, 2), u = at(.03, 0) * .5; for (let i = 0; i <= n; i++) { const t = i / n, r = 1 - t * .9; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2; v3(Math.cos(a) * w * r * .7, u * (1 - t) + Math.sin(a) * u * r * .8, FRONT - .035 + L.bill * t, Math.cos(a), Math.sin(a), .1, .3, .66); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  // tail
  const hh = at(.93, 0), T = L.eel ? .018 : L.barbels >= 1 ? .085 : .125;
  fin(range(-1, 1, 17, t => [0, hh * t * .95, FRONT - .922]), range(-1, 1, 17, t => [0, T * Math.sign(t) * Math.pow(Math.abs(t), .8), FRONT - 1.0 - .035 * (1 - L.fork * .4) + L.fork * .075 * (1 - Math.abs(t)) - .02 * (1 - L.fork) * Math.cos(t * 1.5) - L.fork * .03 * Math.abs(t)]));
  // eyes: half out of the head
  const ey = eyeY(L), [up, , ew] = section(L.shape, EYE), ex = ew * Math.sqrt(1 - Math.min(.9, ey / up) ** 2), R = L.eel ? .007 : L.barbels >= 1 ? .011 : .0185;
  for (const q of [1, -1]) {
    const o = P.length / 3, n = 12, m = 5;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * 1.35, t = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v3(q * (ex - R * .45 + c * R), ey + s * Math.sin(t) * R, FRONT - EYE + s * Math.cos(t) * R, q * c, s * Math.sin(t), s * Math.cos(t), .93 + .07 * s * Math.cos(t), .87 + .1 * s * Math.sin(t)); }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, b = a + n + 1; q > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  // feelers
  if (L.barbels) for (const q of [1, -1]) for (const [x, y, len, drop, r] of L.barbels >= 1 ? [[.9, .25, .2, .06, .0045], [.5, -.8, .1, .07, .003], [.25, -.9, .075, .06, .003]] : [[.7, -.6, .09, .07, .0035]]) {
    const w = at(.035, 2), d0 = at(.035, 1), o = P.length / 3, n = 9, m = 5, l = len * L.barbels;
    for (let i = 0; i <= n; i++) { const t = i / n, c = [q * (w * x + l * .55 * Math.sin(t * 1.7)), y * d0 - drop * L.barbels * t * t, FRONT - .035 + l * .35 * t - l * .75 * t * t], rr = r * (1 - t * .85); for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2; v3(c[0] + Math.cos(a) * rr * .6, c[1] + Math.sin(a) * rr, c[2] + Math.cos(a) * rr * .6, Math.cos(a) * .7, Math.sin(a), Math.cos(a) * .7, .3, .6); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.userData.row = row; return g;
}

const made = {};   // kind -> { geo, mat }
/** a fish of this kind, 1 long: { g, mat, swim(dt, fast) }, or null if there is no such look */
/** the same shape with places of its own, so it can beat its own tail */
function ownCopy(geo, rest) { const g = new THREE.BufferGeometry(); g.setIndex(geo.index); for (const n in geo.attributes) g.setAttribute(n, n === 'position' ? new THREE.BufferAttribute(rest.slice(), 3) : geo.attributes[n]); return g; }
/** own: it doesn't share its shape with others of its kind; style: how it swims, 'tail', 'side' (its side fins row, and the tail only steers) or 'body' */
function caughtFish(kind, { own = false, style = 'tail' } = {}) {
  if (kind === 'marlin') { const w = wildlife('Marlin'); if (w) { w.g.children[0].scale.multiplyScalar(1 / 3.2); return { g: w.g, mat: null, swim: (dt, fast) => w.step(dt, 1 + fast * 2.6) }; } }   // the real one (../WILDLIFE.md)
  const L = LOOK[kind]; if (!L) return null;
  if (!made[kind]) {
    const mat = litMat({ vc: true, spec: L.scale ? 0x8a9296 : 0x5a5e58, shininess: L.scale ? 46 : 60 }); mat.map = pictureOf(kind);
    mat.customProgramCacheKey = () => 'lit|wood';   // the same shader as the wood of the tools (src/gfx/nature.js), so catching a fish never waits for one
    if (L.mark === 'ghost') { mat.emissive.setHex(0x3f8fb4); mat.emissiveIntensity = .35; }
    made[kind] = { geo: buildFish(L), mat };
  }
  const { geo: one, mat } = made[kind], rest = one.userData.rest || (one.userData.rest = one.attributes.position.array.slice()), geo = own ? ownCopy(one, rest) : one, pos = geo.attributes.position, m = new THREE.Mesh(geo, mat); m.castShadow = true; m.frustumCulled = false;
  let t = own ? Math.random() * 9 : 0, side = style === 'side' ? 1 : 0; const deep = style === 'body' ? 1 : 0, long = deep ? 5 : 3.6;
  const swim = (dt, fast) => {   // a wave runs down the body, wider towards the tail
    t += dt * 5 * fast; const a = pos.array, amp = (.03 + .02 * Math.min(2, fast)) * 1.5; if (style === 'side') side += ((fast > 1.5 ? 0 : 1) - side) * Math.min(1, dt * 6);   // (in a hurry they all use the tail)
    const k1 = amp * (1 - .8 * side); for (let i = 0; i < a.length; i += 3) { const s = FRONT - rest[i + 2], k = (deep ? s * (.4 + .7 * s) : s * s) * k1; a[i] = rest[i] + Math.sin(t - s * long) * k; if (side) { a[i + 1] = rest[i + 1]; a[i + 2] = rest[i + 2]; } }
    if (side > .01) for (const [i0, i1, q, hx, hy, hz] of one.userData.row) {   // the side fins swing out and back, and tilt as they go: rowing
      const T = t * 1.7, f = (.62 + .55 * Math.sin(T)) * side, c = Math.cos(f), n = Math.sin(f), up = .55 * Math.cos(T) * side; for (let i = i0 * 3; i < i1 * 3; i += 3) { const x = (rest[i] - hx) * q, z = rest[i + 2] - hz, out = x * c - z * n; a[i] = hx + out * q; a[i + 1] = rest[i + 1] + up * out; a[i + 2] = hz + z * c + x * n; }
    }
    pos.needsUpdate = true;
  };
  return { g: m, mat, swim };
}

/** the old boot: leather, worn and creased, with its sole and a bit of lace */
function oldBoot() {
  const P = [], C = [], I = [];
  /** a tube through rings: [height, forward, half width, half length, lean, shade] */
  const skin = (rings, hex, close) => {
    const A = 18, o = P.length / 3, c = new THREE.Color(hex);
    rings.forEach(([y, z, w, l, lean, sh], i) => { for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2, x = Math.cos(a) * w, q = Math.sin(a) * l, k = sh * (.82 + .36 * noise(i * 1.3 + 40, j * .9 + 7)); P.push(x, y + Math.sin(lean) * q, z + Math.cos(lean) * q); C.push(c.r * k, c.g * k, c.b * k); } });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < A; j++) { const a = o + i * (A + 1) + j, b = a + A + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    if (close) { const n = P.length / 3, r = rings[rings.length - 1]; P.push(0, r[0], r[1]); C.push(c.r * .7, c.g * .7, c.b * .7); for (let j = 0; j < A; j++) I.push(n - A - 1 + j, n - A + j, n); }
  };
  // inside the top, over the rim, down the shaft, round the heel and along the foot to the toe
  skin([[.1, -.065, .045, .05, 0, .2], [.185, -.065, .052, .06, 0, .35], [.2, -.065, .06, .07, 0, 1.15], [.185, -.065, .066, .076, 0, 1.1], [.17, -.064, .06, .07, 0, .9], [.12, -.062, .056, .066, .04, 1], [.07, -.06, .054, .064, .08, .8], [.055, -.058, .056, .068, .12, 1.05], [.02, -.05, .055, .07, .3, .85], [-.02, -.03, .054, .08, .6, 1], [-.05, .005, .055, .078, .95, .85], [-.066, .05, .058, .066, 1.2, 1.05], [-.076, .095, .06, .054, 1.38, 1], [-.084, .135, .056, .044, 1.5, .95], [-.09, .165, .044, .032, 1.55, .9], [-.094, .182, .022, .016, 1.57, .85]], 0x7a4a28, true);
  skin([[-.118, .035, .012, .03, 0, .9], [-.118, .035, .054, .145, 0, .9], [-.11, .035, .064, .156, 0, 1.2], [-.098, .035, .064, .156, 0, 1.1], [-.09, .035, .05, .14, 0, .9]].reverse(), 0x3a2c20, true);
  skin([[-.145, -.065, .01, .01, 0, .8], [-.145, -.065, .048, .05, 0, .8], [-.11, -.065, .05, .052, 0, 1]].reverse(), 0x2e2218, true);
  for (let i = 0; i < 4; i++) { const y = .13 - i * .042, z = .0 + i * .007 + (i > 2 ? .01 : 0); skin([[y - .004, z, .002, .004, 0, 1], [y - .003, z, .03, .011, 0, 1], [y + .003, z, .03, .011, 0, 1.1], [y + .004, z, .002, .004, 0, 1]].reverse(), 0xc9b48a, true); }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, MAT_VC_TOOL); m.castShadow = true; return m;
}

export { caughtFish, paintFish, oldBoot };
