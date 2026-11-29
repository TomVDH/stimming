// Load order: loop runs first.
import './loop.ts';
import { Raycaster, Vector2, Vector3 } from 'three';
import { camera, renderer, stageEl } from './setup.ts';
import { touch } from './sim/solve.ts';
import { cellAt, ground } from './world/ground.ts';
import { startle } from './fish/school.ts';
import { dragEnd, dragMove, dragStart, placeTool, tapAt } from './play/place.ts';
import { wake } from './loop.ts';

const ray = new Raycaster();
const ndc = new Vector2();
// A press that moves past this many pixels is a drag, not a touch.
const DRAG_PX = 8;
let down: { x: number; y: number; id: number; dragging: boolean } | null = null;

const canvas = renderer.domElement;
// The ground point under a pointer, or null off the ground.
function groundHit(e: PointerEvent): Vector3 | null {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObject(ground, false)[0]?.point ?? null;
}

canvas.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false };
  // A pointer the browser no longer tracks cannot be captured; the press still counts.
  try { canvas.setPointerCapture(e.pointerId); } catch { /* no live pointer */ }
  wake();
});
canvas.addEventListener('pointermove', (e) => {
  if (!down || down.id !== e.pointerId || !placeTool()) return;
  if (!down.dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_PX) {
    down.dragging = true;
    const p = groundHit(e);
    if (p) dragStart(p.x, p.z);
  }
  if (down.dragging) {
    const p = groundHit(e);
    if (p) dragMove(p.x, p.z);
    wake();
  }
});
canvas.addEventListener('pointerup', (e) => {
  if (!down || down.id !== e.pointerId) return;
  const dragging = down.dragging;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  const p = groundHit(e);
  wake();
  if (!p) return;
  // In summer with a piece chosen, a press places it.
  if (placeTool()) {
    if (dragging) dragEnd(p.x, p.z);
    else tapAt(p.x, p.z);
    return;
  }
  if (moved > DRAG_PX) return;
  const cell = cellAt(p.x, p.z);
  if (cell) { touch(cell[0], cell[1]); startle(p.x, p.z); }
});
const end = (): void => { down = null; };
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('lostpointercapture', end);
stageEl.addEventListener('keydown', () => wake());
// A wheel zoom in free look wakes the page too.
canvas.addEventListener('wheel', () => wake(), { passive: true });
