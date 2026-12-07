// The pointer or keys set a goal tilt; the board follows.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { reduced } from '../../shared/stim.js';
import { canvas } from './setup.ts';
import { HX, HZ } from './boards.ts';
import { MAX_TILT } from './roll.ts';
import { camera } from './scene/world.ts';
import { board } from './scene/board.ts';
import { turnKnobs } from './scene/case.ts';

// lag: seconds the board trails the hand.
// curve: above 1 gives finer control near the middle.
export const TILT = { lag: 0.08, curve: 1.25 };
export const tilt = { x: 0, z: 0 };
const goal = { x: 0, z: 0 };

const ray = new Raycaster();
const ndc = new Vector2();
const level = new Plane(new Vector3(0, 1, 0), 0);
const hit = new Vector3();
const shape = (u: number) => Math.sign(u) * Math.min(1, Math.abs(u)) ** TILT.curve * MAX_TILT;

// The pointer's place on the level board sets the goal.
// The level plane stops the tilt from feeding back into the aim.
function aimAt(e: PointerEvent) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(level, hit)) return;
  goal.x = shape(hit.x / HX);
  goal.z = shape(hit.z / HZ);
}
export function levelOut() { goal.x = goal.z = 0; }

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
const down = new Set<string>();
function fromKeys() {
  let x = 0, z = 0;
  for (const k of down) { x += ARROWS[k][0]; z += ARROWS[k][1]; }
  goal.x = x * MAX_TILT;
  goal.z = z * MAX_TILT;
}

export function bindTilt(wake: () => void) {
  let held: number | null = null;
  canvas.addEventListener('pointerdown', e => {
    if (held !== null || e.button !== 0) return;
    held = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    aimAt(e);
    wake();
  });
  // A mouse tilts on hover; a finger tilts while it presses.
  canvas.addEventListener('pointermove', e => {
    if (held === null ? e.pointerType !== 'mouse' : e.pointerId !== held) return;
    aimAt(e);
    wake();
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== held) return;
    held = null;
    if (e.pointerType !== 'mouse') levelOut();
    wake();
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(t, end);
  canvas.addEventListener('pointerleave', e => {
    if (held !== null || e.pointerType !== 'mouse') return;
    levelOut();
    wake();
  });
  addEventListener('keydown', e => {
    if (!(e.key in ARROWS) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    down.add(e.key);
    fromKeys();
    wake();
  });
  addEventListener('keyup', e => {
    if (!down.delete(e.key)) return;
    fromKeys();
    wake();
  });
  addEventListener('blur', () => { down.clear(); levelOut(); wake(); });
}

function place() {
  // A positive tilt lowers the +x or +z edge.
  board.rotation.set(tilt.z, 0, -tilt.x);
  turnKnobs(tilt.x, tilt.z);
}
// Eases the board; returns true while it still moves.
export function stepTilt(dt: number): boolean {
  const k = 1 - Math.exp(-dt / Math.max(0.01, reduced() ? TILT.lag * 2 : TILT.lag));
  tilt.x += (goal.x - tilt.x) * k;
  tilt.z += (goal.z - tilt.z) * k;
  const moving = Math.abs(goal.x - tilt.x) + Math.abs(goal.z - tilt.z) > 1e-4;
  if (!moving) { tilt.x = goal.x; tilt.z = goal.z; }
  place();
  return moving;
}
export function flatten() {
  levelOut();
  tilt.x = tilt.z = 0;
  place();
}
