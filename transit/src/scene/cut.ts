// The smart cutaway: a wall that faces the camera sinks, and rises when it no longer does.
// The lines on the camera's side shorten, so that they never hide the block.
import { MathUtils } from 'three';
import { BLOCK } from '../dims.ts';
import { OPEN, uReach } from './grey.ts';

/** The cutaway: seconds for a wall to sink, and the turn past a wall's edge that opens it. */
export const CUT = { time: 0.6, angle: 14 };
/** The lines show this far from the middle, and this far when they face the camera. */
const LONG = 72, SHORT = BLOCK.x + 1.5;
// The side street does the same to the back.
const LONG_Z = 82, SHORT_Z = -BLOCK.back + 2;
// Two walls never flicker at the angle: a wall shuts this many degrees later.
const LATCH = 3;

const rad = Math.PI / 180;
const WALLS = [['front', 0], ['right', 90], ['back', 180], ['left', 270]] as const;
const wants = { front: false, right: false, back: false, left: false };

/** Moves each wall on by dt seconds for a camera bearing in degrees. True while one moves. */
export function stepCut(az: number, dt: number, now = false): boolean {
  let moving = false;
  for (const [side, normal] of WALLS) {
    const lean = Math.asin(Math.cos((az - normal) * rad)) / rad;
    wants[side] = lean > CUT.angle - (wants[side] ? LATCH : 0);
    const u = OPEN[side], goal = wants[side] ? 1 : 0;
    if (u.value === goal) continue;
    const step = now ? 1 : dt / CUT.time;
    u.value = goal ? Math.min(1, u.value + step) : Math.max(0, u.value - step);
    moving ||= u.value !== goal;
  }
  const s = Math.sin(az * rad), c = Math.cos(az * rad);
  uReach.value.set(MathUtils.lerp(LONG, SHORT, MathUtils.smoothstep(-s, 0.45, 0.85)), MathUtils.lerp(LONG, SHORT, MathUtils.smoothstep(s, 0.45, 0.85)), MathUtils.lerp(LONG_Z, SHORT_Z, MathUtils.smoothstep(-c, 0.45, 0.85)));
  return moving;
}
