// Comet tail: drag a comet round a small sun.
// The gas tail always points away from the sun; the dust tail curves behind.
// Let go to throw the comet into a new orbit. Too near the sun, it breaks up.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound, pixelRatio, onQuality, quality } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { onContextLoss } from '../../shared/gl.js';
import { makeRenderer } from './render.ts';
import { makeSound } from './sound.ts';
import { pool, arrive, fall, shed, drift, breakUp, capThrow, activity, BREAK_R } from './sim.ts';
import type { Comet } from './sim.ts';
mark('libs');

const ID = 'comet';
const stage = document.getElementById('stage')!;
const fail = stage.querySelector('.fail')!;

// Input keeps the page lively for this long, at full frame rate.
const LIVELY_MS = 3000;
// The page falls asleep after this long without input.
const SLEEP_MS = 60000;
// The sky eases to a stop over this long.
const EASE_MS = 2000;
// A new comet comes after a break-up, after this many seconds.
const RETURN_S = 4;

/* ---------- state ---------- */
const P = pool();
// comets[0] is the whole comet while it lives; fragments follow it.
let comets: Comet[] = [];
let whole: Comet | null = null;
let waitNew = 0;
let gl: WebGL2RenderingContext | null = null, R: Awaited<ReturnType<typeof makeRenderer>> | null = null;
let raf = 0, visible = true, started = false, last = 0, lastDraw = 0, lastInput = 0, frameNo = 0, calm = reduced();
let cssW = 1, cssH = 1;
// False until CLEAN_FRAMES frames draw with no lost context.
let warm = false;
const CLEAN_FRAMES = 90;

function newComet(): Comet {
  // It comes in from the edge, on a random side, turning either way.
  const th = Math.random() * Math.PI * 2;
  return arrive(1.15, th, 0.62 + Math.random() * 0.15, 0.22 + Math.random() * 0.08, Math.random() < 0.5 ? 1 : -1);
}
function launch() {
  whole = newComet();
  comets = comets.filter(c => c.left !== Infinity);
  comets.unshift(whole);
  waitNew = 0;
  poke();
}

