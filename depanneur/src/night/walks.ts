// Walk the block in metres. A turn never resets the stride.
import { OPEN } from './shift.ts';
import { VISITS, type Pose } from './visits.ts';

type Point = [number, number];
function route(points: Point[]) {
  let length = 0;
  const legs = points.slice(1).map(([x, z], i) => {
    const [a, b] = points[i], d = Math.hypot(x - a, z - b);
    length += d;
    return { x, z, dx: (x - a) / d, dz: (z - b) / d, end: length };
  });
  return { legs, length };
}

// Dogleg around the curved stair and the hydrant.
const front: Point[] = [[-14, 1.65], [-8, 1.77], [-7.25, 1.92], [-6.38, 2.5], [-5, 2.5], [-4.46, 1.74], [-1.66, 1.4]];
const side: Point[] = [[1.64, -14], [1.48, -8.6], [1.24, -6.2], [1.48, -4.12], [1.23, -1.76]];
// Both crossings use the cut through the plough bank.
const cut: Point[] = [[3.68, 3.45], [2.25, 2.14], [1.65, 1.46]];
const south: Point[] = [[6.74, 13], [5.63, 6.68], [4.76, 4.81], ...cut];
const east: Point[] = [[14, 3.88], [8.63, 3.52], [5.02, 3.82], ...cut];
const ways = { front, side, south, east };

// Vary foot placement most where the pavement opens up.
function approach(points: Point[], seed: number) {
  const lane: Point[] = points.map(([x, z], i) => {
    const offset = Math.sin(seed * 2.3 + i * .94);
    if (x < 0) return [x, z + offset * (x < -4.5 ? .08 : .21)];
    if (z < 0) return [x + offset * .23, z];
    return [x + offset * .13, z - offset * .13];
  });
  return route([...lane, [.42, .48], [-.86, -.86]]);
}

const trips = VISITS.map(({ start, end, from, to, row, pace }, i) => {
  const entry = approach(ways[from], i), exit = approach(ways[to], i + 19);
  // Let an incoming customer clear the steps.
  const leave = end + (VISITS[i + 1]?.start === end ? .32 : 0);
  return { entry, exit, start, leave, row, pace };
});

const outerFront: Point[] = [
  [-14, 2.22], [-10.7, 2.32], [-8.55, 2.31], [-7.34, 1.97],
  [-6.58, 2.54], [-4.74, 2.53], [-3.85, 1.94], [.12, 1.65],
];
const outerSide: Point[] = [[1.85, .38], [2, -3.88], [2.12, -6.8], [2.2, -11], [1.76, -14]];
const corner = route([...outerFront, [1.18, 1.45], ...outerSide]);
const across = route([...outerFront, ...[...east].reverse()]);
const down = route([...south, ...outerSide]);
const PASSERS: [start: number, path: ReturnType<typeof route>, pace: number, row: number, reverse?: boolean][] = [
  [-4, corner, 2.62, 3], [9, down, 3.06, 4, true], [23, corner, 3.12, 2],
  [38, across, 2.92, 5, true], [53, corner, 2.66, 5], [69, corner, 3.26, 1, true],
  [81, across, 2.82, 2], [99, corner, 2.86, 2, true], [112, down, 3.07, 2],
  [124, corner, 2.67, 4], [141, across, 3.32, 1, true], [153, corner, 3.2, 5, true],
  [177, down, 2.93, 3, true], [200, corner, 3.16, 2],
];
const STEP = .595;

export interface Walker extends Pose { step: number }

function walk(path: ReturnType<typeof route>, distance: number, row: number, reverse = false): Walker | null {
  if (distance <= 0 || distance >= path.length) return null;
  const at = reverse ? path.length - distance : distance;
  const leg = path.legs.find(l => l.end >= at)!;
  const { x, z, dx, dz, end } = leg;
  return {
    x: x + (at - end) * dx, z: z + (at - end) * dz,
    dx: reverse ? -dx : dx, dz: reverse ? -dz : dz,
    row, step: Math.floor(distance / STEP), frame: Math.floor(distance * 6 / STEP) % 12,
    opacity: Math.min(1, distance / .64, (path.length - distance) / .64),
  };
}

/** Arrivals and departures wear the same coats as the customers. */
export function walksAt(hour: number) {
  const minute = (hour - OPEN) * 60 + 1e-8;
  const next = trips.find(v => v.start > minute);
  const last = trips.findLast(v => v.leave <= minute);
  const passer = PASSERS.findLast(([start]) => start <= minute);
  return {
    arriving: next ? walk(next.entry, next.entry.length - (next.start - minute) * next.pace, next.row) : null,
    leaving: last ? walk(last.exit, (minute - last.leave) * last.pace * .96, last.row, true) : null,
    passing: passer ? walk(passer[1], (minute - passer[0]) * passer[2], passer[3], passer[4]) : null,
  };
}
