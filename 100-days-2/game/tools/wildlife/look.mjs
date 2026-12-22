// Photographs the animals in assets/wildlife/: each from the side, from above and in front, and then three moments of every movement.
//   node tools/wildlife/look.mjs <folder for the pictures> [names] [--close=Head: keep near that bone, in <name>-Head.png]
//   node tools/wildlife/look.mjs <folder> [names] --strip [--old=<folder>]   film strips, foot charts and a page that plays them (strip.mjs); also Scout, Shark, People, Man
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { launch } from '../../tests/browser/browser.js';
if (process.argv.includes('--strip')) { const { strip } = await import('./strip.mjs'); await strip(process.argv.slice(2)); process.exit(); }
const ROOT = resolve(import.meta.dirname, '..', '..'), THREE_DIR = resolve(ROOT, '..', '..', 'node_modules', 'three'), DIR = join(ROOT, 'assets', 'wildlife'), out = resolve(process.argv[2] || 'pictures'), close = (process.argv.find(a => a.startsWith('--close=')) || '').slice(8), only = process.argv.slice(3).filter(a => !a.startsWith('--')); mkdirSync(out, { recursive: true });
const TYPE = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.html': 'text/html' };
const server = createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/' ? null : u.startsWith('/three/') ? join(THREE_DIR, u.slice(7)) : u.startsWith('/glb/') ? join(DIR, u.slice(5)) : join(import.meta.dirname, u); if (f && !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f ? TYPE[extname(f)] || 'text/plain' : 'text/html' }); r.end(f ? readFileSync(f) : '<!doctype html><link rel=icon href="data:,"><body style="margin:0"><canvas id=c></canvas><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script><script type=module src=/look-page.js></script>'); }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r)); const b = await launch({ width: 1500, height: 1250 });
try {
  const page = await b.browser.newPage(), errors = []; page.on('requestfailed', q => errors.push('failed ' + q.url())); page.on('response', q => { if (q.status() > 399) errors.push(q.status() + ' ' + q.url()); }); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.look, { timeout: 8000, polling: 100 }).catch(() => { throw new Error('The page did not start: ' + errors.join(' | ')); });
  for (const name of readdirSync(DIR).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).filter(n => !only.length || only.includes(n))) { const info = await page.evaluate((n, c) => window.look(n, c), name, close); await page.screenshot({ path: join(out, name + (close ? '-' + close : '') + '.png') }); console.log(name.padEnd(11), info); }
  if (errors.length) console.log('errors:\n  ' + errors.slice(0, 5).join('\n  ')); process.exitCode = errors.length ? 1 : 0;
} finally { await b.close(); server.close(); }
