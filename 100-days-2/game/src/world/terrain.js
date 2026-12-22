// The ground of the whole coast. Hills and rainforest in the west,
// a wide river with mangroves at its mouth, beaches, islands with reef flats, and the outer reef in the east.
// Where things are is in src/data/coast.js. buildCoast() works everything out once, on a grid, and the
// functions below only look it up. Height 0 is the average sea: the tide goes 1.4 m above and below it.

import '../audio/audio.js';   // load order: runs after this
import { clamp, lerp, sstep } from '../core/math.js';
import { fbm } from '../core/noise.js';
import { HALF, GRID, CELL } from '../core/constants.js';
import { RIVERS, ESTUARY, ISLANDS, HEAD, HOLLOW, OUTER } from '../data/coast.js';
import { TOWN } from '../data/town.js';

const N1 = GRID + 1, NV = N1 * N1, DRY = 1.7;   // DRY: ground above this is never reached by the tide
/* the grids: height; metres inland; and how sandy, muddy, reefy and wooded it is, 0 to 1 */
const HGT = new Float32Array(NV), INL = new Float32Array(NV), SAND = new Float32Array(NV), MUD = new Float32Array(NV), REEF = new Float32Array(NV), WOOD = new Float32Array(NV);
/* bare rock; how much of a rainforest it is; metres past the bank of the clear creek (below zero: in it); and how
 * high the water stands where it is above the sea (NOPOND: nowhere near) */
const ROCK = new Float32Array(NV), LUSH = new Float32Array(NV), CRK = new Float32Array(NV).fill(999), NOPOND = -99, POND = new Float32Array(NV).fill(NOPOND);

const bump = (v, at, w) => { const k = (v - at) / w; return Math.exp(-k * k); };
/** where the mainland meets the average sea at this z */
function shoreX(z) { return -170 + 120 * bump(z, 900, 110) - 90 * bump(z, -180, 230) + 60 * bump(z, -800, 160) + (fbm(z * 0.008 + 40, 7.3, 3) - 0.5) * 60; }

/** the gutters: deeper channels along the beach, 0 to 1. e: metres inland (so below zero) */
const gutter = (e, z) => sstep(-31, -24, e) * sstep(-11, -17, e) * sstep(0.47, 0.56, fbm(z * 0.012 + 70, 4.4, 2));
const gutterAt = (x, z) => z > 230 && z < 830 ? gutter(shoreX(z) - x, z) : 0;
/** a smooth curve through a river's points, as many short pieces */
function trace(pts) {
  const out = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 16; k++) {
    const t = k / 16, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    out.push([0, 1, 2, 3].map(j => j < 2 ? 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t) : lerp(b[j], c[j], t)));
  }
  out.push(P(pts.length - 1)); let s = 0; out.forEach((q, i) => { if (i) s += Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]); q[4] = s; }); return out;   // [x, z, half width, depth, metres from the start]
}
/** how high a river's water stands above the sea, s metres along it; and how much of a step it is there, 0 to 1 */
const levelOn = (r, s) => (r.rise || []).reduce((h, [at, up, run]) => h + up * clamp((s - at) / run, 0, 1), 0);
const stepOn = (r, s) => (r.rise || []).reduce((k, [at, , run]) => Math.max(k, sstep(-3.5, 0, s - at) * sstep(run + 3.5, run, s - at)), 0);
/** for each grid point near the river: how far to its middle, and how wide and deep it is there */
function riverField(river, reach) {
  const line = trace(river.pts), d = new Float32Array(NV).fill(1e9), w = new Float32Array(NV), deep = new Float32Array(NV), len = new Float32Array(NV), side = new Int8Array(NV);
  for (let s = 0; s < line.length - 1; s++) {
    const [ax, az, aw, ad, as] = line[s], [bx, bz, bw, bd, bs] = line[s + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const i0 = clamp(Math.floor((Math.min(ax, bx) - reach + HALF) / CELL), 0, GRID), i1 = clamp(Math.ceil((Math.max(ax, bx) + reach + HALF) / CELL), 0, GRID), j0 = clamp(Math.floor((Math.min(az, bz) - reach + HALF) / CELL), 0, GRID), j1 = clamp(Math.ceil((Math.max(az, bz) + reach + HALF) / CELL), 0, GRID);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = -HALF + i * CELL, z = -HALF + j * CELL, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), q = Math.hypot(x - ax - dx * t, z - az - dz * t), v = j * N1 + i;
      if (q < d[v]) { d[v] = q; w[v] = lerp(aw, bw, t); deep[v] = lerp(ad, bd, t); len[v] = lerp(as, bs, t); side[v] = dx * (z - az) > dz * (x - ax) ? 1 : -1; }
    }
  }
  // the whole valley of a climbing creek climbs with it: the height of the water near by, smoothed
  let lift = null; if (river.rise) {
    lift = new Float32Array(NV); const marks = []; for (let s = 0, i = 0; i < line.length; i++) if (line[i][4] >= s) { marks.push([line[i][0], line[i][1], levelOn(river, line[i][4])]); s += 12; }
    for (let v = 0; v < NV; v++) if (d[v] < LIFT) { const x = -HALF + (v % N1) * CELL, z = -HALF + ((v / N1) | 0) * CELL; let a = 0, b = 0; for (const [mx, mz, l] of marks) { const q = 1 / ((x - mx) ** 2 + (z - mz) ** 2 + 260), k = q * q; a += k; b += k * l; } lift[v] = b / a; }
  }
  return { d, w, deep, len, side, lift, river };
}
const LIFT = 210;   // metres: how wide the creek's own valley is

