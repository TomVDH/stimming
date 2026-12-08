// The hand: drag back, flick forward, and tap to catch.
import { canvas } from './setup.ts';
import { state } from './state.ts';
import { throwFrom, velocity } from './flight.ts';
import type { Sample } from './flight.ts';
import { release } from './scene/boomerang.ts';
import { fetch, throwIt, tryCatch, wake } from './loop.ts';

let samples: Sample[] = [];
let start = { x: 0, y: 0 };
let id = -1;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const add = (e: PointerEvent) => {
  samples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
  if (samples.length > 40) samples.shift();
};

export function bindPointer() {
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    if (state.phase === 'flight') { tryCatch(); return; }
    // A press on a landed boomerang picks it up and starts the wind-up.
    if (state.phase === 'down') fetch();
    id = e.pointerId;
    canvas.setPointerCapture(id);
    start = { x: e.clientX, y: e.clientY };
    samples = [];
    add(e);
    state.phase = 'drag';
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (state.phase !== 'drag' || e.pointerId !== id) return;
    add(e);
    const h = canvas.clientHeight || 1;
    state.pull.x = clamp((e.clientX - start.x) / h * 2, -1, 1);
    state.pull.y = clamp((e.clientY - start.y) / h * 3, -0.3, 1);
    wake();
  });
  const rest = () => { state.phase = 'hand'; state.pull.x = state.pull.y = 0; wake(); };
  canvas.addEventListener('pointerup', e => {
    if (state.phase !== 'drag' || e.pointerId !== id) return;
    add(e);
    const v = velocity(samples, performance.now());
    const h = canvas.clientHeight || 1;
    const t = throwFrom(v.x / h, v.y / h);
    if (!t) { rest(); return; }
    release();
    state.pull.x = state.pull.y = 0;
    throwIt(t.heading, t.speed);
  });
  const cancel = (e: PointerEvent) => { if (state.phase === 'drag' && e.pointerId === id) rest(); };
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
}
