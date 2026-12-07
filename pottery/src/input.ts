// The hand: hold on the clay and drag up to pull the wall.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { canvas } from './setup.ts';
import { camera } from './world.ts';
import { state } from './state.ts';
import { clay, clayHeight } from './pot.ts';
import { pull } from './clay.ts';

const ray = new Raycaster();
const ndc = new Vector2();
const plane = new Plane();
const hit = new Vector3();
const normal = new Vector3();
let lastY = 0;

// The hand height on the upright plane through the wheel axis.
function handY(e: PointerEvent): number | null {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  normal.set(camera.position.x, 0, camera.position.z).normalize();
  plane.setFromNormalAndCoplanarPoint(normal, hit.set(0, 0, 0));
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hit) ? hit.y : null;
}

export function bindPointer(wake: () => void) {
  canvas.addEventListener('pointerdown', e => {
    const y = handY(e);
    if (y === null) return;
    // A synthetic or lost pointer cannot be captured; the pull still works.
    try { canvas.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    state.pressed = true;
    lastY = y;
    canvas.classList.add('pulling');
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!state.pressed) return;
    const y = handY(e);
    if (y === null) return;
    const lift = y - lastY;
    lastY = y;
    // The hand pulls only on the wall, and only while the wheel turns.
    const turn = Math.min(1, state.spin / state.rps);
    if (lift > 0 && turn > 0 && y > -0.05 && y - lift < clayHeight() + 0.05) {
      if (pull(clay, y, lift * turn) > 0) state.dirty = true;
    }
    wake();
  });
  const up = () => { state.pressed = false; canvas.classList.remove('pulling'); wake(); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
}
