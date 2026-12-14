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
// The view never moves: only the drops blur, through the glass's speed map.
let film: FilmGl | null = null, filmOn = false;
const filmTick = filmClock(30);
try { filmOn = localStorage.getItem('stimming.rain.look') === 'film'; } catch { /* storage is off */ }
const filmRow = () => ({ type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: a light blend between frames and film grain.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => { filmOn = v === 'film'; film?.set(filmOn ? film.look : null); if (film) glass.trackSpeed(filmOn); filmTick.reset(); } });
// A new context needs a new Film; a lost one is already dead.
function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(gl, { look: null, toy: 'rain' });
  film.set(filmOn ? film.look : null);
  // The drops' speed map gives Film its object blur.
  glass.trackSpeed(filmOn);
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
      options: [{ value: 'dusk', label: 'Street at dusk' }, { value: 'night', label: 'City at night' }, { value: 'forest', label: 'Forest' },
        { value: 'train', label: 'Train window' }, { value: 'cafe', label: 'Café' },
        { value: 'harbour', label: 'Harbour' }, { value: 'village', label: 'Mountain village' },
        { value: 'fields', label: 'Open fields' }],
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
// Optional traits: flicker rate, extra wrap length, fixed phase.
interface More { rate?: number; wrap?: number; phase?: number }
// A negative amp switches a light on and off at its rate.
type Put = (x: number, y: number, rad: number, col: number[], k: number, amp: number, v?: number, tall?: number, more?: More) => void;
type Mirror = (x: number, y: number, rad: number, col: number[], k: number, amp: number, v?: number) => void;
// A builder fills the light list; the seeded random keeps each view stable.
type Build = (A: number, R: () => number, put: Put, mirror: Mirror, nb: number) => void;
// A wet floor or water mirrors each light about the line y.
interface Floor { y: number; k: number; off: number; tall: number; gain: number }
const STREET: Floor = { y: YS, k: 0.45, off: 0.05, tall: 2.2, gain: 0.16 };
interface View { label: string; shape: number; sky: Record<string, number[]>; haze: number[]; build: Build; floor?: Floor; wind?: number }
const fract = (x: number) => x - Math.floor(x);
// One street, two hours: the builders share a shape and differ in numbers.
function street(lit: Lit, n: { win: number; warm: number; far: number; neon: number; cars: number[]; bus: number }, k: { lamp: number; neon: number }): Build {
  return (A, R, put, mirror, nb) => {
    // Rooms glow warm or cool; some switch on and off slowly.
    for (let n1 = Math.round(n.win * A), i = 0; i < n1; i++) {
      const b = Math.floor(R() * nb), x = (b + 0.15 + 0.7 * R()) * BW;
      const y = roofs[b] + 0.03 + R() * Math.max(0.02, YS - roofs[b] - 0.08), sw = R() < 0.35;
      put(x, y, 0.007 + 0.017 * R() ** 2, R() < n.warm ? lit.warm : lit.cool, 0.05 + 0.32 * R() ** 2, sw ? -0.3 - 0.5 * R() : 0.05, 0, 1, sw ? { rate: 0.015 + 0.04 * R() } : undefined);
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
    // A red light blinks on the far mast; BG_FS draws the mast.
    put(A * 0.72, 0.175, 0.011, lit.tail, 0.9, -1.6, 0, 1, { rate: 1.7 });
    // Now and then a bus passes, its windows lit.
    for (let i = 0; i < n.bus; i++) {
      const x0 = R() * A, v = -0.045 - 0.012 * R(), more = { wrap: 4 + 3 * R() };
      for (let w = 0; w < 7; w++) put(x0 + 0.06 + w * 0.045, 0.69, 0.016, lit.warm, 0.32, 0.05, v, 1, more);
      put(x0, 0.735, 0.04, lit.head, 1, 0.03, v, 1, more);
      put(x0, 0.82, 0.034, lit.head, 0.18, 0.06, v, 2.4, more);
    }
    // A plane crosses high up, its strobe blinking.
    const px = R() * A;
    put(px, 0.07, 0.006, lit.cool, 1.2, -1.75, 0.018, 1, { wrap: 5, rate: 3.2 });
    put(px + 0.012, 0.072, 0.005, lit.tail, 0.6, 0.05, 0.018, 1, { wrap: 5 });
  };
}
// A few dim lights in a dark wood, with one slow car on the road.
const forest: Build = (A, R, put, mirror) => {
  // Cabin windows sit low between the trunks; one switches now and then.
  for (let n1 = 2 + (R() < 0.6 ? 1 : 0), i = 0; i < n1; i++) {
    const x = A * (0.18 + 0.64 * R()), y = 0.46 + R() * 0.07, rad = 0.008 + R() * 0.004, amp = i ? 0.02 : -0.45;
    put(x, y, rad, LIT.warm, 0.9, amp, 0, 1, { rate: 0.025 });
    mirror(x, y, rad, LIT.warm, 0.9, amp);
  }
  // Far house lights show cool and very dim.
  for (let n1 = Math.round(2 + 2.5 * A), i = 0; i < n1; i++) {
    put(A * (0.05 + 0.9 * R()), 0.42 + R() * 0.16, 0.006 + R() * 0.004, LIT.cool, 0.12 + 0.14 * R(), 0.06);
  }
  // Now and then a far car winds through the trees.
  const fx = R() * A, fm = { wrap: 3 + 2 * R() };
  for (const dx of [0, 0.02]) put(fx + dx, 0.555, 0.009, LIT.head, 0.45, 0.05, 0.022, 1, fm);
  // One car drifts along the road; its glow lies weakly on the wet floor.
  const rad = 0.034, gap = 2.3 * rad, y = 0.7, x = (A + 0.5) * R() - 0.25, v = -(0.016 + R() * 0.01);
  for (const dx of [0, gap]) {
    put(x + dx, y, rad, LIT.head, 0.8, 0.03, v);
    put(x + dx, y + 0.07, rad * 0.85, LIT.head, 0.14, 0.06, v, 2.4);
  }
};
// Night country from a train: near lights pass fast, far ones slowly.
const train: Build = (A, R, put) => {
  // A start anywhere on the light's wrap path.
  const at = (wrap: number) => R() * (A + 0.6 + wrap) - 0.3;
  // Farm lights far off drift by slowly.
  for (let n1 = Math.round(4 + 4 * A), i = 0; i < n1; i++) {
    put(at(0), 0.47 + R() * 0.07, 0.005 + 0.008 * R() ** 2, R() < 0.75 ? LIT.warm : LIT.cool, 0.22 + 0.3 * R(), 0.05, -0.012);
  }
  // House and road lights at middle distance pass faster.
  for (let n1 = Math.round(3 + 3 * A), i = 0; i < n1; i++) {
    put(at(2), 0.55 + R() * 0.035, 0.012 + 0.014 * R(), R() < 0.5 ? LIT.lamp : LIT.warm, 0.3 + 0.4 * R(), 0.05, -0.07, 1, { wrap: 2 });
  }
  // Signal lamps by the track flash past.
  for (let i = 0; i < 2; i++) put(at(6), 0.46 + 0.03 * R(), 0.032, i ? LIT.go : LIT.tail, 0.9, 0.02, -0.8, 1, { wrap: 6 });
  // A level crossing: two red lamps blink in turn.
  const cx = at(10), cm = { wrap: 10 };
  put(cx, 0.52, 0.03, LIT.tail, 1.1, -1, -0.55, 1, { ...cm, rate: 5, phase: 0 });
  put(cx + 0.07, 0.52, 0.03, LIT.tail, 1.1, -1, -0.55, 1, { ...cm, rate: 5, phase: Math.PI });
  put(cx + 0.14, 0.36, 0.05, LIT.lamp, 0.9, 0.03, -0.55, 1, cm);
  put(cx + 0.1, 0.5, 0.2, LIT.lamp, 0.07, 0.02, -0.55, 1, cm);
  // A station passes now and then: platform lamps and a broad glow.
  const sx = at(14), sm = { wrap: 14 };
  for (let i = 0; i < 9; i++) put(sx + i * 0.2, 0.33 + 0.015 * R(), 0.04 + 0.015 * R(), i % 3 ? LIT.cool : LIT.warm, 0.85, 0.03, -0.45, 1, sm);
  for (let i = 0; i < 6; i++) put(sx + 0.15 + i * 0.27, 0.47, 0.02, LIT.warm, 0.4, 0.05, -0.45, 1, sm);
  put(sx + 0.8, 0.45, 0.24, LIT.cool, 0.08, 0.02, -0.45, 1, sm);
};
// A café across a wet street; BG_FS centres its front.
const cafe: Build = (A, R, put, mirror) => {
  const c = A / 2;
  // Pendant lamps hang in a row inside.
  for (let i = 0; i < 5; i++) {
    const x = c - 0.36 + i * 0.13 + 0.01 * (R() - 0.5), r = 0.02 + 0.01 * R();
    put(x, 0.345, r, LIT.lamp, 1.05, 0.02);
    mirror(x, 0.345, r, LIT.lamp, 0.9, 0.02);
  }
  // Candles flicker on the tables.
  for (let i = 0; i < 7; i++) put(c - 0.4 + 0.56 * R(), 0.495 + 0.03 * R(), 0.006 + 0.005 * R(), LIT.lamp, 0.55, 0.22, 0, 1, { rate: 5 + 5 * R() });
  // String lights hang in swags along the awning.
  for (let i = 0; i < 18; i++) put(c - 0.45 + i * 0.04, 0.3 + 0.012 * Math.sin(Math.PI * ((i % 6) / 6)), 0.007 + 0.003 * R(), LIT.warm, 0.7, 0.06);
  // The sign's glow spreads wide and low.
  put(c - 0.1, 0.232, 0.15, LIT.rose, 0.3, 0.03, 0, 0.4);
  // Rooms upstairs switch on and off; BG_FS spaces their panes 0.2 apart.
  for (let n1 = Math.round(4 * A), i = 0; i < n1; i++) {
    const x = (Math.floor(R() * A / 0.2) + 0.5) * 0.2;
    put(x, 0.11 + 0.06 * R(), 0.018 + 0.01 * R(), R() < 0.7 ? LIT.warm : LIT.cool, 0.25, -0.35 - 0.5 * R(), 0, 1, { rate: 0.02 + 0.04 * R() });
  }
  // A sodium street lamp stands at the left.
  const lx = Math.max(0.12, c - 0.7);
  put(lx, 0.17, 0.055, LIT_NIGHT.lamp, 1.1, 0.03);
  mirror(lx, 0.17, 0.055, LIT_NIGHT.lamp, 1.1, 0.03);
  // Cars pass in the near street now and then.
  for (let i = 0; i < 2; i++) {
    const head = i === 0, y = head ? 0.76 : 0.7, v = head ? 0.22 : -0.18, m = { wrap: 5 + 4 * R() }, x0 = R() * A;
    const col = head ? LIT.head : LIT.tail, rad = head ? 0.05 : 0.04;
    for (const dx of [0, 2.3 * rad]) {
      put(x0 + dx, y, rad, col, head ? 1 : 0.7, 0.03, v, 1, m);
      put(x0 + dx, y + 0.1, rad * 0.85, col, 0.16, 0.06, v, 2.4, m);
    }
  }
};
// A harbour; BG_FS draws the cranes, boats and lighthouse at fixed places.
const harbour: Build = (A, R, put, mirror) => {
  // A town strings its lights along the far shore.
  const town = [LIT_NIGHT.lamp, LIT.warm, LIT.cool];
  for (let n1 = Math.round(16 * A), i = 0; i < n1; i++) {
    const x = R() * A, y = 0.47 + 0.04 * R(), rad = 0.004 + 0.008 * R() ** 2, col = town[Math.floor(R() * 3)], k = 0.3 + 0.4 * R();
    put(x, y, rad, col, k, 0.08);
    mirror(x, y, rad, col, k, 0.08);
  }
  // Red lights blink on the crane tops.
  for (let i = 0; i < 2; i++) put(A * (0.1 + 0.18 * i), 0.2, 0.01, LIT.tail, 0.9, -1.5, 0, 1, { rate: 1.9 + 0.3 * i });
  // Sodium lamps line the quay.
  for (let i = 0; i < 3; i++) {
    const x = A * (0.04 + 0.11 * i);
    put(x, 0.47, 0.03, LIT_NIGHT.lamp, 0.8, 0.03);
    mirror(x, 0.47, 0.03, LIT_NIGHT.lamp, 0.8, 0.03);
  }
  // Each boat shows a masthead light and a side light.
  for (let i = 0; i < 3; i++) {
    const x = A * (0.39 + 0.08 * i);
    put(x, 0.44, 0.008, LIT.warm, 0.7, 0.1);
    mirror(x, 0.44, 0.008, LIT.warm, 0.7, 0.1);
    put(x - 0.025, 0.526, 0.006, i % 2 ? LIT.go : LIT.tail, 0.5, 0.05);
  }
  // Cool lamps light the breakwater.
  for (let i = 0; i < 3; i++) put(A * 0.64 + 0.08 + i * 0.12, 0.5, 0.015, LIT.cool, 0.5, 0.04);
  // A ferry crosses far out, slowly, now and then.
  const fx = R() * A;
  for (let i = 0; i < 6; i++) put(fx + i * 0.018, 0.505, 0.005, LIT.warm, 0.6, 0.04, 0.012, 1, { wrap: 2.5 });
};
// A mountain village; BG_FS centres the houses at the middle.
const village: Build = (A, R, put) => {
  const c = A / 2;
  // Windows crowd the village on the slope; some switch now and then.
  for (let i = 0; i < 34; i++) {
    const x = c + (R() + R() + R() - 1.5) * 0.28, y = 0.505 + 0.055 * R(), sw = R() < 0.3;
    put(x, y, 0.004 + 0.007 * R() ** 2, R() < 0.85 ? LIT.warm : LIT.cool, 0.3 + 0.5 * R(), sw ? -0.4 - 0.4 * R() : 0.04, 0, 1, sw ? { rate: 0.02 + 0.03 * R() } : undefined);
  }
  // Street lamps follow the road below the houses.
  for (let n1 = Math.round(5 * A), i = 0; i < n1; i++) put(((i + 0.5) / n1) * A, 0.583, 0.01, LIT_NIGHT.lamp, 0.6, 0.03);
  // A hut burns one light high on the mountain.
  put(A * 0.78, 0.37, 0.006, LIT.warm, 0.5, 0.05);
  // Cars climb and descend on the two roads, now and then.
  for (let i = 0; i < 3; i++) {
    const y = i === 2 ? 0.64 : 0.586, v = (i % 2 ? -1 : 1) * (0.025 + 0.01 * R()), m = { wrap: 2 + 3 * R() }, x0 = R() * A;
    for (const dx of [0, 0.018]) put(x0 + dx, y, 0.01, LIT.head, 0.8, 0.04, v, 1, m);
  }
};
// Open fields; the turbine places match the loop in BG_FS.
const fields: Build = (A, R, put) => {
  // Turbine hubs blink red, all together.
  for (let k = 0; k < 6; k++) {
    const dk = 0.45 + 0.55 * fract(k * 0.618 + 0.2);
    put(A * (0.06 + 0.175 * k) + 0.03 * Math.sin(k * 2.3), 0.64 - 0.17 * dk, 0.004 + 0.006 * dk, LIT.tail, 0.5 + 0.5 * dk, -1.5, 0, 1, { rate: 1.6, phase: 0 });
  }
  // The farm shows a lit window and a yard lamp.
  put(A * 0.3 - 0.01, 0.625, 0.007, LIT.warm, 0.8, 0.04);
  put(A * 0.3 + 0.06, 0.6, 0.016, LIT_NIGHT.lamp, 0.7, 0.03);
  // A far village glows on the horizon.
  for (let i = 0; i < 6; i++) put(A * 0.82 + (R() - 0.5) * 0.12, 0.63 + 0.006 * R(), 0.004 + 0.004 * R(), LIT.warm, 0.35, 0.08);
  // A car crosses on the far road now and then.
  const x0 = R() * A;
  for (const dx of [0, 0.015]) put(x0 + dx, 0.655, 0.008, LIT.head, 0.6, 0.04, 0.03, 1, { wrap: 3 });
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
    build: street(LIT, { win: 20, warm: 0.75, far: 12, neon: 2.6, cars: [1.4, 1.3], bus: 1 }, { lamp: 1, neon: 1 }),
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
    build: street(LIT_NIGHT, { win: 60, warm: 0.85, far: 16, neon: 2.6, cars: [0.6, 0.7], bus: 1 }, { lamp: 1.35, neon: 1.3 }),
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
  train: {
    label: 'Train window',
    shape: 2,
    sky: {
      uSkyTop: linear(0.14, 0.035, 262),
      uSkyMid: linear(0.24, 0.045, 255),
      uGlow: linear(0.4, 0.05, 240),
      uBldg: linear(0.08, 0.016, 250),
      uStreet: linear(0.1, 0.02, 145),
      uSheen: linear(0.2, 0.03, 235),
    },
    // Moonlit fog is cool and dim.
    haze: linear(0.32, 0.025, 250),
    build: train,
    // The train's speed drives the drops sideways.
    wind: 0.55,
  },
  cafe: {
    label: 'Café',
    shape: 3,
    sky: {
      uSkyTop: linear(0.2, 0.05, 265),
      uSkyMid: linear(0.27, 0.055, 268),
      uGlow: linear(0.8, 0.12, 70),
      uBldg: linear(0.16, 0.025, 40),
      uStreet: linear(0.1, 0.015, 260),
      uSheen: linear(0.22, 0.03, 60),
    },
    // Fog in front of a lit room glows warm.
    haze: linear(0.42, 0.035, 60),
    build: cafe,
    floor: { y: 0.62, k: 0.85, off: 0.02, tall: 2.6, gain: 0.2 },
  },
  harbour: {
    label: 'Harbour',
    shape: 4,
    sky: {
      uSkyTop: linear(0.13, 0.04, 258),
      uSkyMid: linear(0.25, 0.05, 250),
      uGlow: linear(0.38, 0.06, 222),
      uBldg: linear(0.08, 0.02, 240),
      uStreet: linear(0.07, 0.02, 232),
      uSheen: linear(0.16, 0.035, 225),
    },
    // Sea fog is cool and blue-green.
    haze: linear(0.36, 0.03, 225),
    build: harbour,
    // Still water stretches each light into a long column.
    floor: { y: 0.52, k: 1, off: 0.005, tall: 3.4, gain: 0.22 },
  },
  village: {
    label: 'Mountain village',
    shape: 5,
    sky: {
      uSkyTop: linear(0.32, 0.06, 262),
      uSkyMid: linear(0.45, 0.06, 252),
      uGlow: linear(0.58, 0.06, 15),
      uBldg: linear(0.15, 0.03, 252),
      uStreet: linear(0.1, 0.02, 165),
      uSheen: linear(0.22, 0.03, 240),
    },
    // Mountain cloud is cool and pale.
    haze: linear(0.5, 0.03, 245),
    build: village,
  },
  fields: {
    label: 'Open fields',
    shape: 6,
    sky: {
      uSkyTop: linear(0.22, 0.02, 250),
      uSkyMid: linear(0.33, 0.025, 240),
      uGlow: linear(0.58, 0.06, 78),
      uBldg: linear(0.1, 0.015, 250),
      uStreet: linear(0.12, 0.03, 130),
      uSheen: linear(0.24, 0.03, 100),
    },
    // Storm fog is grey-blue.
    haze: linear(0.45, 0.02, 225),
    build: fields,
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
  // The last float is extra wrap length, for rare passers.
  let ph = 0, rate = 1;
  const put: Put = (x, y, rad, col, k, amp, v = 0, tall = 1, more) => {
    ph = more?.phase ?? R() * TAU;
    rate = more?.rate ?? 0.4 + R() * 1.1;
    // Each light drifts a little in hue, so no two match.
    const j = () => k * (1 + 0.14 * (R() - 0.5));
    L.push(x, y, rad, ph, col[0] * j(), col[1] * j(), col[2] * j(), rate, v, amp, tall, more?.wrap ?? 0);
  };
  // The wet floor mirrors each light as a dim upright streak.
  // The streak keeps its light's phase, so both switch together.
  const f = VIEWS[viewId].floor ?? STREET;
  const mirror: Mirror = (x, y, rad, col, k, amp, v = 0) => put(x, f.y + (f.y - y) * f.k + f.off, rad * 0.9, col, k * f.gain, amp < 0 ? amp : amp * 1.6, v, f.tall, { phase: ph, rate });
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
let askedAt = -1e9, voices = 0;
let amb: GainNode | null = null, bedF: AudioParam | null = null, patG: GainNode | null = null;
let windG: GainNode | null = null, windF: AudioParam | null = null, sq: Squeaker | null = null, sqNext = 0;
let recF: AudioParam | null = null;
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
// The rain bed: a recording, plus synthetic wind.
// Pink noise and hiss stand in until the recording decodes.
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
  // A recorded rain bed replaces the synthetic bed once it decodes.
  // Its 60 s loop has a crossfaded seam.
  fetch('sound/rain-bed.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => {
    if (!amb) return;
    const rl = filter('lowpass', 2400, 0.5), recG = gain(0);
    recF = rl.frequency;
    const s = ac.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start(0, Math.random() * buf.duration);
    s.connect(rl).connect(recG).connect(amb);
    recG.gain.setTargetAtTime(0.9, ac.currentTime, 1.2);
    bedG.gain.cancelScheduledValues(0);
    bedG.disconnect();
    hissG.disconnect();
    rainLevel();
  }).catch(() => {});
  // Wind: slowed noise through a band that climbs with the slider.
  // It skips the rain's level, so every weather hears the same wind.
  const wb = filter('bandpass', 280, 0.7);
  windG = gain(0);
  windF = wb.frequency;
  // The wind is outside, so the glass muffles it.
  loop(bed, 0.6, 1.3).connect(wb).connect(filter('lowpass', 420, 0.5)).connect(windG).connect(out);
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
  lfo(0.09, 50, windF);
  rainLevel(true);
}
// Heavier rain is louder and brighter.
function rainLevel(fade = false) {
  if (!amb || !ac || !bedF || !patG || !windG || !windF) return;
  const t = ac.currentTime, k = wx.gain * (reduce ? 0.8 : 1);
  amb.gain.setTargetAtTime(k, t, fade ? 0.9 : 0.4);
  bedF.setTargetAtTime(wx.bed, t, 0.5);
  patG.gain.setTargetAtTime(wx.pat, t, 0.5);
  windG.gain.setTargetAtTime(0.35 * windGoal ** 1.5, t, 0.4);
  windF.setTargetAtTime(200 + 260 * windGoal, t, 0.5);
  // The glass muffles the drops; a storm opens them a little.
  if (recF) recF.setTargetAtTime(wx.bed * 1.6, t, 0.5);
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
// The recording carries the drops; no synthetic drip plays.
const glass = createWetGlassSim({ haze: HAZE, onWipe: squeak });
// Rates stop in the run-out and slow under reduced motion.
const drive = () => {
  const k = tv.state === 'settle' || tv.state === 'sleep' ? 0 : reduce ? 0.45 : 1;
  // A view may set a wind floor, as a moving train does.
  return { rain: wx.rain * k, mist: wx.mist * k, wind: Math.max(windGoal, VIEWS[viewId].wind ?? 0), reduce };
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
uniform float uA, uBlur, uT, uCalm;
uniform float uRoof[${NB}];
uniform int uView;
uniform vec3 uSkyTop, uSkyMid, uGlow, uBldg, uStreet, uSheen;
out vec4 o;
const float TAU = 6.2831853;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm1(float x) { return 0.5 * n1(x) + 0.3 * n1(x * 2.3 + 1.7) + 0.2 * n1(x * 5.1 + 4.3); }
float fbm2(vec2 p) { return 0.5 * n2(p) + 0.3 * n2(p * 2.1 + 3.1) + 0.2 * n2(p * 4.3 + 7.7); }
// Cover below a top edge; y runs down.
float below(float top, float y, float b) { return smoothstep(top - b, top + b, y); }
// Cover between two edges, soft over b.
float band(float x, float x0, float x1, float b) { return smoothstep(x0 - b, x0 + b, x) * smoothstep(x1 + b, x1 - b, x); }
// Blur spreads a thin line, so its ink thins out.
float ink(float w, float b) { return clamp((w + 0.002) / (0.5 * (w + b)), 0.0, 1.0); }
// Cover of a line from a to c, half width w.
float seg(vec2 p, vec2 a, vec2 c, float w, float b) {
  vec2 pa = p - a, ba = c - a;
  float d = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  return smoothstep(w + b, w - b, d) * ink(w, b);
}
// Cover of an ellipse at c with radii r.
float blob(vec2 p, vec2 c, vec2 r, float b) {
  float e = b / min(r.x, r.y);
  return smoothstep(1.0 + e, 1.0 - e, length((p - c) / r));
}
// The sky: the view's gradient, with low cloud drifting slowly.
vec3 skyAt(float x, float y) {
  vec3 s = mix(uSkyTop, uSkyMid, smoothstep(0.0, 0.4, y));
  s = mix(s, uGlow, smoothstep(0.16, 0.6, y));
  return s * (0.9 + 0.22 * fbm2(vec2(x * 1.6 + uT * 0.006, y * 5.0)));
}
float roofAt(float i) { return uRoof[int(clamp(i, 0.0, ${NB - 1}.0))]; }
// One block at local t: a body, maybe a tower.
float block(float i, float t, float y, float b, float bw, float top, float s) {
  float hb = h1(i * 3.1 + s), hc = h1(i * 7.3 + s + 9.0);
  float c = below(top, y, b);
  if (hb > 0.55) {
    float l = 0.1 + 0.3 * hc;
    c = max(c, band(t, l, l + 0.3 + 0.25 * hb, bw) * below(top - 0.03 - 0.09 * hc * hb, y, b));
  }
  if (hc > 0.72) c = max(c, band(t, 0.6, 0.78, bw) * below(top - 0.016, y, b));
  return c;
}
// The near row keeps the uRoof heights, so the window lights fit.
// Each edge blends two blocks' covers, so roofs leave no seam.
float nearRow(float x, float y, float b) {
  float f = x / ${BW}, i = floor(f), t = f - i, bw = b / ${BW}, e = min(bw, 0.5);
  float c = block(i, t, y, b, bw, roofAt(i), 0.0);
  if (t < 0.5) return mix(block(i - 1.0, t + 1.0, y, b, bw, roofAt(i - 1.0), 0.0), c, smoothstep(-e, e, t));
  return mix(c, block(i + 1.0, t - 1.0, y, b, bw, roofAt(i + 1.0), 0.0), smoothstep(-e, e, t - 1.0));
}
// The far row's roof height per block.
float farTop(float n) { float h = h1(n * 1.7 + 40.0); return 0.34 - 0.15 * h * h * h; }
// The far row is narrower and taller; haze pales it.
float farRow(float x, float y, float b) {
  float w = 0.05, f = x / w, i = floor(f), t = f - i, bw = b / w, e = min(bw, 0.5);
  float c = block(i, t, y, b, bw, farTop(i), 40.0);
  if (t < 0.5) return mix(block(i - 1.0, t + 1.0, y, b, bw, farTop(i - 1.0), 40.0), c, smoothstep(-e, e, t));
  return mix(c, block(i + 1.0, t - 1.0, y, b, bw, farTop(i + 1.0), 40.0), smoothstep(-e, e, t - 1.0));
}
// Soft glows of lit rooms on a facade, one per window cell.
float rooms(float x, float y) {
  vec2 g = vec2(x / 0.017, y / 0.024), c = floor(g), f = (fract(g) - 0.5) * vec2(1.6, 1.3);
  return step(0.7, h2(c + 31.0)) * (0.3 + 0.7 * h2(c + 7.0)) * exp(-8.0 * dot(f, f));
}
// Night country from a train: each layer slides at its own speed.
vec3 train(float x, float y, float b, vec3 sky) {
  vec2 p = vec2(x, y);
  // The moon glows through thin cloud.
  float md = length(p - vec2(uA * 0.24, 0.14));
  sky += uGlow * (0.8 * smoothstep(0.028 + b, 0.028 - b, md) + 0.6 * exp(-md * md / 0.02));
  // Two rows of hills drift by slowly, the far one paler.
  float xh = x + uT * 0.012, xn = x + uT * 0.03;
  vec3 col = mix(sky, sky * 0.45 + uBldg, below(0.48 - 0.11 * fbm1(xh * 2.6 + 4.0), y, b));
  col = mix(col, sky * 0.18 + uBldg, below(0.545 - 0.06 * fbm1(xn * 3.4 + 9.0), y, b));
  // Groves pass at middle distance: crowns of two sizes over a hedge.
  float xt = x + uT * 0.07, c1 = fract(xt * 13.0) * 2.0 - 1.0, c2 = fract(xt * 7.0 + 0.3) * 2.0 - 1.0;
  float crowns = max(sqrt(max(0.0, 1.0 - c1 * c1)) * (0.5 + 0.5 * h1(floor(xt * 13.0))), 1.4 * sqrt(max(0.0, 1.0 - c2 * c2)) * h1(floor(xt * 7.0 + 0.3) + 5.0));
  float tl = 0.592 - 0.015 * fbm1(xt * 9.0) - 0.06 * smoothstep(0.4, 0.6, n1(xt * 1.7)) * crowns;
  col = mix(col, uBldg * 0.8, below(tl, y, b));
  // Field rows streak past; nearer rows move faster.
  float xf = x + uT * (0.1 + 2.4 * max(y - 0.6, 0.0));
  vec3 field = mix(uGlow * 0.3 + uStreet, uStreet, smoothstep(0.6, 0.9, y)) * (0.75 + 0.5 * n2(vec2(xf * 5.0, y * 50.0)));
  col = mix(col, field, below(0.6, y, b));
  // The embankment rushes by close below, a blur of grass.
  float xg = x + uT * 2.6;
  col = mix(col, uBldg * (0.5 + 0.6 * n2(vec2(xg * 3.0, y * 90.0))), below(0.86 - 0.02 * n1(xg * 4.0), y, b));
  // Catenary poles flick past, smeared by speed.
  float u = (x + uT * 0.9) / 0.95, xp = (fract(u) - 0.5) * 0.95, mb = b + 0.015;
  float pole = band(xp, -0.008, 0.008, mb) * below(0.05, y, b) * clamp(0.05 / (0.016 + mb), 0.0, 1.0);
  // The wires sag lowest midway between two poles.
  float g = fract(u + 0.5), wy = 0.085 + 0.1 * g * (1.0 - g), ww = 0.002 + 0.25 * b;
  float wire = (exp(-pow((y - wy) / ww, 2.0)) + 0.7 * exp(-pow((y - wy - 0.03) / ww, 2.0))) * clamp(0.005 / ww, 0.0, 1.0);
  col = mix(col, uBldg * 0.4, clamp(pole + wire, 0.0, 1.0));
  // The carriage's ceiling lamps reflect faintly in the glass.
  float lamps = exp(-pow((y - 0.035) / 0.018, 2.0)) * pow(max(cos((x - uA * 0.5) * TAU / 0.7), 0.0), 12.0);
  return col + vec3(1.0, 0.78, 0.5) * (0.008 + 0.06 * lamps);
}
// Across a wet street: a lit café front, an awning, a sign.
vec3 cafe(float x, float y, float b, vec3 sky) {
  vec2 p = vec2(x, y);
  float X = x - uA * 0.5;
  // The room: warm light, in pools under five pendant lamps.
  vec3 room = uGlow * (0.26 + 0.6 * smoothstep(0.58, 0.32, y)) * (0.85 + 0.15 * cos((X + 0.36) * TAU / 0.13));
  // Shelves line the back wall; a counter stands at the right.
  room *= 1.0 - 0.3 * (band(y, 0.374, 0.381, b * 0.4) + band(y, 0.414, 0.421, b * 0.4));
  room = mix(room, uBldg * 1.6 + uGlow * 0.12, band(y, 0.505, 0.62, b) * band(X, 0.0, 0.3, b));
  // Guests sit at tables; the server moves behind the counter.
  float ppl = 0.0;
  for (int k = 0; k < 5; k++) {
    float fk = float(k), hk = h1(fk * 4.7 + 2.0);
    if (hk < 0.3) continue;
    float px = -0.38 + fk * 0.075 + 0.02 * hk + 0.004 * sin(uT * 0.3 + fk * 2.0);
    ppl = max(ppl, max(blob(p, vec2(uA * 0.5 + px, 0.47 + 0.01 * hk), vec2(0.018, 0.021), b), blob(p, vec2(uA * 0.5 + px, 0.55), vec2(0.045, 0.06), b)));
  }
  float sx = uA * 0.5 + 0.15 + 0.09 * sin(uT * 0.13);
  ppl = max(ppl, max(blob(p, vec2(sx, 0.44), vec2(0.018, 0.021), b), blob(p, vec2(sx, 0.52), vec2(0.04, 0.065), b)));
  room = mix(room, room * 0.12, ppl);
  // The facade: dark brick, lit around the window by the room.
  vec3 wall = uBldg * (0.9 + 0.2 * n2(vec2(x * 30.0, y * 60.0)));
  wall += uGlow * 0.08 * exp(-max(abs(X + 0.1) - 0.32, 0.0) * 14.0) * exp(-abs(y - 0.45) * 7.0);
  // Upstairs windows show the dim sky.
  wall = mix(wall, uSkyMid * 0.45, 0.7 * band(fract(x / 0.2), 0.3, 0.7, b / 0.2) * band(y, 0.08, 0.19, b));
  float win = max(band(X, -0.42, 0.22, b) * band(y, 0.3, 0.57, b), band(X, 0.28, 0.42, b) * band(y, 0.3, 0.6, b));
  vec3 col = mix(wall, room, win);
  // Mullions and a transom split the glass.
  float bars = max(max(band(X, -0.206, -0.198, b * 0.5), band(X, 0.006, 0.014, b * 0.5)), band(y, 0.333, 0.339, b * 0.5) * band(X, -0.42, 0.22, b));
  col = mix(col, uBldg * 0.6, bars * win);
  // The sign glows above the awning; its letters are a soft row.
  vec3 neon = vec3(0.95, 0.22, 0.32);
  float sign = band(X, -0.36, 0.16, b) * band(y, 0.212, 0.252, b);
  col = mix(col, neon * (0.55 + 0.45 * smoothstep(0.35, 0.65, n1(X * 90.0))), sign);
  col += neon * 0.14 * exp(-pow(max(abs(X + 0.1) - 0.26, 0.0) / 0.05, 2.0)) * exp(-pow((y - 0.232) / 0.045, 2.0));
  // The awning: soft stripes and a scalloped hem, lit from below.
  float hem = 0.293 + 0.008 * abs(sin(X * TAU / 0.07));
  vec3 cloth = uBldg * (1.1 + 0.9 * (0.5 + 0.5 * sin(X * TAU / 0.05))) + uGlow * 0.1 * smoothstep(0.26, 0.29, y);
  col = mix(col, cloth, band(X, -0.46, 0.26, b) * band(y, 0.256, hem, b));
  // The pavement in front of the café.
  col = mix(col, uSheen * 0.7, below(0.598, y, b));
  // Neighbouring houses stand darker; a cornice meets the sky.
  col *= 1.0 - 0.4 * (1.0 - band(X, -0.56, 0.5, 0.02));
  col = mix(sky, col, below(0.05 + 0.02 * step(0.6, n1(x * 8.0)), y, b));
  // People with umbrellas pass on the far pavement now and then.
  float walk = 0.0;
  for (int k = 0; k < 2; k++) {
    float fk = float(k), sp = (0.055 + 0.015 * fk) * (fk > 0.5 ? -1.0 : 1.0);
    float px = mod(uT * sp + fk * 1.9 + 0.3, uA + 2.5) - 1.0, step1 = sin(uT * abs(sp) * 70.0);
    float man = blob(p, vec2(px, 0.535), vec2(0.026, 0.06), b);
    man = max(man, blob(p, vec2(px, 0.448), vec2(0.07, 0.035), b) * smoothstep(0.45 + b, 0.45 - b, y));
    man = max(man, max(seg(p, vec2(px, 0.57), vec2(px - 0.014 * step1, 0.612), 0.006, b), seg(p, vec2(px, 0.57), vec2(px + 0.014 * step1, 0.612), 0.006, b)));
    walk = max(walk, man);
  }
  col = mix(col, uBldg * 0.35, walk);
  // The wet street mirrors the window and the sign, rippling.
  vec3 st = mix(uSheen, uStreet, smoothstep(0.62, 0.95, y));
  float ym = 0.62 - (y - 0.62) * 0.85, Xr = X + 0.005 * sin(y * 120.0 + uT * 2.0);
  // Ripples break the mirror into upright streaks.
  float fade = smoothstep(0.9, 0.62, y) * (0.25 + 0.75 * n2(vec2(x * 70.0, y * 9.0 - uT * 0.5)));
  st += uGlow * 0.12 * fade * band(Xr, -0.42, 0.42, b + 0.01) * band(ym, 0.3, 0.6, b + 0.02);
  st += neon * 0.12 * fade * band(Xr, -0.36, 0.16, b + 0.01) * band(ym, 0.212, 0.252, b + 0.02);
  return mix(col, st, below(0.62, y, b));
}
// A harbour at night: cranes, moored boats, a lighthouse sweeping its beam.
vec3 harbour(float x, float y, float b, vec3 sky) {
  vec2 p = vec2(x, y);
  const float W = 0.52;
  // A low far shore, hazy, under the town's lights.
  vec3 col = mix(sky, mix(sky, uBldg, 0.55), below(0.48 - 0.035 * fbm1(x * 2.5 + 1.0), y, b));
  // Two quay cranes stand at the left: legs, boom, A-frame, stays.
  float crane = 0.0;
  for (int k = 0; k < 2; k++) {
    float cx = uA * (0.1 + 0.18 * float(k)), w = 0.004;
    crane = max(crane, max(seg(p, vec2(cx - 0.035, 0.27), vec2(cx - 0.035, W), w, b), seg(p, vec2(cx + 0.035, 0.27), vec2(cx + 0.035, W), w, b)));
    crane = max(crane, seg(p, vec2(cx - 0.13, 0.265), vec2(cx + 0.17, 0.265), w * 1.6, b));
    crane = max(crane, max(seg(p, vec2(cx, 0.2), vec2(cx - 0.035, 0.265), w, b), seg(p, vec2(cx, 0.2), vec2(cx + 0.035, 0.265), w, b)));
    crane = max(crane, seg(p, vec2(cx, 0.2), vec2(cx + 0.17, 0.262), w * 0.6, b));
    crane = max(crane, band(x, cx - 0.04, cx + 0.04, b) * band(y, 0.3, 0.33, b));
  }
  col = mix(col, uBldg * 0.6, crane);
  // The water: a sky mirror, broken by ripples that run toward us.
  float d = max(y - W, 0.0), z = 1.0 / (d + 0.03);
  float rip = n2(vec2(x * z * 0.5, z * 1.5 - uT * 0.5));
  vec3 water = mix(uSheen, uStreet, smoothstep(0.0, 0.4, d)) + skyAt(x, W - d * 1.2) * 0.4 * (0.5 + rip);
  // The lighthouse turns; it flares when its beam faces us.
  float lx = uA * 0.64, th = uT * 0.55, dx = cos(th), facing = pow(max(sin(th), 0.0), 8.0);
  water += vec3(1.0, 0.9, 0.7) * 0.2 * exp(-pow((x - lx) / (0.01 + 0.08 * d), 2.0)) * exp(-d * 6.0) * (0.3 + facing) * (0.5 + rip);
  col = mix(col, water, below(W, y, b * 0.5));
  // The quay runs left; the breakwater comes in from the right.
  col = mix(col, uBldg, band(x, -1.0, uA * 0.34, b) * band(y, 0.5, 0.53, b));
  col = mix(col, uBldg * 0.9, band(x, lx - 0.03, uA + 1.0, b) * band(y, 0.505, 0.53, b));
  // The tower tapers and wears pale bands; the lantern sits on top.
  float tw = mix(0.009, 0.014, clamp((y - 0.37) / 0.14, 0.0, 1.0));
  vec3 paint = mix(uBldg * 1.5, uBldg * 6.0, smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(y * TAU / 0.04)));
  col = mix(col, paint, band(x - lx, -tw, tw, b) * band(y, 0.37, 0.51, b));
  // Moored boats rock gently, masts and all.
  for (int k = 0; k < 3; k++) {
    float fk = float(k), bx = uA * (0.39 + 0.08 * fk), bob = 0.003 * sin(uT * 1.1 + fk * 2.0);
    float boat = blob(p, vec2(bx, 0.532 + bob), vec2(0.055, 0.014), b);
    boat = max(boat, band(x, bx - 0.025, bx + 0.01, b) * band(y, 0.51 + bob, 0.53 + bob, b));
    boat = max(boat, seg(p, vec2(bx, 0.53 + bob), vec2(bx + 2.0 * bob, 0.44 + bob), 0.0018, b));
    col = mix(col, uBldg * 0.5, boat);
  }
  // The beam reaches out over the water and the lamp flares.
  vec2 v = p - vec2(lx, 0.365);
  float along = v.x * sign(dx), wdt = 0.004 + 0.07 * max(along, 0.0);
  float beam = exp(-pow((v.y - 0.02 * along) / wdt, 2.0)) * smoothstep(0.0, 0.02, along) * exp(-along / (0.08 + 1.2 * abs(dx)));
  // The flare stays small and soft; a wide halo carries its strength.
  float lamp = exp(-dot(v, v) / (0.0003 + 0.0012 * facing)) * (0.5 + 1.2 * facing) + 0.25 * facing * exp(-dot(v, v) / 0.012);
  return col + vec3(1.0, 0.9, 0.7) * (0.25 * beam + lamp);
}
// A row of spruce: tiered crowns with ragged edges.
// gap thins the row; sway bends the tops in the wind.
float spruce(float x, float y, float b, float w, float base, float rise, float s, float gap, float sway) {
  float f = x / w, i = floor(f), c = 0.0;
  for (int k = -2; k <= 2; k++) {
    float n = i + float(k), j = h1(n * 1.31 + s), j2 = h1(n * 2.77 + s + 3.0);
    if (h1(n * 5.3 + s) < gap) continue;
    float top = base - rise * (0.35 + 0.65 * j2), d = y - top;
    if (d < -b) continue;
    float cx = (n + 0.2 + 0.6 * j) * w + sway * sin(uT * 0.4 + n * 1.7) * max(0.0, 0.2 - d);
    // Branch whorls make the crown widen in steps.
    float tier = fract(d / (0.03 + 0.025 * j) + j2);
    float hw = max(d, 0.0) * (0.26 + 0.12 * j2) * (0.7 + 0.3 * tier) * (0.85 + 0.3 * n1(d * 70.0 + n * 7.0));
    c = max(c, smoothstep(-b, b, hw - abs(x - cx)) * smoothstep(-b, b, d));
  }
  return c;
}
float ridged(float x) { float n = 1.0 - abs(2.0 * n1(x) - 1.0); return n * n; }
// A mountain village at blue hour: ridges, low cloud, a lit slope.
vec3 village(float x, float y, float b, vec3 sky) {
  vec2 p = vec2(x, y);
  float c = uA * 0.5;
  // Far peaks, pale with distance.
  float r1 = 0.42 - 0.27 * (0.6 * ridged(x * 1.1 + 0.7) + 0.32 * fbm1(x * 3.7 + 2.0) + 0.08 * ridged(x * 8.0 + 5.0));
  // Distance fades each ridge toward one haze colour, not the sky behind.
  vec3 hz = mix(uSkyMid, uGlow, 0.35);
  // The afterglow catches the far peaks' upper slopes.
  vec3 peak = mix(hz, uBldg, 0.55) + uGlow * 0.12 * exp(-max(y - r1, 0.0) / 0.03);
  vec3 col = mix(sky, peak, below(r1, y, b));
  // Low cloud drifts along the slopes.
  float cl = fbm2(vec2(x * 1.8 - uT * 0.01, y * 9.0));
  col = mix(col, uSkyMid * 1.05, 0.55 * smoothstep(0.42, 0.75, cl) * exp(-pow((y - 0.37) / 0.05, 2.0)));
  float r2 = 0.47 - 0.13 * fbm1(x * 2.8 + 3.0);
  col = mix(col, mix(hz, uBldg, 0.74), below(r2, y, b));
  // A nearer ridge carries a fringe of small spruce.
  float r3 = 0.505 - 0.06 * fbm1(x * 3.6 + 7.0);
  col = mix(col, mix(hz, uBldg, 0.88), max(below(r3, y, b), spruce(x, y, b, 0.014, r3 + 0.012, 0.03, 21.0, 0.2, 0.0)));
  col = mix(col, uSkyMid * 0.9, 0.4 * smoothstep(0.5, 0.8, cl) * exp(-pow((y - 0.47) / 0.035, 2.0)));
  // The village slope: gabled houses crowd its middle.
  float r4 = 0.535 - 0.03 * fbm1(x * 1.4 + 11.0) - 0.02 * exp(-pow((x - c) / 0.3, 2.0));
  float hwid = 0.03, hi = floor(x / hwid), ht = fract(x / hwid), hh = h1(hi * 3.3 + 5.0);
  float roof = r4 - 0.01 - 0.012 * hh - 0.014 * (0.5 - abs(ht - 0.5));
  float house = step(hh, 1.1 * exp(-pow((x - c) / 0.32, 2.0))) * band(ht, 0.12, 0.88, b / hwid) * below(roof, y, b);
  // A church tower stands among the houses.
  float sx = c + 0.02, ty = r4 - 0.11;
  float tower = band(x, sx - 0.008, sx + 0.008, b) * band(y, ty + 0.03, r4, b);
  tower = max(tower, smoothstep(-b, b, (y - ty) * 0.27 - abs(x - sx)) * band(y, ty, ty + 0.03, b));
  col = mix(col, uBldg * 0.9, max(max(below(r4, y, b), house), tower));
  // Two roads cross the slope as faint wet lines.
  col += uSheen * 0.25 * (exp(-pow((y - 0.59) / (0.004 + 0.5 * b), 2.0)) + exp(-pow((y - 0.645) / (0.004 + 0.5 * b), 2.0)));
  // The valley floor, with mist lying low.
  vec3 st = mix(uSheen * 0.6, uStreet, smoothstep(0.66, 0.95, y));
  col = mix(col, st, below(0.66, y, b));
  return mix(col, uSkyMid * 0.8, 0.3 * fbm2(vec2(x * 1.5 + uT * 0.008, y * 6.0)) * smoothstep(0.6, 0.78, y));
}
// Open fields under a storm: turbines turn, lightning glows in the cloud.
vec3 fields(float x, float y, float b, vec3 sky) {
  vec2 p = vec2(x, y);
  const float H = 0.64;
  // Storm cloud masses darken the upper sky.
  float c = fbm2(vec2(x * 1.3 + uT * 0.008, y * 3.2));
  vec3 col = mix(sky, uSkyTop * 0.65, smoothstep(0.42, 0.72, c) * (1.0 - smoothstep(0.35, 0.6, y)));
  // Lightning: rare, soft, a double pulse; off under reduced motion.
  float P = 19.0, idx = floor(uT / P), dt = uT - idx * P - (3.0 + 11.0 * h1(idx + 0.5));
  float on = step(0.35, h1(idx + 7.1)) * (1.0 - uCalm) * step(0.0, dt);
  float fl = on * (exp(-dt * 7.0) + 0.55 * exp(-max(dt - 0.22, 0.0) * 5.0) * step(0.22, dt));
  col += uGlow * 0.5 * fl * c * exp(-pow((x - uA * (0.15 + 0.7 * h1(idx + 3.3))) / 0.35, 2.0)) * (1.0 - smoothstep(0.3, H, y));
  // Turbines turn slowly; distance makes them small and pale.
  float tb = 0.0;
  for (int k = 0; k < 6; k++) {
    float fk = float(k), dk = 0.45 + 0.55 * fract(fk * 0.618 + 0.2);
    float tx = uA * (0.06 + 0.175 * fk) + 0.03 * sin(fk * 2.3), th = 0.17 * dk, bl = 0.62 * th;
    if (abs(x - tx) > bl + 0.03) continue;
    vec2 hp = vec2(tx, H - th);
    float w = 0.0045 * dk + 0.001, a = uT * (0.5 + 0.25 * dk) + fk * 1.3;
    float t1 = seg(p, hp, vec2(tx, H), w, b);
    for (int i = 0; i < 3; i++) {
      float ai = a + float(i) * TAU / 3.0;
      t1 = max(t1, seg(p, hp, hp + bl * vec2(cos(ai), sin(ai)), w * 0.8, b));
    }
    // Thin towers would vanish in the blur; double their ink.
    tb = max(tb, min(1.0, 2.0 * t1) * (0.5 + 0.5 * dk));
  }
  col = mix(col, mix(sky, uBldg, 0.85), tb);
  // Tree clumps and a farm break the horizon.
  float hz = H - 0.012 * fbm1(x * 6.0) - 0.035 * smoothstep(0.62, 0.8, n1(x * 3.0 + 2.0)) * (0.6 + 0.4 * n1(x * 40.0));
  col = mix(col, mix(sky, uBldg, 0.75), below(hz, y, b));
  float fx = x - uA * 0.3;
  float farm = band(fx, -0.04, 0.035, b) * below(H - 0.03 - max(0.0, 0.02 - 0.5 * abs(fx)), y, b);
  farm = max(farm, band(fx, 0.045, 0.1, b) * below(H - 0.022, y, b));
  col = mix(col, uBldg * 0.9, farm);
  // The field: furrows run toward the horizon.
  float d = max(y - H, 0.0);
  vec3 field = mix(uSheen * 0.7, uStreet, smoothstep(H, 0.85, y)) * (0.85 + 0.15 * sin((x - uA * 0.55) / (d + 0.02) * 6.0));
  // Puddles mirror the bright band of sky.
  float pud = smoothstep(0.72, 0.8, n2(vec2(x * 6.0, 2.5 / (d + 0.05))));
  field = mix(field, skyAt(x, H - d * 1.5) * 0.6, 0.6 * pud * smoothstep(H, H + 0.03, y));
  col = mix(col, field, below(H, y, b));
  // Fence posts stand close; a wire sags between them.
  float fp = fract(x / 0.22 + 0.3), g = fract(fp + 0.5), ww = 0.002 + 0.5 * b;
  float post = band(fp, 0.47, 0.53, b / 0.22) * band(y, 0.72, 0.84, b);
  float wire = exp(-pow((y - 0.75 - 0.032 * g * (1.0 - g)) / ww, 2.0)) * clamp(0.004 / ww, 0.0, 1.0);
  return mix(col, uBldg * 0.6, clamp(post + wire, 0.0, 1.0));
}
// Street at dusk or night: far skyline, near row, wet street.
vec3 city(float x, float y, float b, vec3 sky) {
  vec2 p = vec2(x, y);
  // The far skyline and its mast, with a red lamp on top.
  float far = max(farRow(x, y, b), seg(p, vec2(uA * 0.72, 0.175), vec2(uA * 0.72, 0.3), 0.0025, b));
  vec3 col = mix(sky, mix(sky, uBldg, 0.5), far);
  // Near facades darken low down; a few rooms glow through the blur.
  vec3 wall = uBldg * (0.85 + 0.6 * clamp(y - 0.3, 0.0, 0.4)) + uGlow * 0.06 * rooms(x, y) * (1.0 - smoothstep(0.03, 0.06, b));
  col = mix(col, wall, nearRow(x, y, b));
  // The wet street mirrors the sky between the roofs.
  vec3 st = mix(uSheen, uStreet, smoothstep(${YS}, 0.95, y));
  float ym = ${YS} - (y - ${YS}) * 0.7;
  st += 0.22 * skyAt(x, ym) * (1.0 - nearRow(x, ym, b + 0.02)) * smoothstep(0.9, ${YS}, y);
  // A kerb catches light; lane marks show faintly.
  st += uSheen * 0.35 * exp(-pow((y - ${YS} - 0.014) / (0.006 + 0.5 * b), 2.0));
  st += uSheen * 0.18 * band(fract(x / 0.16), 0.1, 0.55, 0.05) * exp(-pow((y - 0.8) / (0.006 + 0.5 * b), 2.0));
  return mix(col, st, below(${YS}, y, b));
}
// A dark wood: a far ridge, three spruce rows, mist between.
vec3 forest(float x, float y, float b, vec3 sky) {
  vec3 hz = mix(uSkyMid, uGlow, 0.5);
  vec3 col = mix(sky, mix(hz, uBldg, 0.25), below(0.4 - 0.07 * fbm1(x * 2.6 + 2.0), y, b));
  col = mix(col, mix(hz, uBldg, 0.45), spruce(x, y, b, 0.028, 0.45, 0.08, 3.0, 0.0, 0.0));
  // Mist drifts between the rows.
  float mist = fbm2(vec2(x * 2.2 - uT * 0.012, y * 7.0)) * exp(-pow((y - 0.48) / 0.07, 2.0));
  col = mix(col, uSkyMid, 0.35 * mist);
  col = mix(col, mix(hz, uBldg, 0.75), spruce(x, y, b, 0.05, 0.44, 0.13, 9.0, 0.1, 0.003));
  col = mix(col, uBldg * (0.85 + 0.6 * clamp(y - 0.3, 0.0, 0.4)), spruce(x, y, b, 0.1, 0.42, 0.24, 17.0, 0.35, 0.006));
  // The ground, a faint sheen where the road runs, mist lying low.
  vec3 st = mix(uSheen, uStreet, smoothstep(${YS}, 0.95, y));
  st = mix(st, uSheen * 0.8, 0.45 * exp(-pow((y - 0.72) / 0.045, 2.0)));
  st = mix(st, uSkyMid * 0.6, 0.25 * fbm2(vec2(x * 1.6 + uT * 0.01, y * 5.0)) * smoothstep(0.95, ${YS}, y));
  return mix(col, st, below(${YS}, y, b));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float x = uv.x * uA, y = 1.0 - uv.y, b = uBlur + 0.004;
  vec3 sky = skyAt(x, y), col;
  if (uView == 1) col = forest(x, y, b, sky);
  else if (uView == 2) col = train(x, y, b, sky);
  else if (uView == 3) col = cafe(x, y, b, sky);
  else if (uView == 4) col = harbour(x, y, b, sky);
  else if (uView == 5) col = village(x, y, b, sky);
  else if (uView == 6) col = fields(x, y, b, sky);
  else col = city(x, y, b, sky);
  // A faint dither keeps dark gradients from banding.
  float d = h2(gl_FragCoord.xy) - 0.5;
  o = vec4(max(col * (1.0 + 0.015 * d) + 0.0008 * d, 0.0), 1.0);
}`;
const BOKEH_VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aA;
layout(location = 2) in vec4 aB;
layout(location = 3) in vec4 aC;
uniform float uA, uT, uBlur;
out vec2 vQ;
out vec3 vCol;
out vec2 vEdge;
void main() {
  float x = aA.x;
  // Drifting lights wrap beyond the edges; a long wrap makes them rare.
  if (aC.x != 0.0) x = mod(aA.x + aC.x * uT + 0.3, uA + 0.6 + aC.w) - 0.3;
  float r = aA.z * (1.0 + 1.1 * uBlur) + 0.035 * uBlur;
  float s;
  // A negative amp switches the light; its size sets the time on.
  if (aC.y < 0.0) {
    float w = sin(uT * aB.w + aA.w) + 0.5 * sin(uT * aB.w * 0.37 + aA.w * 1.7);
    s = smoothstep(-aC.y - 1.06, -aC.y - 0.94, w);
  } else s = 1.0 + aC.y * (0.6 * sin(uT * aB.w + aA.w) + 0.4 * sin(uT * aB.w * 2.37 + aA.w * 3.1));
  vCol = aB.rgb * s * mix(1.0, 2.2 * aA.z * aA.z / (r * r), uBlur);
  vQ = aCorner;
  // The light's place from the frame's middle, for the cat's eye.
  vEdge = vec2((x - 0.5 * uA) / max(0.5 * uA, 0.5), aA.y * 2.0 - 1.0);
  vec2 p = vec2(x, aA.y) + aCorner * r * vec2(1.0, aC.z);
  gl_Position = vec4(p.x / uA * 2.0 - 1.0, 1.0 - 2.0 * p.y, 0.0, 1.0);
}`;
const BOKEH_FS = `#version 300 es
precision highp float;
uniform float uBlur;
in vec2 vQ;
in vec3 vCol;
in vec2 vEdge;
out vec4 o;
void main() {
  float d = length(vQ);
  // Near the edge the lens cuts each disc to a cat's eye.
  float e = length(vEdge), cut = 1.1 * smoothstep(0.45, 1.35, e);
  float m = max(d, length(vQ + vEdge / max(e, 1e-3) * cut));
  if (m >= 1.0) discard;
  // A defocused light is a soft disc with a slightly brighter rim.
  float disc = smoothstep(1.0, 0.8, m) * (0.74 + 0.26 * smoothstep(0.45, 0.9, m)) * (0.95 - 0.07 * vQ.y);
  // Faint rings and a cool fringe, as in a real lens.
  disc *= 0.96 + 0.04 * sin(d * 19.0);
  vec3 fringe = mix(vec3(1.0), vec3(0.86, 0.97, 1.18), smoothstep(0.7, 1.0, m) * (1.0 - uBlur));
  float soft = exp(-3.2 * d * d) * smoothstep(1.0, 0.7, m);
  o = vec4(vCol * fringe * mix(disc, soft, uBlur), 1.0);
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
  uni(P.bg, ['uRes', 'uA', 'uBlur', 'uT', 'uCalm', 'uRoof', 'uView', ...Object.keys(VIEWS.dusk.sky)]);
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
  [[1, 4, 0], [2, 4, 16], [3, 4, 32]].forEach(([loc, n, off]) => {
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
  gl.uniform1f(P.bg.u.uT, time);
  gl.uniform1f(P.bg.u.uCalm, reduce ? 1 : 0);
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
  if (filmLive()) film!.render(now, { speed: glass.speed }); // film-trial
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