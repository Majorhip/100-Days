// Shows dist/ on this PC only, the way Cloudflare would.   node tools/serve.mjs   then open http://localhost:8102
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const DIST = join(import.meta.dirname, '..', 'dist'), KIND = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
/** log: every path asked for; broken: a test can make a path fail */
export function serve(port = 0, { log = [], broken = () => false } = {}) {
  const s = createServer((q, r) => {
    const path = decodeURIComponent(q.url.split('?')[0]); log.push(path);
    let f = normalize(join(DIST, path)); if (!f.startsWith(DIST) || broken(path) || path === '/_headers') { r.writeHead(404); return r.end(); }
    if (existsSync(f) && statSync(f).isDirectory()) { if (!path.endsWith('/')) { r.writeHead(307, { location: path + '/' }); return r.end(); } f = join(f, 'index.html'); }
    if (!existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': KIND[extname(f)] || 'application/octet-stream', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cache-control': path.startsWith('/game/') ? 'private, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' }); r.end(readFileSync(f));
  });
  return new Promise(res => s.listen(port, '127.0.0.1', () => res({ port: s.address().port, close: () => new Promise(done => { s.closeAllConnections(); s.close(done); }) })));
}
if (process.argv[1] && import.meta.filename === normalize(process.argv[1])) console.log('http://localhost:' + (await serve(+process.argv[2] || 8102)).port + '   (Ctrl+C stops it)');
