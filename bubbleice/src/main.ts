// Bubble ice: clear lake ice at dusk, with gas frozen in stacks.
// One winter: the ice grows down and freezes each rising bubble in.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { TRI_VS, program, linked, tri, onContextLoss } from '../../shared/gl.js';
import { detail } from '../../shared/detail.js';
import { ICE_FS } from './shaders.ts';
import { makeSound } from './sound.ts';
mark('libs');

type Vec3 = [number, number, number];
const ID = 'bubbleice';
const stage = document.getElementById('stage') as HTMLElement;
const fail = stage.querySelector('.fail') as HTMLElement;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const DEG = Math.PI / 180;
// The eye: 3.2 m out, 50 degrees from straight down.
const CAM_D = 3.2, PITCH = 50 * DEG;
// Radians of view tilt for each pixel of drag.
const DRAG_K = 0.0025;
// Ice under the snow, in metres.
const THICK = 0.9;
// Ice on the first night of the winter.
const FIRST = 0.05;
// One winter, in seconds; the cold makes it six times faster.
const WINTER = 150, COLD = 6;
// Sleep after a minute with no input.
const SLEEP = 60;

const saved = (k: string) => { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(`stimming.${ID}.${k}`, String(v)); } catch { /* private mode */ } };
// The winter's progress, 0 to 1; it carries over between visits.
let season = clamp(parseFloat(saved('season') ?? '0') || 0, 0, 1);
let cold = false, calm = reduced(), lastInput = performance.now(), savedAt = 0;
// Ice grows as the root of time: thick ice insulates the water.
const iceNow = () => FIRST + (THICK - FIRST) * Math.sqrt(season);
function setCold(on: boolean) { cold = on; poke(); }
function newWinter() { season = 0; save('season', 0); cracks.length = 0; poke(); }

/* ---------- cracks ---------- */
// A crack runs both ways from its start, in four kinked legs each way.
interface Crack { x: number; y: number; arms: [number, number][][]; len: number; depth: number; seed: number; born: number }
const cracks: Crack[] = [];
// Six cracks at most; a new one replaces the oldest.
const MAXCRACK = 6, LEGS = 4;
// The crack front runs at 14 m/s: fast, but the eye can follow it.
const RUN = 14;
let clock = 0;
function addCrack(x: number, y: number, k = 1) {
  const a0 = Math.random() * Math.PI, len = 2.5 + Math.random() * 3.5;
  const arms = [1, -1].map(side => {
    let a = a0 + (side < 0 ? Math.PI : 0), px = x, py = y;
    const pts: [number, number][] = [[px, py]];
    for (let i = 0; i < LEGS; i++) {
      a += (Math.random() - 0.5) * 0.6;
      px += Math.cos(a) * len / LEGS; py += Math.sin(a) * len / LEGS;
      pts.push([px, py]);
    }
    return pts;
  });
  cracks.push({ x, y, arms, len, depth: iceNow(), seed: Math.random(), born: clock });
  if (cracks.length > MAXCRACK) cracks.shift();
  snd.crack(k, clamp(screenX(x, y), -1, 1) * 0.8, iceNow());
  poke();
}
// The segments to draw now: each leg grows as the front passes it.
const segA = new Float32Array(MAXCRACK * LEGS * 2 * 4), segI = new Float32Array(MAXCRACK * LEGS * 2 * 4);
function segments() {
  let n = 0;
  for (const c of cracks) {
    const age = clock - c.born, run = Math.min(c.len, RUN * age), leg = c.len / LEGS;
    for (const pts of c.arms) for (let i = 0; i < LEGS; i++) {
      const f = clamp((run - i * leg) / leg, 0, 1);
      if (f <= 0) break;
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      segA.set([ax, ay, ax + (bx - ax) * f, ay + (by - ay) * f], n * 4);
      segI.set([age - i * leg / RUN, c.depth, c.seed + i, 0], n * 4);
      n++;
    }
  }
  return n;
}
const crackBusy = () => cracks.some(c => clock - c.born < 1.4);

const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'freeze', key: 'Space', hold: true, onDown: () => setCold(true), onUp: () => setCold(false) }],
  quality: true,
  reset: () => newWinter(),
  keys: [['click', 'crack the ice'], ['hold', 'make it colder'], ['drag', 'tilt the view'], ['Space', 'make it colder']],
  help: [['click', 'Tap the ice to crack it'], ['hold', 'Hold to make the night colder: the ice grows fast'], ['drag', 'Drag to tilt the view into the ice'], ['Space', 'Hold Space to make it colder']],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ']), sleepMs: 2500 });
