// The tide: how high the sea stands, from the day and the hour alone, so it never needs saving.
// Pure rules: plain values in, results out. Height 0 is the average sea, in metres.
//
// Three waves added together, as in a real tide table (BUILD-NOTES.md, step 2):
//   moon   two highs and two lows a day, each about 50 minutes later than the day before
//   sun    in step with the moon every 14.8 days: a week of big tides, then a week of small ones
//   daily  makes one high of the day higher than the other
const WAVES = [{ h: 0.80, hrs: 12.4206 }, { h: 0.42, hrs: 12 }, { h: 0.20, hrs: 24.8412 }];
const HIGH_AT = 9;           // on Day 1 the first high of the day is at about 9 in the morning
const TIDE_MAX = 1.42;       // it never goes higher (or lower) than this

const clock = (day, hour) => (day - 1) * 24 + hour - HIGH_AT;
/** the height of the sea, in metres */
function tideAt(day, hour) { const t = clock(day, hour); let y = 0; for (const w of WAVES) y += w.h * Math.cos(2 * Math.PI * t / w.hrs); return y; }
/** how fast it is rising (above zero) or falling, in metres an hour */
function tideSpeed(day, hour) { const t = clock(day, hour); let v = 0; for (const w of WAVES) v -= w.h * 2 * Math.PI / w.hrs * Math.sin(2 * Math.PI * t / w.hrs); return v; }
/** the next time it turns: { high, in: hours from now, hour: on the clock, y: how high it will be } */
function nextTurn(day, hour) {
  const up = tideSpeed(day, hour) > 0, step = 0.1; let t = 0;
  while (t < 15 && tideSpeed(day, hour + t + step) > 0 === up) t += step;
  let a = t, b = t + step;
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (tideSpeed(day, hour + m) > 0 === up) a = m; else b = m; }
  return { high: up, in: b, hour: (hour + b) % 24, y: tideAt(day, hour + b) };
}
/** every high and low of one day: [{ high, hour, y }] */
function tideTable(day) {
  const out = []; let h = 0;
  while (h < 24) { const t = nextTurn(day, h); if (h + t.in >= 24) break; h += t.in; out.push({ high: t.high, hour: h, y: t.y }); h += 0.05; }
  return out;
}
/** how far it moves in a day, highest to lowest */
const tideRange = day => { const y = tideTable(day).map(t => t.y); return Math.max(...y) - Math.min(...y); };
const BIG_TIDE = 2.45;
/** the next day (this one counts) with a very big tide: about every two weeks */
function nextBigTide(day) { for (let d = day; d < day + 40; d++) if (tideRange(d) >= BIG_TIDE) return d; return null; }

/** which part of the tide it is: 'low' and 'high' are the two hours or so each side of the turn; 'up' and 'down' the run between */
function tidePart(day, hour) {
  const t = nextTurn(day, hour), k = t.in / 6.21;   // about 6.2 hours from one turn to the next
  return k < 1 / 3 ? t.high ? 'high' : 'low' : k > 2 / 3 ? t.high ? 'low' : 'high' : t.high ? 'up' : 'down';
}

export { WAVES, TIDE_MAX, tideAt, tideSpeed, tidePart, nextTurn, tideTable, tideRange, nextBigTide };
