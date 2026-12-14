// Rain on glass: the toy's module, loaded by index.html.
// npm run check type-checks this file.
/*
 * The rainfall and the drop bitmap follow Radiant's Rain on Glass.
 * Source: https://github.com/pbakaus/radiant (static/rain-on-glass.html)
 * Radiant rewrites RainEffect by Lucas Bebber, on Codrops.
 * Source: https://github.com/codrops/RainEffect
 *
 * Radiant's licence applies to the parts that derive from it:
 *
 * MIT License
 *
 * Copyright (c) 2025 Paul Bakaus
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { initPage, sound, onQuality, pixelRatio, stage, idle, oklchLinear, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { createWetGlassSim } from '../../shared/wetglass-sim.js';
import { slowTV } from '../../shared/slowtv.js';
import { makeFilm, type FilmGl } from '../../shared/film-gl.js'; // film-trial
import { filmClock } from '../../shared/film.js'; // film-trial
import { filmRows } from '../../shared/film-dev.js'; // film-trial
import type { SettingRow } from '../../shared/stim.js'; // film-trial
stage('libs');
// Left alone, the rain stops and the drops run out.
const tv = slowTV({
  toy: 'rain',
  // Sound fades over the run-out.
  onSettle: () => { if (ac && amb) amb.gain.setTargetAtTime(0, ac.currentTime, 4); },
  onSleep: () => sync(),
  onWake: () => { sync(); rainLevel(true); },
});
/* ---------- film-trial: Look setting, 30 fps cap, frame blend (a trial; delete this block and the lines marked film-trial) ---------- */
// The view never moves: Film caps and blends, and does not blur.
let film: FilmGl | null = null, filmOn = false;
const filmTick = filmClock(30);
try { filmOn = localStorage.getItem('stimming.rain.look') === 'film'; } catch { /* storage is off */ }
const filmRow = () => ({ type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: a light blend between frames and film grain.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => { filmOn = v === 'film'; film?.set(filmOn ? film.look : null); filmTick.reset(); } });
// A new context needs a new Film; a lost one is already dead.
function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(gl, { look: null, toy: 'rain' });
  film.set(filmOn ? film.look : null);
}
// Film draws only without reduced motion.
const filmLive = () => !!film?.on && !reduce;
// True when Film holds this tick back to its frame cap.
const filmHold = (now: number) => filmLive() && (filmTick.fps = film!.look.fps, !filmTick.due(now));
/* ---------- end film-trial ---------- */

// Space steps the weather; arrows wipe stripes. The page binds both below.
const ui = initPage({ id: 'rain', bar: {
  choice: { label: 'Weather', value: 'rain',
    options: [{ value: 'drizzle', label: 'Drizzle' }, { value: 'rain', label: 'Rain' }, { value: 'storm', label: 'Storm' }],
    onPick: v => { tv.touch(); wx = WEATHER[v]; rainLevel(); } },
  slider: { label: 'Wind', min: 0, max: 1, step: 0.01, value: 0, onInput: v => { tv.touch(); windGoal = v; rainLevel(); } },
  settings: [
    { id: 'view', label: 'View', type: 'choice', display: 'stepper', value: 'dusk', persist: true, hint: 'What lies behind the glass',
      options: [{ value: 'dusk', label: 'Street at dusk' }, { value: 'night', label: 'City at night' }, { value: 'forest', label: 'Forest' }],
      onPick: (v: string) => { tv.touch(); setView(v); } },
  ],
  quality: true,
  performance: [filmRow()], // film-trial
  dev: [...tv.devRows(), ...(filmRows(() => film, 'rain') as SettingRow[])], // film-trial
  keys: [['click', 'wipe a spot'], ['drag', 'wipe the fog'], ['arrows', 'wipe a stripe'], ['space', 'select the next weather'], ['v', 'select the next view']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Wipe a spot'], ['drag', 'Wipe the fog'], ['← → ↑ ↓', 'Wipe a stripe'], ['space', 'Select the next weather'], ['v', 'Select the next view']],
} });
const panel = document.getElementById('pane')!, canvas = panel.querySelector('canvas')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; rainLevel(); });

const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
// Seeded random keeps the street the same across resizes.
const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};