/* ---------- bar ---------- */
const ui = initPage({ id: ID, bar: {
  actions: [
    { verb: 'launch', label: 'New comet', key: 'Space', onPress: () => launch() },
  ],
  quality: true,
  keys: [['drag', 'carry the comet'], ['arrows', 'speed up or slow down'], ['Space', 'new comet']],
  help: [
    ['drag', 'Drag to carry the comet; let go to throw it'],
    ['arrows', 'Press Up or Down to speed the comet up or slow it down'],
    ['Space', 'Press Space for a new comet'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ', 'ArrowUp', 'ArrowDown']), sleepMs: 2600 });
const snd = makeSound(kit);

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);

let sizeKey = '';
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  // GPU safety: start small; the full size comes after clean frames.
  const dpr = warm ? pixelRatio(cssW, cssH) : pixelRatio(cssW, cssH, { maxDpr: 1, budget: 0.45e6 });
  const key = [cssW, cssH, dpr].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr));
  draw();
}

// dt: the seconds this frame moved the sky; 0 for a redraw.
function draw(dt = 0) {
  if (!R) return;
  R.frame({
    comets, pool: P, frameNo, dt, t: P.t, maxStreaks: warm ? Infinity : 6000,
    act: comets.map(c => activity(Math.hypot(c.x, c.y)) * c.scale),
    bloomLevels: quality() === 'high' ? 6 : 5,
  });
}

/* ---------- the hand ---------- */
// While held, the comet follows the finger on a stiff spring and feels no gravity.
const hand = { id: null as number | null, x: 0, y: 0, vx: 0, vy: 0, t: 0 };
const W_SPRING = 18;
function stepHeld(c: Comet, dt: number) {
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
  for (let i = 0; i < n; i++) {
    c.vx += (W_SPRING * W_SPRING * (hand.x - c.x) - 2 * W_SPRING * c.vx) * h;
    c.vy += (W_SPRING * W_SPRING * (hand.y - c.y) - 2 * W_SPRING * c.vy) * h;
    c.x += c.vx * h; c.y += c.vy * h;
  }
}

/* ---------- simulation ---------- */
function step(dt: number) {
  const held = hand.id !== null;
  for (const c of comets) {
    if (c === whole && held) stepHeld(c, dt);
    else fall(c, dt);
    if (c.left !== Infinity) c.left -= dt;
    shed(c, P, dt);
  }
  drift(P, dt);
  // A comet too near the sun breaks up, held or not.
  if (whole && Math.hypot(whole.x, whole.y) < BREAK_R) {
    const frags = breakUp(whole, P);
    snd.burst(whole.x);
    comets = comets.filter(c => c !== whole).concat(frags);
    whole = null;
    hand.id = null;
    stage.classList.remove('held');
    waitNew = RETURN_S;
  }
  comets = comets.filter(c => c.left > 0);
  if (!whole && waitNew > 0) {
    waitNew -= dt;
    if (waitNew <= 0) launch();
  }
}

/* ---------- frame loop ---------- */
// The sky's own rate: 1 when awake, 0 when asleep.
function rate(now: number): number {
  const quiet = now - lastInput;
  // Reduced motion: the sky moves only for a short time after input.
  const hold = calm ? LIVELY_MS : SLEEP_MS;
  if (hand.id !== null) return 1;
  return quiet < hold ? 1 : Math.max(0, 1 - (quiet - hold) / EASE_MS);
}
function frame(now: number) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const k = rate(now);
  if (k <= 0) { snd.quiet(); kit.rest(); return; }
  raf = requestAnimationFrame(frame);
  // A drifting page draws at 30 fps.
  const lively = now - lastInput < LIVELY_MS || hand.id !== null;
  if (!lively && now - lastDraw < 1000 / 30 - 2) return;
  const dt = Math.max(0, Math.min(1 / 20, (now - last) / 1000)) * k;
  last = now;
  lastDraw = now;
  try {
    step(dt);
    if (whole) {
      const r = Math.hypot(whole.x, whole.y);
      snd.frame(activity(r) * k, Math.hypot(whole.vx, whole.vy), whole.x);
    } else snd.quiet();
  } finally {
    draw(dt);
    frameNo++;
    if (!warm && frameNo >= CLEAN_FRAMES && gl && !gl.isContextLost()) { warm = true; resize(true); }
  }
}
function poke() {
  lastInput = performance.now();
  if (!raf && visible && started) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- pointer ---------- */
const onStage = (e: PointerEvent) => e.target === canvas || e.target === stage;
const world = (e: PointerEvent) => {
  const r = stage.getBoundingClientRect();
  return R ? R.toWorld(e.clientX - r.left, e.clientY - r.top, cssW, cssH) : [0, 0];
};
// The finger's speed, smoothed over the last tenth of a second.
function track(e: PointerEvent) {
  const [x, y] = world(e), t = performance.now() / 1000;
  const dt = Math.max(1e-3, t - hand.t), a = 1 - Math.exp(-dt / 0.06);
  hand.vx += ((x - hand.x) / dt - hand.vx) * a;
  hand.vy += ((y - hand.y) / dt - hand.vy) * a;
  hand.x = x; hand.y = y; hand.t = t;
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !R || hand.id !== null || !onStage(e)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  const [x, y] = world(e);
  Object.assign(hand, { id: e.pointerId, x, y, vx: 0, vy: 0, t: performance.now() / 1000 });
  // With no comet, a press makes one under the finger.
  if (!whole) { launch(); if (whole) { (whole as Comet).x = x; (whole as Comet).y = y; } }
  stage.classList.add('held');
  poke();
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== hand.id) return;
  track(e);
  poke();
});
function release(e: PointerEvent) {
  if (e.pointerId !== hand.id) return;
  hand.id = null;
  stage.classList.remove('held');
  // A finger that stopped before it let go lets the comet fall from rest.
  if (performance.now() / 1000 - hand.t > 0.12) { hand.vx = 0; hand.vy = 0; }
  if (whole) {
    whole.vx = hand.vx; whole.vy = hand.vy;
    capThrow(whole);
  }
  poke();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, release as EventListener));

/* ---------- keys ---------- */
stage.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || !whole) return;
  const k = e.key === 'ArrowUp' ? 1.08 : e.key === 'ArrowDown' ? 0.92 : 0;
  if (!k) return;
  e.preventDefault();
  whole.vx *= k; whole.vy *= k;
  capThrow(whole);
  poke();
});

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) { last = performance.now(); poke(); }
  else { halt(); snd.quiet(); }
});
onReducedChange(on => { calm = on; poke(); });
onQuality(() => resize(true));
sound.onChange(on => { if (on) poke(); else snd.quiet(); });
new ResizeObserver(() => resize()).observe(stage);

// ?qa hands the state to a test script.
interface CometQA { readonly comets: Comet[]; readonly particles: number; readonly busy: boolean; run(sec: number): void; }
declare global { var __comet: CometQA; }
if (new URLSearchParams(location.search).has('qa')) globalThis.__comet = {
  get comets() { return comets; }, get particles() { return P.n; }, get busy() { return !!raf; },
  run(sec) { for (let i = 0; i < sec * 60; i++) step(1 / 60); for (let i = 0; i < 12; i++) draw(1 / 60); },
};

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl);
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { halt(); gl = null; R = null; },
  // GPU safety: no automatic retry; the fail line asks for a reload.
  restored: () => { fail.textContent = 'Comet tail lost its WebGL context. Reload the page.'; fail.removeAttribute('hidden'); },
  failed: () => fail.removeAttribute('hidden'),
});

mark('build');
try {
  await setup();
  // The first comet is already on its way in, with a tail.
  whole = arrive(0.7, 2.3, 0.68, 0.24, 1);
  comets = [whole];
  for (let i = 0; i < 180; i++) step(1 / 60);
  resize(true);
  // A few warm frames fill the tail target.
  for (let i = 0; i < 12; i++) { step(1 / 60); draw(1 / 60); }
  draw();
  gl!.finish();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  poke();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
