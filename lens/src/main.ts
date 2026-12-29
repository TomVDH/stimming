import { initPage, whenVisible, fitCanvas, onQuality, reduced, stage as loadStage } from '../../shared/stim.js';
import type { SettingRow } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { onContextLoss } from '../../shared/gl.js';
import { moduleRows, readRows } from '../../shared/devrows.js';
import { STOPS, EXT_MAX, stopRadius } from './optics.ts';
import { RINGS } from './barrel.ts';
import { lightLines, blur } from './light.ts';
import { makeBird } from './bird.ts';
import { TABLE_Y } from './shaders.ts';
import { createRenderer } from './render.ts';
import type { Renderer, Vec3, View, Look, Post } from './render.ts';

const stage = document.getElementById('stage')!;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/* ---------- state ---------- */
// focus runs from 0, far, to 1, the nearest. stopAt runs along STOPS.
const want = { focus: 0.605, stopAt: 0, yaw: 0.97, pitch: 0.16 };
const now = { ...want };
const START = { ...want };
const look: Look = { satin: 0.02, frost: 0.055, key: 7, fill: 2.4, rim: 7, line: 0.5, width: 0.11, scatter: 0.5, bird: 1, show: 1.3 };
const post: Post = { threshold: 0.7, cap: 8, levels: 5, strength: 0.22, vig: 0.35, vigIn: 0.5, grain: 0, exposure: 1 };

/* ---------- bar ---------- */
const LOOK_ROWS: [keyof Look, string, number, number, number][] = [
  ['satin', 'Satin', 0, 0.12, 0.001], ['frost', 'Frost', 0, 0.6, 0.005], ['scatter', 'Scatter', 0, 3, 0.01],
  ['line', 'Light', 0, 3, 0.01], ['width', 'Line width', 0.02, 0.5, 0.005],
  ['bird', 'Bird lamp', 0, 4, 0.05], ['show', 'Picture', 0, 5, 0.05],
  ['key', 'Key lamp', 0, 20, 0.1], ['fill', 'Fill lamp', 0, 10, 0.1], ['rim', 'Side lamp', 0, 20, 0.1],
];
const stopName = (i: number) => `f/${STOPS[i]}`;
const ui = initPage({ id: 'lens', silent: true, bar: {
  choice: { label: 'Aperture', options: STOPS.map((_, i) => ({ value: String(i), label: stopName(i), key: String(i + 1) })), value: '0', onPick: v => { want.stopAt = Number(v); poke(); } },
  slider: { label: 'Focus', min: 0, max: 1, step: 0.005, value: START.focus, onInput: v => { want.focus = v; poke(); } },
  actions: [{ verb: 'flash', key: 'Space', hold: true, onDown: () => shoot(true), onUp: () => shoot(false) }],
  quality: true,
  reset: () => { Object.assign(want, START); ui.choice?.set('0'); ui.slider?.set(START.focus); poke(); },
  dev: [
    ...LOOK_ROWS.map(([k, label, min, max, step]): SettingRow => ({ type: 'slider', id: `look.${k}`, group: 'Lens bench', label, min, max, step, value: look[k], persist: true, onInput: v => { look[k] = v; poke(); } })),
    ...moduleRows('glow', { ...post }, (k, v) => { post[k as keyof Post] = v; poke(); }) as SettingRow[],
    ...moduleRows('grade', { ...post }, (k, v) => { post[k as keyof Post] = v; poke(); }, { only: ['vig', 'vigIn', 'grain'] }) as SettingRow[],
    ...moduleRows('output', { ...post }, (k, v) => { post[k as keyof Post] = v; poke(); }) as SettingRow[],
  ],
  help: [['drag', 'Turn it', 'Focus ring'], ['drag', 'Turn it', 'Aperture ring'], ['drag', 'Look round', 'Table'], ['hold', 'Fire the flash; the bird holds still'], ['← →', 'Focus'], ['home', 'Reset the view']],
} });
for (const [k] of LOOK_ROWS) look[k] = Number(ui.setting(`look.${k}`)?.value ?? look[k]);
const postValues = post as unknown as Record<string, number>;
for (const m of ['glow', 'grade', 'output'] as const) readRows(ui, m, postValues);

let markReady: () => void = () => {};
const glReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, glReady]) });