/* ---------- colour: OKLCH in, linear sRGB out ---------- */
// Chroma shrinks until the colour fits sRGB.
function linear(L: number, C: number, h: number) {
  let c = oklchLinear(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = oklchLinear(L, (C *= 0.9), h);
  return c.map(v => clamp(v));
}
const HAZE = linear(0.5, 0.022, 285);
const LIT = {
  lamp: linear(0.84, 0.13, 72), warm: linear(0.86, 0.1, 85), cool: linear(0.88, 0.04, 235),
  head: linear(0.96, 0.035, 95), tail: linear(0.62, 0.2, 27), teal: linear(0.8, 0.12, 195),
  rose: linear(0.68, 0.19, 350), blue: linear(0.66, 0.15, 262), go: linear(0.84, 0.16, 158),
};
// Night swaps the street lamp for sodium orange.
const LIT_NIGHT = { ...LIT, lamp: linear(0.8, 0.16, 58) };

/* ---------- the view behind the glass ---------- */
// Units are panel heights; y runs down; the street starts at YS.
const BW = 0.085, NB = 40, YS = 0.62;
const roofs = new Float32Array(NB);
let lightData = new Float32Array(0), nLights = 0, sceneA = 0;
type Lit = typeof LIT;
type Put = (x: number, y: number, rad: number, col: number[], k: number, amp: number, v?: number, tall?: number) => void;
type Mirror = (x: number, y: number, rad: number, col: number[], k: number, amp: number, v?: number) => void;
// A builder fills the light list; the seeded random keeps each view stable.
type Build = (A: number, R: () => number, put: Put, mirror: Mirror, nb: number) => void;
interface View { label: string; shape: number; sky: Record<string, number[]>; haze: number[]; build: Build }
// One street, two hours: the builders share a shape and differ in numbers.
function street(lit: Lit, n: { win: number; warm: number; far: number; neon: number; cars: number[] }, k: { lamp: number; neon: number }): Build {
  return (A, R, put, mirror, nb) => {
    for (let n1 = Math.round(n.win * A), i = 0; i < n1; i++) {
      const b = Math.floor(R() * nb), x = (b + 0.15 + 0.7 * R()) * BW;
      const y = roofs[b] + 0.03 + R() * Math.max(0.02, YS - roofs[b] - 0.08);
      put(x, y, 0.009 + R() * 0.012, R() < n.warm ? lit.warm : lit.cool, 0.05 + 0.32 * R() ** 2, 0.05);
    }
    // Far lights crowd the end of the street.
    for (let n1 = Math.round(n.far * A), i = 0; i < n1; i++) {
      put(R() * A, YS - 0.06 + R() * 0.05, 0.007 + R() * 0.008, R() < 0.6 ? lit.lamp : lit.cool, 0.3 + R() * 0.4, 0.12);
    }
    // Street lamps recede from the near left to the far right.
    for (let n1 = Math.round(3 + 2 * A), i = 0; i < n1; i++) {
      const t = (i + 0.15 + 0.7 * R()) / n1, x = A * (0.02 + 0.96 * t), y = 0.24 + 0.2 * t + (R() - 0.5) * 0.06;
      const rad = (0.058 - 0.022 * t) * (0.8 + 0.4 * R()), kk = k.lamp * (1.15 - 0.55 * t) * (0.75 + 0.3 * R());
      put(x, y, rad, lit.lamp, kk, 0.04);
      mirror(x, y, rad, lit.lamp, kk, 0.04);
    }
    // Shopfronts glow at street level in cool and rose light.
    const signs = [lit.teal, lit.rose, lit.blue, lit.teal, lit.warm, lit.rose];
    for (let n1 = Math.round(1 + n.neon * A), i = 0; i < n1; i++) {
      const x = A * ((i + 0.2 + 0.6 * R()) / n1), y = 0.47 + R() * 0.1, rad = 0.026 + R() * 0.026, kk = k.neon * (0.3 + R() * 0.35);
      put(x, y, rad, signs[i % signs.length], kk, 0.09);
      mirror(x, y, rad, signs[i % signs.length], kk, 0.09);
    }
    put(A * 0.63, 0.42, 0.026, lit.go, 0.75, 0.03);
    mirror(A * 0.63, 0.42, 0.026, lit.go, 0.75, 0.03);
    // Cars drift slowly: headlights one way, tail lights the other.
    for (let lane = 0; lane < 2; lane++) {
      const head = lane === 1, y0 = head ? 0.735 : 0.665;
      for (let n1 = Math.round(n.cars[0] + n.cars[1] * A), i = 0; i < n1; i++) {
        const x = (A + 0.5) * ((i + R() * 0.7) / n1) - 0.25, y = y0 + (R() - 0.5) * 0.02;
        const rad = head ? 0.038 + R() * 0.012 : 0.03 + R() * 0.01, gap = 2.3 * rad;
        const v = (head ? -1 : 1) * (0.02 + R() * 0.025), kc = head ? 1 : 0.7, col = head ? lit.head : lit.tail;
        for (const dx of [0, gap]) {
          put(x + dx, y, rad, col, kc, 0.03, v);
          put(x + dx, y + 0.085, rad * 0.85, col, kc * 0.18, 0.06, v, 2.4);
        }
      }
    }
  };
}
// A few dim lights in a dark wood, with one slow car on the road.
const forest: Build = (A, R, put, mirror) => {
  // Cabin windows sit low between the trunks.
  for (let n1 = 2 + (R() < 0.6 ? 1 : 0), i = 0; i < n1; i++) {
    const x = A * (0.18 + 0.64 * R()), y = 0.46 + R() * 0.07, rad = 0.008 + R() * 0.004;
    put(x, y, rad, LIT.warm, 0.9, 0.02);
    mirror(x, y, rad, LIT.warm, 0.9, 0.02);
  }
  // Far house lights show cool and very dim.
  for (let n1 = Math.round(2 + 2.5 * A), i = 0; i < n1; i++) {
    put(A * (0.05 + 0.9 * R()), 0.42 + R() * 0.16, 0.006 + R() * 0.004, LIT.cool, 0.12 + 0.14 * R(), 0.06);
  }
  // One car drifts along the road; its glow lies weakly on the wet floor.
  const rad = 0.034, gap = 2.3 * rad, y = 0.7, x = (A + 0.5) * R() - 0.25, v = -(0.016 + R() * 0.01);
  for (const dx of [0, gap]) {
    put(x + dx, y, rad, LIT.head, 0.8, 0.03, v);
    put(x + dx, y + 0.07, rad * 0.85, LIT.head, 0.14, 0.06, v, 2.4);
  }
};
const VIEWS: Record<string, View> = {
  dusk: {
    label: 'Street at dusk',
    shape: 0,
    sky: {
      uSkyTop: linear(0.27, 0.06, 272),
      uSkyMid: linear(0.38, 0.075, 298),
      uGlow: linear(0.54, 0.085, 42),
      uBldg: linear(0.2, 0.03, 285),
      uStreet: linear(0.15, 0.02, 280),
      uSheen: linear(0.34, 0.055, 330),
    },
    haze: linear(0.5, 0.022, 285),
    build: street(LIT, { win: 20, warm: 0.75, far: 12, neon: 2.6, cars: [1.4, 1.3] }, { lamp: 1, neon: 1 }),
  },
  night: {
    label: 'City at night',
    shape: 0,
    sky: {
      uSkyTop: linear(0.08, 0.025, 265),
      uSkyMid: linear(0.12, 0.035, 268),
      uGlow: linear(0.22, 0.06, 55),
      uBldg: linear(0.08, 0.015, 270),
      uStreet: linear(0.07, 0.01, 270),
      uSheen: linear(0.17, 0.04, 58),
    },
    // Fog at night scatters sodium light, not daylight.
    haze: linear(0.3, 0.03, 60),
    build: street(LIT_NIGHT, { win: 60, warm: 0.85, far: 16, neon: 2.6, cars: [0.6, 0.7] }, { lamp: 1.35, neon: 1.3 }),
  },
  forest: {
    label: 'Forest',
    shape: 1,
    sky: {
      uSkyTop: linear(0.3, 0.05, 252),
      uSkyMid: linear(0.44, 0.05, 230),
      uGlow: linear(0.52, 0.045, 212),
      uBldg: linear(0.1, 0.018, 200),
      uStreet: linear(0.06, 0.012, 205),
      uSheen: linear(0.21, 0.03, 235),
    },
    // Mist in a wood is cool and green-blue.
    haze: linear(0.42, 0.03, 205),
    build: forest,
  },
};
let viewId = 'dusk';
const saved = ui.setting('view')?.value;
if (saved && VIEWS[saved]) viewId = saved;
function buildScene(A: number) {
  sceneA = A;
  const R = rng(20261102);
  for (let i = 0; i < NB; i++) {
    const h = R();
    roofs[i] = 0.26 + 0.18 * h * h - (R() < 0.18 ? 0.07 : 0);
  }
  const L: number[] = [];
  // Twelve floats per light: place, size, phase, colour, rate, drift, flicker, stretch.
  const put: Put = (x, y, rad, col, k, amp, v = 0, tall = 1) => {
    L.push(x, y, rad, R() * TAU, col[0] * k, col[1] * k, col[2] * k, 0.4 + R() * 1.1, v, amp, tall, 0);
  };
  // The wet street mirrors each light as a dim upright streak.
  const mirror: Mirror = (x, y, rad, col, k, amp, v = 0) => put(x, YS + (YS - y) * 0.45 + 0.05, rad * 0.9, col, k * 0.16, amp * 1.6, v, 2.2);
  VIEWS[viewId].build(A, R, put, mirror, Math.min(NB, Math.ceil(A / BW)));
  lightData = new Float32Array(L);
  nLights = L.length / 12;
  if (P) uploadLights();
}
// Sets the palette uniforms of the current view.
function applyView() {
  gl.useProgram(P.bg.p);
  const sky = VIEWS[viewId].sky;
  for (const k in sky) gl.uniform3fv(P.bg.u[k], sky[k]);
  gl.uniform1i(P.bg.u.uView, VIEWS[viewId].shape);
  glass.setHaze(VIEWS[viewId].haze);
}
// A new view rebuilds the lights and the palette, then redraws.
function setView(id: string) {
  if (!VIEWS[id] || id === viewId) return;
  viewId = id;
  if (!sceneA) return;
  buildScene(sceneA);
  if (!P) return;
  applyView();
  if (ready && running) render(performance.now());
}

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 12, LEAD = 0.004;
interface Squeaker { o: OscillatorNode; bp: BiquadFilterNode; g: GainNode }
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null;
let askedAt = -1e9, voices = 0, dripNext = 0;
let amb: GainNode | null = null, bedF: AudioParam | null = null, patG: GainNode | null = null;
let windG: GainNode | null = null, windF: AudioParam | null = null, sq: Squeaker | null = null, sqNext = 0;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.08 * voices);

