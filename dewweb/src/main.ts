// Dew web: a beaded orb web at dawn.
// Step 1: the still web; it draws on load and on resize only.
import { initPage, pageReady, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { onContextLoss } from '../../shared/gl.js';
import { detail } from '../../shared/detail.js';
import { makeRenderer, type FrameState } from './render.ts';
import { makeWeb } from './web.ts';
mark('libs');

const ID = 'dewweb';
const stage = document.getElementById('stage') as HTMLElement;
const fail = stage.querySelector('.fail') as HTMLElement;

const ui = initPage({ id: ID, bar: { quality: true, help: [] } });
const introDone = playIntro({ ready: pageReady() });

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const D = detail({ maxDpr: 2, budget: 3.2e6, steps: 1, onChange: () => resize(true) });

const web = makeWeb(7);
let gl: WebGL2RenderingContext | null = null;
let R: Awaited<ReturnType<typeof makeRenderer>> | null = null;
let cssW = 1, cssH = 1, sizeKey = '', pending = 0;

// The dawn moment for the still: the sun low at the upper left.
function state(): FrameState {
  return {
    sun: [-1.25, 0.92], focus: 0.12, tilt: [0.5, 0.12], coc: 0.024,
    lens: 0.16, bloomK: 0.25, bloomLevels: D.rung >= 1 ? 4 : 6,
  };
}
function draw() {
  pending = 0;
  if (R) R.frame(state());
}
// One draw per change, on the next frame.
const redraw = () => { if (!pending) pending = requestAnimationFrame(draw); };

function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  const dpr = D.dpr(cssW, cssH);
  const key = [cssW, cssH, dpr].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr));
  redraw();
}
new ResizeObserver(() => resize()).observe(stage);

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl, web);
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { cancelAnimationFrame(pending); pending = 0; gl = null; R = null; },
  restored: async () => { await setup(); resize(true); },
  failed: () => fail.removeAttribute('hidden'),
});

mark('build');
try {
  await setup();
  resize(true);
  draw();
  gl!.finish();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
