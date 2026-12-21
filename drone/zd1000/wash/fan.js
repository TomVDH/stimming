// The jet's footprint on the wall, and how a stroke is cut into stamps.

const MAX_STEPS = 40;

/**
 * The fan at a distance from the wall, in metres.
 * A close jet is narrow and strong; a far jet is wide and weak.
 * @returns {{ half: number, sig: number, rate: number }} rate: film removed per second
 */
export function footprint(dist, tip = 'fan') {
  // The cut is a hand-width stripe from the 4 m spraying stand-off.
  const half = dist * (tip === 'wide' ? 0.22 : tip === 'pencil' ? 0.027 : tip === 'turbo' ? 0.04 : 0.1);
  const sig = dist * (tip === 'pencil' ? 0.013 : tip === 'turbo' ? 0.019 : 0.035);
  // The Pressure washer's rate law: thinner fans cut faster.
  const rate = Math.min(1500, 300 * Math.sqrt(0.09 / half));
  return { half, sig, rate };
}

/**
 * The fan lies across the travel; a line has no head, so angles run 0 to PI.
 * A still jet keeps its last angle.
 */
export function fanAngle(prev, dx, dy) {
  if (Math.hypot(dx, dy) < 1e-4) return prev;
  const a = Math.atan2(dy, dx) + Math.PI / 2;
  return ((a % Math.PI) + Math.PI) % Math.PI;
}

/**
 * Points from a to b, no further apart than step; b is in, a is out.
 * @returns {[number, number][]}
 */
export function substeps(a, b, step) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.min(MAX_STEPS, Math.max(1, Math.ceil(d / step)));
  const out = [];
  for (let i = 1; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  return out;
}

/**
 * Ease the fan's line angle toward a new one by k, 0 to 1.
 * Lines repeat every PI, so the ease works on doubled angles.
 */
export function easeAngle(prev, next, k) {
  const a = 2 * prev, b = 2 * next;
  const x = Math.cos(a) + (Math.cos(b) - Math.cos(a)) * k, y = Math.sin(a) + (Math.sin(b) - Math.sin(a)) * k;
  if (Math.hypot(x, y) < 1e-9) return prev;
  const r = Math.atan2(y, x) / 2;
  return ((r % Math.PI) + Math.PI) % Math.PI;
}

/**
 * The sheet's quad: nozzle left, wall left, wall right, nozzle right.
 * The nozzle edge is 2 cm wide; the wall edge spans the footprint, 1 cm off the wall.
 * @returns {number[]}
 */
export function fanCorners(nozzle, hit, angle, half) {
  const c = Math.cos(angle), s = Math.sin(angle), n = 0.01, z = 0.01;
  return [
    nozzle[0] - c * n, nozzle[1] - s * n, nozzle[2],
    hit[0] - c * half, hit[1] - s * half, z,
    hit[0] + c * half, hit[1] + s * half, z,
    nozzle[0] + c * n, nozzle[1] + s * n, nozzle[2]
  ];
}
