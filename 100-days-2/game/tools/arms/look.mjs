// Photographs the arm by itself: from all sides, and in each pose.   node tools/arms/look.mjs <folder for the pictures>
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { launch } from '../../tests/browser/browser.js';
const ROOT = resolve(import.meta.dirname, '..', '..'), THREE_DIR = resolve(ROOT, '..', '..', 'node_modules', 'three'), out = resolve(process.argv[2] || 'pictures'); mkdirSync(out, { recursive: true });
const LIMB = join(ROOT, 'src', 'models', 'limb.js'), TYPE = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const server = createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/' ? null : u.startsWith('/three/') ? join(THREE_DIR, u.slice(7)) : u.startsWith('/assets/') ? join(ROOT, 'assets', 'arms', u.slice(8)) : u === '/limb.js' ? LIMB : join(import.meta.dirname, u); if (f && !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f ? TYPE[extname(f)] || 'text/plain' : 'text/html' }); r.end(f ? readFileSync(f) : '<!doctype html><link rel=icon href="data:,"><body style="margin:0"><canvas id=c></canvas><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script><script type=module src=/look-page.js></script>'); }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r)); const b = await launch({ width: 1500, height: 1250 });
const top = [0, 0.42, 0.02], under = [0, -0.42, 0.02], thumb = [-0.42, 0.05, 0], little = [0.42, 0.08, 0], ahead = [-0.12, 0.12, -0.42], three = [-0.26, 0.28, 0.24];
const SHEETS = {
  arm: [{ name: 'top', hand: 'flat', at: [0.18, -0.28, -0.5], cam: [[0, 1.1, 0.01], [0.18, -0.28, -0.30]] }, { name: 'under', hand: 'flat', at: [0.18, -0.28, -0.5], cam: [[0, -1.1, 0.01], [0.18, -0.28, -0.30]] }, { name: 'side', hand: 'easy', at: [0.15, -0.2, -0.36], turn: [0, 0, -1.2], cam: [[-1.1, 0.1, 0], [0.15, -0.3, -0.2]] }, { name: 'bent', hand: 'easy', at: [0.12, 0.05, -0.2], turn: [1.1, 0, -1.2], cam: [[-1.0, 0.1, -0.5], [0.15, -0.2, -0.15]] },
    { hand: 'easy', cam: [top] }, { hand: 'easy', cam: [under] }, { hand: 'easy', cam: [thumb] }, { hand: 'easy', cam: [ahead] }, { hand: 'flat', cam: [three] }, { hand: 'open', cam: [three] }, { hand: 'pinch', cam: [three] }, { hand: 'pinch', cam: [thumb] }],
  grip: [[0.0205, 0], [0.015, 0.5]].flatMap(([r, a]) => [top, under, thumb, little, ahead, three].map(c => ({ name: 'r' + r, hand: r, at: [0.1, -0.1, -0.42], turn: [0, 0, 1.57], round: a, cam: [c] })))
};
try {
  const page = await b.browser.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warn') errors.push(m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.look, { timeout: 15000, polling: 100 }).catch(() => { throw new Error('The page did not start: ' + errors.join(' | ')); });
  for (const n in SHEETS) { console.log(n + '\n' + await page.evaluate(l => window.look(l), SHEETS[n])); await page.screenshot({ path: join(out, 'arm-' + n + '.png') }); }
  console.log(await page.evaluate(() => JSON.stringify(window.fist(0.0205).map(f => f.map(x => +x.toFixed(2)))))); if (errors.length) console.log('errors:\n  ' + errors.slice(0, 5).join('\n  '));
} finally { await b.close(); server.close(); }
