// The nature textures the game embeds, made from the ambientCG originals (REALISM-PLAN.md, step 2).
//
//   node tools/nature/textures.mjs [--far]
//
// Reads downloads/<name>/ (not in Git; all CC0, from https://ambientcg.com) and writes
// assets/nature/game/*.webp. Run tools/nature/models.py in Blender next, then this again with
// --far, which adds its pictures of whole trees for the distance.
//
// foliage.webp is two pictures in one: the colours on top and the cut-out shape below in grey, so
// the edges of leaves keep their green (a see-through picture would lose the colour there).
//   top left      two pine branches, one above the other, stem at the left
//   top right     a clump of oak leaves
//   bottom left   a clump of berry bush leaves
//   bottom right  the far trees: pine, then oak
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, ROOT } from '../../tests/golden/browser.mjs';

const far = process.argv.includes('--far'), DL = join(ROOT, 'downloads'), OUT = join(ROOT, 'assets', 'nature', 'game');
mkdirSync(OUT, { recursive: true });
const jpg = (a, map) => 'data:image/jpeg;base64,' + readFileSync(join(DL, a, `${a}_1K-JPG_${map}.jpg`)).toString('base64');
const png = f => existsSync(f) ? 'data:image/png;base64,' + readFileSync(f).toString('base64') : null;
const src = {
  sprigC: jpg('LeafSet019', 'Color'), sprigA: jpg('LeafSet019', 'Opacity'), leafC: jpg('LeafSet024', 'Color'), leafA: jpg('LeafSet024', 'Opacity'),
  barkP: jpg('Bark014', 'Color'), barkPao: jpg('Bark014', 'AmbientOcclusion'), barkO: jpg('Bark012', 'Color'), barkOao: jpg('Bark012', 'AmbientOcclusion'),
  grass: jpg('Ground037', 'Color'), grassAo: jpg('Ground037', 'AmbientOcclusion'), floor: jpg('Ground077', 'Color'), floorAo: jpg('Ground077', 'AmbientOcclusion'), wood: jpg('Wood049', 'Color'),
  farPine: far ? png(join(DL, 'far', 'pine.png')) : null, farOak: far ? png(join(DL, 'far', 'oak.png')) : null
};

