import { initPage, whenVisible, fitCanvas, onQuality, reduced, stage as loadStage } from '../../shared/stim.js';
import type { SettingRow } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { onContextLoss } from '../../shared/gl.js';
import { moduleRows, readRows } from '../../shared/devrows.js';
import { STOPS, EXT_MAX, stopRadius } from './optics.ts';
import { RINGS } from './barrel.ts';
import { lightLines } from './light.ts';
import { createRenderer } from './render.ts';
import type { Renderer, Vec3, View, Look, Post } from './render.ts';

const stage = document.getElementById('stage')!;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/* ---------- state ---------- */
// focus runs from 0, far, to 1, the nearest. stopAt runs along STOPS.
const want = { focus: 0, stopAt: 0, yaw: -0.40, pitch: 0.19 };
const now = { ...want };
const START = { ...want };
const look: Look = { satin: 0.02, frost: 0.055, key: 7, fill: 2.4, rim: 7, line: 0.5, width: 0.11, scatter: 0.5 };
const post: Post = { threshold: 0.7, cap: 8, levels: 5, strength: 0.22, vig: 0.35, vigIn: 0.5, grain: 0, exposure: 1 };

/* ---------- bar ---------- */
const LOOK_ROWS: [keyof Look, string, number, number, number][] = [
  ['satin', 'Satin', 0, 0.12, 0.001], ['frost', 'Frost', 0, 0.6, 0.005], ['scatter', 'Scatter', 0, 3, 0.01],
  ['line', 'Light', 0, 3, 0.01], ['width', 'Line width', 0.02, 0.5, 0.005],
  ['key', 'Key lamp', 0, 20, 0.1], ['fill', 'Fill lamp', 0, 10, 0.1], ['rim', 'Side lamp', 0, 20, 0.1],
];
const stopName = (i: number) => `f/${STOPS[i]}`;
const ui = initPage({ id: 'lens', silent: true, bar: {
  choice: { label: 'Aperture', options: STOPS.map((_, i) => ({ value: String(i), label: stopName(i), key: String(i + 1) })), value: '0', onPick: v => { want.stopAt = Number(v); poke(); } },
  slider: { label: 'Focus', min: 0, max: 1, step: 0.005, value: 0, onInput: v => { want.focus = v; poke(); } },
  quality: true,
  reset: () => { Object.assign(want, START); ui.choice?.set('0'); ui.slider?.set(0); poke(); },
  dev: [
    ...LOOK_ROWS.map(([k, label, min, max, step]): SettingRow => ({ type: 'slider', id: `look.${k}`, group: 'Lens bench', label, min, max, step, value: look[k], persist: true, onInput: v => { look[k] = v; poke(); } })),
    ...moduleRows('glow', { ...post }, (k, v) => { post[k as keyof Post] = v; poke(); }) as SettingRow[],
    ...moduleRows('grade', { ...post }, (k, v) => { post[k as keyof Post] = v; poke(); }, { only: ['vig', 'vigIn', 'grain'] }) as SettingRow[],
    ...moduleRows('output', { ...post }, (k, v) => { post[k as keyof Post] = v; poke(); }) as SettingRow[],
  ],
  help: [['drag', 'Turn it', 'Focus ring'], ['drag', 'Turn it', 'Aperture ring'], ['drag', 'Look round', 'Table'], ['← →', 'Focus'], ['home', 'Reset the view']],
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
// A long lens from the front of the bench, aimed at the middle of the light path.
const AIM: Vec3 = [24, -6, 0], TAN = 0.15;
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function view(): View {
  const asp = W / H, tall = 39 / TAN, wide = 56 / (TAN * asp), far = Math.max(tall, wide);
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
const shiftNow = () => -EXT_MAX * now.focus;
const stopNow = () => {
  const i = Math.min(STOPS.length - 2, Math.floor(now.stopAt)), k = now.stopAt - i;
  return stopRadius(STOPS[i] * (STOPS[i + 1] / STOPS[i]) ** k);
};
function poke() { R?.reset(); start(); }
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
  const shift = shiftNow(), stopR = stopNow(), key = `${shift}|${stopR}|${look.line}`;
  if (key !== lineKey) { lineKey = key; R.lines(lightLines(shift, stopR, look.line)); }
  const ring = hot === 'focus' ? RINGS.focus : hot === 'aperture' ? RINGS.aperture : null;
  const off = ring?.moves ? shift : 0;
  R.draw({
    view: view(), look, post, shift, stop: stopR,
    turn: now.focus * 4.6, irisTurn: now.stopAt * 0.16,
    hot: ring ? [ring.x0 + off, ring.x1 + off] : [1, 0],
    part, passes: Math.max(1, Math.min(8, Math.floor(9 / Math.max(cost * part * part, 1)))),
    bounce: 12, steps: low ? 24 : 36, shadow: low ? 8 : 16,
  });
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
    // A change of trace size starts a fresh picture.
    if (moving || wasMoving) R?.reset();
    wasMoving = moving;
    render(moving);
    watchSlow(dt, moving);
    everShown = everShown || !gl?.isContextLost();
  } finally {
    // A finished picture needs no more frames.
    if (visible && R && (moving || R.samples < SAMPLES)) raf = requestAnimationFrame(loop);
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
let pid = -1, grab = '' as Ring | 'view', px = 0, py = 0, from = 0;
const setHot = (h: Ring) => { if (h === hot) return; hot = h; stage.dataset.hot = h; poke(); };
canvas.addEventListener('pointerdown', e => {
  if (pid >= 0) return;
  pid = e.pointerId;
  canvas.setPointerCapture(pid);
  px = e.clientX; py = e.clientY;
  setHot(ringAt(e));
  grab = hot || 'view';
  from = grab === 'focus' ? want.focus : want.stopAt;
  stage.classList.add('grab');
});
canvas.addEventListener('pointermove', e => {
  if (pid < 0) { if (e.pointerType === 'mouse') setHot(ringAt(e)); return; }
  if (e.pointerId !== pid) return;
  const dy = e.clientY - py, dx = e.clientX - px;
  if (grab === 'view') {
    px = e.clientX; py = e.clientY;
    want.yaw = clamp(want.yaw - dx * 0.005, -0.9, 0.9);
    want.pitch = clamp(want.pitch + dy * 0.004, 0.02, 0.8);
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
    if (new URLSearchParams(location.search).has('qa')) void import('./qa.ts').then(q => q.hook({ want, now, look, post, render, poke, renderer: () => R }));
  }).catch(fail);
}
