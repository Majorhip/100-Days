// The forecast: the next five days in one picture (N, or the Forecast page of the journal). The weather is in icons, right above the hours it is
// for; the tide is a blue wave underneath, on the same clock; the nights are dark. The weather comes true: src/game/time.js decides it ahead.
import { G, R } from '../state.js';
import { tideAt, tideSpeed, tideTable, tideRange, nextBigTide } from '../game/tide.js';
import { weatherAhead } from '../game/time.js';
import { seasonAt } from '../game/season.js';
import { stormSky } from '../game/ending.js';
import { dayName } from '../game/money.js';
import { waterAt, keenAt } from '../game/fishing.js';
import { STORM, FLOOD } from '../data/ending.js';

const DAYS = 5, W = 1000, COL = W / DAYS, TOP = 176, MID = 262, HIGH = 46, H = 392;   // the picture: how wide a day is; where the wave begins, its middle, metres to dots
const ICON = { clear: '☀️', cloudy: '⛅', rain: '🌧️', storm: '⛈️' }, BAD = { clear: 0, cloudy: 1, rain: 2, storm: 3 };
/** the weather the stories bring: the rain on day 4, the first big storm of the wet, and the cyclone once Ray has seen it on his map */
const storySky = (day, hour) => { const q = G.story; if (R.noStory || !q) return null; if (day === 4 && q.week && hour < 9) return 'rain'; if (day === FLOOD && hour >= 13 && hour < 22 && !(q.is && q.is.flood)) return 'storm'; return G.day < STORM.swirl ? null : stormSky(day, hour); };
/** what the weather is for most of these hours; rain or a storm of an hour and a half or more counts first */
function skyOf(ahead, day, from, to) {
  const n = { clear: 0, cloudy: 0, rain: 0, storm: 0 }, base = (day - G.day) * 24 - G.hour;
  for (let h = from; h < to; h += 0.5) { const t = base + h + 0.25; if (t < 0) continue; const s = ahead.find(q => t >= q[1] && t < q[2]); n[storySky(day, h) || (s ? s[0] : G.weather)] += 0.5; }
  if (n.storm >= 1.5) return 'storm'; if (n.rain >= 1.5) return 'rain'; const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return n[best] ? best : null;
}
/** is it a good day for the boat? From the worst of the daylight: 0 good, 1 stay near, 2 stay home */
const boatDay = skies => { const w = Math.max(...skies.slice(0, 2).map(s => s ? BAD[s] : 0)); return w === 3 ? 2 : w === 2 ? 1 : 0; };
const short = h => { let k = Math.round(h * 2) / 2 % 24; const m = k % 1 ? ':30' : '', am = k < 12; k = Math.floor(k) % 12 || 12; return k + m + (am ? ' am' : ' pm'); };
const text = (x, y, s, size, more = '') => '<text x="' + x.toFixed(1) + '" y="' + y + '" font-size="' + size + '" text-anchor="middle" ' + more + '>' + s + '</text>';
function forecastHTML() {
  const ahead = weatherAhead(DAYS * 24), x = (d, h) => (d + h / 24) * COL, y = m => MID - m * HIGH; let s = '';
  for (let d = 0; d < DAYS; d++) {
    const day = G.day + d, skies = [skyOf(ahead, day, 6, 12), skyOf(ahead, day, 12, 18), skyOf(ahead, day, 18, 24)], ok = boatDay(skies), deg = seasonAt(day);
    s += '<rect x="' + x(d, 0) + '" y="0" width="' + COL + '" height="' + H + '" fill="' + (d ? d % 2 ? '#1d4a63' : '#23546f' : '#2d6b7f') + '"/>';
    for (const [a, b] of [[0, 6], [18.5, 24]]) s += '<rect x="' + x(d, a) + '" y="78" width="' + ((b - a) / 24 * COL) + '" height="' + (H - 78) + '" fill="#08182a" opacity=".5"/>';
    s += text(x(d, 12), 27, d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : dayName(day), 24, 'font-weight="bold"') + text(x(d, 12), 52, 'Day ' + day + ' · ' + Math.round(deg.day) + '°' + (tideRange(day) >= 2.45 ? ' 🌕' : ''), 18, 'opacity=".85"');
    skies.forEach((w, i) => { if (!w) return; const at = [9, 15, 21][i]; s += text(x(d, at), 118, i === 2 && w === 'clear' ? '🌙' : ICON[w], i === 2 ? 30 : 40, 'data-sky="' + d + w + '"'); });
    s += text(x(d, 12), 154, '🚤 ' + ['✅', '⚠️', '⛔'][ok], 24);
  }
  let line = ''; for (let i = 0; i <= DAYS * 48; i++) line += (i ? 'L' : 'M') + (i / 48 * COL).toFixed(1) + ' ' + y(tideAt(G.day, i / 2)).toFixed(1);
  s += '<path d="' + line + 'L' + W + ' ' + H + 'L0 ' + H + 'Z" fill="#3f9fd6" opacity=".75"/><path d="' + line + '" fill="none" stroke="#c9ecff" stroke-width="4"/>';
  const now = x(0, G.hour), lab = Math.max(34, now); s += '<line x1="' + now + '" x2="' + now + '" y1="' + TOP + '" y2="' + (H - 8) + '" stroke="#ff6a4a" stroke-width="4"/><rect x="' + (lab - 30) + '" y="' + (H - 30) + '" width="60" height="26" rx="9" fill="#d8431f"/>' + text(lab, H - 11, 'NOW', 18, 'font-weight="bold"');
  for (let d = 0; d < DAYS; d++) {
    for (const t of tideTable(G.day + d)) { const px = Math.max(34, Math.min(W - 34, x(d, t.hour))); s += '<circle cx="' + x(d, t.hour) + '" cy="' + y(t.y) + '" r="6" fill="' + (t.high ? '#fff' : '#ffd98a') + '"/>' + text(px, t.high ? y(t.y) - 14 : y(t.y) + 28, short(t.hour), 17, 'font-weight="bold" class="' + (t.high ? 'hi' : 'lo') + '" fill="' + (t.high ? '#fff' : '#ffe3a6') + '"'); }
    // where the water moves fastest by day, the fish bite best
    let best = null; for (let h = 5.5; h < 18.5; h += 0.25) { const v = Math.abs(tideSpeed(G.day + d, h)); if (!best || v > best[1]) best = [h, v]; } s += text(x(d, best[0]), y(tideAt(G.day + d, best[0])) + 9, '🐟', 28);
    if (d) s += '<line x1="' + x(d, 0) + '" x2="' + x(d, 0) + '" y1="0" y2="' + H + '" stroke="#ffffff55" stroke-width="2"/>';
  }
  const deg = waterAt(seasonAt(G.day).water, 'river', G.hour), keen = keenAt('barra', deg), big = nextBigTide(G.day), when = big === null ? 0 : big - G.day;
  return '<svg id="forecast" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The weather and the tides for five days">' + s + '</svg><div class="fkey"><span>🌊 <b>High</b> = deep water</span><span>🏖️ <b>Low</b> = shallow water</span><span>🐟 Fish bite best</span><span>🚤 ✅ Good boat day &nbsp;⚠️ Stay close &nbsp;⛔ Stay home</span></div>' +
    '<div class="fkey big"><span>🌿 ' + seasonAt(G.day).n + '</span><span>🌡️ River ' + Math.round(deg) + '°</span><span>' + (keen < 0.25 ? '😴 Barra are half asleep' : keen < 0.7 ? '🥱 Barra are waking up' : '🔥 Barra are wide awake') + '</span>' + (big === null ? '' : '<span>🌕 Very big tide: ' + (when === 0 ? 'today' : when === 1 ? 'tomorrow' : 'Day ' + big) + '</span>') + '</div>';
}

export { forecastHTML, skyOf, boatDay };
