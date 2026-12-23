/* ---------- signal space ---------- */
// The face is ten by ten divisions; five divisions are full scale.
import { reduced } from '../../../shared/stim.js';
import { TAU } from '../util.ts';
import { type Vec2 } from '../types.ts';
import { game } from '../state.ts';
import { now } from '../main.ts';
export const N = 1024;
export const FADE = 0.04;
// The beam steps at this rate, sample by sample.
export const SR = 48000;
// One spin takes SPIN_T seconds; a spinning voice holds one whole turn.
export const SPIN_T = 12;
export const KNOT_AMP = 4.2;
// The eye sits PERSP divisions in front of the face.
export const PERSP = 16;
// Solids lean back a little, so their tops show.
export const TILT = 0.3;
// A new solid pushes out its depth over GROW seconds.
export const GROW = 0.55;
// Turn round the vertical axis, lean back, then project with perspective.
export function project(x: number, y: number, z: number, th: number, ct: number, st: number, out: Vec2) {
  const c = Math.cos(th), s = Math.sin(th);
  const x1 = x * c + z * s, z1 = -x * s + z * c;
  const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
  const p = PERSP / (PERSP - z2);
  out[0] = x1 * p; out[1] = y2 * p;
  return out;
}
// The grow curve overshoots a little, so a solid pops out.
export const pop = (g: number) => 1 + 2.4 * (g - 1) ** 3 + 1.4 * (g - 1) ** 2;

export const thetaAt = (t: number) => (game.spinOn && !reduced() ? game.theta0 + TAU * (t - game.thetaT0) / SPIN_T : game.theta0);
export function setTheta(th: number) { game.theta0 = th; game.thetaT0 = now(); }
