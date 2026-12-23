/* ---------- the blade ---------- */
// The blade lives in the world.
// Its pose follows the piece it cuts.
import { edgePoint } from './strokes.ts';
import { game } from './state.ts';
import { bl } from './scene.ts';
import { dirToStage } from './frames.ts';
import { K, SCORE, type Vec3 } from './values.ts';
export function updateBlade(dt: number) {
  const st = game.stroke, show = !!(st && st.t >= 0 && !st.dead);
  if (show) {
    if (!bl.on) bl.depth = bl.to = SCORE;
    bl.on = Math.min(1, bl.on + dt / 0.09);
    if (!st.done) bl.to = st.cut;
    bl.depth += (bl.to - bl.depth) * (1 - Math.exp(-dt * 28));
    edgePoint(st, bl.pos);
    const x: Vec3 = [0, 0, 0], y: Vec3 = [0, 0, 0];
    x[st.t] = st.dirT;
    y[st.a] = st.sg;
    dirToStage(st.pc, x, bl.X);
    dirToStage(st.pc, y, bl.Y);
  } else {
    if (bl.on <= 0) { game.blade.visible = false; return false; }
    bl.on = Math.max(0, bl.on - dt / 0.14);
  }
  const X = bl.X, N = bl.Y, B = [X[1] * N[2] - X[2] * N[1], X[2] * N[0] - X[0] * N[2], X[0] * N[1] - X[1] * N[0]];
  // The blade leans a little, the way a hand holds it.
  const cr = Math.cos(0.14), sr = Math.sin(0.14);
  const Y = [0, 1, 2].map(i => N[i] * cr + B[i] * sr), Z = [0, 1, 2].map(i => B[i] * cr - N[i] * sr);
  const lift = (1 - bl.on) * 3.2 - bl.depth * K, sp = game.stage.position;
  const p = [sp.x + bl.pos[0] * K, sp.y + bl.pos[1] * K, sp.z + bl.pos[2] * K];
  game.blade.matrix.set(
    X[0], Y[0], Z[0], p[0] + Y[0] * lift,
    X[1], Y[1], Z[1], p[1] + Y[1] * lift,
    X[2], Y[2], Z[2], p[2] + Y[2] * lift,
    0, 0, 0, 1,
  );
  game.blade.matrixWorldNeedsUpdate = true;
  game.blade.visible = bl.on > 0;
  return (bl.on > 0 && bl.on < 1) || Math.abs(bl.to - bl.depth) > 0.02;
}