function audio() {
  if (!ac) {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.55;
    out.connect(comp);
    comp.connect(ac.destination);
    // One second of white noise feeds every burst.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ambience(ac, out);
    squeaker(ac, out);
  }
  // Off screen, the rain stays silent until the window returns.
  if (!running) { ac.suspend()?.catch(() => {}); return; }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
const GESTURE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Scales a buffer channel to a target loudness.
function norm(d: Float32Array, rms: number) {
  let s = 0;
  for (let i = 0; i < d.length; i++) s += d[i] * d[i];
  const k = rms / Math.sqrt(s / d.length || 1);
  for (let i = 0; i < d.length; i++) d[i] *= k;
}
// The rain bed: pink noise, a high hiss and a sparse patter.
function ambience(ac: AudioContext, out: GainNode) {
  const sr = ac.sampleRate;
  const bed = ac.createBuffer(2, Math.round(sr * 5.3), sr);
  for (let c = 0; c < 2; c++) {
    const d = bed.getChannelData(c);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = b0 + b1 + b2 + w * 0.1848;
    }
    norm(d, 0.25);
  }
  // Patter: drops striking the glass, each a tiny damped ring.
  const pat = ac.createBuffer(2, Math.round(sr * 7.1), sr);
  const PL = pat.getChannelData(0), PR = pat.getChannelData(1);
  for (let n = Math.round(7.1 * 60), k = 0; k < n; k++) {
    const len = Math.round(sr * rand(0.003, 0.011)), at = Math.floor(Math.random() * (PL.length - len));
    const amp = 0.04 + 0.6 * Math.random() ** 3, pan = Math.random(), f = (TAU * rand(2000, 6500)) / sr, dec = 5 / len;
    for (let i = 0; i < len; i++) {
      const v = amp * Math.sin(f * i) * Math.exp(-i * dec) * (0.7 + 0.3 * (Math.random() * 2 - 1));
      PL[at + i] += v * (1 - pan);
      PR[at + i] += v * pan;
    }
  }
  amb = ac.createGain();
  amb.gain.value = 0;
  amb.connect(out);
  const loop = (buf: AudioBuffer, rate: number, off: number) => {
    const s = ac.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.playbackRate.value = rate;
    s.start(0, off);
    return s;
  };
  const filter = (type: BiquadFilterType, f: number, q: number) => {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const gain = (v: number) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const lp = filter('lowpass', 1500, 0.4), bedG = gain(0.42), hissG = gain(0.07);
  patG = gain(0.45);
  bedF = lp.frequency;
  loop(bed, 1, 0).connect(filter('highpass', 140, 0.5)).connect(lp).connect(bedG).connect(amb);
  loop(bed, 1.37, 2.1).connect(filter('bandpass', 5600, 0.55)).connect(hissG).connect(amb);
  loop(pat, 1, 0).connect(filter('highpass', 1100, 0.5)).connect(patG).connect(amb);
  // Wind: slowed noise through a band that climbs with the slider.
  // It skips the rain's level, so every weather hears the same wind.
  const wb = filter('bandpass', 280, 0.7);
  windG = gain(0);
  windF = wb.frequency;
  loop(bed, 0.6, 1.3).connect(wb).connect(windG).connect(out);
  // Slow sine swells keep the rain from sounding like a loop.
  const lfo = (f: number, depth: number, param: AudioParam) => {
    const o = ac.createOscillator();
    o.frequency.value = f;
    o.connect(gain(depth)).connect(param);
    o.start();
  };
  lfo(0.067, 0.1, bedG.gain);
  lfo(0.11, 320, lp.frequency);
  lfo(0.049, 0.14, patG.gain);
  lfo(0.083, 0.025, hissG.gain);
  lfo(0.09, 90, windF);
  rainLevel(true);
}
// Heavier rain is louder and brighter.
function rainLevel(fade = false) {
  if (!amb || !ac || !bedF || !patG || !windG || !windF) return;
  const t = ac.currentTime, k = wx.gain * (reduce ? 0.8 : 1);
  amb.gain.setTargetAtTime(k, t, fade ? 0.9 : 0.4);
  bedF.setTargetAtTime(wx.bed, t, 0.5);
  patG.gain.setTargetAtTime(wx.pat, t, 0.5);
  windG.gain.setTargetAtTime(0.9 * windGoal ** 1.5, t, 0.4);
  windF.setTargetAtTime(280 + 620 * windGoal, t, 0.5);
}
// A sawtooth through a narrow band: the glass's squeak.
function squeaker(ac: AudioContext, out: GainNode) {
  const o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain();
  const bp = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.value = 900;
  v.frequency.value = 7;
  vg.gain.value = 14;
  v.connect(vg).connect(o.frequency);
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  bp.Q.value = 6;
  g.gain.value = 0;
  o.connect(bp).connect(g).connect(out);
  o.start();
  v.start();
  sq = { o, bp, g };
}
// Glass squeaks in short chirps while the finger keeps moving.
function squeak(speed: number) {
  const a = live();
  if (!a || !sq) return;
  const t = a.currentTime + LEAD;
  if (t < sqNext || speed < 160) return;
  if (Math.random() > 0.3) { sqNext = t + 0.05; return; }
  const dur = rand(0.07, 0.24), f = rand(620, 1000) * (1 + Math.min(speed, 2400) / 4000);
  const amp = 0.028 * Math.min(1, speed / 900);
  const fq = sq.o.frequency, gg = sq.g.gain;
  fq.cancelScheduledValues(t);
  fq.setValueAtTime(f, t);
  fq.linearRampToValueAtTime(f * jit(0.1) * 1.06, t + dur);
  sq.bp.frequency.setValueAtTime(f * 2.1, t);
  gg.cancelScheduledValues(t);
  gg.setValueAtTime(0, t);
  gg.linearRampToValueAtTime(amp, t + 0.02);
  gg.setValueAtTime(amp, t + dur);
  gg.linearRampToValueAtTime(0, t + dur + 0.04);
  sqNext = t + dur + rand(0.12, 0.55);
}
// A running drop ticks: a rising plink over a tiny click.
function drip(x: number, size: number) {
  const a = live();
  if (!a || voices >= MAXV || !out) return;
  const t = a.currentTime + LEAD;
  if (t < dripNext) return;
  dripNext = t + rand(0.08, 0.28);
  const f = (1 - 0.35 * size) * jit(0.12), g = level() * (0.45 + 0.55 * size) * jit(0.15);
  let end: AudioNode = out, pan: StereoPannerNode | null = null;
  if (a.createStereoPanner) {
    pan = a.createStereoPanner();
    pan.pan.value = clamp(x * 1.6 - 0.8, -0.8, 0.8);
    pan.connect(out);
    end = pan;
  }
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(1100 * f, t);
  o.frequency.exponentialRampToValueAtTime(2100 * f, t + 0.03);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.06 * g, t + 0.002);
  og.gain.setTargetAtTime(0, t + 0.002, 0.016);
  o.connect(og).connect(end);
  o.start(t);
  o.stop(t + 0.12);
  const src = a.createBufferSource(), hp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  hp.type = 'highpass';
  hp.frequency.value = 2600;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.08 * g, t + 0.0005);
  ng.gain.setTargetAtTime(0, t + 0.0005, 0.002);
  src.connect(hp).connect(ng).connect(end);
  src.start(t, Math.random() * 0.9, 0.02);
  track(o, og, ng, ...(pan ? [pan] : []));
}

