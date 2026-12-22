// The counters: Jo's co-op (sell, orders, ice, food, fuel, the skipper's ticket), Old Mick's bait shop, Nev's boat
// shed, and the esky page of your pack. What happens when you click is in src/player/purse.js.
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { GOODS, SHELVES, HELLO, ESKIES, HULLS, MOTORS, FITTINGS, FUEL, TICKET_DAY } from '../data/shop.js';
import { QUIZ, ASK, PASS } from '../data/ticket.js';
import { FISH } from '../data/fish.js';
import { LINES, LURES } from '../data/lures.js';
import { BOATS, MOTOR_SIZES } from '../data/boats.js';
import { sale, worth, dayName, motorDeal, ticketDue } from '../game/money.js';
import { eskyKg, freshWord, freshness } from '../game/esky.js';
import { mayKeep } from '../game/limits.js';
import { weightOf } from '../game/fishing.js';
import { has, sell, handOver, buy, broke, freeBait, buyHull, buyMotor, buyFitting, hasOne, piecesNow, tankRoom, atJetty, buyFuel, clean, throwBack } from '../player/purse.js';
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
    return row(g.e, g.n + (g.many > 1 && g.lure !== 'bait' ? ' ×' + g.many : ''), g.d + (g.lure && g.lure !== 'bait' ? ' <i>' + LURES[g.lure].for + '</i>' : '') + (n ? ' <span class="dim">(you have ' + n + ')</span>' : g.ice && G.ice > 0 ? ' <span class="dim">(ice for ' + Math.ceil(G.ice) + ' hours)</span>' : ''), got ? '<span class="dim">Yours</span>' : btn('buy', id, '$' + g.cost, has(g.cost)), got ? 'owned' : has(g.cost) ? 'can' : ''); }).join('') + '</div>';
}
function coopHTML() {
  const s = sale(G.esky, G.day, G.glut); let h = head('coop', 'Jo', '⚖️ The co-op');
  h += '<div class="cols"><div class="col"><h3>Sell your fish</h3>';
  if (!G.esky.length) h += '<p class="dim">Your esky is empty. The board outside says what everything is worth today.</p>';
  h += '<div class="recipes">' + s.lines.map(l => fishRow(l.q, 0, btn('sellone', G.esky.indexOf(l.q), '$' + worth(l.q, G.day, G.glut), true))).join('') + s.bad.map(q => { const w = mayKeep(q.id, q.cm, []).why; return fishRow(q, 0, '<span class="no">Too ' + w + '</span>'); }).join('') + s.off.map(q => fishRow(q, 0, '<span class="no">Off</span>')).join('') + '</div>';
  if (s.bad.length) h += '<p class="foot">Jo slides ' + (s.bad.length > 1 ? 'those' : 'that one') + ' back. "Wrong size. I didn\'t see it. Ray might."</p>';
  if (s.lines.length) h += '<div class="menu">' + btn('sellall', '', '💰 Sell ' + (s.lines.length > 1 ? 'all ' + s.lines.length : 'it') + ' for $' + s.total, true, true) + '</div>' + (s.lines.length > 2 ? '<p class="foot">Each one of the same kind pays a little less than the last. It gets better again over a few days.</p>' : '');
  if (G.order) { const o = G.order, n = G.esky.filter(q => q.id === o.id && !mayKeep(q.id, q.cm, []).why && freshness(q.age || 0)).length; h += '<h3>📋 Wanted</h3><div class="recipes">' + row(FISH[o.id].e, (o.n - o.got) + ' × ' + FISH[o.id].n + ' for ' + o.who, o.why + ' By ' + (o.by === G.day ? 'today' : dayName(o.by)) + '. Pays <b>$' + o.pay + '</b>' + (o.got ? ' (you\'ve brought ' + o.got + ')' : ''), btn('order', '', 'Hand over', n > 0), n ? 'can' : '') + '</div>'; }
  h += '</div><div class="col"><h3>Buy</h3>' + shelf(SHELVES.coop); const l = tankRoom();
  if (G.own.hp && G.own.tinny) h += '<div class="recipes">' + row('⛽', 'Fuel', l ? (atJetty() ? l + ' litres would fill it. $' + FUEL.toFixed(2) + ' a litre.' : 'Bring the boat round to the jetty first.') : 'The tank is full.', btn('fuelup', '', l ? '$' + Math.ceil(Math.min(l, Math.floor(G.money / FUEL)) * FUEL) : 'Full', l && atJetty() && G.money >= FUEL), l && atJetty() ? 'can' : '') + '</div>';
  h += '<div class="recipes">' + row('🎫', 'Skipper\'s ticket', G.ticket ? 'On the wall behind Jo. She has put it up straight, which means something.' : ticketDue(G.day) ? ASK + ' questions. ' + PASS + ' right and it\'s yours. For motors of 8 hp and up.' : 'You need it for motors of 8 hp and up. Jo has time for it from Day ' + TICKET_DAY + '.', G.ticket ? '<span class="dim">Yours</span>' : btn('ticket', '', 'Ask Jo', ticketDue(G.day) && G.flags.ticketTry !== G.day), G.ticket ? 'owned' : '') + '</div>';
  return h + '</div></div>';
}
const baitHTML = () => head('bait', 'Old Mick', '🦐 Bait and tackle') + (broke() ? '<div class="menu">' + btn('freebait', '', '🦐 "I haven\'t got any money..."', true, true) + '</div>' : '') + shelf(SHELVES.bait);
function shedHTML() {
  let h = head('shed', 'Nev', '🛥️ The boat shed') + '<div class="cols"><div class="col"><h3>Boats</h3><div class="recipes">';
  for (const k in HULLS) { const mine = G.own[k], here = G.boat && G.boat.kind === k, ready = k === 'kayak' || G.own.hp; h += row({ kayak: '🛶', tinny: '🛥️' }[k], BOATS[k].n, mine ? (here ? 'It\'s in the water.' : ready ? 'On the rack, ready to go.' : 'On the rack. It needs a motor.') : HULLS[k].d, mine ? btn('launch', k, here ? 'Bring to the jetty' : 'Put in the water', ready) : btn('hull', k, '$' + HULLS[k].cost, has(HULLS[k].cost)), mine ? 'owned' : has(HULLS[k].cost) ? 'can' : ''); }
  h += '</div></div><div class="col"><h3>Motors for the tinny</h3><div class="recipes">';
  for (const hp of MOTOR_SIZES) { const d = motorDeal(hp, G.own.hp || 0, G.ticket), m = BOATS.tinny.motors[hp]; h += row('⚙️', hp + ' hp', MOTORS[hp].d + ' ' + Math.round(m.v * 3.6) + ' km/h, ' + m.burn + ' litres an hour.' + (d.back && !d.why ? ' <i>$' + d.back + ' off for your old one.</i>' : ''), d.why === 'have' ? '<span class="dim">Yours</span>' : d.why === 'less' ? '<span class="dim">Yours is bigger</span>' : d.why ? '<span class="no">Needs the ticket</span>' : btn('motor', hp, '$' + d.cost, has(d.cost)), d.why === 'have' ? 'owned' : !d.why && has(d.cost) ? 'can' : ''); }
  h += '</div>'; if (G.own.tinny) h += '<h3>Bolted on</h3><div class="recipes">' + Object.keys(FITTINGS).map(id => { const f = FITTINGS[id], mine = (G.own.fit || {})[id]; return row(f.e, f.n, f.d, mine ? '<span class="dim">Yours</span>' : btn('fitting', id, '$' + f.cost, has(f.cost)), mine ? 'owned' : has(f.cost) ? 'can' : ''); }).join('') + '</div>';
  return h + '</div></div><p class="foot">The skipper\'s ticket is Jo\'s department: ask at the co-op.</p>';
}
function eskyHTML() {
  const n = eskyKg(G.esky), cap = ESKIES[G.eskySize].kg;
  let h = '<div class="firebar cold"><div style="width:' + Math.min(100, n / cap * 100) + '%"></div></div><p class="center">' + ESKIES[G.eskySize].n + ': <b>' + kg(n) + '</b> of ' + cap + ' kg · 🧊 ' + (G.ice > 0 ? 'ice for <b>' + Math.ceil(G.ice) + ' hours</b>' : '<b>no ice</b>: fish go off five times faster') + '</p>';
  if (!G.esky.length) return h + '<p class="dim center">Nothing in it but a smell.</p>';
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
      showDialog(['JO: ' + right + ' out of ' + ASK + '. ' + (ok ? 'That\'s a pass.' : 'That\'s not a pass. Come back tomorrow.'), 'JO: ' + (ok ? 'Don\'t look so surprised. I\'m not.' : 'I failed it once myself. If you repeat that, I will deny it.')]); return;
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
  if (a === 'sellall') { const s = sell(); R.shopSay = s.total && R.saleWords && R.saleWords() || (s.total ? '$' + s.total + '. Next.' : 'No.'); }
  else if (a === 'sellone') { const q = G.esky[+id], s = sell(+id); R.shopSay = s.total && R.saleWords && R.saleWords() || (s.total ? (q.cm > FISH[q.id].cm[1] * 1.3 ? 'That\'s a decent fish. I said decent. $' + s.total + '.' : '$' + s.total + '. Mind the scales.') : 'No.'); }
  else if (a === 'order') { const r = handOver(); if (r) R.shopSay = r.paid ? 'They\'ll be pleased. They won\'t say so.' : 'That\'s a start.'; }
  else if (a === 'buy') { ok = buy(id); if (ok && at === 'bait') R.shopSay = 'Good choice. Probably.'; }
  else if (a === 'fuelup') { const l = buyFuel(); if (l) R.shopSay = l + ' litres. Don\'t let me see you out there with a paddle.'; }
  else if (a === 'freebait') { freeBait(); R.shopSay = 'Six prawns. Pay me back with a good story.'; }
  else if (a === 'hull') { ok = buyHull(id); if (ok) { R.shopSay = id === 'kayak' ? 'She\'s at the jetty. Sit still and she\'ll love you.' : G.own.hp ? 'She\'s at the jetty. Bring her back the same shape.' : 'She\'s yours. Needs a motor, unless you\'ve got long arms.'; toast('🎉 <b>You own a ' + BOATS[id].n.toLowerCase() + '!</b>', 'ok', 5000); sfx('quest'); } }
  else if (a === 'motor') { ok = buyMotor(+id); if (ok) { R.shopSay = 'There. Oil it. Talk to it.'; toast('⚙️ <b>' + id + ' hp</b> motor. ' + (G.own.tinny ? 'It\'s on the tinny, at the jetty.' : 'Now you need a hull to put it on.'), 'ok', 5000); } }
  else if (a === 'fitting') { ok = buyFitting(id); if (ok) R.shopSay = 'Four bolts and some swearing. Done.'; }
  else if (a === 'launch') { setBoat(id); R.shopSay = 'At the jetty. Off you go.'; sfx('splash'); }
  else if (a === 'clean') clean(+id); else if (a === 'toss') throwBack(+id);
  else if (a === 'ticket') { closePanel(); quiz(); return true; }
  else return false;
  if (ok === false) R.shopSay = null; renderPanel(); return true;
};

export { coopHTML, baitHTML, shedHTML, eskyHTML, quiz };
