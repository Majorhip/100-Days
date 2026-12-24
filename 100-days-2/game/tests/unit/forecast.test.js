// The forecast (src/ui/forecast.js), and that the weather does what it said (src/game/time.js).
import { describe, it, expect, vi, beforeEach } from 'vitest';
const h = vi.hoisted(() => ({ G: null, R: {} }));
vi.mock('../../src/state.js', () => ({ get G() { return h.G; }, R: h.R }));
vi.mock('../../src/save.js', () => ({}));
const { advanceClock, weatherAhead } = await import('../../src/game/time.js');
const { forecastHTML, skyOf, boatDay } = await import('../../src/ui/forecast.js');
const { tideTable } = await import('../../src/game/tide.js');
const on = { newDay() { }, weather() { } };
beforeEach(() => { h.G = { day: 50, hour: 9, weather: 'clear', weatherHrs: 4, story: { is: {} } }; h.R.noStory = false; });

describe('the forecast comes true', () => {
  it('every hour of the next five days is as it said', () => {
    for (let n = 0; n < 20; n++) { h.G = { day: 45 + n, hour: 9, weather: 'clear', weatherHrs: 4 }; const said = weatherAhead(120), real = []; for (let t = 0.25; t < 119; t += 0.25) { advanceClock(0.25, true, on); real.push([t, h.G.weather]); } for (const [t, w] of real) { const s = said.find(q => t > q[1] + 0.26 && t < q[2] - 0.26); if (s) expect(w, t).toBe(s[0]); } }
  });
  it('looking twice changes nothing, and the plan never gets long', () => { const a = weatherAhead(120); expect(weatherAhead(120)).toEqual(a); for (let i = 0; i < 100; i++) { advanceClock(5, true, on); weatherAhead(120); expect(h.G.sky.length).toBeLessThan(62); } });
  it('looking ahead does not change how often it rains', () => {
    const wet = look => { let n = 0; for (let i = 0; i < 160; i++) { h.G = { day: 60, hour: 6, weather: 'clear', weatherHrs: 3 }; for (let t = 0; t < 96; t++) { if (look && t % 7 === 0) weatherAhead(120); advanceClock(1, true, on); if (h.G.weather === 'rain' || h.G.weather === 'storm') n++; } } return n / 160 / 96; }; const a = wet(false), b = wet(true); expect(Math.abs(a - b)).toBeLessThan(0.035); expect(a).toBeGreaterThan(0.05);
  });
});
describe('the picture', () => {
  it('five days, each with its name, its weather, its tides and whether to take the boat', () => {
    const s = forecastHTML(); for (const w of ['Today', 'Tomorrow', 'Day 52', 'Day 54', 'NOW', 'Fish bite best']) expect(s).toContain(w); expect((s.match(/🚤 [✅⚠⛔]/gu) || []).length).toBeGreaterThanOrEqual(5); expect((s.match(/class="(hi|lo)"/g) || []).length).toBe([0, 1, 2, 3, 4].reduce((n, d) => n + tideTable(50 + d).length, 0)); expect(s).not.toMatch(/NaN|undefined|null/);
  });
  it('rain shows as rain, and a storm keeps the boat at home', () => {
    h.G.sky = [['storm', 3], ['cloudy', 200]]; const a = weatherAhead(120); expect(skyOf(a, 50, 12, 18)).toBe('storm'); expect(boatDay(['clear', 'storm', 'clear'])).toBe(2); expect(boatDay(['rain', 'clear', null])).toBe(1); expect(boatDay(['clear', 'cloudy', 'storm'])).toBe(0);
  });
  it('the weather the stories bring is in it: the rain on day 4, and the first big storm of the wet, once', () => {
    h.G.story.week = 1; h.G.day = 2; h.G.sky = [['clear', 400]]; expect(skyOf(weatherAhead(120), 4, 6, 12)).toBe('rain'); h.G.day = 71; h.G.sky = [['clear', 400]]; expect(skyOf(weatherAhead(120), 73, 12, 18)).toBe('storm'); h.G.story.is.flood = 73; expect(skyOf(weatherAhead(120), 73, 12, 18)).toBe('clear');
  });
  it('a long sleep keeps to the forecast too: what is left over comes off the next weather', () => { h.G.weatherHrs = 1; h.G.sky = [['cloudy', 3], ['rain', 4], ['cloudy', 2]]; advanceClock(5, true, on); expect(h.G.weather).toBe('rain'); expect(h.G.weatherHrs).toBeCloseTo(3); });
  it('the cyclone is in it once Ray has seen it, and not before', () => { h.G.day = 89; h.G.sky = [['clear', 400]]; expect(skyOf(weatherAhead(120), 93, 6, 12)).toBe('clear'); h.G.day = 90; h.G.sky = [['clear', 400]]; expect(skyOf(weatherAhead(120), 93, 6, 12)).toBe('storm'); });
});
