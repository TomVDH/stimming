// Load order: loop runs first.
import './loop.ts';
import { Raycaster, Vector2 } from 'three';
import { camera, renderer, stageEl } from './setup.ts';
import { touch } from './sim/solve.ts';
import { cellAt, ground } from './world/ground.ts';
import { startle } from './fish/school.ts';
import { wake } from './loop.ts';

const ray = new Raycaster();
const ndc = new Vector2();
// A press that moves past this many pixels is a drag, not a touch.
const DRAG_PX = 8;
let down: { x: number; y: number; id: number } | null = null;

const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
  wake();
});
canvas.addEventListener('pointerup', (e) => {
  if (!down || down.id !== e.pointerId) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > DRAG_PX) return;
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(ground, false)[0];
  const cell = hit && cellAt(hit.point.x, hit.point.z);
  if (cell) { touch(cell[0], cell[1]); startle(hit.point.x, hit.point.z); }
  wake();
});
const end = (): void => { down = null; };
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('lostpointercapture', end);
stageEl.addEventListener('keydown', () => wake());