const snd = makeSound(kit);
sound.onChange(on => { if (!on) snd.hide(); });

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
// GPU safety (Tom, 2026-12-13): start at 0.45 MP and pixel ratio 1.
const D = detail({ maxDpr: 1, budget: 0.45e6, steps: 1, onChange: () => resize(true) });

let gl: WebGL2RenderingContext | null = null;
let P: { ice: ReturnType<typeof program> } | null = null;
let vao: WebGLVertexArrayObject | null = null;
let cssW = 1, cssH = 1, raf = 0, timer = 0, last = 0, visible = true, started = false, frameNo = 0;
// The view tilt: x lifts the pitch, y turns the yaw.
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

function camera() {
  const p = clamp(PITCH + tilt.x, 25 * DEG, 68 * DEG), yaw = tilt.y;
  const pos: Vec3 = [CAM_D * Math.sin(p) * Math.sin(yaw), -CAM_D * Math.sin(p) * Math.cos(yaw), CAM_D * Math.cos(p)];
  const f: Vec3 = [-pos[0] / CAM_D, -pos[1] / CAM_D, -pos[2] / CAM_D];
  const r: Vec3 = [Math.cos(yaw), Math.sin(yaw), 0];
  const u: Vec3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { pos, f, r, u };
}

// A tall stage widens the view, so the slab still fills it.
const tanH = () => Math.tan((cssW / cssH < 1 ? 34 : 26) * DEG);
// The point on the ice under a stage point, or null above the horizon.
function icePoint(x: number, y: number): [number, number] | null {
  const c = camera(), asp = cssW / cssH, th = tanH();
  const sx = (x / cssW * 2 - 1) * th * asp, sy = (1 - y / cssH * 2) * th;
  const d = [0, 1, 2].map(i => c.f[i] + sx * c.r[i] + sy * c.u[i]);
  if (d[2] > -0.02) return null;
  const t = -c.pos[2] / d[2];
  return [c.pos[0] + d[0] * t, c.pos[1] + d[1] * t];
}
// Where a point on the ice falls across the stage, -1 to 1, for the pan.
function screenX(x: number, y: number) {
  const c = camera(), v = [x - c.pos[0], y - c.pos[1], -c.pos[2]];
  const z = v[0] * c.f[0] + v[1] * c.f[1] + v[2] * c.f[2];
  return (v[0] * c.r[0] + v[1] * c.r[1]) / Math.max(z, 1e-3) / (tanH() * cssW / cssH);
}

function draw() {
  if (!gl || !P) return;
  const p = P.ice, c = camera(), asp = cssW / cssH;
  gl.useProgram(p.p);
  gl.uniform3fv(p.u.uCam, c.pos);
  gl.uniform3fv(p.u.uR, c.r);
  gl.uniform3fv(p.u.uU, c.u);
  gl.uniform3fv(p.u.uF, c.f);
  // A tall stage widens the view, so the slab still fills it.
  gl.uniform1f(p.u.uTanH, tanH());
  gl.uniform1f(p.u.uAsp, asp);
  gl.uniform1f(p.u.uThick, THICK);
  gl.uniform1f(p.u.uIce, iceNow());
  const ns = segments();
  gl.uniform1i(p.u.uNSeg, ns);
  if (ns) { gl.uniform4fv(p.u.uSeg, segA, 0, ns * 4); gl.uniform4fv(p.u.uSegI, segI, 0, ns * 4); }
  gl.uniform1f(p.u.uFrame, frameNo % 64);
  // The sun sits low ahead and to the right, just over the far shore.
  const sa = 30 * DEG, se = 4 * DEG;
  gl.uniform3f(p.u.uSun, Math.sin(sa) * Math.cos(se), Math.cos(sa) * Math.cos(se), Math.sin(se));
  tri(gl, null, vao);
  frameNo++;
}

let sizeKey = '';
function resize(force = false) {
  if (!gl) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  const dpr = D.dpr(cssW, cssH);
  const key = [cssW, cssH, dpr].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  draw();
}