/* ---------- the glass: the shared Simulated wet pane ---------- */
// Each weather sets drop and mist rates per second and the sound.
interface Weather { rain: number; mist: number; gain: number; bed: number; pat: number }
const WEATHER: Record<string, Weather> = {
  drizzle: { rain: 10, mist: 110, gain: 0.4, bed: 1100, pat: 0.3 },
  rain: { rain: 30, mist: 260, gain: 0.62, bed: 1500, pat: 0.45 },
  storm: { rain: 72, mist: 560, gain: 1, bed: 2300, pat: 0.7 },
};
let wx = WEATHER.rain, windGoal = 0;
// Drips and squeaks come from the pane; the sound plays them.
const glass = createWetGlassSim({ haze: HAZE, onDrip: drip, onWipe: squeak });
// Rates stop in the run-out and slow under reduced motion.
const drive = () => {
  const k = tv.state === 'settle' || tv.state === 'sleep' ? 0 : reduce ? 0.45 : 1;
  return { rain: wx.rain * k, mist: wx.mist * k, wind: windGoal, reduce };
};

function layoutGlass(w: number, h: number) {
  glass.layout(w, h);
  if (Math.abs(w / h - sceneA) > 0.004) buildScene(w / h);
}


/* ---------- WebGL ---------- */
const TRI = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// Sky, skyline and street, softened by uBlur.
const BG_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uA, uBlur;
uniform float uRoof[${NB}];
uniform int uView;
uniform vec3 uSkyTop, uSkyMid, uGlow, uBldg, uStreet, uSheen;
out vec4 o;
float roofAt(float i) { return uRoof[int(clamp(i, 0.0, ${NB - 1}.0))]; }
// Neighbouring roofs blend across each block edge.
float roof(float x, float w) {
  float f = x / ${BW}, i = floor(f), t = f - i;
  if (t < 0.5) return mix(roofAt(i - 1.0), roofAt(i), smoothstep(-w, w, t));
  return mix(roofAt(i), roofAt(i + 1.0), smoothstep(-w, w, t - 1.0));
}
// One conifer layer: the top edge of the nearest crown at x.
float pines(float x, float w, float hs, float seed) {
  float r = 2.0, f = x / w, i = floor(f);
  for (int k = -2; k <= 2; k++) {
    float c = i + float(k), j = fract(sin((c + seed) * 12.9898) * 43758.5453);
    float cx = (c + 0.2 + 0.6 * j) * w;
    float top = roofAt(mod(c * 3.0 + seed, ${NB}.0)) * hs + 0.02;
    r = min(r, top + abs(x - cx) * (2.4 + 1.2 * j));
  }
  return r;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float x = uv.x * uA, y = 1.0 - uv.y, b = uBlur + 0.004;
  vec3 sky = mix(uSkyTop, uSkyMid, smoothstep(0.0, 0.4, y));
  sky = mix(sky, uGlow, smoothstep(0.16, 0.6, y));
  vec3 col, street = mix(uSheen, uStreet, smoothstep(${YS}, 0.95, y));
  if (uView == 1) {
    // A far, hazy tree line, then a near, darker one.
    float rf = pines(x, 0.05, 0.85, 0.0), rn = pines(x, 0.09, 1.0, 7.0) + 0.05;
    col = mix(sky, uBldg, 0.55);
    col = mix(sky, col, smoothstep(rf - b, rf + b, y));
    col = mix(col, uBldg * (0.85 + 0.6 * clamp(y - rn, 0.0, 0.4)), smoothstep(rn - b, rn + b, y));
    // The road catches a faint sheen low across the floor.
    street = mix(street, uSheen * 0.8, 0.45 * exp(-pow((y - 0.72) / 0.045, 2.0)));
  } else {
    float r = roof(x, min(b / ${BW}, 0.5));
    col = mix(sky, uBldg * (0.85 + 0.6 * clamp(y - r, 0.0, 0.4)), smoothstep(r - b, r + b, y));
  }
  col = mix(col, street, smoothstep(${YS} - b, ${YS} + b, y));
  o = vec4(col, 1.0);
}`;
const BOKEH_VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aA;
layout(location = 2) in vec4 aB;
layout(location = 3) in vec3 aC;
uniform float uA, uT, uBlur;
out vec2 vQ;
out vec3 vCol;
void main() {
  float x = aA.x;
  // Drifting lights wrap around beyond the panel's edges.
  if (aC.x != 0.0) x = mod(aA.x + aC.x * uT + 0.3, uA + 0.6) - 0.3;
  float r = aA.z * (1.0 + 1.1 * uBlur) + 0.035 * uBlur;
  float s = 1.0 + aC.y * (0.6 * sin(uT * aB.w + aA.w) + 0.4 * sin(uT * aB.w * 2.37 + aA.w * 3.1));
  vCol = aB.rgb * s * mix(1.0, 2.2 * aA.z * aA.z / (r * r), uBlur);
  vQ = aCorner;
  vec2 p = vec2(x, aA.y) + aCorner * r * vec2(1.0, aC.z);
  gl_Position = vec4(p.x / uA * 2.0 - 1.0, 1.0 - 2.0 * p.y, 0.0, 1.0);
}`;
const BOKEH_FS = `#version 300 es
precision highp float;
uniform float uBlur;
in vec2 vQ;
in vec3 vCol;
out vec4 o;
void main() {
  float d = length(vQ);
  if (d >= 1.0) discard;
  // A defocused light is a soft disc with a slightly brighter rim.
  float disc = smoothstep(1.0, 0.8, d) * (0.74 + 0.26 * smoothstep(0.45, 0.9, d)) * (0.95 - 0.07 * vQ.y);
  float soft = exp(-3.2 * d * d) * smoothstep(1.0, 0.7, d);
  o = vec4(vCol * mix(disc, soft, uBlur), 1.0);
}`;

