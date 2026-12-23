// The page look.mjs --strip draws in: eight moments of a movement from the side and from above, over a ruler, and the foot chart.
import * as THREE from 'three';
import { model, lights, marks, metres, footChart, colour } from './stage.js';
const FONT = 'system-ui, "Segoe UI", sans-serif', WIDE = 1920, PAD = 28, GAP = 6, R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(); R.setClearColor(0, 0); scene.add(...lights());
let M = [];
window.ready = async panes => { for (const m of M) scene.remove(m.g); M = await Promise.all(panes.map(model)); M.forEach((m, i) => { m.label = panes[i].label; m.g.visible = false; scene.add(m.g); }); return M[0].people; };
const jpg = cv => cv.toDataURL('image/webp', 0.82);
/** draw what is posed now into a rectangle. way: 'side', 'above' or 'front'; mid: what is in the middle; k: pixels a metre */
function shoot(c, x, y, w, h, way, mid, k) {
  const cam = new THREE.OrthographicCamera(-w / 2 / k, w / 2 / k, h / 2 / k, -h / 2 / k, 0.01, 400), d = { side: [-100, 0, 0], above: [0, 100, 0], front: [0, 0, 100], over: [0, 100, 0] }[way]; cam.position.set(...d).add(mid); if (way === 'above') cam.up.set(1, 0, 0); if (way === 'over') cam.up.set(0, 0, -1); cam.lookAt(mid);
  R.setSize(w * 1.5, h * 1.5, false); R.render(scene, cam); c.drawImage(R.domElement, x, y, w, h);
}
/** one movement, all the panes under each other (before, then after). Returns a picture */
window.strip = ({ clip, title, words, side = 'z', dark, who }) => {
  if (who) for (const m of M) m.who(who);
  const S = side === 'x', V = S ? ['front', 'over'] : ['side', 'above'], has = M.filter(m => m.clips[clip]), all = new THREE.Box3(), plan = has.map(m => { const loop = /^(Idle|Walk|Gallop|Run|Crawl|Swim|Fly)$/.test(clip) || m.joins(clip); return [...Array(8).keys()].map(i => i / (loop ? 8 : 7)); });
  for (const m of has) for (let i = 0; i <= 12; i++) { m.pose(clip, i / 12); all.union(m.box()); }
  const s = all.getSize(new THREE.Vector3()), mid = all.getCenter(new THREE.Vector3()), long = s[side] * 1.06, high = s.y * 1.05, deep = s[S ? 'z' : 'x'] * 1.05, cols = long / Math.max(high, deep * 0.8) > 1.45 ? 4 : 8, w = Math.floor((WIDE - PAD * 2 - GAP * (cols - 1)) / cols), RULER = 34, most = cols === 4 ? 330 : 350, k = Math.min(w / long, most / high, most / deep);
  const hs = Math.round(Math.max(70, high * k)) + RULER, ha = Math.round(Math.max(70, deep * k)), rows = 8 / cols, blockH = m => 50 + rows * (hs + ha + GAP + 22 + 26) + (m.info.clips[clip].feet.length ? 96 + m.info.clips[clip].feet.length * 26 : 8), top = 104, cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = WIDE; cv.height = top + has.reduce((a, m) => a + blockH(m), 0); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#191919'; c.textBaseline = 'alphabetic'; c.font = `700 38px ${FONT}`; c.fillText(title, PAD, 46); c.font = `22px ${FONT}`; c.fillText(words, PAD, 82);
  const unit = marks(70 / k), G = v => mid[side] + v; let Y = top;
  has.forEach((m, n) => {
    const info = m.info.clips[clip], wet = info.off && (m.info.water || info.off), speed = info.game || info.speed || 0, on = !wet; for (const o of M) o.g.visible = o === m; c.fillStyle = '#191919'; c.font = `700 24px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(m.label, PAD, Y + 28);
    for (let i = 0; i < 8; i++) {
      const t = plan[n][i], col = i % cols, row = Math.floor(i / cols), x = PAD + col * (w + GAP), y0 = Y + 50 + row * (hs + ha + GAP + 22 + 26); m.pose(clip, t); const went = speed * t * info.secs * (info.way || 1);
      c.fillStyle = '#666'; c.font = `20px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(`${i + 1}:  ${(t * info.secs).toFixed(2)} s`, x + 2, y0 + 14);
      V.forEach((way, q) => {
        const y = y0 + 22 + q * (hs + 22), h = q ? ha : hs, floor = y + (hs - RULER) / 2 + mid.y * k; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = wet ? (dark ? '#4d8096' : '#cfe3ec') : q ? '#ddd2b4' : '#e3ecee'; c.fillRect(x, y, w, h);
        const px = v => x + w / 2 + (v - mid[side]) * k, from = Math.floor((G(-w / 2 / k) + went) / unit) - 1, to = Math.ceil((G(w / 2 / k) + went) / unit) + 1, line = y + hs - RULER;
        if (!q) { if (on) { c.fillStyle = '#c9b98f'; c.fillRect(x, floor, w, line - floor); } else if (floor > y && floor < line) { c.strokeStyle = '#7f9fae'; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(x, floor); c.lineTo(x + w, floor); c.stroke(); c.setLineDash([]); } c.fillStyle = on ? '#c9b98f' : '#b5cfdb'; c.fillRect(x, line, w, RULER); }
        for (let u = from; u <= to; u++) { const X = px(u * unit - went); c.strokeStyle = '#5d5236'; c.globalAlpha = q ? 0.45 : 1; c.lineWidth = q ? 1.5 : 2; c.beginPath(); c.moveTo(X, q ? y : on ? floor : line); c.lineTo(X, q ? y + h : line + 8); c.stroke(); c.globalAlpha = 1; if (!q) { c.fillStyle = '#191919'; c.font = `18px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const n = metres(u * unit), l = c.measureText(n).width / 2; if (X - l > x && X + l < x + w) c.fillText(n, X, line + 26); } }
        const at = mid.clone(), put = q ? h / 2 : (hs - RULER) / 2; shoot(c, x, y + put - Math.floor(q ? h / 2 : (hs - RULER) / 2), w, q ? h : hs - RULER, way, at, k);
        info.feet.forEach((f, z) => { const p = m.foot(f.joint, f.tip); if (!p) return; const X = px(p[side]), Z = q ? y + h / 2 + (S ? p.z - mid.z : mid.x - p.x) * k : floor - p.y * k, d = f.down[Math.min(f.down.length - 1, Math.round(t * f.down.length) % f.down.length)] === '1', r = info.feet.length > 4 ? 6 : 8; c.beginPath(); c.arc(X, Z, d ? r : r - 3, 0, 7); c.fillStyle = d ? colour(z, info.feet.length) : '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = d ? '#fff' : colour(z, info.feet.length); c.stroke(); });
        if (!col) { const say = { side: 'from the side', above: 'from above', front: 'from in front', over: 'from above' }[way]; c.restore(); c.save(); c.font = `18px ${FONT}`; c.textBaseline = 'alphabetic'; c.textAlign = q ? 'left' : 'right'; c.fillStyle = '#666'; c.fillText(say, q ? x + 2 : x + w - 4, q ? y - 5 : y0 + 14); } c.restore();
      });
    }
    let y = Y + 50 + rows * (hs + ha + GAP + 22 + 26) + 8; if (info.feet.length) { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#191919'; c.font = `700 20px ${FONT}`; c.fillText('Feet on the ground', PAD, y + 14); c.font = `18px ${FONT}`; c.fillStyle = '#666'; c.fillText('a bar while the foot is down. The thin lines are the eight pictures. In the pictures a full dot is down, a ring is up.' + (info.gait ? ' Judged by the ankle: when the heel lifts first, the bar ends a little early.' : ''), PAD + 210, y + 14); const b = footChart(c, info, { x: PAD, y: y + 26, w: WIDE - PAD * 2, ticks: plan[n] }); c.font = `18px ${FONT}`; c.fillStyle = '#666'; c.textBaseline = 'top'; for (let q = 0; q <= 4; q++) { c.textAlign = q === 0 ? 'left' : q === 4 ? 'right' : 'center'; c.fillText((info.secs * q / 4).toFixed(2) + ' s', b.X + b.W * q / 4, y + 30 + b.H); } } Y += blockH(m);
  });
  return jpg(cv);
};
/** everybody in the file side by side, from in front, at four moments */
window.crowd = ({ clip, title, words }) => {
  const m = M[0], who = m.people, w = Math.floor((WIDE - PAD * 2) / who.length), k = 128, h = 270, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = WIDE; cv.height = 140 + 4 * (h + 32); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#191919'; c.font = `700 38px ${FONT}`; c.fillText(title, PAD, 46); c.font = `22px ${FONT}`; c.fillText(words, PAD, 82); m.g.visible = true;
  who.forEach((p, i) => { m.who(p); c.fillStyle = '#191919'; c.font = `700 22px ${FONT}`; c.textAlign = 'center'; c.fillText(p, PAD + w * (i + 0.5), 122); for (let r = 0; r < 4; r++) { const y = 132 + r * (h + 32); m.pose(clip, r / 4); if (!i) { c.textAlign = 'left'; c.font = `18px ${FONT}`; c.fillStyle = '#191919'; c.fillText((r / 4 * m.info.clips[clip].secs).toFixed(2) + ' s', PAD, y + h + 22); } c.fillStyle = '#e3ecee'; c.fillRect(PAD + i * w, y, w - 4, h); c.fillStyle = '#c9b98f'; c.fillRect(PAD + i * w, y + h - 18, w - 4, 18); shoot(c, PAD + i * w, y, w - 4, h, 'front', new THREE.Vector3(0, (h / 2 - 18) / k, 0), k); } });
  m.who(who[0]); return jpg(cv);
};
window.started = true;
