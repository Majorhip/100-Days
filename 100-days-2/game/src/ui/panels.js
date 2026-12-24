// Panels: pack, crafting, building, fire, chest, journal, messages, dialogue, endings.

import './map.js';   // load order: runs after this
import { dist2 } from '../core/math.js';
import { $ } from './dom.js';
import { G, R } from '../state.js';
import { audioInit, sfx } from '../audio/audio.js';
import { ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { LURES, RIGS } from '../data/lures.js';
import { BUILD_BY_ID } from '../data/buildings.js';
import { TIPS } from '../data/text.js';
import { inv, give, take, canAfford, pay, bestTool, pickTool, unpick, wearStat, armorValue, addXP } from '../player/inventory.js';
import { eat, drinkCanteen } from '../player/health.js';
import { refreshViewModel } from '../player/viewmodel.js';
import { stopFishing } from '../player/fishing.js';
import { lockPointer } from '../input/keyboard.js';
import { startBuild, cancelBuild } from '../build/placement.js';
import { lightFire, addFuel } from '../build/use.js';
import { nearestFlame } from '../build/update.js';
import { tipOnce } from '../ui/tips.js';
import { uiDirty, icon, esc, hint, toast } from './hud.js';
import { renderMap } from './map.js';
import { helpHTML, settingsHTML, bindSetting } from './settings.js';
import { saveGame } from '../save.js';
import { tx, goFullscreen } from '../input/touch.js';
import { forecastHTML } from './forecast.js';
import { seasonNews } from '../game/season.js';
import { notesHTML } from './story.js';   // Things I've seen
import { fishHTML, tackleHTML } from './fishing.js';   // the Fish page, the tackle box

/* ---------- panels ---------- */
function openPanel(name, arg, opts) {
  if (R.build && name !== 'pause') cancelBuild();
  if (R.fish) stopFishing();
  R.panel = name; R.panelArg = arg; R.panelNext = null; R.panelOnClose = opts && opts.onClose;
  R.keys = {}; R.mouseDown = false; if (R.touchReset) R.touchReset();
  $('panel').className = 'on p_' + name; R.panelOpenT = performance.now(); renderPanel();
  if (document.pointerLockElement) document.exitPointerLock();
  sfx('click');
}
function closePanel() {
  if (!R.panel) return;
  const cb = R.panelOnClose; R.panelOnClose = null; R.panelNext = null;
  $('panel').className = ''; R.panel = null; R.panelArg = null; R.closedAt = R.t;
  if (cb) cb();
  if (!R.panel && R.started) lockPointer();
}
const closeBtn = '<button class="x" data-a="close">✕</button>';
function stationNear(type) {
  const p = G.p;
  if (type === 'fire') return !!nearestFlame(p.x, p.z, 4.5, true);
  for (const s of G.structures) if (s.k === type && dist2(s.x, s.z, p.x, p.z) < 4.5) return true;
  return false;
}
const STATION_NAME = { fire: 'a lit Campfire' };
function costHTML(cost) { return Object.keys(cost).map(k => '<span class="cost ' + (inv(k) >= cost[k] ? 'ok' : 'no') + '" title="' + ITEMS[k].n + '">' + icon(k) + ' ' + inv(k) + '/' + cost[k] + '</span>').join(''); }
function itemSlot(id, n, act) { const d = ITEMS[id]; return '<div class="item" data-a="' + act + '" data-id="' + id + '" style="' + (d.bg ? 'background:linear-gradient(180deg,' + d.bg + '55,#0004)' : '') + '"><span class="ic">' + d.e[0] + '</span><span class="n">' + (n > 1 ? n : '') + '</span><div class="tip"><b>' + d.n + '</b><br>' + d.d + '</div></div>'; }
const ITEM_ORDER = Object.keys(ITEMS);
const PACK_GROUPS = [['tools', '🪓 Tools', 'click to hold'], ['food', '🍗 Food and medicine', 'click to eat'], ['mat', '🪵 Materials', 'for crafting and building']];
function packGroup(id) { const d = ITEMS[id]; return d.tool || id === 'canteen' ? 'tools' : d.food ? 'food' : 'mat'; }
const CRAFT_GROUPS = [['tackle', '🎣 Tackle'], ['tools', '🪓 Tools'], ['supp', '🎒 Supplies']];
function craftGroup(id) { const d = ITEMS[id]; return !d || id === 'hook' || id === 'berley' || id === 'pot' || id === 'castnet' ? 'tackle' : d.tool ? 'tools' : 'supp'; }
/** what a recipe makes: its name, picture and a line about it. Tackle goes in the box, not the pack (src/data/recipes.js) */
const STRIPS = { n: 'Bait strips', e: ['🥓'], d: 'Cut from a frame. Fish take them like prawns.' };
const makes = r => r.lure ? { n: LURES[r.id].n, e: [LURES[r.id].e], d: LURES[r.id].for } : r.rig ? { n: RIGS[r.id].n, e: [RIGS[r.id].e], d: RIGS[r.id].d } : r.bait ? STRIPS : ITEMS[r.id];
const BUILD_GROUPS = [['🔥 Survival', ['campfire', 'shelter', 'swag', 'bed', 'collector', 'tank', 'garden', 'torchpost']], ['🎣 Fishing camp', ['table', 'smokehouse', 'baittank', 'landing', 'chest', 'flag']], ['🏠 Cabin pieces', ['floor', 'wall', 'door', 'screen', 'sdoor', 'roof']]];
const INV_TABS = [['inv', '🎒 Pack', 'TAB', 'What you are carrying'], ['craft', '🛠️ Craft', 'C', 'Make tools and gear to carry'], ['build', '🏠 Build', 'B', 'Place things in the world — fires, shelters, walls'], ['esky', '🧊 Esky', 'K', 'Your catch: sell it to Jo, or clean it to cook']];
function invTabs(P) {
  const cur = INV_TABS.find(t => t[0] === P);
  return '<div class="tabs bigtabs">' + INV_TABS.map(t => '<button class="tab ' + (t[0] === P ? 'sel' : '') + '" data-a="ptab" data-id="' + t[0] + '">' + t[1] + (R.touch ? '' : ' <kbd>' + t[2] + '</kbd>') + '</button>').join('') + '</div><p class="tabsub">' + cur[3] + '</p>';
}
function switchInvTab(t) { if (R.panel === t) { closePanel(); return; } R.panel = t; $('panel').className = 'on p_' + t; renderPanel(); sfx('click'); }
function renderPanel() {
  const box = $('panelBox'), P = R.panel, p = G.p; let h = '';
  if (P === 'inv' || P === 'craft' || P === 'build' || P === 'esky') h += closeBtn + invTabs(P);
  if (P === 'esky') h += R.shopPage('esky');   // (R.shopPage, R.shopClick: src/ui/shop.js)
  if (P === 'shop') h += R.shopPage(R.panelArg.id);
  if (P === 'inv') {
    const items = ITEM_ORDER.filter(id => inv(id) > 0);
    if (R.touch && R.invInfo && ITEMS[R.invInfo]) h += '<div class="invinfo">' + ITEMS[R.invInfo].e[0] + ' <b>' + ITEMS[R.invInfo].n + '</b> — ' + ITEMS[R.invInfo].d + '</div>';
    if (!items.length) h += '<p class="dim">Your pack is empty! Pick things up with <kbd>E</kbd>.</p>';
    h += '<div class="pgroups">';
    for (const [gid, gname, tipTxt] of PACK_GROUPS) {
      const ids = items.filter(id => packGroup(id) === gid); if (!ids.length) continue;
      h += '<div class="grp"><h4>' + gname + ' <span>' + tipTxt + '</span></h4><div class="grid">' + ids.map(id => itemSlot(id, inv(id), 'use')).join('') + '</div></div>';
    }
    h += '</div>';
    const wr = []; if (armorValue()) wr.push('🛡️ ' + Math.round(armorValue() * 100) + '% armour'); 
    if (wr.length) h += '<p class="gear">You are wearing: ' + wr.join(' &nbsp; ') + '</p>';
    h += '<p class="foot">Want to make something? Open <b>🛠️ Craft</b> <kbd>C</kbd> for tools and gear, or <b>🏠 Build</b> <kbd>B</kbd> for things you place in the world.</p>';
  } else if (P === 'craft') {
    h += '<div class="rgrid">';
    for (const [gid, gname] of CRAFT_GROUPS) {
      const list = RECIPES.filter(r => r.station !== 'fire' && craftGroup(r.id) === gid).map(r => {
        const d = makes(r), near = !r.station || stationNear(r.station), owned = r.rig ? !!G.box.rigs[r.id] : d.tool && bestTool(d.tool.slot) && ITEMS[bestTool(d.tool.slot)].tool.tier >= d.tool.tier;
        return { r, d, near, owned, can: near && canAfford(r.cost) && !(r.rig && owned) };
      }).sort((x, y) => (y.can - x.can) || (x.owned - y.owned) || (y.near - x.near));
      h += '<div class="grp"><h4>' + gname + '</h4><div class="recipes">';
      for (const { r, d, near, owned, can } of list)
        h += '<div class="rec ' + (can ? 'can' : '') + (owned ? ' owned' : '') + '"><span class="ric">' + d.e[0] + '</span><div class="rt"><b>' + d.n + (r.n || r.bait ? ' ×' + (r.n || r.bait) : '') + '</b>' + (owned ? ' <span class="dim">(' + (r.rig ? 'you know this one: press Q' : 'you have one') + ')</span>' : r.lure && G.box.lures[r.id] ? ' <span class="dim">(you have ' + G.box.lures[r.id] + ')</span>' : '') + '<div class="rd">' + d.d + '</div><div>' + costHTML(r.cost) + '</div></div><button data-a="craft" data-id="' + r.id + '" ' + (can ? '' : 'disabled') + '>Make</button></div>';
      h += '</div></div>';
    }
    h += '</div><p class="foot">🍳 Cooking happens at a lit campfire — look at the fire and press <kbd>E</kbd>.</p>';
  } else if (P === 'build') {
    h += '<div class="bgroups">';
    for (const [gname, ids] of BUILD_GROUPS) {
      h += '<div class="grp"><h4>' + gname + '</h4><div class="bgrid">';
      for (const id of ids) { const b = BUILD_BY_ID[id], can = canAfford(b.cost); h += '<div class="bcard ' + (can ? 'can' : '') + '" data-a="build" data-id="' + b.id + '"><div class="bic">' + b.e[0] + '</div><b>' + b.n + '</b><div class="rd">' + b.d + '</div><div>' + costHTML(b.cost) + '</div></div>'; }
      h += '</div></div>';
    }
    h += '</div><p class="foot">Click a card, then point where it should go and click to place it. Floors, walls and roofs snap together — build a real cabin! <kbd>X</kbd> takes things apart (you get half back).</p>';
  } else if (P === 'fire') {
    const s = R.panelArg, d = s.d;
    h += closeBtn + '<h2>🔥 Campfire</h2><div class="firebar"><div style="width:' + (d.fuel / 12 * 100) + '%"></div></div><p class="center">' + (d.lit ? 'Burning — <b>' + d.fuel.toFixed(1) + ' hours</b> of fuel left' : d.fuel > 0 ? 'Fuel ready (' + d.fuel.toFixed(1) + 'h). Light it!' : 'The fire pit is empty. Add fuel first.') + '</p>';
    h += '<div class="row center"><button data-a="fuel" data-id="stick" ' + (inv('stick') ? '' : 'disabled') + '>+ 🥢 Stick <small>(¾ h) · ' + inv('stick') + '</small></button><button data-a="fuel" data-id="wood" ' + (inv('wood') ? '' : 'disabled') + '>+ 🪵 Wood <small>(3 h) · ' + inv('wood') + '</small></button>' + (d.lit ? '' : '<button class="big" data-a="light" ' + (d.fuel > 0 ? '' : 'disabled') + '>🔥 Light it</button>') + '</div>';
    h += '<h3>🍳 Cooking</h3>' + (d.lit ? '' : '<p class="dim center">Light the fire to cook.</p>') + '<div class="recipes">';
    for (const r of RECIPES.filter(r => r.station === 'fire')) { const can = d.lit && canAfford(r.cost), it = ITEMS[r.id]; h += '<div class="rec ' + (can ? 'can' : '') + '"><span class="ric">' + it.e[0] + '</span><div class="rt"><b>' + it.n + '</b><div class="rd">' + it.d + '</div><div>' + costHTML(r.cost) + '</div></div><button data-a="craft" data-id="' + r.id + '" ' + (can ? '' : 'disabled') + '>Cook</button><button data-a="cookall" data-id="' + r.id + '" ' + (can ? '' : 'disabled') + '>All</button></div>'; }
    if (!inv('rawfish') && G.esky.length) h += '<p class="center">🧊 There ' + (G.esky.length > 1 ? 'are ' + G.esky.length + ' fish' : 'is a fish') + ' in your esky: press <kbd>K</kbd> to clean one, then cook it here.</p>';
    h += '</div><p class="foot">Cooked food fills you up much more than raw. Rain puts out fires without a roof.</p>';
  } else if (P === 'smoke') h += R.smokePage(R.panelArg);   // (src/ui/camp.js)
  else if (P === 'chest') {
    const s = R.panelArg, ci = s.d.items, mine = ITEM_ORDER.filter(id => inv(id) > 0 && !ITEMS[id].story), stored = ITEM_ORDER.filter(id => ci[id] > 0);
    h += closeBtn + '<h2>📦 Storage Chest</h2><div class="cols"><div class="col"><h3>Your pack <button class="mini" data-a="depositall">Store all materials ➜</button></h3><div class="grid">' + (mine.map(id => itemSlot(id, inv(id), 'put')).join('') || '<p class="dim">Empty</p>') + '</div></div>';
    h += '<div class="col"><h3>In the chest <button class="mini" data-a="takeall">⬅ Take all</button></h3><div class="grid">' + (stored.map(id => itemSlot(id, ci[id], 'get')).join('') || '<p class="dim">Empty</p>') + '</div></div></div><p class="foot">Click an item to move it. Things in chests are safe if you black out.</p>';
  } else if (P === 'journal') {
    const tab = R.jTab || 'fish';
    h += closeBtn + '<h2>📓 Journal</h2><div class="tabs">' + [['notes', '📝 Things I\'ve seen'], ['wild', '🐾 Animals'], ['fish', '🐟 Fish'], ['tides', '🌤️ Forecast'], ['stats', '📊 Stats'], ['help', '❓ How to play']].map(t => '<button class="tab ' + (tab === t[0] ? 'sel' : '') + '" data-a="jtab" data-id="' + t[0] + '">' + t[1] + '</button>').join('') + '</div><div class="jbody">';
    if (tab === 'notes') h += notesHTML();
    if (tab === 'wild') h += R.bookHTML();
    if (tab === 'fish') h += fishHTML();
    if (tab === 'tides') h += forecastHTML();
    if (tab === 'stats') { const st = G.stats; h += '<table class="stats">' + [['📅 Day', G.day + ' / 100'], ['⭐ Level', p.level], ['🌳 Trees chopped', st.wood], ['🐟 Fish caught', st.fish], ['💰 Money earned', '$' + (st.earned || 0)], ['🔨 Things built', st.built], ['🛠️ Things crafted', st.crafted], ['👣 Distance walked', (st.dist / 1000).toFixed(1) + ' km'], ['🕸️ Old nets cleared', st.cleared || 0], ['💫 Blackouts', st.blackouts]].map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</table>' + R.skillsHTML(); }
    if (tab === 'help') h += helpHTML();
    h += '</div>';
  } else if (P === 'tackle') h += closeBtn + tackleHTML();
  else if (P === 'map') { box.innerHTML = closeBtn; const d = document.createElement('div'); box.appendChild(d); renderMap(d); bindPanel(box); box.onclick = null; return; }
  else if (P === 'pause') {
    h += '<h2>⏸️ Paused</h2><div class="menu"><button class="big" data-a="close">▶ Keep playing</button></div>' + settingsHTML() + '<div class="menu">' + (R.touch && (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) ? '<button data-a="fs">⛶ Full screen</button>' : '') + '<button data-a="save">💾 Save game</button><button data-a="export">📤 Export save</button><button data-a="import">📥 Import save</button><button data-a="quit">🏠 Save and quit to title</button></div><p class="foot">Your game also saves automatically every time you sleep.</p>';
  } else if (P === 'msg') {
    const a = R.panelArg; h += '<h2>' + a.t + '</h2><div class="msg">' + a.html + '</div><div class="menu"><button class="big" data-a="next">' + (a.btn || 'OK') + '</button></div>'; R.panelNext = () => closePanel();
  } else if (P === 'note') {
    const a = R.panelArg; h += '<div class="paper"><h2>' + esc(a.t) + '</h2><div class="pbody">' + esc(a.body).replace(/\n/g, '<br>') + '</div></div><div class="menu"><button class="big" data-a="next">Close</button></div>'; R.panelNext = () => closePanel();
  } else if (P === 'dialog') {
    const a = R.panelArg, line = a.lines[a.i], who = line.match(/^([A-Z]{2,}):\s*/);
    h += '<div class="dlg">' + (who ? '<div class="who">' + who[1] + '</div>' : '') + '<div class="line">' + esc(who ? line.slice(who[0].length) : line) + '</div><div class="dnext">' + (a.i + 1 < a.lines.length ? 'Click or press E ▶' : 'Click or press E ✔') + '</div></div>';
    R.panelNext = () => { a.i++; if (a.i < a.lines.length) { renderPanel(); sfx('click'); } else closePanel(); };
  } else if (P === 'ask') {   // a name to type
    const a = R.panelArg; h += '<h2>' + a.q + '</h2><div class="menu"><input id="askIn" maxlength="14" autocomplete="off" spellcheck="false" placeholder="' + esc(a.hint || '') + '"><button class="big" data-a="asked">OK</button></div>';
  } else if (P === 'choice') {
    const a = R.panelArg; h += '<h2>' + a.q + '</h2><div class="choices">' + a.opts.map((o, i) => '<div class="choice" data-a="choose" data-id="' + i + '"><b>' + o[0] + '</b><small>' + o[1] + '</small></div>').join('') + '</div>';
  } else if (P === 'morning') {
    const a = R.panelArg; h += '<div class="morning"><div class="mday">DAY ' + G.day + '</div><div class="msub">' + a.sub + '</div><ul>' + a.lines.map(l => '<li>' + l + '</li>').join('') + '</ul><div class="tipbox">💡 ' + a.tip + '</div></div><div class="menu"><button class="big" data-a="next">' + (G.hour >= 5 && G.hour < 11 ? '☀️ Start the day' : '👋 Get up') + '</button></div>'; R.panelNext = () => closePanel();
  }
  box.innerHTML = tx(h); bindPanel(box); if (P === 'ask') askBox($('askIn'), () => panelAction('asked'));
  box.onclick = P === 'dialog' ? () => { if (performance.now() - (R.panelOpenT || 0) < 300) return; if (R.panelNext) R.panelNext(); } : null;
}
function bindPanel(box) {
  box.querySelectorAll('[data-a]').forEach(el => { if (el.dataset.a === 'set') { bindSetting(el); return; } el.onclick = e => { e.stopPropagation(); if (performance.now() - (R.panelOpenT || 0) < 300) return; panelAction(el.dataset.a, el.dataset.id, el); }; });
}
function panelAction(a, id, el) {
  audioInit();
  const s = R.panelArg; if (R.shopClick(a, id) || R.bookClick(a, id) || R.panel === 'smoke' && R.smokeClick(a, id)) return;
  switch (a) {
    case 'close': closePanel(); break;
    case 'next': if (R.panelNext) R.panelNext(); else closePanel(); break;
    case 'use': {
      const d = ITEMS[id]; R.invInfo = id;
      if (d.food) { eat(id); renderPanel(); }
      else if (d.tool) { G.p.held = pickTool(id); refreshViewModel(); closePanel(); }   // (pickTool:) this tool, not just the best of its kind
      else if (id === 'canteen') { drinkCanteen(); renderPanel(); }
      else if (id === 'berley') { closePanel(); R.useBerley(); }
      else if (id === 'pot') { closePanel(); R.usePot(); }
      else if (id === 'castnet') { closePanel(); R.useNet(); }
      else { if (R.touch) renderPanel(); else hint(d.d); }
      break;
    }
    case 'craft': case 'cookall': craft(id, a === 'cookall'); break;
    case 'build': { const b = BUILD_BY_ID[id]; if (!canAfford(b.cost)) { sfx('deny'); el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); return; } closePanel(); startBuild(id); break; }
    case 'fuel': addFuel(s, id); renderPanel(); break;
    case 'light': lightFire(s); renderPanel(); break;
    case 'put': { const n = inv(id); take(id, n); s.d.items[id] = (s.d.items[id] || 0) + n; if (ITEMS[id].tool && G.p.held === ITEMS[id].tool.slot && !bestTool(G.p.held)) G.p.held = 'hands'; refreshViewModel(); sfx('click'); renderPanel(); break; }
    case 'get': give(id, s.d.items[id], true); delete s.d.items[id]; sfx('click'); renderPanel(); break;
    case 'depositall': for (const k of ITEM_ORDER) { const d = ITEMS[k]; if (inv(k) && !d.tool && !d.wear && !d.story && !d.food && k !== 'canteen') { s.d.items[k] = (s.d.items[k] || 0) + inv(k); delete G.inv[k]; } } uiDirty(); sfx('click'); renderPanel(); break;
    case 'takeall': for (const k in s.d.items) give(k, s.d.items[k], true); s.d.items = {}; sfx('click'); renderPanel(); break;
    case 'lure': case 'line': case 'rig': if (!G.box[a + 's'][id]) { sfx('deny'); hint(a === 'rig' ? 'You don\'t know that one yet. Make it once: press <b>C</b>.' : 'You haven\'t got one of those. <b>Old Mick</b> sells them.'); break; } G.tackle[a] = id; sfx('click'); renderPanel(); break;
    case 'jtab': R.jTab = id; renderPanel(); break;
    case 'ptab': switchInvTab(id); break;
    case 'mapall': R.mapAll = !R.mapAll; renderPanel(); break;
    case 'asked': { const v = cleanName($('askIn').value) || s.hint; R.panelOnClose = null; closePanel(); s.then(v); break; }
    case 'season': R.showSeason(() => { R.jTab = 'notes'; openPanel('journal'); }); break;   // (src/ui/season.js)
    case 'recipe': R.showRecipe(() => { R.jTab = 'notes'; openPanel('journal'); }); break;   // (src/world/story.js)
    case 'choose': { const o = s.opts[+id]; R.panelOnClose = null; closePanel(); o[2](); break; }
    case 'save': saveGame(); toast('💾 Game saved', 'ok'); break;
    case 'quit': saveGame(); location.reload(); break;
    case 'fs': goFullscreen(); break;
  }
}
function craft(id, all) {
  const r = RECIPES.find(q => q.id === id); if (!r) return;
  let made = 0;
  do {
    if (r.station && !stationNear(r.station)) { hint('You need to be next to ' + STATION_NAME[r.station] + '.'); sfx('deny'); break; }
    if (!canAfford(r.cost)) { if (!made) { hint('Not enough materials.'); sfx('deny'); } break; }
    if (r.rig && G.box.rigs[id]) break;
    pay(r.cost); made++; if (r.lure) { G.box.lures[id] = (G.box.lures[id] || 0) + 1; G.box.mine[id] = (G.box.mine[id] || 0) + 1; R.practise('lure'); } else if (r.rig) { G.box.rigs[id] = 1; G.tackle.rig = id; } else if (r.bait) G.box.lures.bait = (G.box.lures.bait || 0) + r.bait; else give(id, r.n || 1, true);
    G.stats.crafted++; addXP(r.xp || 3);
    if (r.station === 'fire') G.stats.cooked++;
  } while (all && made < 30);
  if (!made) return;
  const d = makes(r); sfx(r.station === 'fire' ? 'sizzle' : 'craft');
  toast((r.station === 'fire' ? '🍳 Cooked ' : '🔨 Made ') + d.e[0] + ' ' + d.n + (made * (r.n || 1) > 1 ? ' ×' + made * (r.n || 1) : ''), 'ok', 2500);
 
  if (d.tool) { const best = bestTool(d.tool.slot); if (best === id) { unpick(d.tool.slot); G.p.held = d.tool.slot; refreshViewModel(); } }   // (unpick:) a new best tool replaces a picked one
  if (d.wear) toast('You are now wearing the ' + d.n + '.', 'ok', 3000);
  if (id === 'axe') tipOnce('axe', 'Your axe is in hotbar slot <b>2</b>. Walk up to a tree and left click!');
  if (id === 'torch') tipOnce('torch', 'Press <b>T</b> any time to hold your torch.');
  if (id === 'canteen') { G.flags.canteen = G.flags.canteen || 0; tipOnce('canteen', 'Fill your canteen at any water with <b>E</b>, then drink with <b>G</b>.'); }
  renderPanel();
}
function showMessage(t, html, cb, btn) { openPanel('msg', { t, html, btn }, { onClose: cb }); }
function showNote(t, body) { openPanel('note', { t, body }); }
function showDialog(lines, cb) { openPanel('dialog', { lines, i: 0 }, { onClose: cb }); }
function showChoice(q, opts, first) { openPanel('choice', { q, opts }, first ? { onClose: opts[0][2] } : undefined); }   // first: closing it is the same as the first answer
/** letters, numbers, spaces and a few marks; no more than 14 */
const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} '.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
/** typing in a box must not walk, or open the pack */
function askBox(el, enter) { for (const t of ['keydown', 'keyup']) el.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.code === 'Enter') enter(); }); setTimeout(() => el.focus(), 60); }
/** ask for a name; hint is what it will be if nothing is typed */
function showAsk(q, hint, then) { openPanel('ask', { q, hint, then }, { onClose: () => then(hint) }); }
function showMorningReport(cb) {
  const p = G.p, r = R.report, lines = [];
  const hp = ' Health: <b>' + Math.ceil(p.hp) + '/' + p.maxHp + '</b>', news = G.day !== r.day && seasonNews(G.day);
  lines.push((r.kind === 'bed' ? '🛏️ You slept in your bed.' : r.kind === 'ground' ? '😴 You fell asleep where you were. The ground is not a good bed.' : r.kind === 'swag' ? '🛌 You slept in your swag, under the stars.' : '⛺ You slept in your shelter.') + (r.hut ? ' <b>Your hut is a good place to sleep.</b>' : '') + hp); if (r.bites > 0) lines.push(r.hut ? '🦟 Mosquitoes came in the doorway. Build a <b>Screen Door</b>.' : '🦟 The mosquitoes had dinner. It was you. A <b>fire</b>, a <b>swag</b> or a <b>hut with fly screens</b> keeps them off.'); if (r.smoked) lines.push('💨 Your smoked fish is ready.'); if (news) lines.push(news);
  if (p.food < 30) lines.push('🍗 Your tummy is rumbling. <b>Eat something soon!</b>');
  if (p.water < 30) lines.push('💧 You are very thirsty. <b>Find water!</b>');
  if (r.fireRain) lines.push('🌧️ Rain put your campfire out. Build a <b>Thatch Roof</b> over it.');
  else if (r.fireOut) lines.push('🔥 Your campfire burned out in the night.');
  if (G.weather === 'rain' || G.weather === 'storm') lines.push('🌧️ It\'s raining.');
  const left = 100 - G.day;
  openPanel('morning', { sub: left > 1 ? left + ' days to go' : left === 1 ? 'One day to go' : left === 0 ? 'You made it to Day 100!' : 'No hurry', lines, tip: TIPS[G.day % TIPS.length] }, { onClose: cb });
}

R.choose = (q, opts) => showChoice(q, opts);
R.openTackle = () => { if (R.started && !R.panel && !R.cinematic && !R.sleeping) openPanel('tackle'); };

export { cleanName, askBox, showAsk, openPanel, closePanel, closeBtn, stationNear, STATION_NAME, costHTML, itemSlot, ITEM_ORDER, PACK_GROUPS, packGroup, CRAFT_GROUPS, craftGroup, BUILD_GROUPS, INV_TABS, invTabs, switchInvTab, renderPanel, bindPanel, panelAction, craft, showMessage, showNote, showDialog, showChoice, showMorningReport };
