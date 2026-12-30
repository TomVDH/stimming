// Pure camera maths: orbit limits, damping, heightfield ray march.
import type { Triple } from './slab.ts';

export interface Orbit {
  polar: number;
  dist: number;
  az: number;
}

const DEG = Math.PI / 180;
export const ORBIT = { polarMin: 25 * DEG, polarMax: 70 * DEG, distMin: 60, distMax: 2600 };
const TAU = 2 * Math.PI;

export function clampOrbit({ polar, dist, az }: Orbit) {
  return {
    polar: Math.min(ORBIT.polarMax, Math.max(ORBIT.polarMin, polar)),
    dist: Math.min(ORBIT.distMax, Math.max(ORBIT.distMin, dist)),
    az: ((az % TAU) + TAU) % TAU,
  };
}

// Frame-rate independent exponential approach.
export function damp(cur: number, target: number, lambda: number, dt: number) {
  return target + (cur - target) * Math.exp(-lambda * dt);
}

// Returns the distance to the ground along dir, or null on a miss.
export function marchHeightfield(heightAt: (x: number, z: number) => number, origin: Triple, dir: Triple, maxDist: number, step = 4) {
  const [ox, oy, oz] = origin;
  const [dx, dy, dz] = dir;
  const above = (t: number) => oy + dy * t - heightAt(ox + dx * t, oz + dz * t);
  if (above(0) <= 0) return 0;
  let prev = 0;
  for (let t = step; t <= maxDist; t += step) {
    if (above(t) <= 0) {
      // Bisect the bracket down to 0.1 m.
      let lo = prev, hi = t;
      while (hi - lo > 0.05) {
        const mid = (lo + hi) / 2;
        if (above(mid) <= 0) hi = mid; else lo = mid;
      }
      return (lo + hi) / 2;
    }
    prev = t;
  }
  return null;
}

export const focusDistance = (hit: number | null, pivotDist: number) => hit ?? pivotDist;
