// One visit lasts six shop minutes, about fourteen seconds on screen.
import { OPEN } from './shift.ts';

export const STARTS = [-1, 10, 22, 36, 45, 61, 73, 82, 90, 96, 102, 108, 114];
const REST = 12, POCKETS = 13, REACH = 14, PASS = 15;
type Stop = [minute: number, x: number, z: number, pose?: number];
export interface Pose {
  row: number;
  frame: number;
  x: number;
  z: number;
  dx: number;
  dz: number;
  opacity: number;
}

// The clear lane between the drinks rack and counter runs along x=-1.96.
const door: Stop = [0, -1.22, -1.22];
const till: Stop[] = [
  [3.55, -1.91, -5.2, REST], [3.95, -1.91, -5.2, PASS],
  [4.35, -1.91, -5.2, POCKETS], [4.8, -1.91, -5.2],
  [5.7, -1.96, -1.65], [6, door[1], door[2]],
];
const groceries: Stop[] = [
  door, [1.15, -4.72, -1.13, POCKETS], [1.5, -4.72, -1.13, REACH],
  [1.86, -4.72, -1.13], [2.68, -1.96, -1.32], ...till,
];
const drinks: Stop[] = [
  door, [.32, -1.96, -1.72], [1.5, -1.96, -5.51],
  [2.05, -3.68, -5.51, REST], [2.33, -3.68, -5.51, REACH],
  [2.67, -3.68, -5.51], [3.21, -1.96, -5.51], ...till,
];

/** Seek directly to any minute. A skipped frame cannot skip a visit. */
export function visitsAt(hour: number) {
  // Keep slider stops on the same side of each arrival.
  const minute = (hour - OPEN) * 60 + 1e-8;
  if (minute >= 122) return { clerk: null, customer: null };
  const i = STARTS.findLastIndex(start => minute >= start);
  const t = minute - STARTS[i];
  const paying = t >= 3.55 && t < 4.8;
  const clerk: Pose = {
    row: 0, frame: paying ? (t < 4.1 ? REACH : PASS) : REST,
    x: -.41, z: -4.51 + .045 * Math.sin(minute * 1.24), dx: -1, dz: -.4,
    opacity: Math.min(1, 122 - minute),
  };
  if (i < 0 || t >= 6 || minute >= 120) return { clerk, customer: null };
  const route = i % 2 ? drinks : groceries;
  let j = 0;
  while (t >= route[j + 1][0]) j++;
  const [a, x, z, pose] = route[j], [b, endX, endZ] = route[j + 1];
  const u = (t - a) / (b - a), dx = endX - x, dz = endZ - z;
  const stride = Math.hypot(dx, dz) * u / 1.19;
  const customer: Pose = {
    row: 1 + i % 5, frame: pose ?? Math.floor(stride * 12) % 12,
    x: x + dx * u, z: z + dz * u,
    dx: pose ? 0 : dx, dz: pose ? -1 : dz,
    opacity: Math.min(1, t * 5, (6 - t) * 5),
  };
  if (paying) {
    customer.dx = clerk.x - customer.x;
    customer.dz = clerk.z - customer.z;
    clerk.dx = -customer.dx;
    clerk.dz = -customer.dz;
  }
  return { clerk, customer };
}
