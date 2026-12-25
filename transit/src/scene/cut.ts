// The smart cutaway: a wall that faces the camera sinks, and rises when it no longer does.
// The lines on the camera's side shorten, so that they never hide the underground.
// They stay long until the view tilts down to the underground.
import { MathUtils } from 'three';
import { BLOCK, SQUARE_BACK } from '../dims.ts';
import { OPEN, uReach } from './grey.ts';

/** The cutaway: seconds for a wall to sink, and the turn past a wall's edge that opens it. */
export const CUT = { time: 0.6, angle: 14 };
// Each way out of the block: how far it shows, and how far when it faces the camera.
const WAYS = { left: [96, 1.5 - BLOCK.x0], right: [96, BLOCK.x1 + 1.5], back: [158, 2 - SQUARE_BACK], front: [66, BLOCK.front + 0.04] } as const;
const reach = (way: keyof typeof WAYS, facing: number, from = 0.45, to = 0.85) => MathUtils.lerp(WAYS[way][0], WAYS[way][1], MathUtils.smoothstep(facing, from, to));
// The height of the look-at point where the lines start to run on, and where they are long.
// The front arm lies before the concourse, so it waits for a close view of the street.
const HIGH = [-4, -1.5] as const, HIGH_FRONT = [-0.9, -0.1] as const;
// Two walls never flicker at the angle: a wall shuts this many degrees later.
const LATCH = 3;

const rad = Math.PI / 180;
const WALLS = [['front', 0], ['right', 90], ['back', 180], ['left', 270]] as const;
const wants = { front: false, right: false, back: false, left: false };

/** Moves each wall on by dt seconds for a camera bearing in degrees and a look-at height. True while one moves. */
export function stepCut(az: number, high: number, dt: number, now = false): boolean {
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
  const short = 1 - MathUtils.smoothstep(high, ...HIGH), arm = 1 - MathUtils.smoothstep(high, ...HIGH_FRONT), s = Math.sin(az * rad) * short, c = Math.cos(az * rad);
  // The front arm would hide the cut face, so it goes first.
  uReach.value.set(reach('left', -s), reach('right', s), reach('back', -c * short), reach('front', c * arm, 0.1, 0.4));
  return moving;
}
