// Damage, blackouts, eating and drinking.

import '../game/survival.js';   // load order: runs after this
import { clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { ITEMS } from '../data/items.js';
import { inv, take, armorValue } from './inventory.js';
import { groundAt } from './movement.js';
import { refreshPack } from './pack.js';
import { uiDirty, hint, toast, uiDamage, uiFade } from '../ui/hud.js';
import { showMessage } from '../ui/panels.js';
import { saveGame } from '../save.js';
import { onNewDay } from '../world/days.js';
import { packSpot } from './swim.js';
import { diffOf } from '../data/difficulty.js';   // difficulty

function hurtPlayer(dmg, src) {
  if (R.cinematic || R.sleeping || R.invuln > 0) return;
  if (src === 'hurt') dmg *= diffOf(G).hurt;   // animals bite harder or softer by difficulty
  const p = G.p; dmg = Math.max(1, Math.round(dmg * (1 - armorValue())));
  p.hp -= dmg; R.shake = 0.4; uiDamage(); sfx('hurt');
  if (p.hp <= 0) { p.hp = 0; blackout(src || 'hurt'); }
}
function blackout(why) {
  if (R.cinematic) return;
  const p = G.p; R.cinematic = true; if (R.dive) { R.dive = false; if (p.held === 'spear') p.held = 'hands'; } sfx('blackout'); G.stats.blackouts++;
  // drop loose materials as a backpack at this spot (tools and clothes stay with you)
  const items = {}; let any = false;
  for (const id in G.inv) { const d = ITEMS[id]; if (!d.tool && !d.wear && !d.story && id !== 'canteen') { items[id] = G.inv[id]; any = true; } }
  if (any) { for (const id in items) delete G.inv[id]; G.pack = Object.assign(packSpot(p.x, p.z), { items }); }
  const msg = { drown: 'You got too tired to keep swimming and blacked out.', tired: 'You fell asleep in the water. Somehow you washed up.', thirst: 'You ran out of water and blacked out.', hunger: 'You got too hungry and blacked out.', croc: 'A croc snapped at you, and <b>missed</b>. You ran, and fell over your own feet.', sting: 'The jellyfish sting was too much. Somebody pulled you out, and there was a lot of vinegar.' }[why] || 'You were knocked out!';
  uiFade(true, 900, () => {
    if (R.leaveBoat) R.leaveBoat();
    const s = G.spawn || R.start; p.x = s.x; p.z = s.z; p.y = groundAt(p.x, p.z); p.vy = 0;
    if (G.hour > 7) G.day++; G.hour = 7; onNewDay(true);
    p.hp = Math.round(p.maxHp * 0.5); p.food = Math.max(p.food, 45); p.water = Math.max(p.water, 45); p.rest = Math.max(p.rest, 60);
    refreshPack(); uiDirty(); saveGame();
    showMessage('💫 Everything went dark...', msg + '<br><br>You wake up ' + (G.spawn ? 'in your bed' : 'back at the beach') + ' the next morning.' + (any ? '<br><br><b>Your backpack fell where you blacked out.</b> It\'s marked on your map — go and get it!' : ''), () => { uiFade(false, 700); R.cinematic = false; R.invuln = 4; });
  });
}

/* ---------- eating and drinking ---------- */
function eat(id) {
  const d = ITEMS[id]; if (!d || !d.food || inv(id) < 1) return false;
  const p = G.p, f = d.food;
  if (f.food && !f.hp && p.food >= 99) { hint('You\'re full!'); return false; }
  if (!f.food && f.hp > 0 && p.hp >= p.maxHp) { hint('You\'re already at full health.'); return false; }
  take(id, 1);
  if (f.food) p.food = Math.min(100, p.food + f.food);
  if (f.water) p.water = Math.min(100, p.water + f.water);
  if (f.hp) p.hp = clamp(p.hp + f.hp, 1, p.maxHp);
  if (f.perk) p.perk = { id: f.perk, left: f.hours };
  sfx('eat');
  if (f.hp < 0) { toast('🤢 Yuck! Raw ' + 'fish' + ' makes you feel sick. Cook it on a fire!', 'warn'); uiDamage(); }
  else toast('😋 Ate ' + d.n, 'ok');
  uiDirty(); return true;
}
function quickEat() {
  const order = ['fish', 'smokedfish', 'pie', 'friedegg', 'coconut', 'berries', 'limefish', 'curry'].filter(i => inv(i) > 0);   // (the meals that help you come last: you choose when)
  if (!order.length) { hint('No food! Cook a fish, shake down a coconut or pick berries.'); sfx('deny'); return; }
  const need = 100 - G.p.food;
  const fit = order.filter(i => ITEMS[i].food.food <= need + 8);
  eat(fit.length ? fit[0] : order[order.length - 1]);
}
function drinkCanteen() {
  if (!inv('canteen')) { hint('You need a Coconut Canteen (2 coconuts + 1 rope).'); sfx('deny'); return; }
  if (!(G.flags.canteen > 0)) { hint('Your canteen is empty. Fill it at any water.'); sfx('deny'); return; }
  if (G.p.water >= 99) { hint('You\'re not thirsty.'); return; }
  G.flags.canteen--; G.p.water = Math.min(100, G.p.water + 34); sfx('drink'); toast('💧 Drank from canteen (' + G.flags.canteen + '/5 left)', 'ok'); uiDirty();
}
function drinkHere(amount) {
  G.p.water = Math.min(100, G.p.water + (amount || 40)); sfx('drink');
  if (inv('canteen') && (G.flags.canteen || 0) < 5) { G.flags.canteen = 5; toast('💧 Drank, and filled your canteen', 'ok'); } else toast('💧 Ahh. Fresh water.', 'ok');
  uiDirty();
}

export { hurtPlayer, blackout, eat, quickEat, drinkCanteen, drinkHere };
