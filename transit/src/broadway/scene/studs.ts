// The yellow tiles with studs along a platform's edge.
import type { Point } from '../map.ts';
import { band } from './shapes.ts';

/** A strip of yellow tiles on a platform's edge, on the side of its middle. */
export function studs(edge: Point[], [mx, mz]: Point, y: (x: number, z: number) => number) {
  const [a, b] = [edge[0], edge[edge.length - 1]], right = (b[0] - a[0]) * (mz - a[1]) - (b[1] - a[1]) * (mx - a[0]) > 0;
  band('yellow', edge, right ? 0.05 : -0.65, right ? 0.65 : -0.05, (x, z) => y(x, z) - 0.02, (x, z) => y(x, z) + 0.012, false);
}
