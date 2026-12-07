// The pointer drags the hand; a fast stroke throws or tugs.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { push, speed } from './flick.ts';
import type { Sample } from './flick.ts';
import { canvas } from './setup.ts';
import { camera } from './scene/world.ts';
import { state } from './state.ts';
import { tug, throwDown, wind } from './yoyo.ts';
import { rig, setTarget } from './rig.ts';

// Stroke speeds in scene metres a second. The Dev sheet edits these.
export const FEEL = { throwAt: 1.1, tugAt: 0.8, power: 0.9 };

const ray = new Raycaster();
const ndc = new Vector2();
const plane = new Plane(new Vector3(0, 0, 1), 0);
const hit = new Vector3();
const samples: Sample[] = [];
let id = -1;
// The offset from pointer to hand, held for the whole drag.
let dx = 0, dy = 0, lastY = 0;
// The fastest downward speed of the stroke in progress.
let peak = 0;

function read(e: PointerEvent): boolean {
  const b = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return !!ray.ray.intersectPlane(plane, hit);
}

function throwNow() {
  throwDown(rig.yoyo, peak * FEEL.power);
  peak = 0;
}

// The loop calls this each frame, so a stopped stroke ends too.
export function poll(now: number) {
  if (!state.pressed) return;
  const v = speed(samples, now);
  if (rig.yoyo.phase === 'held') {
    peak = Math.max(peak, -v);
    // The throw leaves the hand as the stroke slows.
    if (peak >= FEEL.throwAt && -v < peak * 0.6) throwNow();
    else if (peak < FEEL.throwAt && -v <= 0) peak = 0;
  } else {
    peak = 0;
    if (v >= FEEL.tugAt) tug(rig.yoyo);
  }
}

export function bindPointer(wake: () => void) {
  canvas.addEventListener('pointerdown', e => {
    if (state.pressed || e.button > 0 || !read(e)) return;
    id = e.pointerId;
    canvas.setPointerCapture(id);
    state.pressed = true;
    dx = rig.target.x - hit.x;
    dy = rig.target.y - hit.y;
    lastY = hit.y;
    peak = 0;
    samples.length = 0;
    push(samples, performance.now(), hit.y);
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!state.pressed || e.pointerId !== id || !read(e)) return;
    const now = performance.now();
    push(samples, now, hit.y);
    // Only a slow lift winds; a fast one is a tug.
    if (speed(samples, now) < FEEL.tugAt) wind(rig.yoyo, hit.y - lastY);
    lastY = hit.y;
    setTarget(hit.x + dx, hit.y + dy);
    poll(now);
    wake();
  });
  const end = (e: PointerEvent) => {
    if (!state.pressed || e.pointerId !== id) return;
    // A flick that ends on release still throws.
    if (e.type === 'pointerup' && peak >= FEEL.throwAt) throwNow();
    state.pressed = false;
    peak = 0;
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
}