async function paint(src) {
  const load = s => new Promise((res, rej) => { if (!s) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
  const im = {}; for (const k in src) im[k] = await load(src[k]);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  let seed = 7; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
  /** a colour picture with its shape picture as its transparency */
  const cut = (col, op) => {
    const [c, x] = cv(1024, 1024), [, y] = cv(1024, 1024); x.drawImage(col, 0, 0); y.drawImage(op, 0, 0);
    const a = x.getImageData(0, 0, 1024, 1024), b = y.getImageData(0, 0, 1024, 1024); for (let i = 0; i < a.data.length; i += 4) a.data[i + 3] = b.data[i]; x.putImageData(a, 0, 0); return c;
  };
  const sprigs = cut(im.sprigC, im.sprigA), leaves = cut(im.leafC, im.leafA);
  // where each one is in the original: x, y, w, h and its stem
  const SP = [[285, 58, 450, 222, 728, 140], [72, 312, 856, 318, 915, 362], [36, 650, 922, 352, 950, 815]];
  const LF = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) LF.push([[40, 390, 728][i], [2, 346, 686][j], 262, 334, [181, 510, 848][i], [334, 676, 1010][j]]);
  const [A, a] = cv(1024, 1024);
  /** one sprig with its stem at x, y, pointing along ang, len long */
  const sprig = (k, x, y, ang, len, dark, flip) => {
    const s = SP[k], q = len / (s[4] - s[0]); a.save(); a.translate(x, y); a.rotate(ang); a.scale(-q, flip ? -q : q); a.filter = `brightness(${dark}) saturate(0.82)`;
    a.drawImage(sprigs, s[0], s[1], s[2], s[3], s[0] - s[4], s[1] - s[5], s[2], s[3]); a.restore();
  };
  const branch = (y0, n) => {
    a.save(); a.beginPath(); a.rect(0, y0, 512, 256); a.clip();
    const cy = y0 + 128; a.strokeStyle = '#4a3a2a'; a.lineCap = 'round'; a.lineWidth = 9; a.beginPath(); a.moveTo(0, cy); a.lineTo(260, cy); a.stroke(); a.lineWidth = 4; a.beginPath(); a.moveTo(200, cy); a.lineTo(430, cy); a.stroke();
    // from the trunk out: side sprigs in pairs, shorter toward the tip, the lower layer darker
    for (const layer of [0, 1]) for (let i = 0; i < n; i++) {
      const t = (i + layer * 0.5) / n, x = 14 + t * 395, L = (1 - t * 0.5) * 138 * rnd(0.85, 1.12);
      for (const s of [-1, 1]) sprig(1 + Math.floor(rnd(2)), x + rnd(-8, 8), cy, s * (0.95 - t * 0.35 + rnd(-0.13, 0.13)), L, layer ? rnd(0.86, 1.05) : rnd(0.5, 0.66), rnd() < 0.5);
    }
    sprig(2, 300, cy, rnd(-0.06, 0.06), 205, 1.05, false); a.restore();
  };
  branch(0, 7); branch(256, 6);
  /** a round clump of leaves in a 512 box: twigs from the middle, leaves from back (dark) to front */
  const clump = (x0, y0, n, size, tint) => {
    a.save(); a.beginPath(); a.rect(x0, y0, 512, 512); a.clip(); a.translate(x0 + 256, y0 + 256);
    const tw = []; for (let i = 0; i < 15; i++) { const g = i / 15 * 6.283 + rnd(-0.25, 0.25), L = rnd(165, 225), o = [rnd(-60, 60), rnd(-60, 60)]; tw.push([g, L, o]); a.strokeStyle = '#4b3b28'; a.lineWidth = 3; a.beginPath(); a.moveTo(...o); a.lineTo(Math.cos(g) * L, Math.sin(g) * L); a.stroke(); }
    for (let i = 0; i < n; i++) {
      const f = i / n, [g, L, o] = tw[Math.floor(rnd(15))], r = Math.pow(rnd(), 0.6), px = o[0] + (Math.cos(g) * L - o[0]) * r + rnd(-14, 14), py = o[1] + (Math.sin(g) * L - o[1]) * r + rnd(-14, 14);
      const l = LF[Math.floor(rnd(f > 0.5 ? 6 : 9))], q = size * rnd(0.75, 1.15) / l[3], ang = Math.atan2(py, px) + Math.PI / 2 + rnd(-0.9, 0.9);
      a.save(); a.translate(px, py); a.rotate(ang); a.scale(q * rnd(0.6, 1), q); a.filter = `brightness(${((0.48 + f * 0.5) * rnd(0.9, 1.1)).toFixed(2)}) ${tint}`;
      a.drawImage(leaves, l[0], l[1], l[2], l[3], l[0] - l[4], l[1] - l[5], l[2], l[3]); a.restore();
    }
    a.restore();
  };
  clump(512, 0, 430, 50, 'saturate(0.8) hue-rotate(-6deg)'); clump(0, 512, 430, 46, 'saturate(0.75) hue-rotate(8deg) contrast(1.05)');
  if (im.farPine) a.drawImage(im.farPine, 512, 512, 256, 512); if (im.farOak) a.drawImage(im.farOak, 768, 512, 256, 512);

  // split into colour and shape; under the shape's outside, spread the nearest colours outward
  const px = a.getImageData(0, 0, 1024, 1024), [F, f] = cv(1024, 2048), B = (q => { const [c, x] = cv(1024, 1024); x.drawImage(A, 0, 0); return [c, x]; })();
  for (const r of [2, 5, 12, 30, 80]) { const [c, x] = cv(1024, 1024); x.filter = `blur(${r}px)`; x.drawImage(A, 0, 0); x.filter = 'none'; for (let i = 0; i < 5; i++) x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-over'; B[1].globalCompositeOperation = 'destination-over'; B[1].drawImage(c, 0, 0); }
  f.fillStyle = '#3c4f26'; f.fillRect(0, 0, 1024, 1024); f.drawImage(B[0], 0, 0);
  const sh = f.createImageData(1024, 1024); for (let i = 0; i < px.data.length; i += 4) { sh.data[i] = sh.data[i + 1] = sh.data[i + 2] = px.data[i + 3]; sh.data[i + 3] = 255; } f.putImageData(sh, 0, 1024);
  const out = { foliage: F.toDataURL('image/webp', 0.82) };

  // bark: the pine's in the left half, the oak's in the right; both repeat up the trunk
  const tile = (c, ao, w, h, filter) => { const [k, x] = cv(w, h); x.filter = filter || 'none'; x.drawImage(c, 0, 0, w, h); x.filter = 'none'; if (ao) { x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.7; x.drawImage(ao, 0, 0, w, h); } return k; };
  { const [c, x] = cv(512, 512); x.drawImage(tile(im.barkP, im.barkPao, 256, 512, 'brightness(1.25) saturate(0.85)'), 0, 0); x.drawImage(tile(im.barkO, im.barkOao, 256, 512, 'brightness(1.25) saturate(0.6)'), 256, 0); out.bark = c.toDataURL('image/webp', 0.8); }
  out.grass = tile(im.grass, im.grassAo, 512, 512).toDataURL('image/webp', 0.8);
  out.floor = tile(im.floor, im.floorAo, 512, 512).toDataURL('image/webp', 0.8);
  out.wood = tile(im.wood, null, 256, 256, 'saturate(0.85)').toDataURL('image/webp', 0.85);
  out.preview = (() => { const [c, x] = cv(1024, 1024); x.fillStyle = '#9db7cf'; x.fillRect(0, 0, 1024, 1024); x.drawImage(A, 0, 0); return c.toDataURL('image/png'); })();
  const mean = k => { const [, x] = cv(1, 1); x.drawImage(tile(im[k], im[k + 'Ao'], 64, 64), 0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => +(v / 255).toFixed(3)); };
  out.means = { grass: mean('grass'), floor: mean('floor') };
  return out;
}

const { browser, close } = await launch({ gpu: false });
try {
  const page = await browser.newPage(), r = await page.evaluate(paint, src);
  for (const k of ['foliage', 'bark', 'grass', 'floor', 'wood']) { const b = Buffer.from(r[k].split(',')[1], 'base64'); writeFileSync(join(OUT, k + '.webp'), b); console.log(`${k}.webp  ${(b.length / 1024).toFixed(0)} KB`); }
  mkdirSync(join(DL, 'far'), { recursive: true });
  writeFileSync(join(DL, 'far', 'foliage-preview.png'), Buffer.from(r.preview.split(',')[1], 'base64'));
  // the same sheet for Blender, which needs the shape as transparency
  console.log('average colours', JSON.stringify(r.means));
} finally { await close(); }