interface Program {
  p: WebGLProgram;
  v: WebGLShader;
  f: WebGLShader;
  u: Record<string, WebGLUniformLocation | null>;
}
interface Programs { bg: Program; bokeh: Program }
interface Target {
  tex: WebGLTexture | null;
  fb: WebGLFramebuffer | null;
  w: number;
  h: number;
}
let gl: WebGL2RenderingContext, FLOAT = false, P: Programs;
let emptyVao: WebGLVertexArrayObject | null = null, bokehVao: WebGLVertexArrayObject | null = null;
let quadBuf: WebGLBuffer | null = null, lightBuf: WebGLBuffer | null = null;
let sharp: Target, soft: Target, ready = false;

function compile(vs: string, fs: string): Program {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram() as WebGLProgram, v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { p, v, f, u: {} };
}
function uni(prog: Program, names: string[]) {
  for (const n of names) prog.u[n] = gl.getUniformLocation(prog.p, n);
}
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl) throw new Error('WebGL 2 unavailable');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  // Float targets keep bright lights from clipping.
  if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) {
    const t = gl.createTexture(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 4, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    FLOAT = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(t);
  }
  const progs = { bg: compile(TRI, BG_FS), bokeh: compile(BOKEH_VS, BOKEH_FS) };
  // Polling lets the driver link off the main thread.
  const all = [...Object.values(progs), ...glass.init(gl)];
  if (par) while (!gl.isContextLost() && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await nextFrame();
  for (const q of all) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(q.f) || gl.getShaderInfoLog(q.v) || gl.getProgramInfoLog(q.p) || 'link failed');
  }
  P = progs;
  uni(P.bg, ['uRes', 'uA', 'uBlur', 'uRoof', 'uView', ...Object.keys(VIEWS.dusk.sky)]);
  uni(P.bokeh, ['uA', 'uT', 'uBlur']);
  applyView();

  emptyVao = gl.createVertexArray();
  quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };
  bokehVao = gl.createVertexArray();
  gl.bindVertexArray(bokehVao);
  corner();
  lightBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lightBuf);
  [[1, 4, 0], [2, 4, 16], [3, 3, 32]].forEach(([loc, n, off]) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 48, off);
    gl.vertexAttribDivisor(loc, 1);
  });
  gl.bindVertexArray(null);
  glass.finish();
  if (nLights) uploadLights();
}
function texParams(min: number) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
function uploadLights() {
  gl.bindBuffer(gl.ARRAY_BUFFER, lightBuf);
  gl.bufferData(gl.ARRAY_BUFFER, lightData, gl.STATIC_DRAW);
  gl.useProgram(P.bg.p);
  gl.uniform1fv(P.bg.u.uRoof, roofs);
}
function target(w: number, h: number, fmt: number, filter: number, mips = false): Target {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, fmt, w, h);
  texParams(filter);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h };
}
function freeTarget(t: Target | undefined) {
  if (!t) return;
  gl.deleteTexture(t.tex);
  gl.deleteFramebuffer(t.fb);
}
// A fresh canvas gets fresh targets and a fresh mist.
function allocTargets() {
  [sharp, soft].forEach(freeTarget);
  const cw = canvas.width, ch = canvas.height, hdr = FLOAT ? gl.RGBA16F : gl.RGBA8;
  sharp = target(Math.ceil(cw / 2), Math.ceil(ch / 2), hdr, gl.LINEAR_MIPMAP_LINEAR, true);
  soft = target(Math.ceil(cw / 4), Math.ceil(ch / 4), hdr, gl.LINEAR);
  glass.alloc(cw, ch);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
function fit() {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  rect = null;
  const p = pixelRatio(w, h, { maxDpr: 1.5, budget: 1.4e6, low: lowDpr });
  const cw = Math.round(w * p), ch = Math.round(h * p);
  if (w !== glass.width || h !== glass.height) layoutGlass(w, h);
  if (canvas.width === cw && canvas.height === ch) return;
  canvas.width = cw;
  canvas.height = ch;
  // Old queued stamps were in the old pixel scale.
  glass.setPixelRatio(cw / w);
  if (!ready) return;
  allocTargets();
  // A resized canvas is blank until drawn, so draw now.
  if (running) render(performance.now());
}

/* ---------- drawing ---------- */
function backdrop(t: Target, blur: number, time: number) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
  gl.viewport(0, 0, t.w, t.h);
  gl.disable(gl.BLEND);
  gl.useProgram(P.bg.p);
  gl.uniform2f(P.bg.u.uRes, t.w, t.h);
  gl.uniform1f(P.bg.u.uA, sceneA);
  gl.uniform1f(P.bg.u.uBlur, blur ? 0.09 : 0.026);
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.FUNC_ADD);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.useProgram(P.bokeh.p);
  gl.uniform1f(P.bokeh.u.uA, sceneA);
  gl.uniform1f(P.bokeh.u.uT, time);
  gl.uniform1f(P.bokeh.u.uBlur, blur);
  gl.bindVertexArray(bokehVao);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nLights);
}
function render(now: number, dt = 0) {
  const time = ((now / 1000) % 5000) * (reduce ? 0.5 : 1);
  backdrop(sharp, 0, time);
  gl.bindTexture(gl.TEXTURE_2D, sharp.tex);
  gl.generateMipmap(gl.TEXTURE_2D);
  backdrop(soft, 1, time);
  glass.render(sharp.tex, soft.tex, dt);
  if (filmLive()) film!.render(now); // film-trial
}

