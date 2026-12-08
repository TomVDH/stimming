import { rnd } from '../util.ts';
import { reduce } from '../setup.ts';
import { sets } from '../world/sets.ts';
import { kbd, picked, pointer, pointerAt, pointerIn } from '../input.ts';
import { ndcOf } from './camera.ts';

/* ---------- the gaze: where the eyes and the cat look ---------- */
export const gaze = { x: 0, y: 0, tx: 0, ty: 0, wander: 0 };
// The eyes follow the pointer, or wander when nobody points.
export function stepGaze(dt: number, now: number) {
  if (kbd && picked >= 0) {
    const s = sets[picked], p = ndcOf(s.sx, s.sy, s.sz, s.group.matrixWorld);
    gaze.tx = p.x; gaze.ty = p.y;
  } else if (!pointerIn || now - pointerAt > 3500) {
    if (reduce) return;
    gaze.wander -= dt;
    if (gaze.wander <= 0) { gaze.wander = rnd(1.2, 3); gaze.tx = rnd(-0.8, 0.8); gaze.ty = rnd(-0.7, 0.7); }
  } else { gaze.tx = pointer.x; gaze.ty = pointer.y; }
  const k = Math.min(1, dt * 9);
  gaze.x += (gaze.tx - gaze.x) * k;
  gaze.y += (gaze.ty - gaze.y) * k;
}
