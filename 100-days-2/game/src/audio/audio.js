// Sound: every effect is synthesised with WebAudio (no sound files).

import '../state.js';   // load order: runs after this
import { rnd, pick } from '../core/math.js';
import { G, R } from '../state.js';
import { nightAmount } from '../world/sky.js';


/* =========================================================================
   01_audio: every sound is synthesised with WebAudio — no files needed
   ========================================================================= */
const AU = { ctx: null, master: null, noise: null, loops: {}, ready: false, musicT: 0 };
function audioInit() {
  if (AU.ready) return;
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    AU.ctx = new C(); AU.master = AU.ctx.createGain(); AU.master.gain.value = R.vol; AU.master.connect(AU.ctx.destination);
    const len = AU.ctx.sampleRate * 2, buf = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf; AU.ready = true;
    AU.loops.wind = noiseLoop('lowpass', 420, 0.0);
    AU.loops.rain = noiseLoop('highpass', 1800, 0.0);
    AU.loops.fire = noiseLoop('bandpass', 900, 0.0); AU.loops.water = noiseLoop('lowpass', 500, 0.0);
  } catch (e) { AU.ready = false; }
}
function noiseLoop(type, freq, vol) {
  const s = AU.ctx.createBufferSource(); s.buffer = AU.noise; s.loop = true;
  const f = AU.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = AU.ctx.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(AU.master); s.start();
  return { g, f };
}
function tone(type, f0, f1, dur, vol = 0.2, delay = 0, attack = 0.005) {
  if (!AU.ready) return;
  const t = AU.ctx.currentTime + delay, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
}
function burst(ftype, freq, dur, vol = 0.25, delay = 0, q = 1) {
  if (!AU.ready) return;
  const t = AU.ctx.currentTime + delay, s = AU.ctx.createBufferSource(); s.buffer = AU.noise;
  s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = AU.ctx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q;
  const g = AU.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const SFX = {
  click() { tone('triangle', 700, 900, 0.06, 0.12); },
  deny() { tone('square', 180, 140, 0.14, 0.1); },
  pickup() { tone('sine', 620, 620, 0.07, 0.16); tone('sine', 930, 930, 0.09, 0.16, 0.06); },
  chop() { burst('lowpass', 1100, 0.09, 0.5); tone('sine', 150, 70, 0.12, 0.3); },
  mine() { burst('highpass', 2500, 0.06, 0.3); tone('triangle', 1250 + rnd(200), 900, 0.09, 0.14); tone('sine', 110, 60, 0.08, 0.25); },
  swish() { burst('bandpass', 1400, 0.14, 0.12, 0, 2); },
  hit() { burst('bandpass', 500, 0.1, 0.5, 0, 1.5); tone('square', 160, 90, 0.08, 0.12); },
  hurt() { tone('sawtooth', 240, 90, 0.26, 0.2); burst('lowpass', 500, 0.15, 0.3); },
  treefall() { burst('lowpass', 500, 0.7, 0.5); tone('sine', 90, 40, 0.5, 0.35, 0.25); burst('highpass', 3000, 0.4, 0.12, 0.1); },
  craft() { [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.14, 0.16, i * 0.07)); },
  build() { burst('lowpass', 900, 0.08, 0.45); burst('lowpass', 700, 0.08, 0.45, 0.13); tone('sine', 130, 80, 0.1, 0.25, 0.13); },
  eat() { for (let i = 0; i < 3; i++) burst('lowpass', 1300, 0.07, 0.3, i * 0.13); },
  drink() { for (let i = 0; i < 3; i++) tone('sine', 300 + i * 60, 520 + i * 60, 0.1, 0.14, i * 0.12); },
  crunch(k = 1) { burst('bandpass', 1900, 0.05, 1.2 * k); burst('bandpass', 1300, 0.06, 0.9 * k, 0.07); },
  splash(k = 1) { burst('highpass', 1500, 0.35 * k, 0.3); burst('lowpass', 600, 0.25 * k, 0.3); },
  thunk() { burst('lowpass', 800, 0.07, 0.35); },
  step(kind) {
    if (kind === 'snow') burst('highpass', 2600, 0.07, 0.07); else if (kind === 'sand') burst('bandpass', 1500, 0.07, 0.06);
    else if (kind === 'water') burst('highpass', 1200, 0.16, 0.12); else if (kind === 'wood') { burst('lowpass', 500, 0.06, 0.16); }
    else burst('lowpass', 650, 0.06, 0.1);
  },
  hiss() { burst('highpass', 4000, 0.35, 0.18); },
  thunder() { burst('lowpass', 180, 2.4, 0.9); burst('lowpass', 90, 3, 0.7, 0.2); },
  discover() { [392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.32, 0.15, i * 0.09)); },
  levelup() { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('square', f, f, 0.18, 0.07, i * 0.08); tone('triangle', f / 2, f / 2, 0.3, 0.12, i * 0.08); }); },
  quest() { [659, 784, 988].forEach((f, i) => tone('sine', f, f, 0.22, 0.16, i * 0.1)); },
  chest() { tone('triangle', 330, 330, 0.1, 0.15); [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, 0.4, 0.14, 0.12 + i * 0.07)); },
  page() { burst('highpass', 2500, 0.18, 0.12); },
  sizzle() { burst('highpass', 3800, 0.7, 0.16); },
  ignite() { burst('bandpass', 900, 0.5, 0.35); tone('sine', 200, 400, 0.3, 0.08); },
  till() { [1180, 1760, 2350].forEach((f, i) => tone('triangle', f, f, 0.16, 0.10, i * 0.05)); burst('highpass', 4200, 0.12, 0.10, 0.17); },
  bark() { for (const t of [0, 0.17]) { tone('sawtooth', 340, 190, 0.09, 0.13, t); burst('bandpass', 700, 0.08, 0.2, t, 2); } },
  cluck() { const n = 2 + Math.floor(rnd(3)); for (let i = 0; i < n; i++) tone('sawtooth', 520 + rnd(60), 330, 0.07, 0.035, i * (0.17 + rnd(0.04))); if (n === 4) tone('sawtooth', 480, 760, 0.28, 0.04, 0.78); },
  squawk() { for (const [t, f] of [[0, 620], [0.13, 700], [0.30, 980]]) { tone('sawtooth', f, f * 0.62, t > 0.2 ? 0.4 : 0.09, 0.08, t); burst('bandpass', 1500, 0.10, 0.10, t, 2); } },
  eagle(k = 1) { for (let i = 0; i < 8; i++) { const t = i * 0.27, f = 700 + (i % 2) * 90 + Math.min(i, 4) * 25; tone('sawtooth', f, f * 0.80, 0.16, 0.055 * k, t); tone('square', f * 1.5, f * 1.25, 0.12, 0.018 * k, t); } },   // (a loud clanking honk, like a goose with a cold)
  blow(k = 1) { burst('bandpass', 700, 0.55, 0.5 * k); burst('highpass', 2200, 0.35, 0.16 * k, 0.05); },
  gull(k = 1) { const n = 3 + Math.floor(rnd(4)), f = 1500 + rnd(250); for (let i = 0; i < n; i++) { const t = i * (0.19 + rnd(0.03)), g = f * (1 - i * 0.03); tone('sawtooth', g * 1.12, g * 0.62, 0.15, 0.030 * k, t); tone('triangle', g * 0.56, g * 0.40, 0.15, 0.030 * k, t); } },
  grain() { for (let i = 0; i < 7; i++) burst('highpass', 3400, 0.03, 0.10, i * 0.055 + rnd(0.02)); },
  scrape() { for (let i = 0; i < 9; i++) burst('bandpass', 1900 + rnd(900), 0.03, 0.10, i * 0.09 + rnd(0.03), 3); },
  hiss2() { burst('highpass', 2600, 1.1, 0.12); burst('bandpass', 1500, 0.9, 0.06, 0.05); },
  rumble() { for (let i = 0; i < 26; i++) tone('sine', 44 + rnd(5), 38, 0.09, 0.42, i * 0.075); burst('lowpass', 130, 1.9, 0.5); burst('highpass', 2300, 0.5, 0.05, 1.7); },
  claws() { for (let i = 0; i < 6; i++) burst('lowpass', 210, 0.09, 0.45, i * 0.13); },
  cheep() { for (let i = 0; i < 3; i++) tone('sine', 2300 + rnd(300), 1700, 0.07, 0.03, i * 0.13); },
  tap(at = 0) { burst('lowpass', 420, 0.05, 0.16, at); },
  thump(at = 0) { tone('sine', 95, 46, 0.16, 0.5, at); burst('lowpass', 260, 0.12, 0.6, at); },
  pant() { for (let i = 0; i < 6; i++) burst('bandpass', i % 2 ? 1500 : 1100, 0.09, 0.05, i * 0.16, 1.5); },
  sniff() { for (let i = 0; i < 5; i++) burst('highpass', 2600, 0.045, 0.06, i * 0.10 + (i > 2 ? 0.14 : 0)); },
  sigh() { burst('bandpass', 620, 0.7, 0.07, 0, 1); },
  whine() { tone('sine', 620, 900, 0.25, 0.07); tone('sine', 900, 520, 0.4, 0.07, 0.25); },
  flap() { burst('lowpass', 500, 0.12, 0.25); },
  radio() { burst('bandpass', 1800, 0.22, 0.10, 0, 1.2); tone('square', 1200, 1200, 0.05, 0.04, 0.24); },
  paddle() { burst('bandpass', 620, 0.34, 0.07); },
  yawn() { tone('sine', 260, 330, 0.35, 0.06); tone('sine', 330, 150, 0.8, 0.06, 0.33); burst('bandpass', 700, 1.0, 0.05, 0.1); },
  blackout() { tone('sine', 300, 60, 1.4, 0.25); },
  bubbles() { for (let i = 0; i < 5; i++) tone('sine', 180 + rnd(120), 380 + rnd(160), 0.09, 0.12, i * 0.13 + rnd(0.05)); },
  growl() { tone('sawtooth', 95, 70, 0.7, 0.16, 0, 0.08); burst('lowpass', 300, 0.7, 0.25); },
  crocgrowl() { tone('sawtooth', 48, 34, 1.3, 0.3, 0, 0.1); tone('square', 62, 40, 1.1, 0.12, 0.1, 0.1); burst('lowpass', 220, 1.2, 0.5); },
  crocsnap() { burst('highpass', 900, 0.06, 0.8, 0.3); burst('lowpass', 700, 0.12, 0.8, 0.3); tone('sine', 120, 50, 0.2, 0.5, 0.3); },
  // fishing 
  nibble() { tone('sine', 620, 760, 0.06, 0.07); burst('highpass', 2500, 0.06, 0.05); },
  reel(winding) { burst('bandpass', winding ? 2600 : 3400, 0.025, winding ? 0.16 : 0.1, 0, 6); },
  rodcreak() { tone('sawtooth', 95, 150, 0.28, 0.1); tone('square', 210, 120, 0.2, 0.05, 0.08); burst('bandpass', 900, 0.12, 0.15, 0.1); },
  snap() { burst('highpass', 2200, 0.08, 0.5); tone('square', 900, 180, 0.12, 0.14); },
  catch() { [587, 740, 880].forEach((f, i) => tone('triangle', f, f, 0.16, 0.15, i * 0.08)); },
  bite() { tone('sine', 880, 1320, 0.12, 0.2); tone('sine', 1320, 880, 0.12, 0.2, 0.12); },
  heart() { tone('sine', 880, 1100, 0.15, 0.12); tone('sine', 1100, 1400, 0.2, 0.12, 0.12); }
};
function sfx(name, arg) { if (AU.ready && SFX[name]) { try { SFX[name](arg); } catch (e) { } } }

