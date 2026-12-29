// Pure camera maths: orbit limits, damping, heightfield ray march.

const DEG = Math.PI / 180;
export const ORBIT = { polarMin: 25 * DEG, polarMax: 70 * DEG, distMin: 60, distMax: 2600 };
const TAU = 2 * Math.PI;

export function clampOrbit({ polar, dist, az }) {
  return {
    polar: Math.min(ORBIT.polarMax, Math.max(ORBIT.polarMin, polar)),
    dist: Math.min(ORBIT.distMax, Math.max(ORBIT.distMin, dist)),
    az: ((az % TAU) + TAU) % TAU,
  };
}

// Frame-rate independent exponential approach.
export function damp(cur, target, lambda, dt) {
  return target + (cur - target) * Math.exp(-lambda * dt);
}

// Returns the distance to the ground along dir, or null on a miss.
export function marchHeightfield(heightAt, origin, dir, maxDist, step = 4) {
  const [ox, oy, oz] = origin;
  const [dx, dy, dz] = dir;
  const above = (t) => oy + dy * t - heightAt(ox + dx * t, oz + dz * t);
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

export const focusDistance = (hit, pivotDist) => hit ?? pivotDist;
