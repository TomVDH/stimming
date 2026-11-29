// The camera's shots: one per moment of the year, eased between.
// Pure logic with no three.js, so node tests can run it.
import type { YearState } from './year.ts';

export type ShotId = 'plan' | 'return' | 'follow' | 'leap' | 'redd' | 'forest' | 'wide' | 'gravel' | 'shallows';
// World metres: x downstream, y up, z toward the near bank.
export interface Shot { eye: [number, number, number]; look: [number, number, number]; fov: number }

// The first values; Tom tunes them live with the Dev camera rows.
export const SHOTS: Record<ShotId, Shot> = {
  // Summer: high over the lower step, for placing.
  plan: { eye: [-4, 16, 2], look: [-4, 0, -0.5], fov: 50 },
  // Fall, first quarter: low at the foot of the reach, the run coming upstream toward the lens.
  return: { eye: [13, 1.5, 3.5], look: [19, 0.3, 0], fov: 46 },
  // Fall: on the bank; the director moves it with the run.
  follow: { eye: [-4.5, 6.5, 8.5], look: [-4, 0.3, -1.5], fov: 50 },
  // Fall: low beside a leaping fish; the director aims it.
  leap: { eye: [-9, 1.4, 3.5], look: [-6.4, 0.6, 0], fov: 40 },
  // Fall, spawning: low and close on a digging female; the director aims it.
  redd: { eye: [1.6, 1.3, 1.6], look: [0, 0.1, 0], fov: 40 },
  // Fall, last: on the bank over the carcasses and the bear; the director aims it.
  forest: { eye: [3, 4.5, 6.5], look: [0, 0.3, 0], fov: 48 },
  // Winter: high and wide over the flood.
  wide: { eye: [-14, 9, 13], look: [2, 0, -1], fov: 55 },
  // Spring: under the water at a live redd; view/director places it, this is the lens.
  gravel: { eye: [-2, 1.2, 3], look: [0, 0.2, 0], fov: 62 },
  // Spring: low over the shallows, where the fry hold.
  shallows: { eye: [2, 2.2, 6], look: [5, 0.2, 1], fov: 45 },
};

// The shot a moment of the year asks for.
export function shotFor(s: YearState): ShotId {
  switch (s.season) {
    case 'summer': return 'plan';
    case 'fall': return 'follow';
    case 'winter': return 'wide';
    case 'spring': return s.t < 0.5 ? 'gravel' : 'shallows';
  }
}

const ease = (k: number): number => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
const mix3 = (a: number[], b: number[], k: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k,
];

// A shot k of the way from a to b, eased at both ends.
export function blend(a: Shot, b: Shot, k: number): Shot {
  const e = ease(k);
  if (e <= 0) return a;
  if (e >= 1) return b;
  return { eye: mix3(a.eye, b.eye, e), look: mix3(a.look, b.look, e), fov: a.fov + (b.fov - a.fov) * e };
}
