// The hand: hold on the clay and drag up to pull the wall.
// A drift off the centre line, or a fast pull, pushes the clay off-centre.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { canvas, stage } from './setup.ts';
import { camera, spinning } from './world.ts';
import { state } from './state.ts';
import { clay, clayHeight, newLump } from './pot.ts';
import { saveBest } from './ruler.ts';
import { centre, pull, push, WOBBLE } from './clay.ts';

const ray = new Raycaster();
const ndc = new Vector2();
const plane = new Plane();
const hit = new Vector3();
const normal = new Vector3();
const right = new Vector3();
let lastY = 0, lastT = 0;
// Where a press began, to tell a tap from a drag.
let downX = 0, downY = 0;
// The push direction, fixed in the clay frame for one pull.
let base = 0;

// The hand on the upright plane through the wheel axis: height and sideways drift.
function handAt(e: PointerEvent): { y: number, side: number } | null {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  normal.set(camera.position.x, 0, camera.position.z).normalize();
  plane.setFromNormalAndCoplanarPoint(normal, hit.set(0, 0, 0));
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(plane, hit)) return null;
  right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
  return { y: hit.y, side: hit.dot(right) };
}

// The screen's sideways direction, as an angle in the clay's turning frame.
function sideAngle(): number {
  right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
  const a = -spinning.rotation.y, c = Math.cos(a), s = Math.sin(a);
  return Math.atan2(-right.x * s + right.z * c, right.x * c + right.z * s);
}

// The hand at height y rises by lift in dt seconds, at drift `side`.
function work(y: number, lift: number, dt: number, side: number) {
  // The hand works only on the wall, and only while the wheel turns.
  const turn = Math.min(1, state.spin / state.rps);
  if (lift <= 0 || turn <= 0 || y <= -0.05 || y - lift >= clayHeight() + 0.05) return;
  const w = lift * turn;
  if (pull(clay, y, w) > 0) state.dirty = true;
  const off = Math.abs(side) - WOBBLE.dead;
  if (off > 0) {
    // Off the centre line, the hand pushes the clay toward its side.
    push(clay, y, WOBBLE.drift * off * w, side > 0 ? base : base + Math.PI);
  } else {
    centre(clay, y, w);
    // No hand is perfectly true: a trace of shear stays.
    push(clay, y, 0.004 * w, base + Math.PI / 2);
  }
  // A fast pull tears the wall sideways.
  const fast = lift / dt - WOBBLE.safe;
  if (fast > 0) push(clay, y, WOBBLE.yank * fast * w, base - Math.PI / 2);
  state.dirty = true;
}

// The keyboard hand: the up arrow pulls foot to rim, again and again.
// speed: rise in units a second, under the safe pull speed.
// side: the drift that the left and right arrows give.
export const KEYS = { speed: 0.6, side: 0.2 };
let keyHand: { y: number, side: number } | null = null;

// The loop moves the keyboard hand each frame.
export function keyStep(dt: number) {
  if (!keyHand || dt <= 0) return;
  const lift = KEYS.speed * dt;
  work(keyHand.y + lift, lift, dt, keyHand.side);
  keyHand.y += lift;
  // Past the rim, the hand starts again at the foot.
  if (keyHand.y > clayHeight() + 0.05) keyHand.y = 0;
}

export function bindPointer(wake: () => void) {
  canvas.addEventListener('pointerdown', e => {
    if (keyHand) return;
    const h = handAt(e);
    if (h === null) return;
    // A synthetic or lost pointer cannot be captured; the pull still works.
    try { canvas.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    state.pressed = true;
    downX = e.clientX;
    downY = e.clientY;
    lastY = h.y;
    lastT = e.timeStamp;
    base = sideAngle();
    canvas.classList.add('pulling');
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!state.pressed || keyHand) return;
    const h = handAt(e);
    if (h === null) return;
    const lift = h.y - lastY;
    const dt = Math.max(1, e.timeStamp - lastT) / 1000;
    lastY = h.y;
    lastT = e.timeStamp;
    work(h.y, lift, dt, h.side);
    wake();
  });
  const up = () => { state.pressed = false; canvas.classList.remove('pulling'); saveBest(); wake(); };
  canvas.addEventListener('pointerup', e => {
    if (keyHand) return;
    // After a fold, a tap puts a fresh lump on the wheel.
    const tap = Math.hypot(e.clientX - downX, e.clientY - downY) < 12;
    if (state.pressed && tap && clay.fold > 0.3) newLump();
    up();
  });
  canvas.addEventListener('pointercancel', () => { if (!keyHand) up(); });
  const letGo = () => { if (keyHand) { keyHand = null; up(); } };
  stage.addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'ArrowUp') {
      if (!keyHand && !state.pressed) {
        keyHand = { y: 0, side: 0 };
        base = sideAngle();
        state.pressed = true;
      }
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      if (keyHand) keyHand.side = k === 'ArrowLeft' ? -KEYS.side : KEYS.side;
    } else return;
    e.preventDefault();
    wake();
  });
  stage.addEventListener('keyup', e => {
    if (e.key === 'ArrowUp') letGo();
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && keyHand) keyHand.side = 0;
  });
  addEventListener('blur', letGo);
}
