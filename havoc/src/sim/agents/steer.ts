// Steering helpers shared by every agent kind. Positions are metres; yaw 0 faces +z.
import { fsin, fcos, fatan2 } from '../fmath.ts';
import { HALF } from '../grid.ts';
import { walkable } from '../nav.ts';
import { distToSegment, pointInPoly } from '../layout.ts';
import type { Nav } from '../nav.ts';
import type { Out, Point } from '../grid.ts';

// The part of an agent pool that steering reads and moves.
export interface Movers {
  count: number;
  px: Float32Array;
  pz: Float32Array;
  vx: Float32Array;
  vz: Float32Array;
}

const PI = Math.PI;
// Agents stay this far inside the slab edge.
const EDGE = 8;

// Turns a yaw toward a direction by at most maxTurn radians.
export function turnTo(yaw: number, dx: number, dz: number, maxTurn: number) {
  let d = fatan2(dx, dz) - yaw;
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  const next = yaw + Math.min(maxTurn, Math.max(-maxTurn, d));
  return next > PI ? next - 2 * PI : next < -PI ? next + 2 * PI : next;
}

export const clampSlab = (v: number) => Math.min(HALF - EDGE, Math.max(-HALF + EDGE, v));

export const onSlab = (x: number, z: number) => Math.abs(x) <= HALF - EDGE && Math.abs(z) <= HALF - EDGE;

// Directions tried in turn when the straight step is blocked, in radians.
const DETOUR = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9];

// Moves agent i by one step, and slides round blocked cells.
// An agent already in a blocked cell may always leave it.
export function moveOnNav(nav: Nav, a: Movers, i: number, vx: number, vz: number, dt: number) {
  const free = !walkable(nav, a.px[i], a.pz[i]);
  for (const t of DETOUR) {
    const s = fsin(t), c = fcos(t);
    const ux = vx * c + vz * s, uz = vz * c - vx * s;
    const x = a.px[i] + ux * dt, z = a.pz[i] + uz * dt;
    if (!onSlab(x, z) || !(free || walkable(nav, x, z))) continue;
    a.px[i] = x; a.pz[i] = z; a.vx[i] = ux; a.vz[i] = uz;
    return true;
  }
  a.vx[i] = 0; a.vz[i] = 0;
  return false;
}

// Writes a unit-scale push away from neighbours nearer than radius.
export function separate(a: Movers, i: number, radius: number, out: Out) {
  let x = 0, z = 0;
  for (let j = 0; j < a.count; j++) {
    if (j === i) continue;
    const dx = a.px[i] - a.px[j], dz = a.pz[i] - a.pz[j], d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius || d2 < 1e-8) continue;
    const d = Math.sqrt(d2), k = (1 - d / radius) / d;
    x += dx * k; z += dz * k;
  }
  out[0] = x; out[1] = z;
  return out;
}

// Metres outside a polygon; zero inside.
export function outsideBy(poly: Point[], x: number, z: number) {
  if (pointInPoly(poly, x, z)) return 0;
  let best = Infinity;
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k], q = poly[(k + 1) % poly.length];
    best = Math.min(best, distToSegment(p.x, p.z, q.x, q.z, x, z));
  }
  return best;
}
