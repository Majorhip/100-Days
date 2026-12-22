// Inventory, tools in hand, worn items, experience and levels.

import '../models/structures.js';   // load order: runs after this
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { ITEMS, HANDS } from '../data/items.js';
import { uiDirty, lootToast, banner, uiFlash } from '../ui/hud.js';


/* =========================================================================
   06_player: inventory, survival meters, movement, tools, targeting, fishing
   ========================================================================= */
const inv = id => G.inv[id] || 0;
function give(id, n = 1, quiet) { G.inv[id] = inv(id) + n; if (!quiet) lootToast(id, n); uiDirty(); }
function take(id, n = 1) { G.inv[id] = Math.max(0, inv(id) - n); if (!G.inv[id]) delete G.inv[id]; uiDirty(); }
function canAfford(cost) { for (const k in cost) if (inv(k) < cost[k]) return false; return true; }
function pay(cost) { for (const k in cost) take(k, cost[k]); }
function bestTool(slot) {
  if (slot === 'hands') return 'hands';
  let best = null, tier = -1;
  for (const id in G.inv) { const t = ITEMS[id] && ITEMS[id].tool; if (t && t.slot === slot && t.tier > tier) { best = id; tier = t.tier; } }
  return best;
}
/** (choosing a tool in a hotbar slot) your tools for a slot, best first */
function slotTools(slot) { if (slot === 'hands') return ['hands']; return Object.keys(G.inv).filter(id => ITEMS[id] && ITEMS[id].tool && ITEMS[id].tool.slot === slot).sort((a, b) => ITEMS[b].tool.tier - ITEMS[a].tool.tier); }
/** the tool a slot holds: the one you picked (G.p.pick, saved only once you pick one), else your best */
function slotTool(slot) { const c = G.p.pick && G.p.pick[slot]; return c && inv(c) > 0 ? c : bestTool(slot); }
/** the next of your tools for a slot (the same slot chosen again); null if you have only one */
function switchTool(slot) {
  const list = slotTools(slot); if (list.length < 2) return null;
  const next = list[(list.indexOf(slotTool(slot)) + 1) % list.length];
  pickTool(next); return next;
}
/** make this tool the one its slot holds, and return the slot (your best tool needs no pick) */
function pickTool(id) {
  if (id === 'hands') return 'hands';
  const slot = ITEMS[id].tool.slot;
  if (id === bestTool(slot)) unpick(slot); else (G.p.pick || (G.p.pick = {}))[slot] = id;
  uiDirty(); return slot;
}
/** every tool you own, hotbar slot by slot, the best of each slot first (the mouse wheel steps through them) */
const allTools = hotbar => hotbar.flatMap(s => bestTool(s) ? slotTools(s) : []);
/** back to your best tool for a slot (a new one crafted, say) */
function unpick(slot) { if (!G.p.pick) return; delete G.p.pick[slot]; if (!Object.keys(G.p.pick).length) delete G.p.pick; }
/** both hands are needed: what you hold goes away, until unstow() (src/player/arms.js) */
function stow() { if (G.p.held === 'hands') return; R.stowed = G.p.held; G.p.held = 'hands'; uiDirty(); }
function unstow() { if (R.stowed && G.p.held === 'hands' && bestTool(R.stowed)) G.p.held = R.stowed; R.stowed = null; uiDirty(); }
function heldId() { return slotTool(G.p.held) || 'hands'; }
function heldDef() { const id = heldId(); return id === 'hands' ? HANDS : ITEMS[id]; }
function wearStat(key, base, better) { let v = base; for (const id in G.inv) { const w = ITEMS[id] && ITEMS[id].wear; if (w && w[key] !== undefined) v = better(v, w[key]); } return v; }
const armorValue = () => wearStat('armor', 0, Math.max);
const xpNeed = l => Math.round(60 + 32 * l * l);
function addXP(n) {
  const p = G.p; p.xp += n;
  while (p.xp >= xpNeed(p.level) && p.level < 30) {
    p.xp -= xpNeed(p.level); p.level++; p.maxHp += 8; p.hp = p.maxHp;
    banner('LEVEL ' + p.level + '!', 'Max health up.'); sfx('levelup'); uiFlash('#ffe066', 0.25);
   
  }
  uiDirty();
}

export { inv, give, take, canAfford, pay, bestTool, slotTools, slotTool, switchTool, pickTool, allTools, unpick, heldId, stow, unstow, heldDef, wearStat, armorValue, xpNeed, addXP };