/* ambient bed: wind, rain, fire crackle, birds, crickets and a sparse pentatonic melody */
function audioAmbient(dt) {
  if (!AU.ready) return;
  const t = AU.ctx.currentTime, night = nightAmount(), b = R.biome;
  const rain = (G.weather === 'rain' ? 0.16 : G.weather === 'storm' ? 0.26 : 0) * (R.indoors ? 0.55 : 1), gale = R.gale || 0;
  AU.loops.rain.g.gain.setTargetAtTime(b === 'snow' ? rain * 0.25 : rain, t, 0.8);
  const wind = 0.035 + (b === 'snow' ? 0.11 : b === 'desert' ? 0.06 : 0.02) + (G.weather === 'storm' ? 0.1 : 0) + Math.sin(R.t * 0.31) * 0.02 + gale * (0.16 + 0.07 * Math.sin(R.t * 0.9));
  AU.loops.wind.g.gain.setTargetAtTime(Math.max(0, wind), t, 1.2);
  AU.loops.wind.f.frequency.setTargetAtTime(380 + Math.sin(R.t * 0.2) * 140 + gale * (160 + 220 * Math.sin(R.t * 0.55)), t, 1);
  const fd = R.nearFireDist === undefined ? 99 : R.nearFireDist;
  AU.loops.fire.g.gain.setTargetAtTime(fd < 14 ? 0.07 * (1 - fd / 14) : 0, t, 0.3);
  if (fd < 10 && Math.random() < dt * 5) burst('highpass', 2500 + rnd(2500), 0.03, 0.12 * (1 - fd / 10));
  AU.loops.water.g.gain.setTargetAtTime(R.waterSound || 0, t, 0.4); AU.loops.water.f.frequency.setTargetAtTime(R.waterPitch || 500, t, 0.6);   // waves, the creek, the waterfall: src/world/wild.js
  if (R.paused || R.sleeping) return;
  if (b !== 'snow' && rain === 0) {
    if (night < 0.3 && b === 'forest' && Math.random() < dt * 0.35) { const f = 2200 + rnd(1600); tone('sine', f, f * rnd(1.1, 1.4), 0.09, 0.03); tone('sine', f * 1.2, f, 0.08, 0.03, 0.12); }
    if (night > 0.7 && Math.random() < dt * 1.6) { for (let i = 0; i < 3; i++) tone('sine', 4300, 4300, 0.03, 0.012, i * 0.06); }
  }
  if (R.music) {
    AU.musicT -= dt;
    if (AU.musicT <= 0) {
      const scale = night > 0.5 ? [196, 220, 262, 294, 330] : [262, 294, 330, 392, 440, 523];
      const f = pick(scale) * (Math.random() < 0.25 ? 0.5 : 1);
      tone('sine', f, f, 2.6, 0.035, 0, 0.5); tone('triangle', f * 1.5, f * 1.5, 2.2, 0.012, 0.3, 0.6);
      AU.musicT = rnd(1.4, 4.5);
    }
  }
}
function setVolume(v) { R.vol = v; if (AU.ready) AU.master.gain.value = v; }

export { AU, audioInit, noiseLoop, tone, burst, SFX, sfx, audioAmbient, setVolume };
