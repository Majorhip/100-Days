// How much darker should the far trees be, so that they match the near ones? (src/gfx/nature.js)
//
//   node tools/nature/fartint.mjs
//
// Draws the same trees twice with nothing else in the scene, detailed and then as far-away
// pictures, and prints near colour / far colour for each kind at several times of day. The farTint
// values in nature.js are the averages; with them right, every number here is close to 1.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, prepPage, ROOT, FIXTURE, SAVE_KEY, HIGH_SETTINGS } from '../../tests/golden/browser.mjs';
const { browser, close } = await launch({ gpu: true, width: 800, height: 450 });
try {
  const { page } = await openGame(browser, join(ROOT, 'dist', 'index.html'), { beforeLoad: { fn: prepPage, args: [SAVE_KEY, readFileSync(FIXTURE, 'utf8'), HIGH_SETTINGS, 12345] } });
  page.setDefaultTimeout(180000); await page.click('#tContinue'); await page.waitForFunction(() => window.__stranded.R.started === true, { timeout: 60000 });
  for (const hour of [9, 12, 16, 18.5]) {
    await page.evaluate(hour => { const { G, R, setQuality, groundAt } = window.__stranded; if (R.quality !== 2) setQuality(2); R.cinematic = true; R.invuln = 1e9; G.hour = hour; G.weather = 'clear'; G.weatherHrs = 99; G.p.x = 20; G.p.z = 70; G.p.y = groundAt(20, 70); }, hour);
    await new Promise(r => setTimeout(r, 2500));
    const r = await page.evaluate(() => {
      const S = window.__stranded, { G, R, NODE_MESH, GU } = S, gl = R.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, out = {}, was = S.PP.on, Q = R.Q, near = Q.treeNear;
      S.PP.on = false;   // straight colours
      for (const t of ['pine', 'oak']) {
        const sum = [[0, 0, 0, 0], [0, 0, 0, 0]];
        for (let i = 0; i < 8; i++) for (const far of [0, 1]) {
          Q.treeNear = far ? 0.01 : 999; G.p.yaw = i * Math.PI / 4; G.p.pitch = 0.05; S.updatePlayerCamOnly(); S.updateSky(0); S.updateCull(); S.updateCull(true); S.updateCull();
          const undo = [], keep = new Set(); R.scene.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { const mine = o.isInstancedMesh && o.userData.drawOnly && o.instanceColor && o.instanceMatrix.count === NODE_MESH[t].m.instanceMatrix.count && o.geometry !== NODE_MESH[t].m.geometry && o.material.alphaToCoverage; if (!mine && o.material && !o.castShadow) { undo.push([o, o.material.colorWrite, o.material.depthWrite]); } } });
          const vis = []; R.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !o.castShadow) { const mine = o.userData.drawOnly && o.material.alphaToCoverage && o.instanceMatrix && o.instanceMatrix.count === NODE_MESH[t].m.instanceMatrix.count; if (!mine && o.visible && o.parent === R.scene) { vis.push(o); o.visible = false; } } });
          const bg = R.scene.background, fog = R.scene.fog; R.scene.background = null; R.scene.fog = null; R.renderer.setClearColor(0xff00ff, 1);
          R.renderer.setRenderTarget(null); R.renderer.clear(); R.renderer.render(R.scene, R.camera);
          const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
          R.scene.background = bg; R.scene.fog = fog; vis.forEach(o => { o.visible = true; });
          for (let k = 0; k < a.length; k += 4) if (a[k + 1] > a[k] * 1.05 && a[k + 1] > a[k + 2] * 1.05) { const s = sum[far]; s[0] += a[k]; s[1] += a[k + 1]; s[2] += a[k + 2]; s[3]++; }   // leaves
        }
        out[t] = { ratio: [0, 1, 2].map(c => +((sum[0][c] / sum[0][3]) / (sum[1][c] / sum[1][3])).toFixed(2)), nearPx: sum[0][3], farPx: sum[1][3] };
      }
      Q.treeNear = near; S.PP.on = was; S.updateCull(true); return out;
    });
    console.log(hour, JSON.stringify(r));
  }
} finally { await close(); }
