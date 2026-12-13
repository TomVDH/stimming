// Dew web: a beaded orb web at dawn.
// Step 2: pluck a thread; the web rings and heavy drops fall.
import { initPage, pageReady, whenVisible, reduced, onReducedChange, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { onContextLoss } from '../../shared/gl.js';
import { detail } from '../../shared/detail.js';
import { makeRenderer, type FrameState } from './render.ts';
import { makeWeb, ON, FALLING, type Web } from './web.ts';
import { makeSim, type Sim } from './sim.ts';
mark('libs');

const ID = 'dewweb';
const stage = document.getElementById('stage') as HTMLElement;
const fail = stage.querySelector('.fail') as HTMLElement;
// A pluck's pull, world units.
const PLUCK = 0.06;
// A held thread slips off the finger past this stretch.
const SLIP = 0.16;

let web: Web = makeWeb(7), sim: Sim = makeSim(web);
let threads = new Float32Array(web.ne * 6), drops = new Float32Array(web.nd * 4);
let gl: WebGL2RenderingContext | null = null;
let R: Awaited<ReturnType<typeof makeRenderer>> | null = null;
let cssW = 1, cssH = 1, sizeKey = '', raf = 0, last = 0, visible = true, started = false, calm = reduced();
let changed = false;

const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'pluck', key: 'Space', onPress: () => pluckSome() }],
  quality: true,
  help: [
    ['click', 'Pluck a thread'],
    ['drag', 'Pull a thread, then let it go'],
    ['Space', 'Pluck a thread near the middle'],
  ],
  reset: () => resetWeb(),
} });
const introDone = playIntro({ ready: pageReady() });

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const D = detail({ maxDpr: 2, budget: 3.2e6, steps: 1, onChange: () => resize(true) });

// The dawn moment for now: the sun low at the upper left.
function state(): FrameState {
  return {
    sun: [-1.25, 0.92], focus: 0.12, tilt: [0.5, 0.12], coc: 0.024,
    lens: 0.16, bloomK: 0.25, bloomLevels: D.rung >= 1 ? 4 : 6,
  };
}

// Packs silk and drops for the GPU.
function pack(): [number, number] {
  const { x, y, ea, eb, ew, ealpha } = web;
  for (let e = 0; e < web.ne; e++) {
    const o = e * 6, a = ea[e], b = eb[e];
    threads[o] = x[a]; threads[o + 1] = y[a]; threads[o + 2] = x[b]; threads[o + 3] = y[b];
    threads[o + 4] = ew[e]; threads[o + 5] = ealpha[e];
  }
  let n = 0;
  for (let i = 0; i < web.nd; i++) {
    if (web.dst[i] !== ON && web.dst[i] !== FALLING) continue;
    const [px, py] = sim.dropPos(i), o = n * 4;
    drops[o] = px; drops[o + 1] = py; drops[o + 2] = web.dr[i]; drops[o + 3] = web.ds[i];
    n++;
  }
  return [web.ne, n];
}
function draw() {
  if (!R) return;
  const [nT, nD] = pack();
  R.frame(state(), threads, nT, drops, nD);
}

/* ---------- frame loop ---------- */
// The loop runs only while the web moves or drops fall.
function frame(now: number) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const dt = Math.min(1 / 15, Math.max(0, (now - last) / 1000));
  last = now;
  let again = false;
  try {
    again = sim.step(dt, calm);
    draw();
    D.frame(dt);
  } finally {
    if (again) schedule();
  }
}
function schedule() {
  if (raf || !visible || !gl || !started) return;
  raf = requestAnimationFrame(frame);
}
function wake() {
  if (!raf) last = performance.now();
  schedule();
}

/* ---------- size ---------- */
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  const dpr = D.dpr(cssW, cssH);
  const key = [cssW, cssH, dpr].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr));
  draw();
}
new ResizeObserver(() => resize()).observe(stage);