/** work out the whole coast, once (src/gfx/terrain.js) */
function buildCoast() {
  const rivers = RIVERS.map((r, i) => riverField(r, i === 0 ? 260 : r.rise ? LIFT : 130)), creek = rivers.find(r => r.lift), [ex, ez, ew, eh] = ESTUARY;
  for (let j = 0; j < N1; j++) {
    const z = -HALF + j * CELL, sx = shoreX(z), wild = sstep(-430, -620, z);   // wild: the forest comes right down to the sea in the north
    for (let i = 0; i < N1; i++) {
      const x = -HALF + i * CELL, v = j * N1 + i, e = sx - x;
      let h, inl = e, sand = 0, mud = 0, reef = 0, wood = 0, rock = 0;
      if (e > -40) {   // the mainland
        const beach = Math.min(Math.max(e, -40), 30) * 0.075, n = fbm(x * 0.09 + 3, z * 0.09 + 8, 2);
        const dune = sstep(24, 40, e) * sstep(70, 44, e) * (0.4 + fbm(x * 0.03 + 5, z * 0.03 + 60, 2) * 2.2), flat = sstep(28, 90, e) * (0.5 + fbm(x * 0.014, z * 0.014, 3) * 2.6);
        let valley = 1; for (const r of rivers) valley *= sstep(r.w[v] + 8, r.w[v] + (r.river.muddy ? 190 : 90), r.d[v]);
        const hills = sstep(lerp(190, 40, wild), lerp(620, 420, wild), e) * valley * (8 + Math.pow(fbm(x * 0.0055 + 90, z * 0.0055 + 20, 4), 1.6) * 210 * lerp(1, 0.6, sstep(300, 900, z)));
        h = beach + dune + flat + hills;
        if (creek.lift[v]) h += creek.lift[v] * sstep(LIFT, 60, creek.d[v]);
        const q = Math.hypot(x - HEAD.x, (z - HEAD.z) * 0.8); if (q < HEAD.r * 1.5) h += HEAD.h * sstep(HEAD.r * 1.25, 6, q + (n - 0.5) * 22) * sstep(8, 26, e);   // the headland
        LUSH[v] = clamp(sstep(230, 110, creek.d[v] + (n - 0.5) * 40) * sstep(150, 260, e) * sstep(-20, -110, z) + wild * sstep(20, 70, e), 0, 1);
        sand = sstep(lerp(44, 20, wild), lerp(34, 12, wild), e + (n - 0.5) * 24);
        wood = sstep(50, 85, e) * clamp(0.35 + (fbm(x * 0.012 + 60, z * 0.012 + 60, 3) - 0.42) * 4 + hills * 0.03 + wild * 0.4, 0, 1);
        if (e < 0 && z > 230 && z < 830) h -= gutter(e, z) * 1.3;
      } else h = -3 - (-40 - e) * 0.02;
      if (e <= -40) h = Math.max(-21, h + (fbm(x * 0.01, z * 0.01, 2) - 0.5) * 2.4);
      // the rock shelf at the foot of the headland, with a sharp edge to seaward
      const [sz0, sz1, se0, se1] = HEAD.shelf;
      if (z > sz0 - 15 && z < sz1 + 15 && e > se0 - 30 && e < se1 + 20) {
        const rag = (fbm(x * 0.07 + 21, z * 0.07 + 4, 2) - 0.5) * 22, k = sstep(sz0 - 8, sz0 + 6, z + rag * 0.5) * sstep(sz1 + 8, sz1 - 6, z + rag * 0.5) * sstep(se0 - 4, se0 + 3, e + rag) * sstep(se1 + 14, se1, e + rag * 0.4);
        h = lerp(h, -0.42 + (fbm(x * 0.15 + 50, z * 0.15, 2) - 0.5) * 1.1 + (e - se0) * 0.012, k); rock = k; sand *= 1 - k;
      }
      // mangrove flats
      const kx = (x - ex) / ew, kz = (z - ez) / eh, est = sstep(1.15, 0.8, Math.sqrt(kx * kx + kz * kz) + (fbm(x * 0.014 + 7, z * 0.014 + 3, 2) - 0.5) * 0.5);
      if (est > 0) { h = lerp(h, 0.15 + fbm(x * 0.03 + 2, z * 0.03 + 9, 3) * 1.3 - Math.max(0, -e - 4) * 0.05, est); sand *= 1 - est; wood *= 1 - est; mud = est; }
      // islands: a round hill, a beach, and shallows that nearly dry out at a very low tide
      for (const q of ISLANDS) {
        const far = q.r + q.reef + 90, dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > far || Math.abs(dz) > far) continue;
        const a = fbm(x * 0.016 + q.x, z * 0.016 + q.z, 3) - 0.5, ie = q.r - Math.hypot(dx, dz) + a * q.r * 0.75;   // metres in from its beach
        const shelf = sstep(-q.reef - 26, -q.reef + 6, ie + (fbm(x * 0.03, z * 0.03, 2) - 0.5) * 34);
        if (shelf > 0 && ie < 30) { h = lerp(h, Math.max(h, -1.25 - fbm(x * 0.05 + 20, z * 0.05, 2) * 0.9 + 0.55 * fbm(x * 0.16, z * 0.16 + 5, 2) + sstep(-24, 0, ie) * 1.35), shelf); reef = Math.max(reef, shelf * sstep(-10, -24, ie)); }
        if (ie > -24) h = Math.max(h, Math.min(ie, 32) * 0.085 + sstep(22, q.r * 0.9, ie) * q.h * (0.75 + a));
        if (ie > inl) inl = ie;
        if (ie > -30) { sand = Math.max(sand, sstep(28, 18, ie + a * 20)); wood = Math.max(wood, sstep(30, 48, ie) * 0.9); }
      }
      // the outer reef
      if (x > OUTER.x - 260) {
        const mid = OUTER.x + Math.sin(z / 260) * 70, gap = sstep(0.36, 0.5, fbm(z * 0.009 + 5, 2.2, 2)), k = sstep(OUTER.wide + 22, OUTER.wide - 10, Math.abs(x - mid) + (fbm(x * 0.025, z * 0.025, 3) - 0.5) * 70) * gap * sstep(OUTER.z0 - 60, OUTER.z0 + 60, z) * sstep(OUTER.z1 + 60, OUTER.z1 - 60, z);
        if (k > 0) { h = lerp(h, Math.max(h, -1.5 - fbm(x * 0.05, z * 0.05 + 40, 2) * 1.6 + 0.8 * fbm(x * 0.16, z * 0.16, 2)), k); reef = Math.max(reef, k * (h < -0.6 ? 1 : 0)); }
      }
      { const d = Math.hypot(x - HOLLOW.x, z - HOLLOW.z); if (d < HOLLOW.rim + 6) { const k = sstep(HOLLOW.rim + (fbm(x * 0.06, z * 0.06, 2) - 0.5) * 9, HOLLOW.r, d); h = lerp(h, -HOLLOW.deep, k); reef *= 1 - k; } }   // the hollow by the cay
      // rivers cut into whatever is there
      for (const r of rivers) {
        const d = r.d[v], w = r.w[v]; if (d > 1e8) continue;
        let deep = r.deep[v], top = 0; const s = r.len[v], out = d - w;
        if (r.lift) {   // the creek: its water stands higher than the sea. It is ankle deep at each step up
          const l = levelOn(r.river, s); CRK[v] = out; top = lerp(l, r.lift[v], sstep(5, 38, out)); deep = lerp(deep, 0.16, stepOn(r.river, s));
          if (l > 0.02) { if (out < 7.5) POND[v] = l; if (out > 0) h = Math.max(h, top + Math.min(out * 0.3, 0.8) - Math.max(0, out - 26) * 0.4); }
          rock = Math.max(rock, sstep(5, 0, out) * Math.max(0.6, stepOn(r.river, s)) * sstep(170, 215, s));
        }
        for (const [at, over, half] of r.river.bars || []) { const k = sstep(half + 5, half - 3, Math.abs(s - at + d / w * 6)), gap = r.side[v] * d / w; if (k > 0 && out < 0) { deep = lerp(deep, Math.min(deep, lerp(over, 2.6, sstep(0.14, 0.32, gap) * sstep(0.92, 0.78, gap))), k); rock = Math.max(rock, k); } }
        const bed = top + (out < 0 ? -deep * (1 - (d / w) * (d / w)) : out * r.river.bank + out * out * 0.004);   // the sides of the valley get steeper as they climb
        if (bed < h) h = bed;
        const near = sstep(w + 22, w + 8, d) * sstep(-10, 25, e); if (r.river.muddy) { mud = Math.max(mud, near); sand *= 1 - near * sstep(20, 60, e); } else sand = Math.max(sand, near * 0.45 * (1 - rock) * (1 - LUSH[v])); wood *= sstep(w + 4, w + 14, d);
      }
      const st = TOWN.street; if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 && z < st.z1 && h > 1.5) sand = Math.max(sand, 0.8);   // the street: shell grit
      HGT[v] = h; INL[v] = inl; SAND[v] = clamp(sand, 0, 1); MUD[v] = clamp(mud, 0, 1) * sstep(2.6, 1.6, h); REEF[v] = clamp(reef, 0, 1); WOOD[v] = clamp(wood, 0, 1); ROCK[v] = clamp(rock, 0, 1);
    }
  }
  // the rockpools: level rock with a dip in the middle, where the sea stays behind
  for (const p of HEAD.pools) {
    const i = Math.round((p[0] + HALF) / CELL), j = Math.round((p[1] + HALF) / CELL), v = j * N1 + i; let top = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) top += HGT[v + b * N1 + a] / 9;
    top = clamp(top, -0.75, -0.1); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { HGT[v + b * N1 + a] = top; ROCK[v + b * N1 + a] = 1; SAND[v + b * N1 + a] = 0; } HGT[v] = top - 0.6; p[2] = top - 0.07;
  }
}