/* ---------- gl ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
const failLine = stage.querySelector<HTMLElement>('.fail');
function fail(err?: unknown) {
  if (err) console.error(err);
  if (failLine) failLine.hidden = false;
  canvas.remove();
  markReady();
}
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let R: Renderer | null = null;
let low = false, everShown = false;
let W = 1, H = 1;
function resize() {
  ({ W, H } = fitCanvas(canvas, { maxDpr: 1.5, budget: 0.9e6, low }));
  R?.size(W, H);
}

/* ---------- camera ---------- */
// From behind the ground glass, the eye looks down the bench to the bird.
const AIM: Vec3 = [9, -4, 27];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function view(): View {
  // The side view moves closer.
  const asp = W / H, k = clamp((now.yaw - 0.2) / 0.9), far = 165 + 50 * k * k * (3 - 2 * k);
  const TAN = Math.max(0.295, 0.47 / asp);
  const c = Math.cos(now.pitch);
  const eye: Vec3 = [AIM[0] + far * Math.sin(now.yaw) * c, AIM[1] + far * Math.sin(now.pitch), far * Math.cos(now.yaw) * c];
  const fwd = norm(sub(AIM, eye)), right = norm(cross(fwd, [0, 1, 0]));
  return { eye, right, up: cross(right, fwd), fwd, tan: [TAN * asp, TAN] };
}
// Where a pointer meets the cut plane, in millimetres.
function onCut(e: PointerEvent): [number, number] {
  const r = canvas.getBoundingClientRect(), v = view();
  const a = ((e.clientX - r.left) / r.width * 2 - 1) * v.tan[0], b = (1 - (e.clientY - r.top) / r.height * 2) * v.tan[1];
  const d = [0, 1, 2].map(i => v.fwd[i] + a * v.right[i] + b * v.up[i]);
  const t = -v.eye[2] / d[2];
  return [v.eye[0] + d[0] * t, v.eye[1] + d[1] * t];
}

/* ---------- the frame ---------- */
let visible = true;
let raf = 0, last = 0;
type Ring = '' | 'focus' | 'aperture';
let lineKey = '', hot = '' as Ring;
const SAMPLES = 96;
// The picture on the ground glass is out of date.
let fresh = true;
// The flash: its light, whether it is held, and when it last fired.
let flash = 0, held = false, fired = -1e9;
function shoot(on: boolean) {
  if (on === held) return;
  held = on;
  // Two flashes stay at least 0.7 s apart.
  if (on && performance.now() - fired > 700) { fired = performance.now(); flash = reduced() ? 0.35 : 1; }
  poke();
}
const shiftNow = () => -EXT_MAX * now.focus;
const stopNow = () => {
  const i = Math.min(STOPS.length - 2, Math.floor(now.stopAt)), k = now.stopAt - i;
  return stopRadius(STOPS[i] * (STOPS[i + 1] / STOPS[i]) ** k);
};
const bird = makeBird(reduced());
function poke() { bird.wind(); fresh = true; R?.reset(); start(); }
function start() { if (!raf && visible && R) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function stop() { cancelAnimationFrame(raf); raf = 0; }

// Every value eases to its target; true while one still moves.
function step(dt: number) {
  const k = reduced() ? 1 : 1 - Math.exp(-dt / 0.09);
  let moving = false;
  for (const key of ['focus', 'stopAt', 'yaw', 'pitch'] as const) {
    const gap = want[key] - now[key];
    if (Math.abs(gap) < 1e-4) { now[key] = want[key]; continue; }
    now[key] += gap * k;
    moving = true;
  }
  return moving;
}
// The GPU time of one full-size sample. A quick GPU takes several per frame.
let cost = 9;
function render(moving: boolean) {
  if (!R) return;
  const part = moving && cost > 5 ? (low ? 0.55 : 0.75) : 1;
  const shift = shiftNow(), stopR = stopNow(), b = bird.pose, gain = look.line * (1 + 2.5 * flash), key = `${shift}|${stopR}|${gain}|${b.x}|${b.y}|${b.yaw}`;
  if (key !== lineKey) {
    lineKey = key;
    // The light leaves the top of its head and its toes.
    const foot = TABLE_Y + b.y + 2, face = Math.cos(b.yaw);
    R.lines(lightLines([[b.x + 16 * face, foot + 86 * b.sq], [b.x + 12 * face, foot]], shift, stopR, gain));
  }
  const ring = hot === 'focus' ? RINGS.focus : hot === 'aperture' ? RINGS.aperture : null;
  const off = ring?.moves ? shift : 0;
  R.draw({
    view: view(), look, post, shift, stop: stopR, bird: b, flash, blur: blur(b.x, shift, stopR), fresh,
    turn: now.focus * 4.6, irisTurn: now.stopAt * 0.16,
    hot: ring ? [ring.x0 + off, ring.x1 + off] : [1, 0],
    part, passes: Math.max(1, Math.min(8, Math.floor(9 / Math.max(cost * part * part, 1)))),
    bounce: 12, steps: low ? 24 : 36, shadow: low ? 8 : 16,
  });
  fresh = false;
  if (R.cost > 0) cost = R.cost / (part * part);
}
let wasMoving = false;
function loop(t: number) {
  raf = 0;
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  let moving = false;
  try {
    moving = step(dt);
    // The bird holds still while the flash is held.
    if (!held && bird.step(dt)) moving = true;
    const rest = held ? 0.3 : 0;
    if (Math.abs(flash - rest) > 1e-3 && (flash > rest || held)) { flash = rest + (flash - rest) * Math.exp(-dt / 0.22); moving = true; } else if (!held) flash = 0;
    if (moving) fresh = true;
    // A change of trace size starts a fresh picture.
    if (moving || wasMoving) R?.reset();
    wasMoving = moving;
    if (moving || (R && R.samples < SAMPLES)) render(moving);
    watchSlow(dt, moving);
    everShown = everShown || !gl?.isContextLost();
  } finally {
    // A finished picture and a run-down bird need no more frames.
    if (visible && R && (moving || !bird.asleep || R.samples < SAMPLES)) raf = requestAnimationFrame(loop);
  }
}
// Slow frames for 2 s step the trace down once.
let slowSum = 0, slowN = 0;
function watchSlow(dt: number, moving: boolean) {
  if (low || !moving) return;
  slowSum += dt; slowN++;
  if (slowSum < 2) return;
  if (slowSum / slowN > 1 / 38) { low = true; resize(); }
  slowSum = 0; slowN = 0;
}

/* ---------- input ---------- */
function ringAt(e: PointerEvent): Ring {
  const [x, y] = onCut(e), r = Math.abs(y), off = shiftNow();
  const on = (z: typeof RINGS.focus) => { const s = z.moves ? off : 0; return x > z.x0 + s && x < z.x1 + s && r > z.r0 - 1 && r < z.r1 + 2.5; };
  return on(RINGS.aperture) ? 'aperture' : on(RINGS.focus) ? 'focus' : '';
}
let downX = 0, downY = 0, holdTimer = 0;
let pid = -1, grab = '' as Ring | 'view', px = 0, py = 0, from = 0;
const setHot = (h: Ring) => { if (h === hot) return; hot = h; stage.dataset.hot = h; poke(); };
canvas.addEventListener('pointerdown', e => {
  if (pid >= 0) return;
  pid = e.pointerId;
  canvas.setPointerCapture(pid);
  px = e.clientX; py = e.clientY;
  setHot(ringAt(e));
  grab = hot || 'view';
  downX = px; downY = py;
  if (grab === 'view') holdTimer = window.setTimeout(() => shoot(true), 260);
  from = grab === 'focus' ? want.focus : want.stopAt;
  stage.classList.add('grab');
});
canvas.addEventListener('pointermove', e => {
  if (pid < 0) { if (e.pointerType === 'mouse') setHot(ringAt(e)); return; }
  if (e.pointerId !== pid) return;
  // A press turns into a drag after 8 px.
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) clearTimeout(holdTimer);
  const dy = e.clientY - py, dx = e.clientX - px;
  if (grab === 'view') {
    px = e.clientX; py = e.clientY;
    want.yaw = clamp(want.yaw - dx * 0.005, -0.6, 1.4);
    want.pitch = clamp(want.pitch + dy * 0.004, 0.02, 0.6);
  } else if (grab === 'focus') {
    // A drag up or to the right turns the ring toward near.
    want.focus = clamp(from + (dx - dy) / 260);
    ui.slider?.set(want.focus);
  } else {
    want.stopAt = clamp(from + (dx - dy) / 42, 0, STOPS.length - 1);
    ui.choice?.set(String(Math.round(want.stopAt)));
  }
  poke();
});
function letGo(e: PointerEvent) {
  if (e.pointerId !== pid) return;
  pid = -1;
  clearTimeout(holdTimer);
  shoot(false);
  // The aperture ring clicks into its nearest stop.
  if (grab === 'aperture') want.stopAt = Math.round(want.stopAt);
  grab = '';
  stage.classList.remove('grab');
  if (e.pointerType !== 'mouse') setHot('');
  poke();
}
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(t, letGo);
canvas.addEventListener('pointerleave', () => { if (pid < 0) setHot(''); });