// Lively while held or turning; drifting at 30 fps while the ice grows.
// Asleep after a minute alone; reduced motion grows only under the cold.
function frame(now: number) {
  raf = 0;
  if (!visible || !started) return;
  const dt = Math.min(1 / 15, Math.max(0, (now - last) / 1000));
  last = now;
  let lively = false, again = false;
  try {
    const k = 1 - Math.exp(-dt / 0.06);
    tilt.x += (tilt.tx - tilt.x) * k;
    tilt.y += (tilt.ty - tilt.y) * k;
    const turning = Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 1e-4;
    const awake = (now - lastInput) / 1000 < SLEEP;
    const growing = season < 1 && (cold || (awake && !calm));
    if (growing) season = Math.min(1, season + dt / WINTER * (cold ? COLD : 1));
    clock += dt;
    // A hard frost shrinks the ice, and the lake booms by itself.
    if (cold && season < 1 && Math.random() < dt * 0.35) {
      const q = icePoint(cssW * (0.15 + 0.7 * Math.random()), cssH * (0.35 + 0.55 * Math.random()));
      if (q) addCrack(q[0], q[1], 0.5 + 0.4 * Math.random());
    }
    if (now - savedAt > 2000) { savedAt = now; save('season', season.toFixed(5)); }
    draw();
    lively = cold || turning || crackBusy();
    if (!lively && !snd.busy) snd.rest();
    again = lively || growing;
  } finally {
    if (again) schedule(lively ? 0 : 33);
  }
}
function schedule(delay = 0) {
  if (raf || timer || !visible || !started) return;
  if (delay > 4) timer = window.setTimeout(() => { timer = 0; schedule(); }, delay);
  else raf = requestAnimationFrame(frame);
}
function poke() {
  lastInput = performance.now();
  if (timer) { clearTimeout(timer); timer = 0; }
  if (!raf) last = performance.now();
  schedule();
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; }

/* ---------- pointer ---------- */
const pointer = { id: -1, x0: 0, y0: 0, tx0: 0, ty0: 0, drag: false, hold: 0, at: 0, wasCold: false };
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || pointer.id !== -1 || (e.target !== canvas && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  Object.assign(pointer, { id: e.pointerId, x0: e.clientX, y0: e.clientY, tx0: tilt.tx, ty0: tilt.ty, drag: false, at: performance.now(), wasCold: false });
  // A still press for 260 ms becomes a hold: the night turns colder.
  pointer.hold = window.setTimeout(() => { pointer.hold = 0; if (!pointer.drag) { pointer.wasCold = true; setCold(true); } }, 260);
  poke();
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== pointer.id) return;
  const dx = e.clientX - pointer.x0, dy = e.clientY - pointer.y0;
  if (!pointer.drag && !cold && Math.hypot(dx, dy) > 8) { pointer.drag = true; clearTimeout(pointer.hold); pointer.x0 = e.clientX; pointer.y0 = e.clientY; return; }
  if (!pointer.drag) return;
  tilt.tx = clamp(pointer.tx0 - dy * DRAG_K, -25 * DEG, 18 * DEG);
  tilt.ty = clamp(pointer.ty0 - dx * DRAG_K, -40 * DEG, 40 * DEG);
  poke();
});
function endPointer(e: Event) {
  if ((e as PointerEvent).pointerId !== pointer.id) return;
  clearTimeout(pointer.hold);
  // A tap cracks the ice where it lands.
  const pe = e as PointerEvent;
  if (e.type === 'pointerup' && !pointer.drag && !pointer.wasCold) {
    const r = stage.getBoundingClientRect(), q = icePoint(pe.clientX - r.left, pe.clientY - r.top);
    if (q) addCrack(q[0], q[1]);
  }
  if (pointer.wasCold) setCold(false);
  pointer.id = -1;
  pointer.drag = false;
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer));

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) poke(); else { halt(); snd.hide(); save('season', season.toFixed(5)); }
});
onReducedChange(on => { calm = on; poke(); });
new ResizeObserver(() => resize()).observe(stage);

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  P = await linked(gl, { ice: program(gl, TRI_VS, ICE_FS) });
  vao = gl.createVertexArray();
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { halt(); gl = null; P = null; },
  // A lost context never retries by itself: the page shows its fail line.
  restored: () => fail.removeAttribute('hidden'),
  failed: () => fail.removeAttribute('hidden'),
});

mark('build');
try {
  await setup();
  resize(true);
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
