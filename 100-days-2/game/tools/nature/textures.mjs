// The leaves and bark of the tropical trees. Everything is drawn by this script, always the same; nothing was downloaded.
//
//   node tools/nature/textures.mjs [--far]
//
// Writes assets/nature/game/leaves.webp and bark3.webp, which tools/nature/trees.py needs. trees.py makes a picture of
// each whole tree; run this again with --far to put those into far.webp. (build.sh does all of it.)
//
// leaves.webp and far.webp are two pictures in one: the colours on top and the cut-out shape below, in grey.
// leaves.webp, 1024 x 1024 (each picture stays clear of its edges):
//   0,0      512  gum leaves, narrow and hanging (also the paperbark's)      512,0    512  the casuarina's needles, hanging
//   0,512    512  broad, glossy rainforest leaves                             512,512  256  mangrove leaves, in rosettes
//   768,512  256  a fan palm's leaf         512,768  512 x 128  a tree fern's frond      512,896  512 x 128  a pandanus leaf
// bark3.webp, 1024 x 512, repeats from top to bottom, four columns: paperbark, smooth gum, the gum's cracked "stocking", furrowed
// far.webp, 1024 x 1024: eight whole trees, 256 x 512 each, in the order of FAR below
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, ROOT } from '../../tests/browser/browser.js';

const OUT = join(ROOT, 'assets', 'nature', 'game'), PICS = join(ROOT, 'tools', 'nature', 'pics'); mkdirSync(PICS, { recursive: true });
const FAR = ['ash', 'paperbark', 'casuarina', 'beautyleaf', 'mangrove', 'greymangrove', 'fig', 'strangler'];
const far = process.argv.includes('--far') ? FAR.map(n => join(PICS, n + '.png')).map(f => existsSync(f) ? 'data:image/png;base64,' + readFileSync(f).toString('base64') : null) : null;

