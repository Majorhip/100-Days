// Builds the web site into dist/ from the finished PC game.   node build.mjs [the game's html file]
// The PC file is only read. Why it is cut into pieces: PLAN.md.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB = import.meta.dirname, OUT = join(WEB, 'dist'), GAME = resolve(process.argv[2] || join(WEB, '..', 'release', '100-Days-2.html'));
const LIMIT = 25 * 1024 * 1024, SMALLEST = 20000;   // Cloudflare's limit for one file; shorter pieces stay in the code
const stop = why => { console.error('\nSTOPPED: ' + why); process.exit(1); };
const once = (text, find, to, what) => { if (text.split(find).length !== 2) stop(`"${what}" should be in the game exactly once. The game has changed: look at build.mjs.`); return text.replace(find, () => to); };
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 16);
if (!existsSync(GAME)) stop('there is no game at ' + GAME + '\nMake it with "npm run ship" in 100-days-2/game, or name the file: node build.mjs path/to/100-Days-2.html');

rmSync(OUT, { recursive: true, force: true }); mkdirSync(join(OUT, 'game'), { recursive: true }); mkdirSync(join(OUT, 'play'));
cpSync(join(WEB, 'site'), OUT, { recursive: true, filter: f => !/play\.(js|css)$/.test(f) });

/* ---- the game: the page, and its one script ---- */
let html = readFileSync(GAME, 'utf8');
html = once(html, 'Made for Caspar · ', '', 'Made for ... · (the title)');
html = once(html, 'Made for Caspar.<br>', '', 'Made for ...<br> (About)');
const OPEN = '<script type="module" crossorigin>', from = html.indexOf(OPEN), to = html.indexOf('</script>', from);
if (from < 0 || to < 0 || html.indexOf('<script', from + 5) >= 0) stop('the game is not one page with one script any more');
const script = html.slice(from + OPEN.length, to);

/* ---- take the big base64 pieces out. base64 ends at the first letter that isn't one of these ---- */
const B64 = new Uint8Array(65536); for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=') B64[c.charCodeAt(0)] = 1;
const parts = [], files = new Map(); let code = '', at = 0;
for (let i = script.indexOf(';base64,'); i >= 0; i = script.indexOf(';base64,', i)) {
  const start = i += 8; while (i < script.length && B64[script.charCodeAt(i)]) i++;
  if (i - start < SMALLEST) continue;
  const text = script.slice(start, i), data = Buffer.from(text, 'base64'); if (data.toString('base64') !== text) continue;   // (not plain base64: leave it in the code)
  const name = hash(data) + '.bin'; files.set(name, data); parts.push({ file: name, size: data.length });
  code += script.slice(at, start) + `{{PIECE ${parts.length - 1}}}`; at = i;
}
code += script.slice(at);
if (!parts.length) stop('no models were found in the game: has the way it is built changed?');
const codeFile = 'code.' + hash(code) + '.js'; files.set(codeFile, Buffer.from(code));
for (const [name, data] of files) writeFileSync(join(OUT, 'game', name), data);

/* ---- the join that play.js does, done here from the files themselves: it must give back the very same script ---- */
const back = readFileSync(join(OUT, 'game', codeFile), 'utf8').split(/\{\{PIECE (\d+)\}\}/).map((t, i) => i % 2 ? readFileSync(join(OUT, 'game', parts[t].file)).toString('base64') : t).join('');
if (back !== script) stop('the pieces do not go back together into the same game');

/* ---- play/index.html: the game's own page, with play.js where its script was ---- */
const list = JSON.stringify({ code: { file: codeFile, size: files.get(codeFile).length }, parts }), read = f => readFileSync(join(WEB, 'site', f), 'utf8');
let page = html.slice(0, from) + '<meta name="robots" content="noindex">\n<link rel="icon" href="../icon.svg">\n<style>\n' + read('play.css') + '</style>' + html.slice(to + 9);
page = once(page, '</body>', `<script>\n${read('play.js').replace('/*THE LIST*/', () => list)}</script>\n</body>`, '</body>');
writeFileSync(join(OUT, 'play', 'index.html'), page);

/* ---- the front page: its credits are the game's own (src/ui/about.js), without the name ---- */
globalThis.document = { addEventListener() { } };
const { ABOUT } = await import(pathToFileURL(join(WEB, '..', 'game', 'src', 'ui', 'about.js')).href);
let credits = once(ABOUT, 'Made for Caspar.<br>', '', 'Made for ...<br> (about.js)').replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '').replace(/ style="[^"]*"/g, '');
writeFileSync(join(OUT, 'index.html'), once(read('index.html'), '<!--CREDITS-->', credits, 'the place for the credits'));

/* ---- look through everything that would go online ---- */
const all = (function walk(d) { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]); })(OUT);
let bad = [], total = 0;
for (const f of all) {
  const data = readFileSync(f), text = data.toString('latin1'), name = relative(OUT, f).split('\\').join('/'), plain = !/\.(bin|webp|jpg|png)$/.test(f); total += data.length;
  if (data.length > LIMIT * 0.9) bad.push(`${name} is ${(data.length / 1048576).toFixed(1)} MiB: Cloudflare takes 25 MiB at most`);
  for (const w of [/caspar/i, /simon/i, /sullivan/i, /majorhip/i, /[a-z]:[\\/]+users[\\/]/i, ...(plain ? [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, /(stories|handover|build-notes|alive-plan|multiplayer-plan|middle-days-plan)\.(md|docx)/i] : [])]) { const m = w.exec(text); if (m) bad.push(`${name} has "${m[0]}" in it`); }
  if (/\.(docx|md|map)$/i.test(name)) bad.push(name + ' does not belong on the site');
}
if (bad.length) stop('not fit to go online:\n  ' + bad.join('\n  '));
const biggest = all.map(f => [statSync(f).size, relative(OUT, f)]).sort((a, b) => b[0] - a[0])[0];
console.log(`game  ${GAME}\n      ${(statSync(GAME).size / 1e6).toFixed(1)} MB, sha256 ${hash(readFileSync(GAME))}\nsite  ${OUT}\n      ${all.length} files, ${(total / 1e6).toFixed(1)} MB. The biggest is ${(biggest[0] / 1e6).toFixed(1)} MB (Cloudflare takes 26.2)\nok    the pieces go back together into the same game\nok    no names, email addresses or private files`);
