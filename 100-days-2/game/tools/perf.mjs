// How long a frame takes at each graphics level, in the places that are hardest to draw.
//
//   node tools/perf.mjs [page] [--levels=1,2,3] [--views=start,forest] [--parts]
//
// page: a built game (default: dist/index.html). --parts also leaves out one thing at a time.
// Close other programs first: this PC's graphics chip is shared. Pass marks: ../BUILD-NOTES.md.
// "draw" is the picture alone, with the graphics card made to finish; "work" is everything the page does for a
// frame while the camera turns and moves (looking for trees in view, choosing the ground's detail).
import { launch, openPage, BUILT, SETTINGS } from '../tests/browser/browser.js';

const argv = process.argv.slice(2), opt = (k, d) => { const a = argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const target = argv.find(a => !a.startsWith('--')) || BUILT, parts = argv.includes('--parts');
const VIEWS = { warmup: [-222, 240, 0, -0.05, 0], start: [-222, 240, 0, -0.05, 0], town: [-222, 264, 0.1, -0.02, 0], forest: [-560, -330, 0.8, 0.02, 0], creek: [-758, -228, -0.5, -0.12, 0], mangroves: [-300, -60, 0.4, -0.05, 0], boat: [-60, 60, 1.2, -0.03, 1.2], reef: [171, -178, 0.4, -0.15, 0.6], under: [171, -178, 0.4, -0.05, -0.9], sea: [560, 0, 1.4, -0.03, 1.2], outer: [870, 0, -1.2, -0.15, 1.2], hill: [-520, -420, -1.2, -0.15, 14] };
const OLD = { warmup: [30, 0, -0.3, -0.05, 0], start: [30, 0, -0.3, -0.05, 0], forest: [-120, 0, 0.8, 0.02, 0], sea: [60, 0, 1.4, -0.03, 1.2] };   // step 1's empty beach
const levels = opt('levels', '1,2,3').split(',').map(Number);

function measure({ frames, off }) {
  const S = window.__days2, { R, PP } = S, r = R.renderer, gl = r.getContext(), px = new Uint8Array(4), undo = [], hide = o => { if (o && o.visible) { o.visible = false; undo.push(() => { o.visible = true; }); } };
  if (off === 'grass') hide(R.grassField); if (off === 'trees') R.scene.traverse(o => { if (o.isInstancedMesh) hide(o); }); if (off === 'ground') hide(R.terrain); if (off === 'water') hide(R.water);
  if (off === 'shadows') { r.shadowMap.autoUpdate = false; undo.push(() => { r.shadowMap.autoUpdate = true; }); } if (off === 'post' && PP.on) { PP.on = false; undo.push(() => { PP.on = true; }); }
  const draw = []; for (let i = 0; i < frames + 3; i++) { const a = performance.now(); if (!off) { if (S.updateGround) S.updateGround(); S.updateCull(); } S.gfxRender(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 2) draw.push(performance.now() - a); }
  for (let i = 0; i + 1 < draw.length; i += 2) draw[i] = draw[i + 1] = (draw[i] + draw[i + 1]) / 2;   // shadows are drawn every second frame
  const work = []; if (!off) for (let i = 0; i < 12; i++) { R.camera.rotation.y += 0.02; const a = performance.now(); if (S.updateGround) S.updateGround(); S.updateCull(); work.push(performance.now() - a); }
  r.info.autoReset = false; r.info.reset(); S.gfxRender(); const info = { calls: r.info.render.calls, tris: Math.round(r.info.render.triangles / 1000) }; r.info.autoReset = true; undo.forEach(f => f());
  const mid = a => a.length ? +a.sort((x, y) => x - y)[a.length >> 1].toFixed(1) : 0; return { ms: mid(draw), work: mid(work), ...info };
}
const { browser, close } = await launch({ width: 1600, height: 900 }), t0 = Date.now();
try {
  const { page, errors } = await openPage(browser, target, s => localStorage.setItem('days100two_v1_set', s), SETTINGS); console.log('start-up ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  await page.click('#tNew'); await page.click('#iSkip'); await page.waitForFunction(() => window.__days2.R.started);
  const big = await page.evaluate(() => !!window.__days2.updateGround), all = big ? VIEWS : OLD, names = opt('views', '') ? ['warmup', ...opt('views').split(',')] : Object.keys(all);
  for (const q of levels) {
    await page.evaluate(q => window.__days2.setQuality(q), q);
    for (const n of names.filter(n => all[n])) {
      await page.evaluate(([x, z, yaw, pitch, up]) => { const { G, R, heightAt, seaLevel } = window.__days2; R.cinematic = true; R.panel = 'perf'; R.invuln = 1e9; G.hour = 10; G.weather = 'clear'; G.weatherHrs = 99; G.p.x = x; G.p.z = z; G.p.y = Math.max(heightAt(x, z), (seaLevel ? seaLevel() : 0) - 1) + up; G.p.yaw = yaw; G.p.pitch = pitch; }, all[n]);
      await new Promise(r => setTimeout(r, n === 'warmup' ? 2500 : 1500)); const m = await page.evaluate(measure, { frames: 20 }); if (n === 'warmup') continue;
      let line = `${['', 'Low', 'Medium', 'High', 'Ultra'][q].padEnd(7)}${n.padEnd(10)}${String(m.ms).padStart(6)} ms  work ${String(m.work).padStart(4)} ms  ${String(m.tris).padStart(5)}k triangles ${m.calls} draws`;
      if (parts) for (const off of ['grass', 'trees', 'shadows', 'post', 'ground', 'water']) { const o = await page.evaluate(measure, { frames: 10, off }); line += `\n        without ${off.padEnd(8)}${String(o.ms).padStart(6)} ms`; }
      console.log(line);
    }
  }
  if (errors.length) console.log('Page errors:\n' + errors.join('\n'));
} finally { await close(); }
