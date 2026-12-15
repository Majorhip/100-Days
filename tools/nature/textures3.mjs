// The picture for the buildings (REALISM-PLAN.md, step 5). Run by build.sh.
//
//   node tools/nature/textures3.mjs
//
// build.webp, 1024 x 512. It repeats from top to bottom, not from side to side, and has four columns:
//   0-383    boards: the wood of step 2 (downloads/Wood049, ambientCG, CC0), turned so its grain runs down
//   384-767  thatch: straw, drawn here
//   768-927  woven cloth, drawn here
//   928-1023 plain, for leather, iron and paint: the models' own colours do the rest
// All four are pale and nearly grey-free on purpose: models4.py gives every board its own colour.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, ROOT } from '../../tests/golden/browser.mjs';

const wood = 'data:image/jpeg;base64,' + readFileSync(join(ROOT, 'downloads', 'Wood049', 'Wood049_1K-JPG_Color.jpg')).toString('base64');

async function paint(src) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  let seed = 23; const rnd = (a, b) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); };
  const [c, x] = cv(1024, 512);
  // boards: more contrast, and brighter, so the colours in the models can only darken it
  const [w, wx] = cv(512, 512); wx.translate(512, 0); wx.rotate(Math.PI / 2); wx.drawImage(img, 0, 0, 512, 512); const d = wx.getImageData(0, 0, 384, 512);
  for (let i = 0; i < d.data.length; i += 4) { const l = (d.data[i] * 0.35 + d.data[i + 1] * 0.45 + d.data[i + 2] * 0.2) / 95, k = Math.max(0.25, 1 + (l - 1) * 1.15) * 0.74; for (let q = 0; q < 3; q++) d.data[i + q] = Math.min(255, (d.data[i + q] / [124, 98, 75][q] * 0.35 + 0.65) * k * [255, 244, 226][q]); }
  x.putImageData(d, 0, 0);
  // thatch: thousands of straws, dark ones first
  x.save(); x.beginPath(); x.rect(384, 0, 384, 512); x.clip(); x.fillStyle = '#4a3a1e'; x.fillRect(384, 0, 384, 512);
  for (let i = 0; i < 5200; i++) {
    const t = i / 5200, X = rnd(380, 772), Y = rnd(0, 512), l = rnd(60, 190), lean = rnd(-0.09, 0.09) * l, k = 0.36 + 0.64 * Math.pow(t, 0.7) * rnd(0.72, 1), warm = rnd(0, 1);
    const r = 246 * k, g = (218 - warm * 16) * k, b = (150 - warm * 34) * k;
    for (const o of [-512, 0, 512]) {
      x.lineWidth = rnd(1.5, 3.4); x.strokeStyle = 'rgba(30,20,8,.5)'; x.beginPath(); x.moveTo(X + 1.3, Y + o); x.quadraticCurveTo(X + 1.3 + lean * 0.3, Y + o + l / 2, X + 1.3 + lean, Y + o + l); x.stroke();
      x.strokeStyle = `rgb(${r | 0},${g | 0},${b | 0})`; x.beginPath(); x.moveTo(X, Y + o); x.quadraticCurveTo(X + lean * 0.3, Y + o + l / 2, X + lean, Y + o + l); x.stroke();
    }
  }
  x.restore();
  // cloth: over and under, 5.33 pixels a thread across, 8 pixels down
  const e = x.createImageData(160, 512), h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let Y = 0; Y < 512; Y++) for (let X = 0; X < 160; X++) {
    const u = X / 8, v = Y / 8, i = Math.floor(u), j = Math.floor(v), fu = u - i - 0.5, fv = v - j - 0.5, over = (i + j) & 1, q = over ? 1 - fu * fu * 2.6 - fv * fv * 0.5 : 1 - fv * fv * 2.6 - fu * fu * 0.5;
    const k = (0.55 + 0.42 * q) * (0.9 + 0.1 * h(over ? i : 0, over ? 0 : j)) * (0.96 + 0.04 * h(X, Y)), o = (Y * 160 + X) * 4; e.data[o] = 252 * k; e.data[o + 1] = 248 * k; e.data[o + 2] = 240 * k; e.data[o + 3] = 255;
  }
  x.putImageData(e, 768, 0);
  const p = x.createImageData(96, 512); for (let Y = 0; Y < 512; Y++) for (let X = 0; X < 96; X++) { const k = 236 * (0.93 + 0.07 * h(X >> 1, Y >> 1)), o = (Y * 96 + X) * 4; p.data[o] = p.data[o + 1] = p.data[o + 2] = k; p.data[o + 3] = 255; } x.putImageData(p, 928, 0);
  return c.toDataURL('image/webp', 0.82);
}

const { browser, close } = await launch({ gpu: false });
try {
  const page = await browser.newPage(), b = Buffer.from((await page.evaluate(paint, wood)).split(',')[1], 'base64');
  writeFileSync(join(ROOT, 'assets', 'nature', 'game', 'build.webp'), b); console.log(`build.webp  ${(b.length / 1024).toFixed(0)} KB`);
} finally { await close(); }
