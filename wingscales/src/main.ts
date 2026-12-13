// Wing scales: a dive from one Morpho scale down to its ridges.
// Step 1 of the MVP: the zoom from scales to the torn face.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { TRI_VS, program, linked, tri } from '../../shared/gl.js';
import { detail } from '../../shared/detail.js';
import { SCENE_FS } from './shader.ts';
import { bakeLut, LUT_W, LUT_H, N_AIR } from './film.ts';
import type { Prog } from '../../shared/gl.js';
mark('libs');

const ID = 'wingscales';
const stage = document.getElementById('stage')!;
const fail = stage.querySelector('.fail')!;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// The view width in µm at each end of the zoom.
const W_FAR = 175000, W_NEAR = 2.4;
// The torn face's middle: the deep end of the zoom aims here.
const FACE_MID = { x: 0.0, y: -1.05 };
// The whole butterfly's middle, in µm from the torn scale.
const WING_MID = { x: -38000, y: -26000 };

/* ---------- state ---------- */
// z runs from 0 (scales) to 1 (ridges); zt is its target.
let z = 0, zt = 0, tilt = 0, tiltT = 0, calm = reduced();
let gl: WebGL2RenderingContext | null = null, P: { scene: Prog } | null = null, lut: WebGLTexture | null = null, vao: WebGLVertexArrayObject | null = null;
let raf = 0, visible = true, last = 0, started = false, cssW = 1, cssH = 1, dpr = 1;
const lutData = bakeLut();

const ui = initPage({ id: ID, bar: {
  quality: true,
  keys: [['wheel', 'zoom'], ['drag', 'tilt the light'], ['-', 'zoom out'], ['=', 'zoom in']],
  help: [
    ['wheel', 'Scroll to zoom from the wing down to one ridge'],
    ['drag', 'Drag to tilt the light'],
    ['-', 'Press minus to zoom out'],
    ['=', 'Press equals to zoom in'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
// Start small: the in-app pane loses WebGL under heavy shaders.
const D = detail({ maxDpr: 1, budget: 0.45e6, steps: 2, settle: 2, onChange: () => resize() });

/* ---------- view ---------- */
// The width falls on a log scale; the centre glides to the torn face.
function view() {
  const w = W_FAR * Math.pow(W_NEAR / W_FAR, z);
  // The offset shrinks with the width, so the torn face holds still on screen.
  const k = w / W_FAR;
  // A wide stage shows a little more.
  const width = w * Math.max(1, cssW / cssH * 0.6);
  return { width, x: FACE_MID.x + (WING_MID.x - FACE_MID.x) * k, y: FACE_MID.y + (WING_MID.y - FACE_MID.y) * k };
}

function resize() {
  if (!gl) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  dpr = D.dpr(cssW, cssH);
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
  draw();
}

function draw() {
  if (!gl || !P) return;
  const p = P.scene, v = view();
  gl.useProgram(p.p);
  gl.uniform2f(p.u.uRes, canvas.width, canvas.height);
  gl.uniform2f(p.u.uCentre, v.x, v.y);
  gl.uniform1f(p.u.uWidth, v.width);
  gl.uniform1f(p.u.uTilt, tilt);
  gl.uniform1f(p.u.uGap, N_AIR);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, lut);
  gl.uniform1i(p.u.uLut, 0);
  tri(gl, null, vao);
}

/* ---------- loop ---------- */
// Lively only while the zoom or the tilt still moves.
function frame(now: number) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const dt = Math.max(0, Math.min(1 / 15, (now - last) / 1000));
  last = now;
  let again = false;
  try {
    const k = 1 - Math.exp(-dt / (calm ? 0.05 : 0.18));
    z += (zt - z) * k;
    tilt += (tiltT - tilt) * k;
    again = Math.abs(zt - z) > 1e-4 || Math.abs(tiltT - tilt) > 1e-4;
    if (!again) { z = zt; tilt = tiltT; }
    draw();
    D.frame(dt);
  } finally {
    if (again) schedule();
  }
}
function schedule() { if (!raf && visible && started) raf = requestAnimationFrame(frame); }
function poke() { if (!raf) last = performance.now(); schedule(); }

/* ---------- input ---------- */
const zoomBy = (d: number) => { zt = clamp(zt + d, 0, 1); poke(); };
// One wheel notch moves about a fifth of a decade.
stage.addEventListener('wheel', e => { e.preventDefault(); zoomBy(-e.deltaY * 0.0005); }, { passive: false });
// Pinch: two fingers apart zoom in.
const touches = new Map<number, { x: number; y: number }>();
let pinch0 = 0, drag: { id: number; x: number; t0: number } | null = null;
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || (e.target !== canvas && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* optional */ }
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); drag = null; }
  else drag = { id: e.pointerId, x: e.clientX, t0: tiltT };
});
stage.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2) {
    const [a, b] = [...touches.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0 > 0) zoomBy(Math.log(d / pinch0) * 0.35);
    pinch0 = d;
  } else if (drag && drag.id === e.pointerId) {
    // A full stage width of drag tilts the light by about 40 degrees.
    tiltT = clamp(drag.t0 - (e.clientX - drag.x) / cssW * 0.5, -0.6, 0.06);
    poke();
  }
});
function endPointer(e: PointerEvent) {
  touches.delete(e.pointerId);
  if (drag && drag.id === e.pointerId) drag = null;
  if (touches.size < 2) pinch0 = 0;
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer as EventListener));
stage.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomBy(0.08); }
  else if (e.key === '-') { e.preventDefault(); zoomBy(-0.08); }
});

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) poke(); else { cancelAnimationFrame(raf); raf = 0; }
});
onReducedChange(on => { calm = on; });
new ResizeObserver(() => resize()).observe(stage);

// ?qa hands the zoom to a check.
declare global { var __wingscales: { zoom(v: number): void; tilt(v: number): void } | undefined; }
if (new URLSearchParams(location.search).has('qa')) globalThis.__wingscales = {
  zoom(v) { z = zt = clamp(v, 0, 1); draw(); },
  tilt(v) { tilt = tiltT = v; draw(); },
};

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false });
  if (!gl) throw new Error('no webgl2');
  P = await linked(gl, { scene: program(gl, TRI_VS, SCENE_FS) });
  vao = gl.createVertexArray();
  lut = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, lut);
  // Half floats filter on every WebGL2 device: no rings between texels.
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, LUT_W, LUT_H, 0, gl.RGBA, gl.FLOAT, lutData);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
// A lost context does not retry: the toy stops and shows its fail line.
canvas.addEventListener('webglcontextlost', () => {
  cancelAnimationFrame(raf); raf = 0; gl = null; P = null;
  canvas.classList.remove('on');
  fail.removeAttribute('hidden');
});

mark('build');
try {
  await setup();
  resize();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
