// Walk the block in metres. A turn never resets the stride.
import { OPEN } from './shift.ts';
import { STARTS, type Pose } from './visits.ts';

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
const entry: Point[] = [[.42, .48], [-.86, -.86]];
const approaches = [route([...front, ...entry]), route([...side, ...entry])];
const crossing = route([[-.86, -.86], [.62, .59], [1.65, 1.46], [3.68, 3.45], [5.63, 5.62], [7.74, 12.8]]);
// Through traffic keeps to the kerb side of the walk.
const pavement = route([
  [-14, 2.22], [-10.7, 2.32], [-8.55, 2.31], [-7.34, 1.97],
  [-6.58, 2.54], [-4.74, 2.53], [-3.85, 1.94], [.12, 1.65],
  [1.18, 1.45], [1.81, .38], [2, -3.88], [2.12, -6.8], [2.22, -14],
]);
const PASSERS = [-4, 9, 23, 39, 55, 69, 82, 99, 112, 126, 149, 178, 201];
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
  const minute = (hour - OPEN) * 60;
  const next = STARTS.findIndex(start => start > minute);
  const last = STARTS.findLastIndex(start => start + 6 <= minute);
  const i = PASSERS.findLastIndex(start => start <= minute);
  const approach = approaches[next % 2];
  const exit = last >= 0 && STARTS[last + 1] === STARTS[last] + 6 ? .32 : 0;
  return {
    arriving: next < 0 ? null : walk(approach, approach.length - (STARTS[next] - minute) * 3.1, next % 5 + 1),
    leaving: last < 0 ? null : walk(crossing, (minute - STARTS[last] - 6 - exit) * 2.96, last % 5 + 1),
    passing: i < 0 ? null : walk(pavement, (minute - PASSERS[i]) * (2.62 + .24 * (i % 3)), (i * 3 + 1) % 5 + 1, i % 2 === 1),
  };
}
