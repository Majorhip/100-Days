// Fetches the pieces of the game, puts its script back together and runs it. build.mjs puts this at the end of play/index.html.
(() => {
  const list = /*THE LIST*/, all = [list.code, ...list.parts], box = document.getElementById('loading'), was = box.innerHTML;
  const total = all.reduce((n, p) => n + p.size, 0), got = all.map(() => 0);
  const loaded = new Promise(res => document.readyState === 'complete' ? res() : addEventListener('load', () => setTimeout(res, 0)));
  const show = () => { const f = Math.min(1, got.reduce((a, b) => a + b, 0) / total); box.querySelector('.got i').style.width = (f * 100).toFixed(1) + '%'; box.querySelector('.pc').textContent = Math.floor(f * 100) + '%'; };

  async function piece(i) {
    for (let go = 1; ; go++) try {
      got[i] = 0;
      const r = await fetch('../game/' + all[i].file); if (!r.ok) throw new Error(all[i].file + ': ' + r.status);
      const bits = [], rd = r.body.getReader();
      for (let b; !(b = await rd.read()).done;) { bits.push(b.value); got[i] += b.value.length; show(); }
      if (got[i] !== all[i].size) throw new Error(all[i].file + ' came through broken');
      return new Blob(bits);
    } catch (e) { if (go === 4) throw e; await new Promise(res => setTimeout(res, go * 1500)); }
  }
  const base64 = blob => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => rej(f.error); f.readAsDataURL(blob); });

  async function start() {
    box.innerHTML = '<div class="sp">🏖️</div>Getting the game...<div class="got"><i></i></div><div class="pc" style="margin-top:12px"></div>'; show();
    try {
      const out = []; let next = 0;
      await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { while (next < all.length) { const i = next++, b = await piece(i); out[i] = i ? await base64(b) : await b.text(); } }));
      const url = URL.createObjectURL(new Blob(out[0].split(/\{\{PIECE (\d+)\}\}/).map((t, i) => i % 2 ? out[+t + 1] : t), { type: 'text/javascript' }));
      await loaded; box.innerHTML = was;
      const s = document.createElement('script'); s.type = 'module'; s.src = url;
      s.onload = () => { URL.revokeObjectURL(url); dispatchEvent(new Event('load')); };   // the game starts when the page has loaded, and that was a while ago
      s.onerror = sorry; document.body.appendChild(s);
    } catch (e) { console.error(e); sorry(); }
  }
  function sorry() {
    box.innerHTML = '<div class="sp">🏝️</div>The game did not load.<br>Check the internet.<br><button class="again">Try again</button>';
    box.querySelector('.again').onclick = start;
  }
  start();
})();
