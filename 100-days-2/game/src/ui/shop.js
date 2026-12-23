// The counters: Jo's co-op (sell, orders, ice, food, fuel, the skipper's ticket), Old Mick's bait shop, Nev's boat
// shed, and the esky page of your pack. What happens when you click is in src/player/purse.js.
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { GOODS, SHELVES, HELLO, ESKIES, HULLS, MOTORS, FITTINGS, FUEL, TICKET_DAY } from '../data/shop.js';
import { QUIZ, ASK, PASS } from '../data/ticket.js';
import { FISH } from '../data/fish.js';
import { LINES, LURES } from '../data/lures.js';
import { BOATS } from '../data/boats.js';
import { MOTORED, bargeDay, movable, motorOn, onBarge, soldFor, tankOf } from '../game/fleet.js';
import { sale, worth, dayName, motorDeal, ticketDue } from '../game/money.js';
import { eskyKg, freshWord, freshness } from '../game/esky.js';
import { mayKeep } from '../game/limits.js';
import { weightOf } from '../game/fishing.js';
import { has, sell, handOver, buy, broke, freeBait, buyHull, buyMotor, buyFitting, needsTicket, coming, shiftMotor, thirsty, hasOne, snapped, costOf, piecesNow, tankRoom, atJetty, buyFuel, clean, throwBack } from '../player/purse.js';
import { setBoat } from '../player/boat.js';
import { openPanel, renderPanel, closeBtn, showDialog, showChoice, closePanel } from './panels.js';
import { toast } from './hud.js';

const kg = n => (Math.round(n * 10) / 10) + ' kg', off = ok => ok ? '' : ' disabled';
const btn = (a, id, words, ok, big) => '<button data-a="' + a + '" data-id="' + id + '"' + (big ? ' class="big"' : '') + off(ok) + '>' + words + '</button>';
const row = (e, name, small, right, cls = '') => '<div class="rec ' + cls + '"><span class="ric">' + e + '</span><div class="rt"><b>' + name + '</b><div class="rd">' + small + '</div></div>' + right + '</div>';
const head = (id, who, title) => closeBtn + '<h2>' + title + '</h2><p class="hello"><b>' + who + ':</b> "' + (R.shopSay || HELLO[id][G.day % HELLO[id].length]) + '"</p><p class="purse">You have <b>$' + G.money + '</b></p>';
const fishRow = (q, i, right) => row(FISH[q.id].e, FISH[q.id].n, q.cm + ' cm · ' + kg(weightOf(q.id, q.cm)) + ' · ' + freshWord(q), right);

