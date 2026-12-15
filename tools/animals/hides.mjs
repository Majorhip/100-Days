// Draws the four pictures the animals' coats are made of (REALISM-PLAN.md, step 7), all of them repeating:
//   assets/animals/hides/fur.webp     hairs lying along the picture's height; see-through = how tall the hair stands
//                                     there (the game keeps fewer and fewer of them, layer by layer)
//   assets/animals/hides/skin.webp    fine pebbly skin (frogs, crabs, the shark)
//   assets/animals/hides/cloth.webp   a coarse weave (Uncle Ray's clothes)
//   assets/animals/hides/scales.webp  rows of scales (the snake and the fish)
//
//   node tools/animals/hides.mjs
// They are shades of grey: the colours are painted on the models (tools/animals/coat.mjs).
import sharp from 'sharp';
import { mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
const OUT = join(resolve(import.meta.dirname, '..', '..'), 'assets', 'animals', 'hides'); mkdirSync(OUT, { recursive: true });
let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), N = 512;
async function save(name, rgba) { const f = join(OUT, name); await sharp(Buffer.from(rgba), { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 88, alphaQuality: 90, exact: true, effort: 6 }).toFile(f); console.log(name, (statSync(f).size / 1024).toFixed(0) + ' KB'); }
{
  // hairs, drawn one over the other: dark at the root, light along the back, in little locks that lean together
  const L = new Float32Array(N * N).fill(0.50), H = new Float32Array(N * N).fill(0.04), at = (x, y) => ((y % N + N) % N) * N + (x % N + N) % N;
  const locks = Array.from({ length: 900 }, () => ({ x: rnd() * N, y: rnd() * N, lean: (rnd() - 0.5) * 0.5, tone: 0.80 + rnd() * 0.34, tall: 0.45 + rnd() * 0.55 }));
  for (let i = 0; i < 15000; i++) {
    const k = locks[i % locks.length], x0 = k.x + (rnd() + rnd() - 1) * 15, y0 = k.y + (rnd() + rnd() - 1) * 22, len = 26 + rnd() * 34, lean = k.lean + (rnd() - 0.5) * 0.35, bend = (rnd() - 0.5) * 0.012, w = 1.0 + rnd() * 1.0, tone = k.tone * (0.84 + rnd() * 0.32), tall = clamp(k.tall * (0.6 + rnd() * 0.6));
    for (let s = 0; s < len; s += 0.6) {
      const t = s / len, cx = x0 + lean * s + bend * s * s, cy = y0 + s, r = w * (1 - t * t * 0.75);
      for (let dx = -2; dx <= 2; dx++) { const X = Math.round(cx) + dx, d = Math.abs(X - cx) / r; if (d > 1) continue; const j = at(X, Math.round(cy)), a = clamp((1 - d) * 1.8) * 0.9, shade = tone * (0.66 + 0.42 * t) * (1 - 0.22 * d * d); L[j] += (shade - L[j]) * a; const h = tall * (1 - 0.35 * d) * (0.45 + 0.55 * Math.sin(Math.min(1, t * 1.15) * Math.PI)); if (h > H[j]) H[j] = h; else H[j] += (h - H[j]) * 0.25 * a; }
    }
  }
  const px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const v = clamp(L[i] * 0.86) * 255; px[i * 4] = v; px[i * 4 + 1] = v; px[i * 4 + 2] = v * 0.985; px[i * 4 + 3] = clamp(H[i]) * 255; } await save('fur.webp', px);
}
{
  // cells: each point is lit by how far it is from the two nearest of a scatter of points
  const cells = (n, fn) => { const P = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) P.push([(i + 0.15 + rnd() * 0.7) * N / n, (j + 0.15 + rnd() * 0.7) * N / n, rnd()]); const g = N / n, out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 1e9, b = 1e9, q = 0; const ci = Math.floor(x / g), cj = Math.floor(y / g); for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) { const p = P[((ci + di + n) % n) * n + (cj + dj + n) % n]; let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; q = p[2]; } else if (d < b) b = d; } out[y * N + x] = fn(a / g, b / g, q); } return out; };
  const big = cells(26, (a, b, q) => clamp((b - a) * 2.2) * (0.9 + q * 0.14)), small = cells(64, (a, b, q) => clamp((b - a) * 2.6) * (0.88 + q * 0.18)), px = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const v = clamp(0.74 + 0.12 * big[i] + 0.14 * small[i]) * 255; px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255; } await save('skin.webp', px);
}
{
  // a weave: threads going over and under each other
  const px = new Uint8Array(N * N * 4), n = 128, th = Array.from({ length: n * 2 }, rnd);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), fu = u - i - 0.5, fv = v - j - 0.5, over = ((i + j) & 3) < 2, q = clamp((over ? (1 - fu * fu * 2.4) * (0.90 + 0.12 * th[i]) : (1 - fv * fv * 2.4) * (0.82 + 0.12 * th[n + j])) * 0.92 + rnd() * 0.04) * 255, k = (y * N + x) * 4; px[k] = px[k + 1] = px[k + 2] = q; px[k + 3] = 255; } await save('cloth.webp', px);
}
{
  // scales: rows of rounded ones, each row half over the next, light at the free edge and dark under it
  const px = new Uint8Array(N * N * 4), n = 22, g = N / n, tone = Array.from({ length: n * n * 2 }, rnd);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0.5;
    for (let r = 2; r >= -1; r--) { const row = Math.floor(y / (g / 2)) - r, off = (row & 1) * g / 2, col = Math.floor((x - off) / g), cx = (col + 0.5) * g + off, cy = row * g / 2 + g * 0.1, dx = (x - cx) / (g * 0.52), dy = (y - cy) / (g * 0.95), d = Math.pow(Math.abs(dx), 2.2) + Math.pow(Math.abs(dy), 2.2); if (dy < 0 || d > 1) continue; const id = ((row % (2 * n) + 2 * n) % (2 * n)) * n + (col % n + n) % n; v = (0.72 + tone[id % tone.length] * 0.16) * (0.80 + 0.26 * dy) * (1 - 0.45 * Math.pow(d, 8)) + 0.10 * Math.exp(-dx * dx * 30) * (1 - dy); break; }
    const j = (y * N + x) * 4, q = clamp(v) * 255; px[j] = px[j + 1] = px[j + 2] = q; px[j + 3] = 255;
  } await save('scales.webp', px);
}
