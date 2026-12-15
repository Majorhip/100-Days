// Drawing only what can be seen (src/gfx/cull.js, the grass tiles) must not change the picture.
//
//   node tests/golden/cullcheck.mjs [built file]     (default: dist/index.html)
//
// With the game frozen, the same frame is drawn twice: as the game draws it, and with everything
// on the island drawn whether it can be seen or not. From several places, turning right round at
// each, every pixel must match exactly. A tree, its shadow or a tile of grass that goes
// missing at the edge of the view shows up here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, prepPage, ROOT, FIXTURE, SAVE_KEY, HIGH_SETTINGS } from './browser.mjs';

const target = process.argv[2] || join(ROOT, 'dist', 'index.html');
const PLACES = [
  { name: 'meadow, noon', x: 20, z: 70, hour: 12, q: 2 }, { name: 'meadow, dusk, High', x: 20, z: 70, hour: 18.9, q: 3 },
  { name: 'camp, night', x: -57.5, z: 155, hour: 23, q: 2 }, { name: 'frostpeak', x: -80, z: -105, hour: 9, q: 2 },
  { name: 'dust flats', x: 160, z: 20, hour: 13, q: 2 }, { name: 'forest, Low', x: -120, z: 90, hour: 10, q: 1 }
];
const { browser, close } = await launch({ gpu: true, width: 800, height: 450 });
let bad = 0;
try {
  const { page, errors } = await openGame(browser, target, { beforeLoad: { fn: prepPage, args: [SAVE_KEY, readFileSync(FIXTURE, 'utf8'), HIGH_SETTINGS, 12345] } });
  page.setDefaultTimeout(180000);
  await page.click('#tContinue');
  await page.waitForFunction(() => window.__stranded.R.started === true, { timeout: 60000 });
  for (const p of PLACES) {
    await page.evaluate(p => {
      const { G, R, groundAt, setQuality } = window.__stranded; if (R.quality !== p.q) setQuality(p.q);
      R.cinematic = true; R.invuln = 1e9; G.hour = p.hour; G.weather = 'clear'; G.weatherHrs = 99;
      G.p.x = p.x; G.p.z = p.z; G.p.y = groundAt(p.x, p.z); G.p.vy = 0; R.ground = G.p.y;
    }, p);
    await new Promise(r => setTimeout(r, 1500));
    const r = await page.evaluate(() => {
      const S = window.__stranded, { G, R, NODE_MESH } = S, gl = R.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const shot = () => { S.gfxRender(); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      const out = { worst: 0, pixels: 0, turns: 0, drawn: 0, masters: 0 };
      for (const pitch of [-0.5, 0, 0.35]) for (let i = 0; i < 8; i++) {
        G.p.yaw = i * Math.PI / 4 + 0.1; G.p.pitch = pitch; S.updatePlayerCamOnly(); S.updateSky(0); S.updateCull();
        const a = shot();
        // the same frame with the masters and the whole field of grass
        const undo = [], set = (o, k, v) => { const was = o[k]; o[k] = v; undo.push(() => { o[k] = was; }); };
        R.scene.traverse(o => { if (o.userData.drawOnly) { if (o.isInstancedMesh) out.drawn += o.visible && o.receiveShadow ? o.count : 0; set(o, 'visible', false); } });
        for (const t in NODE_MESH) { const nm = NODE_MESH[t]; set(nm.m, 'visible', true); if (nm.ov) set(nm.ov, 'visible', true); out.masters += nm.m.count; }
        set(R.grass, 'visible', !!R.tuftsOn);
        if (R.grassField) R.grassField.children.forEach(c => set(c, 'visible', true));   // every tile, after the line above hid them
        const b = shot(); undo.forEach(f => f());
        for (let k = 0; k < a.length; k++) { const d = Math.abs(a[k] - b[k]); if (d > out.worst) out.worst = d; if (d) out.pixels++; }
        out.turns++;
      }
      return out;
    });
    const ok = r.pixels === 0 && r.drawn > 0 && r.drawn < r.masters;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  ${p.name.padEnd(20)} ${r.turns} views: ${r.pixels} colour values differ (worst ${r.worst}); drew ${Math.round(100 * r.drawn / r.masters)}% of the trees, rocks and plants`);
  }
  if (errors.length) { bad++; console.log('Page errors:\n  ' + errors.join('\n  ')); }
} finally { await close(); }
console.log(bad ? `\nFAIL: the picture changes in ${bad} place(s).` : '\nPASS: the picture is the same.');
process.exit(bad ? 1 : 0);
