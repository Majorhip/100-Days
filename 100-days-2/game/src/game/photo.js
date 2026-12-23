// The camera's rules: what is in the picture, and how good it is. Pure: plain values in, results out (no three.js, page or R).
import { BOOK, CAM } from '../data/wildbook.js';

/** one animal in the picture. long: how big it is; d: how far; x, y: where in the picture (-1 to 1, 0 is the middle); fov: how much the camera sees up and
 *  down, in degrees; hid: something is in front of it. Returns { ok, why: '', 'far', 'edge' or 'hidden', part: of the picture's height, score: 0 to 1 } */
function judge({ long, d, x, y, fov, hid }) {
  const part = long / (2 * Math.max(0.3, d) * Math.tan(fov * Math.PI / 360)), off = Math.max(Math.abs(x), Math.abs(y)); if (!(off < 0.86)) return { ok: false, why: 'edge', part, score: 0 }; if (hid) return { ok: false, why: 'hidden', part, score: 0 };
  const fill = part < CAM.best ? part / CAM.best : Math.max(0.6, 1 - (part - CAM.best) * 0.25); return part < CAM.big ? { ok: false, why: 'far', part, score: 0 } : { ok: true, why: '', part, score: Math.min(1, fill) * (1 - 0.45 * off) };
}
/** what a page of the book has: ticks [[words, day or 0], ...], done: how many of them, and seen. a: G.alive */
function page(id, a) {
  const b = BOOK[id], m = (a && a.met) || {}, p = (a && a.photos) || {}, day = v => (v && v.d) || (typeof v === 'number' ? v : 0), t = [['You have seen it', day(m[id])], ['You have a photo', day(p[id])]];
  if (b.special) t.push([b.special[1], day(p[id + '.' + b.special[0]])]); if (b.badge) t.push([b.badge[1], day(((a && a.helped) || {})[b.badge[0]])]); const w = Object.entries(b.weeks || {}).map(([s, [n]]) => [n, day(m[id + '.' + s])]); return { seen: day(m[id]) > 0, ticks: t, weeks: w, done: [...t, ...w].filter(q => q[1]).length, of: t.length + w.length };
}
/** the pages there are now */
const pages = a => Object.keys(BOOK).filter(id => !BOOK[id].hide || page(id, a).seen);
/** "This week": one line for a kind of animal. who: [{ name, s: its spell }]; day: another two of them every day */
function thisWeek(id, who, day) {
  const w = BOOK[id].weeks; if (!w) return ''; const l = who.filter(q => q && w[q.s]); if (!l.length) return ''; const n = Math.min(2, l.length), out = []; for (let i = 0; i < n; i++) { const q = l[(day + i) % l.length]; out.push(w[q.s][1].replace('{name}', q.name || '')); } return out.join(' ');
}
export { judge, page, pages, thisWeek };