/* ---------- one loop, running while the window is in view ---------- */
let raf = 0, last = 0, running = false, onScreen = false, lowDpr = false, slow = 0, frames = 0;
function frame(now: number) {
  raf = 0;
  if (!running || !ready) return;
  // A held tick draws nothing; the next frame's dt covers it.
  if (filmHold(now)) { raf = requestAnimationFrame(frame); return; } // film-trial
  const raw = Math.max(0, (now - last) / 1000), dt = Math.min(raw, 1 / 20);
  last = now;
  if (!tv.running()) { sync(); return; }
  // Sustained slow frames step the pixel ratio down one level.
  if (!lowDpr && ++frames > 30) {
    // A frame Film holds back is not a slow frame.
    const held = filmLive() ? 1 / film!.look.fps - 1 / 60 : 0; // film-trial
    slow = raw - held > 0.024 ? slow + 1 : Math.max(0, slow - 1); // film-trial
    if (slow > 40) { lowDpr = true; fit(); }
  }
  glass.advance(dt, drive());
  render(now, dt);
  if (frames === 2) { canvas.classList.add('on'); stage('first-frame'); }
  raf = requestAnimationFrame(frame);
}
// Off screen or hidden, the rain pauses and goes quiet.
function sync() {
  const run = ready && onScreen && !document.hidden && tv.running();
  if (run === running) return;
  running = run;
  if (run) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
    if (sound.on && ac && ac.state !== 'running') audio();
  } else {
    cancelAnimationFrame(raf);
    raf = 0;
    if (ac && ac.state === 'running') ac.suspend()?.catch(() => {});
  }
}

