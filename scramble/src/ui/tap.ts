// A tap on a corner sends a bigger crowd there at the next green.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { canvas } from '../setup.ts';
import { camera } from '../view.ts';
import { boostAt } from '../world.ts';
import { wake } from '../loop.ts';

// A press that moves further or lasts longer is not a tap. Pixels, ms.
const SLOP = 8, HOLD = 600;
const ray = new Raycaster(), ndc = new Vector2(), hit = new Vector3();
const ground = new Plane(new Vector3(0, 1, 0), 0);
let down: { x: number; y: number; t: number; id: number } | null = null;

canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
canvas.addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('pointerup', e => {
  const d = down;
  down = null;
  if (!d || d.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > SLOP || performance.now() - d.t > HOLD) return;
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(ground, hit) && boostAt(hit.x, hit.z)) wake();
});