async function paint(far) {
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  let seed = 17; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, md = (a, n) => ((a % n) + n) % n;
  const noise = (x, y, cx, cy, s) => { x *= cx; y *= cy; const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const h = (a, b) => hash(md(a, cx), md(b, cy), s); return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); };
  const fbm = (x, y, cx, cy, oct, s) => { let v = 0, a = 0.5, t = 0; for (let o = 0; o < oct; o++) { v += a * noise(x, y, cx << o, cy << o, s + o); t += a; a *= 0.5; } return v / t; };
  const rgb = (c, k = 1) => `rgb(${c.map(q => Math.round(clamp(q * k, 0, 255)))})`;
  const out = {};

  /* ---------- leaves ---------- */
  const [A, a] = cv(1024, 1024), at = (x, y, w, h, fn) => { a.save(); a.translate(x, y); a.beginPath(); a.rect(4, 4, w - 8, h - 8); a.clip(); fn(); a.restore(); };
  /** one leaf from x, y: ang its direction, l long, w wide, bend: how far its tip curves; two halves, one lighter, and a rib */
  const leaf = (x, y, ang, l, w, C, k, bend = 0, rib = 1, round = 0.5) => {
    a.save(); a.translate(x, y); a.rotate(ang);
    for (const s of [-1, 1]) {
      const g = a.createLinearGradient(0, 0, l, 0); g.addColorStop(0, rgb(C, k * (s < 0 ? 0.80 : 0.66))); g.addColorStop(0.55, rgb(C, k * (s < 0 ? 1.10 : 0.88))); g.addColorStop(1, rgb([C[0] * 1.14, C[1] * 1.04, C[2]], k * (s < 0 ? 1.12 : 0.95)));
      a.fillStyle = g; a.beginPath(); a.moveTo(0, 0); a.bezierCurveTo(l * 0.2, s * w * 1.1, l * (round + 0.25), s * w * 1.05 + bend, l, bend); a.quadraticCurveTo(l * 0.5, bend * 0.25, 0, 0); a.fill();
    }
    if (rib) { a.strokeStyle = rgb([C[0] * 1.35 + 20, C[1] * 1.2 + 16, C[2] * 1.2 + 6], k); a.lineWidth = rib; a.beginPath(); a.moveTo(0, 0); a.quadraticCurveTo(l * 0.5, bend * 0.25, l * 0.96, bend * 0.95); a.stroke(); }
    a.restore();
  };
  const twig = (pts, w, c) => { a.strokeStyle = c; a.lineWidth = w; a.lineCap = 'round'; a.beginPath(); a.moveTo(...pts[0]); a.quadraticCurveTo(...pts[1], ...pts[2]); a.stroke(); };
  const along = (P, t) => [0, 1].map(k => (1 - t) ** 2 * P[0][k] + 2 * t * (1 - t) * P[1][k] + t * t * P[2][k]);

  // gum: twigs arch out from the top middle, and the leaves hang from them like narrow sickles
  at(0, 0, 512, 512, () => {
    const G = [[112, 128, 74], [98, 118, 66], [128, 138, 80], [120, 124, 66]];
    for (const layer of [0, 1, 2]) for (let i = 0; i < 9; i++) {
      const s = (i / 8 * 2 - 1) * (0.9 + rnd(0.15)), P = [[256 + s * 70 + rnd(-40, 40), rnd(16, 120)], [256 + s * 160, rnd(8, 110)], [256 + s * rnd(150, 235), rnd(70, 320)]], k = [0.50, 0.78, 1.04][layer];
      twig(P, 4, rgb([110, 88, 62], k)); for (let j = 0; j < 13; j++) { const [x, y] = along(P, 0.12 + j / 13 * 0.9); leaf(x, y, Math.PI / 2 + rnd(-0.42, 0.42) + s * -0.10, rnd(88, 150), rnd(6.5, 10.5), G[Math.floor(rnd(4))], k * rnd(0.86, 1.14), rnd(-26, 26), 1.4, 0.4); }
    }
  });
  // casuarina: long, soft "needles" (really thin jointed twigs) that hang in bunches
  at(512, 0, 512, 512, () => {
    const G = [[104, 116, 76], [92, 106, 70], [118, 126, 84]];
    for (const layer of [0, 1, 2]) for (let i = 0; i < 9; i++) {
      const s = (i / 8 * 2 - 1) * (0.88 + rnd(0.15)), P = [[256 + s * 70 + rnd(-40, 40), rnd(14, 120)], [256 + s * 150, rnd(6, 110)], [256 + s * rnd(150, 232), rnd(40, 250)]], k = [0.50, 0.78, 1.05][layer];
      twig(P, 4.5, rgb([98, 80, 60], k));
      for (let j = 0; j < 27; j++) { const [x, y] = along(P, 0.06 + j / 27 * 0.96), l = rnd(130, 235), dx = rnd(-34, 34) + s * 16, C = G[Math.floor(rnd(3))]; a.strokeStyle = rgb(C, k * rnd(0.82, 1.16)); a.lineWidth = rnd(2.2, 3.4); a.beginPath(); a.moveTo(x, y); a.quadraticCurveTo(x + dx * 0.9, y + l * 0.35, x + dx, y + l); a.stroke(); }
    }
  });
  // broad leaves: several shoots, each with its big glossy leaves spread round it
  at(0, 512, 512, 512, () => {
    const G = [[74, 104, 46], [62, 94, 42], [88, 116, 50], [100, 124, 56]], spots = []; for (let i = 0; i < 30; i++) { const r = Math.sqrt((i + 0.5) / 30) * 178, t = i * 2.39996; spots.push([256 + Math.cos(t) * r, 256 + Math.sin(t) * r, i]); }
    for (const layer of [0, 1, 2]) for (const [x, y, i] of spots) { if (i % 3 !== layer) continue; const k = [0.46, 0.76, 1.06][layer], t0 = rnd(7), n = 7; for (let j = 0; j < n; j++) leaf(x, y, t0 + j / n * 6.283 + rnd(-0.25, 0.25), rnd(56, 86), rnd(13, 19), G[Math.floor(rnd(4))], k * rnd(0.84, 1.14), rnd(-8, 8), 2, 0.45); }
  });
  // mangrove: thick oval leaves, standing in rosettes at the ends of the twigs; a few old ones are yellow
  at(512, 512, 256, 256, () => {
    const G = [[104, 128, 52], [92, 118, 48], [122, 140, 60]], S = []; for (let i = 0; i < 17; i++) { const r = Math.sqrt((i + 0.5) / 17) * 92, t = i * 2.39996 + 1; S.push([128 + Math.cos(t) * r, 128 + Math.sin(t) * r, i]); }
    for (const layer of [0, 1, 2]) for (const [x, y, i] of S) { if (i % 3 !== layer) continue; const k = [0.50, 0.78, 1.05][layer], t0 = rnd(7); for (let j = 0; j < 7; j++) leaf(x, y, t0 + j / 7 * 6.283 + rnd(-0.2, 0.2), rnd(24, 35), rnd(8, 11), rnd() < 0.025 ? [160, 150, 60] : G[Math.floor(rnd(3))], k * rnd(0.86, 1.14), rnd(-3, 3), 1.4, 0.5); }
  });
  // a fan palm's leaf: a pleated wheel, split into wedges with square, toothed ends
  at(768, 512, 256, 256, () => {
    const n = 19; for (let i = 0; i < n; i++) { const t0 = -Math.PI / 2 + 0.16 + i / n * (6.283 - 0.32), dt = (6.283 - 0.32) / n, R = 118 * (0.93 + rnd(0.07)), v = rnd(0.9, 1.1);
      for (let j = 0; j < 4; j++) { const b = t0 + dt * (0.03 + j * 0.235), c = b + dt * 0.235, k = v * (j % 2 ? 1.08 : 0.80), g = a.createRadialGradient(128, 128, 0, 128, 128, R); g.addColorStop(0, rgb([150, 160, 78], k)); g.addColorStop(0.25, rgb([92, 132, 48], k)); g.addColorStop(1, rgb([84, 122, 42], k)); a.fillStyle = g; a.beginPath(); a.moveTo(128, 128); a.lineTo(128 + Math.cos(b) * R, 128 + Math.sin(b) * R); a.lineTo(128 + Math.cos((b + c) / 2) * R * 0.965, 128 + Math.sin((b + c) / 2) * R * 0.965); a.lineTo(128 + Math.cos(c) * R, 128 + Math.sin(c) * R); a.fill(); } }
  });
  // a tree fern's frond: a rib with feathers, and each feather has little feathers
  at(512, 768, 512, 128, () => {
    for (const layer of [0, 1]) for (let i = 0; i < 40; i++) { const t = (i + layer * 0.5) / 40, x = 16 + t * 478, L = 60 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.84)), 0.7), k = (layer ? 1.05 : 0.68) * rnd(0.88, 1.1), C = [92, 126, 46];
      for (const s of [-1, 1]) { const ex = x + L * 0.42, ey = 64 + s * L; for (let j = 0; j < 9; j++) { const q = (j + 0.6) / 9, px = mix(x, ex, q), py = mix(64, ey, q), l = 10.5 * (1.05 - q * 0.75); a.strokeStyle = rgb(C, k * rnd(0.9, 1.1)); a.lineWidth = 4.6 * (1.1 - q * 0.5); a.lineCap = 'round'; for (const u of [-1, 1]) { a.beginPath(); a.moveTo(px, py); a.lineTo(px + u * l * 0.85 + 2, py + s * l * 0.35); a.stroke(); } } a.strokeStyle = rgb([120, 130, 62], k); a.lineWidth = 2; a.beginPath(); a.moveTo(x, 64); a.lineTo(ex, ey); a.stroke(); } }
    a.strokeStyle = rgb([112, 96, 52]); a.lineWidth = 5; a.beginPath(); a.moveTo(4, 64); a.lineTo(500, 64); a.stroke();
  });
  // a pandanus leaf: a long strap with a groove down the middle
  at(512, 896, 512, 128, () => { for (const s of [-1, 1]) { const g = a.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, rgb([132, 140, 84], s < 0 ? 0.8 : 0.62)); g.addColorStop(0.3, rgb([98, 124, 60], s < 0 ? 1.1 : 0.82)); g.addColorStop(0.85, rgb([116, 134, 66], s < 0 ? 1.15 : 0.9)); g.addColorStop(1, rgb([164, 142, 88])); a.fillStyle = g; a.beginPath(); a.moveTo(4, 64); a.lineTo(4, 64 + s * 44); a.bezierCurveTo(200, 64 + s * 54, 340, 64 + s * 36, 506, 64); a.fill(); }
    for (let i = 0; i < 26; i++) { const y = 64 + rnd(-36, 36); a.strokeStyle = 'rgba(210,220,150,.16)'; a.lineWidth = 1.6; a.beginPath(); a.moveTo(6, y); a.lineTo(rnd(250, 380), 64 + (y - 64) * 0.7); a.stroke(); } });

  /** colour and shape: the nearest colours spread out under the outside, so the edges of leaves keep their green */
  const both = (A, w, h, q) => {
    const px = A.getContext('2d').getImageData(0, 0, w, h), [F, f] = cv(w, h * 2), [Bc, B] = cv(w, h); B.drawImage(A, 0, 0);
    for (const r of [2, 5, 12, 30]) { const [c, x] = cv(w, h); x.filter = `blur(${r}px)`; x.drawImage(A, 0, 0); x.filter = 'none'; for (let i = 0; i < 5; i++) x.drawImage(c, 0, 0); B.globalCompositeOperation = 'destination-over'; B.drawImage(c, 0, 0); }
    f.fillStyle = '#5f6b40'; f.fillRect(0, 0, w, h); f.drawImage(Bc, 0, 0);
    const sh = f.createImageData(w, h); for (let i = 0; i < px.data.length; i += 4) { sh.data[i] = sh.data[i + 1] = sh.data[i + 2] = px.data[i + 3]; sh.data[i + 3] = 255; } f.putImageData(sh, 0, h); return F.toDataURL('image/webp', q);
  };
  out.leaves = both(A, 1024, 1024, 0.84);

  /* ---------- bark ---------- */
  { const [c, x] = cv(1024, 512), d = x.createImageData(1024, 512), W = 256;
    const cells = (u, v, nx, ny, s) => { u *= nx; v *= ny; const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const g = md(i + q, nx), h = md(j + r, ny), e = Math.max(Math.abs(i + q + 0.5 + (hash(g, h, s) - 0.5) * 0.7 - u), Math.abs(j + r + 0.5 + (hash(g, h, s + 1) - 0.5) * 0.7 - v)); if (e < a) { b = a; a = e; id = hash(g, h, s + 2); } else if (e < b) b = e; } return [b - a, id]; };
    for (let Y = 0; Y < 512; Y++) for (let X = 0; X < 1024; X++) {
      const col = X >> 8, u = (X & 255) / W, v = Y / 512, i = (Y * 1024 + X) * 4; let r, g, b;
      if (col === 0) {   // paper: sheets peeling off sideways, cream and white, with dark, rusty edges
        const w = v + (fbm(u, v, 3, 6, 4, 10) - 0.5) * 0.10, q = w * 9, f = q - Math.floor(q), id = hash(md(Math.floor(q), 9), 3, 11), fine = fbm(u, v, 3, 60, 3, 12), tear = fbm(u, v, 8, 14, 3, 13), edge = sstep(0.12, 0, f) * sstep(0.35, 0.6, tear), k = 0.80 + 0.13 * id + 0.24 * (fine - 0.5) - 0.42 * edge, rust = sstep(0.58, 0.75, fbm(u, v, 4, 9, 4, 14)) * 0.55;
        r = mix(232, 190, rust) * k; g = mix(219, 158, rust) * k; b = mix(198, 126, rust) * k;
      } else if (col === 1) {   // smooth: pale, with soft grey and pinkish blotches
        const m = fbm(u, v, 3, 5, 4, 20), p = sstep(0.5, 0.62, fbm(u, v, 4, 7, 4, 21)), k = 0.84 + 0.22 * (m - 0.5) + 0.12 * (fbm(u, v, 20, 24, 3, 22) - 0.5) - sstep(0.72, 0.8, fbm(u, v, 12, 40, 2, 23)) * 0.22;
        r = mix(214, 176, p) * k; g = mix(207, 172, p) * k; b = mix(193, 164, p) * k;
      } else if (col === 2) {   // the stocking: dark grey bark cracked into little squares
        const [e, id] = cells(u, v, 14, 32, 30), k = (0.30 + 0.70 * sstep(0.02, 0.22, e)) * (0.74 + 0.38 * id) * (0.86 + 0.3 * fbm(u, v, 24, 40, 3, 33));
        r = 118 * k; g = 108 * k; b = 98 * k;
      } else {                  // furrowed: long ridges
        const w = u + (fbm(u, v, 3, 4, 3, 40) - 0.5) * 0.14, ridge = 1 - Math.abs(fbm(w, v, 18, 5, 3, 41) * 2 - 1), k = (0.60 + 0.48 * sstep(0.55, 0.98, ridge)) * (0.78 + 0.45 * fbm(u, v, 20, 30, 3, 42));
        r = 142 * k; g = 124 * k; b = 104 * k;
      }
      d.data[i] = clamp(r, 0, 255); d.data[i + 1] = clamp(g, 0, 255); d.data[i + 2] = clamp(b, 0, 255); d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0); out.bark3 = c.toDataURL('image/webp', 0.84);
    const [p, y] = cv(1024, 1536); y.fillStyle = '#9db7cf'; y.fillRect(0, 0, 1024, 1024); y.drawImage(A, 0, 0); y.drawImage(c, 0, 1024); out.preview = p.toDataURL('image/png'); }

  /* ---------- the whole trees, for far away ---------- */
  if (far) {
    const [T, t] = cv(1024, 1024); for (let i = 0; i < far.length; i++) if (far[i]) { const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = far[i]; }); t.drawImage(im, (i % 4) * 256, (i >> 2) * 512, 256, 512); }
    out.far = both(T, 1024, 1024, 0.84); const [p, y] = cv(1024, 1024); y.fillStyle = '#9db7cf'; y.fillRect(0, 0, 1024, 1024); y.drawImage(T, 0, 0); out.farPreview = p.toDataURL('image/png');
  }
  return out;
}

const { browser, close } = await launch();
try {
  const page = await browser.newPage(), r = await page.evaluate(paint, far);
  for (const k of ['leaves', 'bark3', 'far']) if (r[k]) { const b = Buffer.from(r[k].split(',')[1], 'base64'); writeFileSync(join(OUT, k + '.webp'), b); console.log(`${k}.webp  ${(b.length / 1024).toFixed(0)} KB`); }
  for (const k of ['preview', 'farPreview']) if (r[k]) writeFileSync(join(PICS, k + '.png'), Buffer.from(r[k].split(',')[1], 'base64'));
} finally { await close(); }
