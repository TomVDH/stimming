// The shop and the pavement share one timetable.
import { DARK, OPEN } from './shift.ts';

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
const groceries = (x: number): Stop[] => [
  door, [1.15, x, -1.13, POCKETS], [1.5, x, -1.13, REACH],
  [1.86, x, -1.13], [2.68, -1.96, -1.32], ...till,
];
const drinks = (x: number): Stop[] => [
  door, [.32, -1.96, -1.72], [1.5, -1.96, -5.51],
  [2.05, x, -5.51, REST], [2.33, x, -5.51, REACH],
  [2.67, x, -5.51], [3.21, -1.96, -5.51], ...till,
];
const middle = (x: number): Stop[] => [
  door, [.35, -1.96, -1.64], [.82, -1.96, -3.06],
  [1.55, x, -3.06, REST], [1.94, x, -3.06, REACH],
  [2.23, x, -3.06], [2.95, -1.96, -3.06], ...till,
];
const quick: Stop[] = [
  door, [.5, -1.96, -1.72], [1.78, -1.96, -3.85, POCKETS],
  [2.76, -1.96, -3.85], ...till,
];

type Way = 'front' | 'side' | 'south' | 'east';
function visit(start: number, end: number, row: number, route: Stop[], from: Way, to: Way, pace: number) {
  return { start, end, row, route, from, to, pace };
}

// Short counter stops alternate with longer trips to the aisles.
export const VISITS = [
  visit(-1, 5, 1, groceries(-4.72), 'front', 'south', 2.96),
  visit(10, 17.4, 2, drinks(-4.48), 'side', 'front', 3.22),
  visit(21.5, 25.6, 5, quick, 'east', 'east', 3.57),
  visit(35, 41.4, 3, middle(-4.14), 'front', 'front', 2.7),
  visit(44, 49.8, 1, groceries(-3.16), 'side', 'side', 3.12),
  visit(61, 68.2, 4, drinks(-3.72), 'south', 'side', 2.82),
  visit(70, 74.6, 2, quick, 'front', 'east', 3.41),
  visit(81.5, 88, 3, middle(-3.48), 'front', 'east', 2.94),
  visit(90, 96, 5, drinks(-2.99), 'side', 'south', 3.03),
  visit(96, 102.5, 4, groceries(-4.95), 'front', 'front', 3.4),
  visit(102.5, 108, 1, quick, 'east', 'front', 3.53),
  visit(108, 114, 5, middle(-4.42), 'side', 'side', 3.36),
  visit(114, 120, 3, drinks(-3.25), 'south', 'front', 3.06),
];

/** Customers sharing the doorway ring the bell only once. */
export function doorCrossed(before: number, hour: number) {
  if (hour <= before) return false;
  const a = (before - OPEN) * 60 + 1e-8, b = (hour - OPEN) * 60 + 1e-8;
  return VISITS.some(({ start, end }) => (a < start && start <= b) || (a < end && end <= b));
}

/** Seek directly to any minute. A skipped frame cannot skip a visit. */
export function visitsAt(hour: number) {
  // Keep slider stops on the same side of each arrival.
  const minute = (hour - OPEN) * 60 + 1e-8;
  if (minute >= DARK) return { clerk: null, customer: null };
  const trip = VISITS.find(v => minute >= v.start && minute < v.end);
  const t = trip ? 6 * (minute - trip.start) / (trip.end - trip.start) : 0;
  const paying = t >= 3.55 && t < 4.8;
  const clerk: Pose = {
    row: 0, frame: paying ? (t < 4.1 ? REACH : PASS) : REST,
    x: -.41, z: -4.51 + .045 * Math.sin(minute * 1.24), dx: -1, dz: -.4,
    opacity: Math.min(1, DARK - minute),
  };
  if (!trip) return { clerk, customer: null };
  const { route, row } = trip;
  let j = 0;
  while (t >= route[j + 1][0]) j++;
  const [a, x, z, pose] = route[j], [b, endX, endZ] = route[j + 1];
  const u = (t - a) / (b - a), dx = endX - x, dz = endZ - z;
  const stride = Math.hypot(dx, dz) * u / 1.19;
  const customer: Pose = {
    row, frame: pose ?? Math.floor(stride * 12) % 12,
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
