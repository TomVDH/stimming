// The dawn clock: one value u from 0 (grey first light) to 1 (the web dry).
// The dew grows first; then the sun climbs, clears the haze and dries the web.
import type { Vec2 } from './web.ts';

// Seconds of awake time for one dawn.
export const CYCLE = 150;
// The dew stops growing here.
export const GROWN = 0.45;
// The last part of the cycle folds back to first light.
export const FOLD = 0.93;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The sun's climb: 0 behind the grass, 1 clear of the haze.
export function climb(u: number): number {
  const up = smooth(0.2, FOLD, u);
  return u > FOLD ? up * (1 - smooth(FOLD, 1, u)) : up;
}
// The sun's place in world units: low at the upper left, rising and moving right.
export function sunAt(u: number): Vec2 {
  const c = climb(u);
  return [-1.4 + 0.75 * c, 0.5 + 0.85 * c];
}
// When a drop dries: the sunny upper left first, in patches.
export function dryAt(x: number, y: number, seed: number): number {
  const patch = 0.5 + 0.5 * Math.sin(x * 4.1 + Math.sin(y * 3.3) * 1.7) * Math.cos(y * 3.7 - x * 1.3);
  return 0.6 + 0.12 * (x - y + 1.5) / 3 + 0.14 * patch + 0.05 * seed;
}
