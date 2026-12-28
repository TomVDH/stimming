// The market's car park, after the view from the air and Street View: asphalt, slanted bays in worn yellow, white arrows, kerbed islands and lamp posts.
import { CylinderGeometry } from 'three';
import { street } from '../dims.ts';
import { ARROWS, DRIVEWAY, GROUND, ISLANDS, LINES, lot, MASTS, STRIPS } from '../carpark.ts';
import type { Point } from '../map.ts';
import { LAMPS } from './lamps.ts';
import { PARTS } from './grey.ts';
import { band, body } from './shapes.ts';

const low = (x: number, z: number) => street(x, z) - 0.1;
const paint = (x: number, z: number) => lot(x, z) + 0.018;
/** An outline shrunk towards its middle by d metres. */
function shrink(l: readonly Point[], d: number): Point[] {
  const mx = l.reduce((s, p) => s + p[0], 0) / l.length, mz = l.reduce((s, p) => s + p[1], 0) / l.length;
  return l.map(([x, z]) => { const long = Math.hypot(x - mx, z - mz), k = Math.max(0.3, 1 - d / long); return [mx + (x - mx) * k, mz + (z - mz) * k]; });
}
/** An outline with soft corners. */
const soft = (l: readonly Point[]): Point[] => l.flatMap((b, i) => { const a = l[(i || l.length) - 1], c = l[(i + 1) % l.length], near = (p: Point, d: number): Point => { const long = Math.hypot(p[0] - b[0], p[1] - b[1]), k = Math.min(0.45, d / long); return [b[0] + (p[0] - b[0]) * k, b[1] + (p[1] - b[1]) * k]; }, [p, q] = [near(a, 0.7), near(c, 0.7)]; return [p, ...[0.25, 0.5, 0.75].map((t): Point => [0, 1].map(k => (1 - t) ** 2 * p[k] + 2 * t * (1 - t) * b[k] + t * t * q[k]) as Point), q]; });
/** Lays the ground. */
export function carpark() {
  body('road', GROUND, low, lot, false);
  body('road', DRIVEWAY, low, (x, z) => lot(x, z) + 0.004, false);
  for (const l of LINES) band('yellow', l, -0.055, 0.055, (x, z) => lot(x, z) - 0.02, paint, false);
  for (const { x, z, dx, dz } of ARROWS) {
    const at = (a: number, s: number): Point => [x + dx * a - dz * s, z + dz * a + dx * s];
    body('paint', [at(-1.3, -0.09), at(0.3, -0.09), at(0.3, -0.42), at(1.3, 0), at(0.3, 0.42), at(0.3, 0.09), at(-1.3, 0.09)], (x, z) => lot(x, z) - 0.02, paint, false);
  }
  for (const l of [...ISLANDS.map(soft), ...STRIPS]) {
    body('curb', l, low, (x, z) => lot(x, z) + 0.15, false);
    body('soil', shrink(l, 0.35), low, (x, z) => lot(x, z) + 0.17, false);
  }
  // Each post stands on a round foot of concrete and has two heads.
  for (const [x, z] of MASTS) {
    const y = lot(x, z);
    PARTS.add(new CylinderGeometry(0.3, 0.32, 0.8, 16).translate(x, y + 0.4, z), 'pale');
    LAMPS.tube('black', [x, y + 0.8, z], [x, y + 8.6, z], 0.09, 0.06);
    for (const k of [-1, 1]) { LAMPS.tube('black', [x, y + 8.5, z], [x + k * 0.5, y + 8.55, z], 0.035, 0.035); LAMPS.head(x + k * 0.85, y + 8.5, z, k, 0, 'black', 2); }
  }
}
