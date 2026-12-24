// Puts the site on Cloudflare, but only behind the lock (Cloudflare Access: README.md).
//   node tools/golive.mjs empty            sends the empty page, so there is something to put the lock on
//   node tools/golive.mjs check ADDRESS    is it locked? Changes nothing
//   node tools/golive.mjs game ADDRESS     checks the lock, sends the game, and checks again. If anything is open, the empty page goes back
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, normalize } from 'node:path';

const WEB = join(import.meta.dirname, '..'), NAME = /"name":\s*"([^"]+)"/.exec(readFileSync(join(WEB, 'wrangler.jsonc'), 'utf8'))[1];
/** what somebody who has not signed in gets: 'locked' only if Cloudflare Access sends them to its sign-in page */
export async function look(url) {
  try {
    const r = await fetch(url, { redirect: 'manual', cache: 'no-store', headers: { 'user-agent': 'Mozilla/5.0 (lock check)' }, signal: AbortSignal.timeout(20000) });
    const to = r.headers.get('location'), host = to ? new URL(to, url).hostname : '';
    return r.status >= 300 && r.status < 400 && host.endsWith('.cloudflareaccess.com') ? 'locked' : r.status >= 200 && r.status < 400 ? 'OPEN' : 'no answer (' + r.status + ')';
  } catch (e) { return 'no answer (' + (e.cause && e.cause.code || e.name) + ')'; }
}
/** the main address must be locked; a spare one must not be open */
async function check(site, version) {
  const piece = existsSync(join(WEB, 'dist', 'game')) ? readdirSync(join(WEB, 'dist', 'game'))[0] : 'x', u = new URL(site), list = ['/', '/play/', '/game/' + piece, '/robots.txt'].map(p => [u.origin + p, true]);
  if (version) list.push([`${u.protocol}//${version.slice(0, 8)}-${u.host}/play/`, false]);
  let ok = true; for (const [a, must] of list) { const was = await look(a), fine = was === 'locked' || !must && was !== 'OPEN'; if (!fine) ok = false; console.log((fine ? 'ok    ' : 'FAIL  ') + a + '  ' + was); } return ok;
}
function send(folder) {
  const r = spawnSync(process.execPath, [join(WEB, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), 'deploy', '--assets', folder], { cwd: WEB, stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' } });
  process.stdout.write(r.stdout || ''); return { ok: r.status === 0, version: (/Version ID:\s*([0-9a-f-]{36})/i.exec(r.stdout || '') || [])[1] };
}
if (process.argv[1] && import.meta.filename === normalize(process.argv[1])) {
  const [what, site] = process.argv.slice(2), stop = t => { throw new Error(t); };   // (process.exit straight after a fetch crashes Node on Windows)
  try {
  if (what === 'empty') { if (!send('empty').ok) stop('Cloudflare did not take it.'); console.log('\nThe empty page is up. Put the lock on now (README.md), before the game.'); }
  else if ((what === 'check' || what === 'game') && /^https?:\/\//.test(site || '')) {
    if (!new URL(site).hostname.startsWith(NAME + '.') && !/^(localhost|127\.)/.test(new URL(site).hostname)) stop(`that address does not start with "${NAME}", the name in wrangler.jsonc.`);
    if (!await check(site)) stop('not locked, so nothing was sent. Put the lock on first: README.md.');
    if (what === 'game') {
      if (!existsSync(join(WEB, 'dist', 'play', 'index.html'))) stop('build the site first: node build.mjs');
      const s = send('dist'); if (!s.ok) stop('Cloudflare did not take it.'); await new Promise(r => setTimeout(r, 8000));
      if (!await check(site, s.version)) { console.error('\nSomething is open. Putting the empty page back...'); const back = send('empty'); stop(back.ok ? 'the game is off the address again. Look at the lock in Cloudflare before trying again.' : 'THE EMPTY PAGE DID NOT GO BACK. In Cloudflare, turn off the workers.dev address of this Worker now.'); }
      console.log('\nThe game is up, and locked. Now open it in a private window and sign in.');
    }
  } else stop('use: empty, check ADDRESS or game ADDRESS');
  } catch (e) { console.error('\nSTOPPED: ' + e.message); process.exitCode = 1; }
}