/** a grid's value at the nearest grid point: good enough for what grows where */
const near = (g, x, z) => g[clamp(Math.round((z + HALF) / CELL), 0, GRID) * N1 + clamp(Math.round((x + HALF) / CELL), 0, GRID)];
/** metres inland from the sea (below zero: out at sea) */
const inland = (x, z) => near(INL, x, z);
const sandAt = (x, z) => near(SAND, x, z), mudAt = (x, z) => near(MUD, x, z), woodAt = (x, z) => near(WOOD, x, z), rockAt = (x, z) => near(ROCK, x, z), lushAt = (x, z) => near(LUSH, x, z), creekAt = (x, z) => near(CRK, x, z);
/** how high the creek's water stands here, or NOPOND */
function pondAt(x, z) {
  const fx = clamp((x + HALF) / CELL, 0, GRID - 0.001), fz = clamp((z + HALF) / CELL, 0, GRID - 0.001), i = (fz | 0) * N1 + (fx | 0), a = fx - (fx | 0), b = fz - (fz | 0); let n = 0, h = 0;
  for (const [k, w] of [[i, (1 - a) * (1 - b)], [i + 1, a * (1 - b)], [i + N1, (1 - a) * b], [i + N1 + 1, a * b]]) if (POND[k] > NOPOND) { n += w; h += w * POND[k]; }
  return n > 0.001 ? h / n : NOPOND;
}
/** is this ground never under water, whatever the tide? */
const dryAt = (x, z, h = heightAt(x, z)) => h > DRY && h > pondAt(x, z) + 0.25;