/* ---------- input ---------- */
let rect: DOMRect | null = null;
addEventListener('scroll', () => { rect = null; }, { passive: true });
function local(e: PointerEvent): [number, number] {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [e.clientX - r.left, e.clientY - r.top];
}
interface Stroke { x: number; y: number; t: number; R: number; v: number }
const strokes = new Map<number, Stroke>();
panel.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const [x, y] = local(e);
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  const R = glass.brush(e.pointerType);
  strokes.set(e.pointerId, { x, y, t: e.timeStamp, R, v: 0 });
  glass.wipe(x, y, R);
});
panel.addEventListener('pointermove', e => {
  const s = strokes.get(e.pointerId);
  if (!s) return;
  const list = e.getCoalescedEvents?.() || [];
  for (const c of list.length ? list : [e]) {
    const [x, y] = local(c), gap = Math.hypot(x - s.x, y - s.y);
    if (gap < 0.5) continue;
    glass.stroke(s.x, s.y, x, y, s.R);
    s.v = lerp(s.v, (gap / Math.max(4, c.timeStamp - s.t)) * 1000, 0.35);
    s.x = x;
    s.y = y;
    s.t = c.timeStamp;
  }
  squeak(s.v);
});
const lift = (e: PointerEvent) => strokes.delete(e.pointerId);
panel.addEventListener('pointerup', lift);
panel.addEventListener('pointercancel', lift);
panel.addEventListener('contextmenu', e => e.preventDefault());

