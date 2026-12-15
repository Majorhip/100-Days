// The textures for the snow and the desert (REALISM-PLAN.md, step 3). Run by build.sh.
//
//   node tools/nature/textures2.mjs [--far]
//
// Nothing here needed a download: the snowy branches reuse the pine sprigs of step 2
// (downloads/LeafSet019, ambientCG, CC0) and the rest is drawn by this script, always the same.
// --far adds the picture of a whole snowy pine that tools/nature/models2.py makes.
//
// foliage2.webp, laid out like foliage.webp (colours on top, the cut-out shape below in grey):
//   top left      two snowy pine branches, one above the other, stem at the left
//   top right     two palm fronds, one above the other, stem at the left: green, and dry
//   bottom left   a clump of reeds
//   bottom right  the far snowy pine, in the left half
// bark2.webp: the palm's trunk in the left half, the cactus's skin in the right (three ribs wide)
// detail.webp: four grey pictures, one above the other, that repeat without a seam:
//   sand, snow, rock, ice. Mid grey changes nothing; the shaders add the colours.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { launch, ROOT } from '../../tests/golden/browser.mjs';

const DL = join(ROOT, 'downloads'), OUT = join(ROOT, 'assets', 'nature', 'game'), farFile = join(DL, 'far', 'snowpine.png');
const jpg = (a, map) => 'data:image/jpeg;base64,' + readFileSync(join(DL, a, `${a}_1K-JPG_${map}.jpg`)).toString('base64');
const src = { sprigC: jpg('LeafSet019', 'Color'), sprigA: jpg('LeafSet019', 'Opacity'), far: process.argv.includes('--far') && existsSync(farFile) ? 'data:image/png;base64,' + readFileSync(farFile).toString('base64') : null };

async function paint(src) {
  const load = s => new Promise((res, rej) => { if (!s) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
  const im = {}; for (const k in src) im[k] = await load(src[k]);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  let seed = 11; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

  /* ---------- noise that repeats ---------- */
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const md = (a, n) => ((a % n) + n) % n;
  /** smooth noise with cells cells across the picture; x, y in 0..1 */
  const noise = (x, y, cx, cy, s) => { x *= cx; y *= cy; const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const h = (a, b) => hash(md(a, cx), md(b, cy), s); return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); };
  const fbm = (x, y, c, oct, s, cy = c) => { let v = 0, a = 0.5, t = 0; for (let o = 0; o < oct; o++) { v += a * noise(x, y, c << o, cy << o, s + o); t += a; a *= 0.5; } return v / t; };
  /** distance to the nearest and second nearest of scattered points */
  const cells = (x, y, n, s) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const u = md(i + q, n), v = md(j + r, n), d = Math.hypot(i + q + hash(u, v, s) - x, j + r + hash(u, v, s + 1) - y); if (d < a) { b = a; a = d; id = hash(u, v, s + 2); } else if (d < b) b = d; } return [a, b, id]; };

  /* ---------- the ground and rocks: a height map, lit a little from above, in grey ---------- */
  const N = 512;
  const field = fn => { const h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = fn(x / N, y / N); return h; };
  const blur = (h, r) => { const o = new Float32Array(N * N), t = new Float32Array(N * N), w = 2 * r + 1; for (let y = 0; y < N; y++) { let s = 0; for (let k = -r; k <= r; k++) s += h[y * N + md(k, N)]; for (let x = 0; x < N; x++) { t[y * N + x] = s / w; s += h[y * N + md(x + r + 1, N)] - h[y * N + md(x - r, N)]; } } for (let x = 0; x < N; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[md(k, N) * N + x]; for (let y = 0; y < N; y++) { o[y * N + x] = s / w; s += t[md(y + r + 1, N) * N + x] - t[md(y - r, N) * N + x]; } } return o; };
  /** light: how strong the light from the top left is; hollow: how dark the hollows are */
  const shadeOf = (h, light, hollow, own) => { const b1 = blur(h, 4), b2 = blur(h, 14), o = new Float32Array(N * N); let m = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = h[y * N + md(x + 1, N)] - h[y * N + md(x - 1, N)], dy = h[md(y + 1, N) * N + x] - h[md(y - 1, N) * N + x]; o[i] = (dx * 0.5 + dy) * light + Math.min(0, h[i] - b1[i]) * hollow + Math.min(0, h[i] - b2[i]) * hollow * 0.6 + own(h[i], i); m += o[i]; } m /= N * N; for (let i = 0; i < o.length; i++) o[i] = clamp(0.5 + o[i] - m); return o; };
  const sandH = field((x, y) => { const wx = fbm(x, y, 3, 3, 40) - 0.5, u = y * 15 + x * 2 + wx * 4.2; let r = u - Math.floor(u); r = r < 0.68 ? r / 0.68 : (1 - r) / 0.32; r = r * r * (3 - 2 * r); return r * (0.35 + 0.65 * sstep(0.3, 0.65, fbm(x, y, 4, 2, 70))) * 0.35 + fbm(x, y, 5, 3, 90) * 0.3; });
  const sand = shadeOf(sandH, 1.5, 0.5, (h, i) => (hash(i % N, (i / N) | 0, 5) - 0.5) * 0.16 + (hash((i % N) >> 1, ((i / N) | 0) >> 1, 6) > 0.985 ? -0.16 : 0));
  const snowH = field((x, y) => fbm(x + (fbm(x, y, 3, 2, 12) - 0.5) * 0.25, y, 3, 5, 20, 5) * 0.8 + fbm(x, y, 48, 2, 33) * 0.06);
  const snow = shadeOf(snowH, 2.0, 0.5, (h, i) => (hash(i % N, (i / N) | 0, 15) - 0.5) * 0.06);
  /** broken rock: scattered pieces, each a flat face tilted its own way */
  const faces = (x, y, n, s) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, h = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const u = md(i + q, n), v = md(j + r, n), ex = i + q + hash(u, v, s) - x, ey = j + r + hash(u, v, s + 1) - y, d = Math.abs(ex) * 0.8 + Math.abs(ey) * 1.1 + Math.max(Math.abs(ex), Math.abs(ey)) * 0.4; if (d < a) { b = a; a = d; const t = hash(u, v, s + 2) * 6.283; h = hash(u, v, s + 3) * 0.6 + (ex * Math.cos(t) + ey * Math.sin(t)) * 0.75; } else if (d < b) b = d; } return [h, b - a]; };
  const rockH = field((x, y) => {
    const wx = x + (fbm(x, y, 3, 5, 50) - 0.5) * 0.30, wy = y + (fbm(x, y, 3, 5, 60) - 0.5) * 0.30;
    const [h1, e1] = faces(wx, wy, 4, 80), [h2, e2] = faces(wx, wy, 9, 84), [h3] = faces(wx, wy, 22, 88), w = sstep(0.42, 0.6, fbm(x, y, 4, 3, 95));
    const ridge = 1 - Math.abs(fbm(wx, wy, 6, 5, 100) * 2 - 1);
    return h1 * 0.42 + h2 * 0.20 + h3 * 0.07 + ridge * 0.35 + fbm(x, y, 24, 3, 110) * 0.16 - (1 - sstep(0, 0.07, e1)) * 0.16 * w - (1 - sstep(0, 0.10, e2)) * 0.05 * w;
  });
  const rock = shadeOf(rockH, 1.5, 0.8, (h, i) => (h - 0.4) * 0.35 + (hash(i % N, (i / N) | 0, 25) - 0.5) * 0.07);
  const ice = (() => {
    const o = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, wx = u + (fbm(u, v, 3, 4, 120) - 0.5) * 0.3, wy = v + (fbm(u, v, 3, 4, 130) - 0.5) * 0.3, [a, b] = cells(wx, wy, 3, 140), [c, d] = cells(wx + 0.2, wy, 8, 150);
      const line = (1 - sstep(0.004, 0.028, b - a)) * 0.34 + (1 - sstep(0.004, 0.035, d - c)) * 0.14 * sstep(0.45, 0.6, fbm(u, v, 4, 2, 160));
      o[y * N + x] = clamp(0.47 + line + (1 - sstep(0, 0.13, b - a)) * 0.06 + (fbm(u, v, 4, 5, 170) - 0.5) * 0.42);
    }
    return o;
  })();
  const out = {};
  { const [c, x] = cv(N, N * 4); [sand, snow, rock, ice].forEach((p, k) => { const d = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = p[i] * 255; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, k * N); }); out.detail = c.toDataURL('image/webp', 0.86); }

  /* ---------- leaves ---------- */
  const [A, a] = cv(1024, 1024);
  const cut = (col, op) => { const [c, x] = cv(1024, 1024), [, y] = cv(1024, 1024); x.drawImage(col, 0, 0); y.drawImage(op, 0, 0); const p = x.getImageData(0, 0, 1024, 1024), q = y.getImageData(0, 0, 1024, 1024); for (let i = 0; i < p.data.length; i += 4) p.data[i + 3] = q.data[i]; x.putImageData(p, 0, 0); return c; };
  const sprigs = cut(im.sprigC, im.sprigA), SP = [[285, 58, 450, 222, 728, 140], [72, 312, 856, 318, 915, 362], [36, 650, 922, 352, 950, 815]];
  // a snowy branch: the sprigs, with snow lying where they are thickest
  const branch = (y0, n, deep) => {
    const [c, x] = cv(512, 256), cy = 128;
    x.strokeStyle = '#4a3a2a'; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, cy); x.lineTo(260, cy); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(200, cy); x.lineTo(430, cy); x.stroke();
    const sprig = (k, px, py, ang, len, dark, flip) => { const s = SP[k], q = len / (s[4] - s[0]); x.save(); x.translate(px, py); x.rotate(ang); x.scale(-q, flip ? -q : q); x.filter = `brightness(${dark}) saturate(0.55) hue-rotate(14deg)`; x.drawImage(sprigs, s[0], s[1], s[2], s[3], s[0] - s[4], s[1] - s[5], s[2], s[3]); x.restore(); };
    for (const layer of [0, 1]) for (let i = 0; i < n; i++) { const t = (i + layer * 0.5) / n, px = 14 + t * 395, L = (1 - t * 0.5) * 138 * rnd(0.85, 1.12); for (const s of [-1, 1]) sprig(1 + Math.floor(rnd(2)), px + rnd(-8, 8), cy, s * (0.95 - t * 0.35 + rnd(-0.13, 0.13)), L, layer ? rnd(0.75, 0.95) : rnd(0.45, 0.6), rnd() < 0.5); }
    sprig(2, 300, cy, rnd(-0.06, 0.06), 205, 0.95, false);
    const p = x.getImageData(0, 0, 512, 256), d = p.data, al = new Float32Array(512 * 256), bl = (r, s) => { const t = new Float32Array(512 * 256), o = new Float32Array(512 * 256), w = 2 * r + 1; for (let y = 0; y < 256; y++) for (let X = 0; X < 512; X++) { let v = 0; for (let k = -r; k <= r; k++) v += s[y * 512 + clamp(X + k, 0, 511)]; t[y * 512 + X] = v / w; } for (let y = 0; y < 256; y++) for (let X = 0; X < 512; X++) { let v = 0; for (let k = -r; k <= r; k++) v += t[clamp(y + k, 0, 255) * 512 + X]; o[y * 512 + X] = v / w; } return o; };
    for (let i = 0; i < al.length; i++) al[i] = d[i * 4 + 3] / 255;
    const thick = bl(7, al), lump = new Float32Array(al.length);
    for (let y = 0; y < 256; y++) for (let X = 0; X < 512; X++) { const i = y * 512 + X; lump[i] = fbm(X / 512, y / 512, 14, 4, y0 + 200) * 0.75 + fbm(X / 512, y / 512, 60, 2, 220) * 0.25; }
    for (let y = 0; y < 256; y++) for (let X = 0; X < 512; X++) {
      const i = y * 512 + X, k = sstep(0.50 - deep, 0.64 - deep, lump[i] * 0.62 + thick[i] * 0.42) * sstep(0.25, 0.5, thick[i]);
      const l = lump[clamp(y + 2, 0, 255) * 512 + clamp(X + 2, 0, 511)] - lump[clamp(y - 2, 0, 255) * 512 + clamp(X - 2, 0, 511)], s = clamp(0.93 + l * 0.8, 0.78, 1);
      d[i * 4] = mix(d[i * 4], 232 * s, k); d[i * 4 + 1] = mix(d[i * 4 + 1], 239 * s, k); d[i * 4 + 2] = mix(d[i * 4 + 2], 250 * Math.sqrt(s), k); d[i * 4 + 3] = Math.max(d[i * 4 + 3], k * 255);
    }
    x.putImageData(p, 0, 0); a.drawImage(c, 0, y0);
  };
  branch(0, 7, 0.02); branch(256, 6, 0.05);
  // a palm frond: narrow leaflets on both sides of a rib
  const frond = (y0, dry) => {
    a.save(); a.translate(512, y0); a.beginPath(); a.rect(0, 0, 512, 256); a.clip();
    const n = 46;
    for (const layer of [0, 1]) for (let i = 0; i < n; i++) {
      const t = (i + layer * 0.5) / n, x = 34 + t * 440, len = 150 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.80)), 0.65) * rnd(0.86, 1.05);
      for (const s of [-1, 1]) {
        if (dry && rnd() < 0.18) continue;
        const ang = 1.12 - t * 0.62 + rnd(-0.07, 0.07) * (dry ? 2.5 : 1), y = 128 + s * 2, ex = x + Math.cos(ang) * len, ey = y + s * Math.min(124, Math.sin(ang) * len), w = 4.6 * rnd(0.8, 1.15), v = (layer ? 1 : 0.66) * rnd(0.82, 1.12), nx = -(ey - y) / len * w, ny = (ex - x) / len * w;
        const C = dry ? [150, 122, 76] : [104 + rnd(22), 128 + rnd(14), 50], g = a.createLinearGradient(x, y, ex, ey); g.addColorStop(0, `rgb(${C.map(q => Math.round(q * v * 0.72))})`); g.addColorStop(0.6, `rgb(${C.map(q => Math.round(q * v))})`); g.addColorStop(1, `rgb(${[C[0] * v * 1.25, C[1] * v * 1.08, C[2] * v * 1.1].map(Math.round)})`);
        a.fillStyle = g; a.beginPath(); a.moveTo(x - nx * 0.5, y - ny * 0.5); a.quadraticCurveTo((x + ex) / 2 - nx * 1.6, (y + ey) / 2 - ny * 1.6, ex, ey); a.quadraticCurveTo((x + ex) / 2 + nx * 1.6, (y + ey) / 2 + ny * 1.6, x + nx * 0.5, y + ny * 0.5); a.fill();
      }
    }
    const g = a.createLinearGradient(0, 0, 480, 0); g.addColorStop(0, dry ? '#80643c' : '#8d8548'); g.addColorStop(1, dry ? '#8d7349' : '#8a9448'); a.fillStyle = g; a.beginPath(); a.moveTo(0, 120); a.lineTo(490, 127); a.lineTo(490, 129); a.lineTo(0, 136); a.fill(); a.restore();
  };
  frond(0, false); frond(256, true);
  // reeds: long bent leaves from the bottom middle, and brown heads on straight stems
  { a.save(); a.translate(0, 512); a.beginPath(); a.rect(0, 0, 512, 512); a.clip();
    const heads = [[-70, 60], [30, 22], [95, 96], [-20, 130]];
    const blade = (x0, dx, h, w, v) => { const C = [[134, 142, 70], [112, 130, 62], [158, 150, 88]][Math.floor(rnd(3))], x = 256 + x0, y = 512, ex = x + dx, ey = 512 - h, mx = x + dx * 0.2, my = 512 - h * 0.62, g = a.createLinearGradient(0, 512, 0, ey); g.addColorStop(0, `rgb(${C.map(q => Math.round(q * v * 0.42))})`); g.addColorStop(0.35, `rgb(${C.map(q => Math.round(q * v * 0.85))})`); g.addColorStop(1, `rgb(${[C[0] * 1.12, C[1] * 1.02, C[2]].map(q => Math.round(q * v))})`); a.fillStyle = g; a.beginPath(); a.moveTo(x - w, y); a.quadraticCurveTo(mx - w, my, ex, ey); a.quadraticCurveTo(mx + w, my, x + w, y); a.fill(); };
    for (let i = 0; i < 34; i++) blade(rnd(-95, 95), rnd(-150, 150), rnd(230, 440), rnd(4, 7), rnd(0.6, 0.85));
    for (const [hx, hy] of heads) { const x0 = hx * 0.5; a.strokeStyle = '#7f8046'; a.lineWidth = 6; a.beginPath(); a.moveTo(256 + x0, 512); a.lineTo(256 + hx, hy); a.stroke(); a.lineWidth = 3; a.beginPath(); a.moveTo(256 + hx, hy); a.lineTo(256 + hx * 1.06, hy - 20); a.stroke(); const g = a.createLinearGradient(256 + hx - 11, 0, 256 + hx + 11, 0); g.addColorStop(0, '#4a2f1b'); g.addColorStop(0.45, '#7d5230'); g.addColorStop(1, '#3f2716'); a.strokeStyle = g; a.lineCap = 'round'; a.lineWidth = 21; a.beginPath(); a.moveTo(256 + hx, hy + 12); a.lineTo(256 + hx * 0.93, hy + 88); a.stroke(); a.lineCap = 'butt'; }
    for (let i = 0; i < 26; i++) blade(rnd(-85, 85), rnd(-170, 170), rnd(180, 400), rnd(4, 8), rnd(0.85, 1.1));
    a.restore(); }
  if (im.far) a.drawImage(im.far, 512, 512, 256, 512);

  // colour and shape, as in textures.mjs: the nearest colours spread out under the outside
  const px = a.getImageData(0, 0, 1024, 1024), [F, f] = cv(1024, 2048), [Bc, B] = cv(1024, 1024); B.drawImage(A, 0, 0);
  for (const r of [2, 5, 12, 30, 80]) { const [c, x] = cv(1024, 1024); x.filter = `blur(${r}px)`; x.drawImage(A, 0, 0); x.filter = 'none'; for (let i = 0; i < 5; i++) x.drawImage(c, 0, 0); B.globalCompositeOperation = 'destination-over'; B.drawImage(c, 0, 0); }
  f.fillStyle = '#6d7358'; f.fillRect(0, 0, 1024, 1024); f.drawImage(Bc, 0, 0);
  const sh = f.createImageData(1024, 1024); for (let i = 0; i < px.data.length; i += 4) { sh.data[i] = sh.data[i + 1] = sh.data[i + 2] = px.data[i + 3]; sh.data[i + 3] = 255; } f.putImageData(sh, 0, 1024);
  out.foliage2 = F.toDataURL('image/webp', 0.84);

  /* ---------- the palm's trunk and the cactus's skin ---------- */
  { const [c, x] = cv(512, 512), d = x.createImageData(512, 512);
    for (let Y = 0; Y < 512; Y++) for (let X = 0; X < 512; X++) {
      const i = (Y * 512 + X) * 4, v = Y / 512; let r, g, b;
      if (X < 256) {   // rings where old fronds fell off, and fibres
        const u = X / 256, ring = (v + (fbm(u, v, 4, 3, 300) - 0.5) * 0.022) * 11, q = ring - Math.floor(ring), id = hash(md(Math.floor(ring), 11), 1, 310), edge = sstep(0, 0.10, q) * (1 - sstep(0.86, 1, q) * 0.5), fib = fbm(u, v, 40, 2, 320, 6), k = (0.42 + 0.62 * edge) * (0.82 + 0.25 * id) * (0.72 + 0.55 * fib);
        r = 168 * k; g = 146 * k; b = 118 * k;
      } else {          // three ribs: bright along the crest, with bunches of pale spines
        const u = (X - 256) / 256 * 3, q = Math.abs(u - Math.floor(u) - 0.5) * 2, k = (0.60 + 0.40 * (1 - q)) * (0.86 + 0.28 * fbm(X / 256, v, 8, 4, 330));
        r = 96 * k; g = 122 * k; b = 78 * k;
      }
      d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0); x.lineCap = 'round';
    for (let rib = 0; rib < 3; rib++) for (let k = 0; k < 16; k++) {
      const X = 256 + (rib + 0.5) * 85.33, Y = (k + (rib % 2) * 0.5) * 32 + 8; x.fillStyle = '#c9bd97'; x.beginPath(); x.ellipse(X, Y, 4, 5, 0, 0, 7); x.fill();
      for (let s = 0; s < 9; s++) { const g = s / 9 * 6.283 + rnd(-0.2, 0.2), l = rnd(11, 20); x.strokeStyle = s % 3 ? 'rgba(226,214,178,.9)' : 'rgba(150,112,70,.9)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(g) * l, Y + Math.sin(g) * l); x.stroke(); }
    }
    out.bark2 = c.toDataURL('image/webp', 0.84); }
  out.preview = (() => { const [c, x] = cv(1536, 1024); x.fillStyle = '#9db7cf'; x.fillRect(0, 0, 1536, 1024); x.drawImage(A, 0, 0); const g = (p, X, Y) => { const d = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = p[i] * 255; d.data[i * 4 + 3] = 255; } const [q, y] = cv(N, N); y.putImageData(d, 0, 0); x.drawImage(q, X, Y, 256, 256); }; g(sand, 1024, 0); g(snow, 1280, 0); g(rock, 1024, 256); g(ice, 1280, 256); return c.toDataURL('image/png'); })();
  return out;
}

const { browser, close } = await launch({ gpu: false });
try {
  const page = await browser.newPage(), r = await page.evaluate(paint, src);
  for (const k of ['foliage2', 'bark2', 'detail']) { const b = Buffer.from(r[k].split(',')[1], 'base64'); writeFileSync(join(OUT, k + '.webp'), b); console.log(`${k}.webp  ${(b.length / 1024).toFixed(0)} KB`); }
  writeFileSync(join(DL, 'far', 'foliage2-preview.png'), Buffer.from(r.preview.split(',')[1], 'base64'));
} finally { await close(); }
