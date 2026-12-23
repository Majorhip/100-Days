// The hands: a wrist never bends further than a real one looks right (src/player/arms.js, GRIPS). A real one goes about 70 degrees back and
// 30 to the side; here nothing you hold still may bend it more than 35, and nothing in a chop or a fight more than 50.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { G.hour = 10; for (const t of ['axe', 'pick', 'torch', 'rod']) G.inv[t] = 1; for (const l in S.LURES) G.box.lures[l] = 9; G.p.z = 500; G.p.x = S.shoreX(500) - 12; G.p.y = S.heightAt(G.p.x, 500); G.p.yaw = -Math.PI / 2; G.p.pitch = -0.1; }); });
afterAll(() => q && q.close());
/** how far each wrist you can see is bent, in degrees: [right, left] */
const wrists = () => run(S => S.R.limbs.filter(l => l.g.visible).map(l => Math.round(l.info.bend * 57.3)));
const take = async t => { await run((S, G, t) => { S.selectSlot('hands'); S.selectSlot(t); }, t); await wait(700); };

describe('the wrists', () => {
  it('are nearly straight with anything in your hand', async () => { for (const [t, hands] of [['axe', 1], ['pick', 2], ['torch', 1], ['rod', 1]]) { await take(t); const w = await wrists(); expect(w.length, t).toBe(hands); expect(Math.max(...w), t + ' ' + w).toBeLessThan(35); await q.shot('hold-' + t); } });
  it('stay easy through a chop', async () => {
    for (const t of ['axe', 'pick']) { await take(t); for (const k of [0.1, 0.26, 0.4, 0.47, 0.6, 0.75, 0.95]) { await run((S, G, k) => { S.R.swingDur = 1000; S.R.swing = 1000 * (1 - k); S.R.swingHit = true; }, k); await wait(250); const w = await wrists(); expect(Math.max(...w), t + ' at ' + k + ': ' + w).toBeLessThan(50); if (k === 0.47) await q.shot('chop-' + t); } await run(S => { S.R.swing = 0; }); }
  });
  it('and while you fish', async () => {
    await run((S, G) => { S.selectSlot('rod'); S.startFishing(S.R.camera.position.x + 25, 500); }); await wait(600); expect(Math.max(...await wrists())).toBeLessThan(35);
    await run(S => { Object.assign(S.R.fish, { id: 'barra', cm: 70, phase: 'bite', t: 5, click: true }); S.R.mouseDown = true; }); for (let i = 0; i < 6; i++) { await wait(250); const w = await wrists(); expect(Math.max(...w), 'fight ' + w).toBeLessThan(50); } await run(S => { S.R.mouseDown = false; S.stopFishing(); });
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