// A screen point in world units, as the renderer frames it.
function world(sx: number, sy: number): [number, number] {
  const asp = cssW / cssH, k = Math.max(1, 0.75 / asp);
  return [((sx / cssW) * 2 - 1) * asp * k, (1 - (sy / cssH) * 2) * k];
}
const unitsPerPx = () => 2 * Math.max(1, 0.75 / (cssW / cssH)) / cssH;

/* ---------- plucks ---------- */
// A pluck pulls the silk across its own line, to a random side.
function pluckAt(node: number, k = 1) {
  const [ax, ay] = sim.across(node), s = PLUCK * k * (calm ? 0.5 : 1) * (Math.random() < 0.5 ? -1 : 1);
  sim.pluck(node, ax * s, ay * s);
  changed = true;
  wake();
}
// Space plucks a node near the middle of the view.
function pluckSome() {
  const a = Math.random() * Math.PI * 2, d = 0.15 + Math.random() * 0.45;
  const n = sim.nearest(Math.cos(a) * d, Math.sin(a) * d, 0.3);
  if (n >= 0) pluckAt(n);
}
function resetWeb() {
  web = makeWeb(7); sim = makeSim(web);
  threads = new Float32Array(web.ne * 6); drops = new Float32Array(web.nd * 4);
  changed = false;
  draw();
}

/* ---------- pointer ---------- */
// A press becomes a drag after 8 px or a hold after 260 ms; otherwise a tap.
const ptr = { id: -1, node: -1, x0: 0, y0: 0, drag: false, at: 0, rx: 0, ry: 0 };
const local = (e: PointerEvent): [number, number] => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || ptr.id >= 0 || (e.target !== canvas && e.target !== stage) || !R) return;
  const [sx, sy] = local(e), [wx, wy] = world(sx, sy);
  // Touch reaches further than a mouse.
  const reach = (e.pointerType === 'mouse' ? 22 : 36) * unitsPerPx();
  const n = sim.nearest(wx, wy, reach);
  if (n < 0) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  Object.assign(ptr, { id: e.pointerId, node: n, x0: sx, y0: sy, drag: false, at: performance.now(), rx: web.rx[n], ry: web.ry[n] });
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== ptr.id) return;
  const [sx, sy] = local(e);
  if (!ptr.drag && Math.hypot(sx - ptr.x0, sy - ptr.y0) > 8) ptr.drag = true;
  if (!ptr.drag) return;
  const [wx, wy] = world(sx, sy);
  const d = Math.hypot(wx - ptr.rx, wy - ptr.ry);
  // Pulled too far, the silk slips off the finger and rings.
  if (d > SLIP) { sim.release(); ptr.id = -1; changed = true; wake(); return; }
  sim.hold(ptr.node, wx, wy);
  changed = true;
  wake();
});
function endPointer(e: Event) {
  const pe = e as PointerEvent;
  if (pe.pointerId !== ptr.id) return;
  const tap = !ptr.drag && e.type === 'pointerup' && performance.now() - ptr.at < 260;
  sim.release();
  if (tap) pluckAt(ptr.node);
  ptr.id = -1;
  wake();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer));

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake(); else { cancelAnimationFrame(raf); raf = 0; }
});
onReducedChange(on => { calm = on; });

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl, web.ne, web.nd);
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { cancelAnimationFrame(raf); raf = 0; gl = null; R = null; },
  restored: async () => { await setup(); resize(true); },
  failed: () => fail.removeAttribute('hidden'),
});

// ?qa hands the web to a test script.
interface DewQA { readonly web: Web; readonly busy: boolean; readonly changed: boolean; pluck(): void }
declare global { var __dewweb: DewQA | undefined; }
if (new URLSearchParams(location.search).has('qa')) globalThis.__dewweb = {
  get web() { return web; }, get busy() { return !!raf; }, get changed() { return changed; }, pluck: () => pluckSome(),
};

mark('build');
try {
  await setup();
  resize(true);
  draw();
  gl!.finish();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