function shelf(ids) {
  return '<div class="recipes">' + ids.map(id => { const g = GOODS[id], got = g.line ? G.box.lines[g.line] : g.esky ? G.eskySize === g.esky : g.one ? hasOne(g) : 0, n = g.lure ? G.box.lures[g.lure] || 0 : g.give ? G.inv[g.give] || 0 : 0;
    return row(g.e, g.n + (g.many > 1 && g.lure !== 'bait' ? ' ×' + g.many : ''), (snapped(id) ? '<b>Snapped!</b> Mick can mend it.' : g.d) + (g.lure && g.lure !== 'bait' ? ' <i>' + LURES[g.lure].for + '</i>' : '') + (n ? ' <span class="dim">(you have ' + n + ')</span>' : g.ice && G.ice > 0 ? ' <span class="dim">(ice for ' + Math.ceil(G.ice) + ' hours)</span>' : ''), got ? '<span class="dim">Yours</span>' : btn('buy', id, (snapped(id) ? 'Mend $' : '$') + costOf(id), has(costOf(id))), got ? 'owned' : has(costOf(id)) ? 'can' : ''); }).join('') + '</div>';
}
function coopHTML() {
  const s = sale(G.esky, G.day, G.glut); let h = head('coop', 'Jo', '⚖️ The co-op');
  h += '<div class="cols"><div class="col"><h3>Sell your fish</h3>';
  if (!G.esky.length) h += '<p class="dim">Your esky is empty. The board outside says what everything is worth today.</p>';
  h += '<div class="recipes">' + s.lines.map(l => fishRow(l.q, 0, btn('sellone', G.esky.indexOf(l.q), '$' + worth(l.q, G.day, G.glut), true))).join('') + s.bad.map(q => { const w = mayKeep(q.id, q.cm, []).why; return fishRow(q, 0, '<span class="no">Too ' + w + '</span>'); }).join('') + s.off.map(q => fishRow(q, 0, '<span class="no">Off</span>')).join('') + '</div>';
  if (s.bad.length) h += '<p class="foot">Jo slides ' + (s.bad.length > 1 ? 'those' : 'that one') + ' back. "Wrong size, so I can\'t buy it. You should have let it go!"</p>';
  if (s.lines.length) h += '<div class="menu">' + btn('sellall', '', '💰 Sell ' + (s.lines.length > 1 ? 'all ' + s.lines.length : 'it') + ' for $' + s.total, true, true) + '</div>' + (s.lines.length > 2 ? '<p class="foot">Each one of the same kind pays a little less than the last. It gets better again over a few days.</p>' : '');
  if (G.order) { const o = G.order, n = G.esky.filter(q => q.id === o.id && !mayKeep(q.id, q.cm, []).why && freshness(q.age || 0)).length; h += '<h3>📋 Wanted</h3><div class="recipes">' + row(FISH[o.id].e, (o.n - o.got) + ' × ' + FISH[o.id].n + ' for ' + o.who, o.why + ' By ' + (o.by === G.day ? 'today' : dayName(o.by)) + '. Pays <b>$' + o.pay + '</b>' + (o.got ? ' (you\'ve brought ' + o.got + ')' : ''), btn('order', '', 'Hand over', n > 0), n ? 'can' : '') + '</div>'; }
  h += '</div><div class="col"><h3>Buy</h3>' + shelf(SHELVES.coop); const l = tankRoom();
  const dr = thirsty(), cost = n => '$' + Math.ceil(Math.min(n, l, Math.floor(G.money / FUEL)) * FUEL), pour = l && atJetty() && G.money >= FUEL;
  if (dr) h += '<div class="recipes">' + row('⛽', 'Fuel for the ' + BOATS[dr].n.toLowerCase(), l ? (atJetty() ? l + ' litres would fill it. $' + FUEL.toFixed(2) + ' a litre.' : 'Bring the boat round to the jetty first.') : 'The tank is full.', (l > 30 ? btn('fuelup', 20, '20 litres ' + cost(20), pour) : '') + btn('fuelup', '', l ? (l > 30 ? 'Fill it ' : '') + cost(l) : 'Full', pour), l && atJetty() ? 'can' : '') + '</div>';
  h += '<div class="recipes">' + row('🎫', 'Skipper\'s ticket', G.ticket ? 'It is on the wall behind Jo. She is proud of you.' : ticketDue(G.day) ? ASK + ' questions. ' + PASS + ' right and it\'s yours. For motors of 8 hp and up.' : 'You need it for motors of 8 hp and up. Jo has time for it from Day ' + TICKET_DAY + '.', G.ticket ? '<span class="dim">Yours</span>' : btn('ticket', '', 'Ask Jo', ticketDue(G.day) && G.flags.ticketTry !== G.day), G.ticket ? 'owned' : '') + '</div>';
  return h + '</div></div>';
}
const baitHTML = () => head('bait', 'Old Mick', '🦐 Bait and tackle') + (broke() ? '<div class="menu">' + btn('freebait', '', '🦐 "I haven\'t got any money..."', true, true) + '</div>' : '') + shelf(SHELVES.bait);
const ICON = { kayak: '🛶', tinny: '🛥️', console: '🚤', reefer: '⛴️' };
function shedHTML() {
  let h = head('shed', 'Nev', '🛥️ The boat shed') + '<div class="cols"><div class="col"><h3>Boats</h3><div class="recipes">';
  const on = k => G.boat && G.boat.kind === k ? G.boat.hp : motorOn(G.own, k), stuck = needsTicket;
  for (const k in HULLS) {
    const mine = G.own[k], here = G.boat && G.boat.kind === k, ready = k === 'kayak' || on(k), can = has(HULLS[k].cost) && !stuck(k);
    h += row(ICON[k], BOATS[k].n, mine ? (coming(k) ? 'Its ' + coming(k).hp + ' hp motor comes on Thursday\'s barge. ' : '') + (here ? 'It\'s in the water.' : ready ? 'On the rack, ready to go.' : 'On the rack. It needs a motor.') : HULLS[k].d, mine ? btn('launch', k, here ? 'Bring to the jetty' : 'Put in the water', ready) : stuck(k) ? '<span class="no">Needs the ticket</span>' : btn('hull', k, '$' + HULLS[k].cost, can), mine ? 'owned' : can ? 'can' : '');
  }
  const yours = MOTORED.filter(k => G.own[k]); if (!yours.includes(R.shedBoat)) R.shedBoat = G.boat && yours.includes(G.boat.kind) ? G.boat.kind : yours[yours.length - 1] || 'tinny'; const B = R.shedBoat, order = coming(B);
  h += '</div></div><div class="col"><h3>Motors for the ' + BOATS[B].n.toLowerCase() + '</h3>' + (yours.length > 1 ? '<div class="tabs">' + yours.map(k => '<button data-a="shedboat" data-id="' + k + '"' + ' class="tab' + (k === B ? ' sel' : '') + '">' + ICON[k] + ' ' + BOATS[k].n + '</button>').join('') + '</div>' : '') + '<div class="recipes">';
  for (const hp of soldFor(B)) {
    const d = motorDeal(hp, on(B), G.ticket), m = BOATS[B].motors[hp], hours = Math.floor(tankOf(G.own, B) / m.burn), can = !d.why && !order && has(d.cost);
    h += row('⚙️', hp + ' hp', MOTORS[hp].d + ' ' + Math.round(m.v * 3.6) + ' km/h, ' + m.burn + ' litres an hour: ' + hours + ' hours on a tank.' + (onBarge(hp) && !d.why ? ' <i>Comes on the barge, ' + (bargeDay(G.day) - G.day > 1 ? 'in ' + (bargeDay(G.day) - G.day) + ' days' : 'tomorrow') + '.</i>' : '') + (d.back && !d.why ? ' <i>$' + d.back + ' off for your old one.</i>' : ''), order && order.hp === hp ? '<span class="dim">On its way</span>' : d.why === 'have' ? '<span class="dim">Yours</span>' : d.why === 'less' ? '<span class="dim">Yours is bigger</span>' : d.why ? '<span class="no">Needs the ticket</span>' : btn('motor', hp, '$' + d.cost, can), d.why === 'have' ? 'owned' : can ? 'can' : '');
  }
  for (const k of order || !G.own[B] ? [] : movable(G.own, B)) if (!coming(k)) h += row('🔧', 'Use the ' + on(k) + ' hp from the ' + BOATS[k].n.toLowerCase(), 'Nev moves it over for free. ' + ((BOATS[B].odd || []).includes(on(k)) ? 'It will be slow: ' : 'It does ') + Math.round(BOATS[B].motors[on(k)].v * 3.6) + ' km/h.', btn('shift', k, 'Move it', true), 'can');
  h += '</div>'; if (yours.length) h += '<h3>Bolted on</h3><div class="recipes">' + Object.keys(FITTINGS).filter(id => G.own.tinny || id === 'electric').map(id => { const f = FITTINGS[id], mine = (G.own.fit || {})[id]; return row(f.e, f.n, f.d, mine ? '<span class="dim">Yours</span>' : btn('fitting', id, '$' + f.cost, has(f.cost)), mine ? 'owned' : has(f.cost) ? 'can' : ''); }).join('') + '</div>';
  return h + '</div></div><p class="foot">You get your skipper\'s ticket from Jo, at the co-op.</p>';
}
function eskyHTML() {
  const size = R.eskyNow(), n = eskyKg(G.esky), cap = ESKIES[size].kg;
  let h = '<div class="firebar cold"><div style="width:' + Math.min(100, n / cap * 100) + '%"></div></div><p class="center">' + ESKIES[size].n + ': <b>' + kg(n) + '</b> of ' + cap + ' kg · 🧊 ' + (G.ice > 0 ? 'ice for <b>' + Math.ceil(G.ice) + ' hours</b>' : '<b>no ice</b>: fish go off five times faster') + '</p>';
  if (!G.esky.length) return h + '<p class="dim center">Your esky is empty. It just smells of fish.</p>';
  h += '<div class="recipes">' + G.esky.map((q, i) => { const p = piecesNow(q), bad = mayKeep(q.id, q.cm, []).why, w = worth(q, G.day, G.glut); return fishRow(q, i, (bad ? '<span class="no">Too ' + bad + '</span>' : w ? '<span class="price">$' + w + '</span>' : '') + btn('clean', i, p ? '🔪 Clean <small>(' + p + (q.smoked ? ' smoked' : ' raw') + ' fish' + (R.byTable() ? ' + frame' : '') + ')</small>' : '🦐 Use as bait', true) + btn('toss', i, '🌊 Throw back', true)); }).join('') + '</div>';
  return h + '<p class="foot">Prices are what Jo pays today. A cleaned fish can be cooked, but not sold.' + (R.byTable() ? ' <b>At your cleaning table: one more piece, and the frame.</b>' : '') + '</p>';
}