const skipKey = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey
  || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable], .sg-sheet, [role="dialog"]'));
addEventListener('keydown', e => {
  if (skipKey(e)) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    want.focus = clamp(want.focus + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.01 : 0.05));
    ui.slider?.set(want.focus);
  } else if (e.key === 'Home') { want.yaw = START.yaw; want.pitch = START.pitch; } else return;
  e.preventDefault();
  poke();
});

/* ---------- boot ---------- */
async function build() {
  if (!gl) return;
  loadStage('build');
  R = await createRenderer(gl);
  lineKey = '';
  resize();
}
if (!gl) fail();
else {
  onContextLoss(canvas, {
    lost: () => { stop(); R = null; if (failLine) failLine.hidden = false; },
    restored: async () => {
      // A loss before the first good frame means this GPU cannot run the shader.
      if (!everShown) return;
      W = H = 0;
      await build();
      if (failLine) failLine.hidden = true;
      poke();
    },
    failed: fail,
  });
  build().then(() => {
    new ResizeObserver(() => { resize(); poke(); }).observe(stage);
    onQuality(() => { low = false; slowSum = slowN = 0; resize(); poke(); });
    whenVisible(stage, v => { visible = v; if (v) start(); else stop(); });
    render(false);
    loadStage('first-frame');
    canvas.classList.add('on');
    markReady();
    start();
    if (new URLSearchParams(location.search).has('qa')) void import('./qa.ts').then(q => q.hook({ bird, shoot, expose: () => { fresh = true; }, want, now, look, post, render, poke, renderer: () => R }));
  }).catch(fail);
}
