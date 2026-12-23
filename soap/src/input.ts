// A swipe from outside binds to the first piece it crosses.
// A top face binds at once.
// A side face binds after a real drag along it.
import { type StageRay, type Stroke } from './types.ts';
import { bindFace, endStroke } from './strokes.ts';
import { game } from './state.ts';
import { startPress } from './press.ts';
import { nowS } from './main.ts';
import { bounds, dirToStage, hitAny } from './frames.ts';
import { type Vec3 } from './values.ts';
export function enter(st: Stroke, rs: StageRay, x: number, y: number) {
  const h = hitAny(rs);
  if (h) {
    const n: Vec3 = [0, 0, 0];
    n[h.hit.a] = h.hit.sg;
    dirToStage(h.pc, n, n);
    const bind = (from: StageRay | null) => { st.pc = h.pc; st.box = bounds(h.pc); bindFace(st, h.hit, from); };
    if (n[1] > 0.7) bind(st.ray);
    else {
      if (!st.front || st.front.pc !== h.pc || st.front.a !== h.hit.a) st.front = { ray: st.ray, x, y, pc: h.pc, a: h.hit.a };
      if (Math.hypot(x - st.front.x, y - st.front.y) > 28) bind(st.front.ray);
    }
  }
  st.ray = rs;
}
// A tap on a scored cube pops it; a held press lets go.
export function release(e: PointerEvent) {
  const st = game.stroke;
  if (st?.kind !== 'user' || e.pointerId !== st.id) return;
  if (st.press && !game.press && st.t < 0) startPress(st.press.rings, 'tap');
  else if (st.held && game.press?.mode === 'hold') { game.press.go = true; game.press.goAt = nowS(); }
  endStroke();
}