/* ---------- the skipper's ticket ---------- */
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function quiz() {
  const qs = shuffle(QUIZ).slice(0, ASK); let right = 0;
  const ask = i => {
    if (i >= qs.length) {
      const ok = right >= PASS; G.flags.ticketTry = G.day; if (ok) { G.ticket = 1; sfx('quest'); toast('🎫 <b>You have your skipper\'s ticket!</b>', 'ok', 6000); }
      showDialog(['JO: ' + right + ' out of ' + ASK + '. ' + (ok ? 'You passed!' : 'Sorry, you didn\'t pass. Try again tomorrow!'), 'JO: ' + (ok ? 'I knew you could do it. Now you can drive a boat with a bigger motor.' : 'Don\'t worry. I failed it the first time, too. Don\'t tell anybody.')]); return;
    }
    showChoice('🎫 ' + (i + 1) + ' of ' + ASK + ': ' + qs[i][0], shuffle([qs[i][1], ...qs[i][2]]).map(a => [a, '', () => { if (a === qs[i][1]) { right++; sfx('quest'); } else sfx('deny'); ask(i + 1); }]));
  };
  ask(0);
}

/* ---------- opening and clicking (src/ui/panels.js asks these) ---------- */
const PAGES = { coop: coopHTML, bait: baitHTML, shed: shedHTML, esky: eskyHTML };
/** words: something to say instead of the usual hello */
R.openShop = (id, words) => { R.shopSay = words || null; openPanel('shop', { id }); };
R.say = (lines, cb) => showDialog(lines, cb);
R.shopPage = id => PAGES[id]();
R.shopClick = (a, id) => {
  const at = R.panelArg && R.panelArg.id; R.shopSay = null; let ok = true;
  if (a === 'sellall') { const s = sell(); R.shopSay = s.total && R.saleWords && R.saleWords() || (s.total ? '$' + s.total + ' for the lot! Thank you.' : 'Sorry! Not those.'); }
  else if (a === 'sellone') { const q = G.esky[+id], s = sell(+id); R.shopSay = s.total && R.saleWords && R.saleWords() || (s.total ? (q.cm > FISH[q.id].cm[1] * 1.3 ? 'Wow, that\'s a BIG one! Here\'s $' + s.total + '.' : '$' + s.total + '. Nice fish!') : 'Sorry! Not that one.'); }
  else if (a === 'order') { const r = handOver(); if (r) R.shopSay = r.paid ? 'That\'s all of them! They\'ll be so happy.' : 'That\'s a good start. They need a few more.'; }
  else if (a === 'buy') { ok = buy(id); if (ok && at === 'bait') R.shopSay = 'Good choice! The fish will like that.'; }
  else if (a === 'fuelup') { const l = buyFuel(+id || Infinity); if (l) R.shopSay = l + ' litres. Now you won\'t have to paddle home.'; }
  else if (a === 'freebait') { freeBait(); R.shopSay = 'Here are six prawns, for free. We all run out of money sometimes.'; }
  else if (a === 'hull') { ok = buyHull(id); if (ok) { R.shopSay = id === 'kayak' ? 'Your kayak is at the jetty. Sit still, or you\'ll get wet!' : motorOn(G.own, id) ? 'Your boat is at the jetty. Please don\'t bend her.' : 'She\'s all yours! Now you need a motor. Or very long arms.'; R.shedBoat = BOATS[id].paddle ? R.shedBoat : id; toast('🎉 <b>You own a ' + BOATS[id].n.toLowerCase() + '!</b>', 'ok', 5000); sfx('quest'); } }
  else if (a === 'shedboat') R.shedBoat = id;
  else if (a === 'shift') { ok = shiftMotor(id, R.shedBoat); if (ok) R.shopSay = 'Done! Your motor is on this boat now.'; }
  else if (a === 'motor') { ok = buyMotor(+id, R.shedBoat); if (ok && coming(R.shedBoat)) R.shopSay = 'I\'ve ordered it for you. It comes on the barge, on Thursday.'; else if (ok) { R.shopSay = 'It\'s all yours! Look after it. I give all my motors names.'; toast('⚙️ <b>' + id + ' hp</b> motor. ' + (G.own.tinny ? 'It\'s on the ' + BOATS[R.shedBoat].n.toLowerCase() + ', at the jetty.' : 'Now you need a hull to put it on.'), 'ok', 5000); } }
  else if (a === 'fitting') { ok = buyFitting(id); if (ok) R.shopSay = 'Done! That took four bolts and one sore thumb.'; }
  else if (a === 'launch') { setBoat(id); R.shopSay = 'Your boat is at the jetty. Have fun!'; sfx('splash'); }
  else if (a === 'clean') clean(+id); else if (a === 'toss') throwBack(+id);
  else if (a === 'ticket') { closePanel(); quiz(); return true; }
  else return false;
  if (ok === false) R.shopSay = null; renderPanel(); return true;
};

export { coopHTML, baitHTML, shedHTML, eskyHTML, quiz };
