// The hand: a circle drag turns the pencil, wherever the circle is.
import { centreOf, keySpeed, type Point } from './curl.ts';
import { canvas, stage } from './setup.ts';
import { camera, MOUTH, toWorld } from './scene/world.ts';
import { swapping } from './scene/pencil.ts';
import { state } from './state.ts';

// Closer to the centre than this, in pixels, the angle jitters.
const DEAD = 18;
// The path kept to find the circle: spacing in pixels, and points.
const SPACE = 10;
const KEEP = 60;
const hub = toWorld(MOUTH);
let path: Point[] = [];
let last: Point | null = null;

function at(e: PointerEvent): Point {
  const box = canvas.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
}
// Before the hand shows a circle, it turns about the pencil's way in.
function hubAt(): Point {
  const p = hub.clone().project(camera);
  return { x: (p.x + 1) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight };
}
// The turn from a to b, in radians, about the circle the hand draws.
function turned(a: Point, b: Point): number {
  const c = centreOf(path) ?? hubAt();
  if (Math.hypot(a.x - c.x, a.y - c.y) < DEAD || Math.hypot(b.x - c.x, b.y - c.y) < DEAD) return 0;
  const d = Math.atan2(b.y - c.y, b.x - c.x) - Math.atan2(a.y - c.y, a.x - c.x);
  const w = Math.atan2(Math.sin(d), Math.cos(d));
  // A leap across the centre is no turn.
  return Math.abs(w) < 2 ? w : 0;
}

// The held arrow keys: right is 1, left is -1, and the speed they reach.
const held = new Set<string>();
let keyV = 0;
const keyDir = () => (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
// The turn the keys add this frame, in radians; true while they still turn.
export function stepKeys(dt: number): boolean {
  keyV = keySpeed(keyV, keyDir(), dt);
  if (!swapping()) state.hand += keyV * dt * Math.PI * 2;
  return keyV !== 0 || keyDir() !== 0;
}
export function bindKeys(wake: () => void) {
  addEventListener('keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
    // A focused control keeps its own arrow keys.
    if (e.target !== document.body && e.target !== stage) return;
    e.preventDefault();
    held.add(e.key);
    wake();
  });
  addEventListener('keyup', e => { held.delete(e.key); });
  addEventListener('blur', () => held.clear());
}

export function bindPointer(wake: () => void) {
  let id: number | null = null;
  canvas.addEventListener('pointerdown', e => {
    if (id !== null || e.button !== 0) return;
    id = e.pointerId;
    canvas.setPointerCapture(id);
    last = at(e);
    path = [last];
    state.pressed = true;
    canvas.classList.add('turning');
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const p = at(e);
    const tail = path[path.length - 1];
    if (!tail || Math.hypot(p.x - tail.x, p.y - tail.y) >= SPACE) {
      path.push(p);
      if (path.length > KEEP) path.shift();
    }
    if (last && !swapping()) state.hand += turned(last, p);
    last = p;
    wake();
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    last = null;
    state.pressed = false;
    canvas.classList.remove('turning');
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
}
