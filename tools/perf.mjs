// How long a frame takes, and where the time goes (REALISM-PLAN.md, step 1).
//
//   node tools/perf.mjs [target] [--levels=2,3] [--views=1,3] [--parts] [--json=file]
//
// target    a build of the game (default: dist/index.html)
// --levels  graphics levels to measure: 1 Low, 2 Medium, 3 High, 4 Ultra (default 1,2,3)
// --views   which of the six screenshot views, in the order given (default: all). The first one
//           is timed while the game is still settling in, so repeat it at the end: --views=1,2,1
// --parts   also time the frame with one thing left out at a time (grass, trees, shadows, post)
//
// A frame is drawn many times in a row with the game paused, and one pixel is read back each time
// so the graphics card has really finished. The time is the median in milliseconds: 33 ms is 30
// frames a second. It covers drawing only; the game's own work (animals, rules) is extra, so the
// real frame rate is a little lower. Close other programs first: this PC's chip is shared.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, prepPage, ROOT, FIXTURE, SAVE_KEY, HIGH_SETTINGS } from '../tests/golden/browser.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const a = argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const target = argv.find(a => !a.startsWith('--')) || join(ROOT, 'dist', 'index.html');
const levels = opt('levels', '1,2,3').split(',').map(Number);
const parts = argv.includes('--parts');

// the same places as tests/golden/screenshots.mjs
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
const ALL = [
  { name: '1-meadow-noon', x: 20, z: 70, yaw: 0, pitch: -0.02, hour: 12, weather: 'clear' },
  { name: '2-dusk', x: 20, z: 70, yaw: Math.PI / 2, pitch: 0.02, hour: 18.9, weather: 'clear' },
  { name: '3-campfire-night', x: -57.5, z: 155, yaw: yawTo(-62.43 + 57.5, 151.04 - 155), pitch: -0.28, hour: 23, weather: 'clear', fire: 2 },
  { name: '4-frostpeak', x: -80, z: -105, yaw: yawTo(-20 + 80, -190 + 105), pitch: 0.08, hour: 11, weather: 'clear' },
  { name: '5-dust-flats', x: 160, z: 20, yaw: yawTo(222 - 160, -72 - 20), pitch: -0.03, hour: 13, weather: 'clear' },
  { name: '6-storm', x: 20, z: 70, yaw: 0, pitch: -0.02, hour: 14, weather: 'storm' }
];
const VIEWS = opt('views', '1,2,3,4,5,6').split(',').map(i => ALL[i - 1]).filter(Boolean);   // in the order given; a view can be repeated

/** Runs in the page: the median time of a frame, and what was drawn. */
function measure({ frames, off }) {
  const S = window.__stranded, { R, PP, NODE_MESH } = S, r = R.renderer, gl = r.getContext(), px = new Uint8Array(4);
  const undo = [], hide = o => { if (o && o.visible) { o.visible = false; undo.push(() => { o.visible = true; }); } };
  if (off === 'grass') hide(R.grassField);
  // (the draw copies of src/gfx/cull.js are refilled by updateCull, which this doesn't call again)
  if (off === 'trees') R.scene.traverse(o => { if (o.isInstancedMesh && o !== R.grass && o !== R.leaves && o !== R.birds) hide(o); });
  if (off === 'terrain') hide(R.terrain);
  if (off === 'water') hide(R.water);
  if (off === 'shadows') { r.shadowMap.autoUpdate = false; undo.push(() => { r.shadowMap.autoUpdate = true; }); }
  if (off === 'post' && PP.on) { PP.on = false; undo.push(() => { PP.on = true; }); }
  const t = [];
  const draw = () => { S.gfxUpdate(0.001); if (S.updateCull && !off) S.updateCull(); S.gfxRender(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  for (let i = 0; i < 4; i++) draw();
  for (let i = 0; i < frames; i++) { const a = performance.now(); draw(); t.push(performance.now() - a); }
  r.info.autoReset = false; r.info.reset(); draw();
  const info = { calls: r.info.render.calls, tris: r.info.render.triangles };
  r.info.autoReset = true;
  undo.forEach(f => f());
  t.sort((a, b) => a - b);
  return { ms: +t[t.length >> 1].toFixed(1), low: +t[Math.floor(t.length * 0.1)].toFixed(1), ...info };
}

const raw = readFileSync(FIXTURE, 'utf8');
const { browser, close } = await launch({ gpu: true });
const out = { target, date: new Date().toISOString(), rows: [] };
try {
  const { page, errors } = await openGame(browser, target, { beforeLoad: { fn: prepPage, args: [SAVE_KEY, raw, HIGH_SETTINGS, 12345] } });
  page.setDefaultTimeout(180000);
  out.gpu = await page.evaluate(() => { const gl = window.__stranded.R.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; });
  console.log(out.gpu + '\n');
  await page.click('#tContinue');
  await page.waitForFunction(() => window.__stranded.R.started === true, { timeout: 60000 });
  for (const q of levels) {
    await page.evaluate(q => { window.__stranded.setQuality(q); }, q);
    for (const v of VIEWS) {
      await page.evaluate(v => {
        const { G, R, groundAt, lightFire } = window.__stranded;
        R.cinematic = true; R.invuln = 1e9;
        G.hour = v.hour; G.weather = v.weather; G.weatherHrs = 99;
        G.p.x = v.x; G.p.z = v.z; G.p.y = groundAt(v.x, v.z); G.p.vy = 0; G.p.yaw = v.yaw; G.p.pitch = v.pitch; R.ground = G.p.y;
        if (v.fire !== undefined) { const s = G.structures.find(k => k.id === v.fire); if (s && !s.d.lit) { s.d.fuel = Math.max(s.d.fuel, 8); lightFire(s); } }
      }, v);
      await new Promise(r => setTimeout(r, 5000));
      const name = await page.evaluate(() => window.__stranded.R.Q.n);
      const row = { level: name, view: v.name, fps: await page.evaluate(() => Math.round(window.__stranded.R.fps)), all: await page.evaluate(measure, { frames: 40 }) };
      let line = `${name.padEnd(7)} ${v.name.padEnd(17)} ${String(row.all.ms).padStart(6)} ms  (${String(Math.round(1000 / row.all.ms)).padStart(3)}/s; in play ${row.fps} fps)  ${String(Math.round(row.all.tris / 1000)).padStart(5)}k triangles, ${row.all.calls} draws`;
      if (parts) for (const off of ['grass', 'trees', 'shadows', 'post', 'terrain', 'water']) {
        row[off] = await page.evaluate(measure, { frames: 24, off });
        line += `\n          without ${off.padEnd(8)} ${String(row[off].ms).padStart(6)} ms  (saves ${(row.all.ms - row[off].ms).toFixed(1)} ms, ${Math.round((row.all.tris - row[off].tris) / 1000)}k triangles)`;
      }
      out.rows.push(row); console.log(line);
    }
  }
  if (errors.length) console.warn('Page errors:\n  ' + errors.join('\n  '));
} finally { await close(); }
const file = opt('json'); if (file) writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