// Space steps to the next weather and wraps round.
const nextWeather = () => {
  const choice = ui.choice;
  if (!choice) return;
  const keys = Object.keys(WEATHER);
  choice.set(keys[(keys.indexOf(choice.value) + 1) % keys.length], true);
};
// V steps to the next view and wraps round.
const nextView = () => {
  const row = ui.setting('view');
  if (!row) return;
  const keys = Object.keys(VIEWS);
  row.set(keys[(keys.indexOf(viewId) + 1) % keys.length] as typeof row.value, true);
};
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (ready) glass.sweep(e.key);
  } else if (e.key === ' ') {
    // Buttons and links keep Space for themselves.
    if ((e.target as Element).closest?.('button, a')) return;
    e.preventDefault();
    if (!e.repeat) nextWeather();
  } else if (e.key === 'v' || e.key === 'V') {
    if (!e.repeat) nextView();
  }
});
// A new quality choice clears the slow-frame step.
onQuality(() => { lowDpr = false; slow = 0; fit(); });
sound.onChange((on: boolean) => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});

/* ---------- start: shaders link while the glass is seeded ---------- */
function failed() {
  ready = false;
  sync();
  canvas.hidden = true;
  (panel.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls();
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; sync(); });
canvas.addEventListener('webglcontextrestored', async () => {
  try {
    await initGL();
    allocTargets();
    filmMake(); // film-trial
    ready = true;
    sync();
  } catch (err) { console.error(err); failed(); }
});
async function boot() {
  stage('build');
  await idle();
  fit();
  if (!glass.width) {
    layoutGlass(1160, 652);
    canvas.width = 1160;
    canvas.height = 652;
  }
  const gate = initGL();
  gate.catch(() => {});
  await idle();
  glass.seed(drive());
  try { await gate; } catch (err) { console.error(err); failed(); return; }
  ready = true;
  allocTargets();
  filmMake(); // film-trial
  new ResizeObserver(fit).observe(panel);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(panel);
  document.addEventListener('visibilitychange', sync);
}
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });


// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });