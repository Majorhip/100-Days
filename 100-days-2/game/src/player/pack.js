// The backpack you drop if you black out: how it looks, and picking it up again.
import { box, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { heightAt } from '../world/terrain.js';
import { give } from './inventory.js';
import { POIS } from './targeting.js';
import { toast } from '../ui/hud.js';

/** once, while the world is built (src/boot.js) */
function initPack() {
  const m = vcMesh([part(box(0.6, 0.7, 0.4), 0xc23b2b, [0, 0.35, 0]), part(box(0.5, 0.2, 0.42), 0x8a2a1f, [0, 0.72, 0]), part(box(0.4, 0.3, 0.1), 0xd9a520, [0, 0.3, 0.24])]);
  m.visible = false; R.scene.add(m); R.packMesh = m;
  R.packPoi = { id: 'pack', x: 0, y: 0, z: 0, reach: 3.8, on: () => !!G.pack, label: 'Pick up your backpack', act: () => {
    for (const k in G.pack.items) give(k, G.pack.items[k], true);
    toast('🎒 You got all your things back!', 'ok'); sfx('chest'); G.pack = null; refreshPack();
  } };
  POIS.push(R.packPoi);
}
/** put the backpack where G.pack says it is, or hide it */
function refreshPack() {
  const p = G.pack; R.packMesh.visible = !!p; if (!p) return;
  const h = heightAt(p.x, p.z); R.packMesh.position.set(p.x, h, p.z); R.packPoi.x = p.x; R.packPoi.y = h + 0.5; R.packPoi.z = p.z;
}

export { initPack, refreshPack };
