// Dew web: a beaded orb web at dawn.
// Pluck a thread: the web rings and heavy drops fall.
// The dawn runs while the toy is awake: dew grows, then the sun dries it.
import { initPage, pageReady, whenVisible, reduced, onReducedChange, audioKit, sound, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { detail } from '../../shared/detail.js';
import { makeRenderer, type FrameState } from './render.ts';
import { makeWeb, ON, FALLING, type Web } from './web.ts';
import { makeSim, type Sim } from './sim.ts';
import { CYCLE, climb, sunAt } from './dawn.ts';
import { makeSound } from './sound.ts';
import { HUB } from './web.ts';
mark('libs');

const ID = 'dewweb';
const stage = document.getElementById('stage') as HTMLElement;
const fail = stage.querySelector('.fail') as HTMLElement;
// A pluck's pull, world units.
const PLUCK = 0.035;
// A held thread slips off the finger past this stretch.
const SLIP = 0.16;
// Reduced motion holds the dawn here.
const CALM_U = 0.3;
// Seconds without input before the toy sleeps.
const SLEEP = 60;

let web: Web = makeWeb(7), sim: Sim = makeSim(web);
let threads = new Float32Array(web.ne * 6), drops = new Float32Array(web.nd * 4);
let gl: WebGL2RenderingContext | null = null;
let R: Awaited<ReturnType<typeof makeRenderer>> | null = null;
let cssW = 1, cssH = 1, sizeKey = '', raf = 0, last = 0, visible = true, started = false, calm = reduced();
let changed = false, dawnU = 0.25, timer = 0, lastInput = performance.now(), pinned = false;

const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'pluck', key: 'Space', onPress: () => pluckSome() }],
  quality: true,
  help: [
    ['click', 'Pluck a thread'],
    ['drag', 'Pull a thread, then let it go'],
    ['Space', 'Pluck a thread near the middle'],
  ],
  reset: () => resetWeb(),
  dev: [
    { type: 'slider', id: 'dawn', label: 'Dawn', min: 0, max: 1, step: 0.005, value: dawnU, onInput: v => { dawnU = v; pinned = true; poke(); } },
    { type: 'toggle', id: 'hold', label: 'Hold dawn', value: false, onToggle: on => { pinned = on; poke(); } },
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ']), sleepMs: 2000 });
const snd = makeSound(kit);

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const D = detail({ maxDpr: 2, budget: 3.2e6, steps: 1, onChange: () => resize(true) });

// The light for the dawn's moment.
function state(): FrameState {
  const u = calm && !pinned ? CALM_U : dawnU, c = climb(u);
  return {
    sun: sunAt(u), sunK: 0.45 + 1.0 * c, day: c, focus: 0.12, tilt: [0.5, 0.12], coc: 0.012,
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
    const r = web.dr[i] * web.dk[i];
    if (r < 0.0006) continue;
    const [px, py] = sim.dropPos(i), o = n * 4;
    drops[o] = px; drops[o + 1] = py; drops[o + 2] = r; drops[o + 3] = web.ds[i];
    n++;
  }
  return [web.ne, n];
}
function draw() {
  if (!R || !gl) return;
  const [nT, nD] = pack();
  R.frame(state(), threads, nT, drops, nD);
  // The first clean frame lets the canvas grow to its full size.
  if (!clean && !gl.isContextLost() && gl.getError() === gl.NO_ERROR) {
    clean = true;
    requestAnimationFrame(() => resize(true));
  }
}

/* ---------- frame loop ---------- */
// Lively while silk moves or drops fall; drifting at 30 fps; asleep after 60 s.
function frame(now: number) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const dt = Math.min(1 / 15, Math.max(0, (now - last) / 1000));
  last = now;
  let lively = false, drift = 0;
  try {
    const idle = (now - lastInput) / 1000;
    // The dawn eases to a stop over 2 s as the toy falls asleep.
    drift = calm || pinned ? 0 : idle < SLEEP ? 1 : Math.max(0, 1 - (idle - SLEEP) / 2);
    if (drift > 0) dawnU = (dawnU + dt * drift / CYCLE) % 1;
    sim.dawn(calm && !pinned ? CALM_U : dawnU, dt);
    lively = sim.step(dt, calm);
    listen();
    draw();
    D.frame(dt);
  } finally {
    if (lively) schedule();
    else if (drift > 0) timer = window.setTimeout(() => { timer = 0; schedule(); }, 30);
  }
}
function schedule() {
  if (raf || timer || !visible || !gl || !started) return;
  raf = requestAnimationFrame(frame);
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; }
function wake() {
  if (!raf && !timer) last = performance.now();
  if (timer) { clearTimeout(timer); timer = 0; }
  schedule();
}
// Drop hits plink, panned by their place across the view.
function listen() {
  const h = sim.hits;
  if (sound.on) for (let k = 0; k < h.length; k += 2) snd.plink(h[k + 1], h[k] / (cssW / cssH));
  h.length = 0;
  if (!sim.falling && !snd.busy) kit.rest(() => !snd.busy);
}
// Input restarts the sleep count.
function poke() { lastInput = performance.now(); wake(); }

/* ---------- size ---------- */
// The pixel count of the first frame.
const START_PX = 0.45e6;
let clean = false;
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  // The first frame draws small: a heavy start can lose the GPU.
  const dpr = clean ? D.dpr(cssW, cssH) : Math.min(1, Math.sqrt(START_PX / (cssW * cssH)));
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
  // Silk far from the hub is long and rings low.
  const x = web.x[node], d = Math.hypot(x - HUB[0], web.y[node] - HUB[1]);
  if (sound.on) snd.pluck(1 - Math.min(1, d / 1.3), calm ? 0.6 : 1, x / (cssW / cssH));
  changed = true;
  poke();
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
  dawnU = 0.25;
  draw();
  poke();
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
  if (d > SLIP) {
    sim.release(); ptr.id = -1; changed = true;
    if (sound.on) snd.pluck(1 - Math.min(1, Math.hypot(wx - HUB[0], wy - HUB[1]) / 1.3), 1, wx / (cssW / cssH));
    poke(); return;
  }
  sim.hold(ptr.node, wx, wy);
  changed = true;
  poke();
});
function endPointer(e: Event) {
  const pe = e as PointerEvent;
  if (pe.pointerId !== ptr.id) return;
  const tap = !ptr.drag && e.type === 'pointerup' && performance.now() - ptr.at < 260;
  sim.release();
  if (tap) pluckAt(ptr.node);
  ptr.id = -1;
  poke();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer));

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake(); else { halt(); snd.quiet(); }
});
sound.onChange(on => { if (!on) snd.quiet(); });
onReducedChange(on => { calm = on; poke(); });

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl, web.ne, web.nd);
  sizeKey = '';
}
// A lost context stays lost: no preventDefault, so no restore.
// A reload starts the toy again.
canvas.addEventListener('webglcontextlost', () => { halt(); gl = null; R = null; fail.removeAttribute('hidden'); });

// ?qa hands the web to a test script.
interface DewQA { readonly web: Web; readonly busy: boolean; readonly changed: boolean; dawn: number; pluck(): void }
declare global { var __dewweb: DewQA | undefined; }
if (new URLSearchParams(location.search).has('qa')) globalThis.__dewweb = {
  get web() { return web; }, get busy() { return !!(raf || timer); }, get changed() { return changed; },
  get dawn() { return dawnU; }, set dawn(v) { dawnU = v; pinned = true; poke(); }, pluck: () => pluckSome(),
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
  poke();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