/** the mix of kinds of country here. All of it is the mild one for now: step 4 brings the tropical heat */
function biomeW() { return { snow: 0, desert: 0, forest: 1 }; }
/** 'beach' on the sand and out at sea, 'forest' elsewhere: birdsong, fireflies and falling leaves belong to the trees */
function biomeAt(x, z) { return sandAt(x, z) > 0.5 || inland(x, z) < 0 ? 'beach' : 'forest'; }

function heightAt(x, z) {
  let fx = clamp((x + HALF) / CELL, 0, GRID - 0.001), fz = clamp((z + HALF) / CELL, 0, GRID - 0.001);
  const ix = fx | 0, iz = fz | 0; fx -= ix; fz -= iz;
  const i = iz * N1 + ix, h00 = HGT[i], h10 = HGT[i + 1], h01 = HGT[i + N1], h11 = HGT[i + N1 + 1];
  return fx + fz <= 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
}
function slopeAt(x, z) { return Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2; }

/** where a new game begins: by the jetty at the river mouth. src/world/jetty.js sets it, once the ground is there */
const START = { x: -222, z: 240, yaw: 0 };

/** the ground's colour at grid point v, which is at x, z; ny: how flat it is (1 is level) */
function terrainColor(x, z, h, ny, out, v) {
  if (v === undefined) v = clamp(Math.round((z + HALF) / CELL), 0, GRID) * N1 + clamp(Math.round((x + HALF) / CELL), 0, GRID);
  const n = fbm(x * 0.05 + 9, z * 0.05 + 9, 2), s = SAND[v], m = MUD[v], c = REEF[v], w = WOOD[v], k2 = ROCK[v];
  let r = 0.30 + n * 0.10 - w * 0.07, g = 0.52 + n * 0.12 - w * 0.10, b = 0.22 + n * 0.05 - w * 0.05;   // grass, darker under trees
  const l = LUSH[v]; if (l > 0) { r = lerp(r, 0.21 + n * 0.10, l * 0.85); g = lerp(g, 0.33 + n * 0.14, l * 0.85); b = lerp(b, 0.13 + n * 0.05, l * 0.85); }   // the rainforest floor: deep green
  if (ny < 0.80) { const t = sstep(0.80, 0.62, ny); r = lerp(r, 0.46, t); g = lerp(g, 0.43, t); b = lerp(b, 0.38, t); }   // steep: rock
  r = lerp(r, 0.95 - n * 0.05, s); g = lerp(g, 0.82 - n * 0.05, s); b = lerp(b, 0.62 - n * 0.05, s);                      // sand
  if (h < 0) { const t = sstep(0, -2.5, h); r = lerp(r, 0.62, t); g = lerp(g, 0.58, t); b = lerp(b, 0.44, t); }           // the sea floor
  r = lerp(r, 0.40 + n * 0.08, m); g = lerp(g, 0.34 + n * 0.07, m); b = lerp(b, 0.25 + n * 0.05, m);                      // mud
  if (k2 > 0) { r = lerp(r, 0.38 + n * 0.16, k2); g = lerp(g, 0.36 + n * 0.15, k2); b = lerp(b, 0.31 + n * 0.14, k2); }                                // bare rock
  if (c > 0) { const k = hue(x, z), t = c * 0.85; r = lerp(r, k[0], t); g = lerp(g, k[1], t); b = lerp(b, k[2], t); }     // reef
  out[0] = r; out[1] = g; out[2] = b;
}
/** patches of brown, green, pink and pale on the reef: a stand-in until step 10 makes real coral */
const HUES = [[0.42, 0.33, 0.20], [0.36, 0.42, 0.24], [0.62, 0.40, 0.42], [0.74, 0.68, 0.50], [0.40, 0.34, 0.46]];
function hue(x, z) { return HUES[clamp(Math.floor((fbm(x * 0.11 + 31, z * 0.11 + 13, 2) - 0.22) * 9), 0, 4)]; }

export { DRY, NOPOND, shoreX, gutterAt, trace, levelOn, stepOn, buildCoast, rockAt, lushAt, creekAt, pondAt, dryAt, ROCK, LUSH, CRK, POND, inland, sandAt, mudAt, woodAt, biomeW, biomeAt, HGT, INL, SAND, MUD, REEF, WOOD, heightAt, slopeAt, START, terrainColor };
