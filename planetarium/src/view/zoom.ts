// The zoom's pure maths: the stops, the followers, the glide and the swing.
// Ported from Star Chart's zoom; the swing is the Planetarium's own.

// z is 0 on the long lens, 1 on the wide view, 2 on the full view.
// Past 2 the full view pulls back: z 6 is 32 times farther.
export const NOTCH = 2;
export const Z_MAX = 6;
// The boot lands on the most zoomed-in stop for now (Tom, 2026-12-06).
export const HOME = 0;
export const VIEWS = ['long', 'wide', 'full'] as const;
export type ViewName = typeof VIEWS[number];

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t: number) => t * t * (3 - 2 * t);

// How much of each framing is in the view at z: long, wide, full; they add to 1.
export function weights(z: number): [number, number, number] {
  const c = Math.min(z, NOTCH);
  const long = 1 - ease(clamp(c)), full = ease(clamp(c - 1));
  return [long, 1 - long - full, full];
}

// How far the full view pulls back at z.
export const pullBack = (z: number) => 2 ** (Math.max(0, Math.min(z, Z_MAX) - NOTCH) * 1.25);

// A pull back as words: ×5.7, ×32.
export function pullText(z: number) {
  const k = pullBack(z);
  return `×${k < 9.95 ? k.toFixed(1) : Math.round(k).toLocaleString('en')}`;
}
export const zoomText = (z: number) => z > NOTCH + 0.02 ? `full ${pullText(z)}` : VIEWS[Math.round(clamp(z, 0, 2))];

// The orbit's nearest stop: three 20 % steps closer than 0.9 of the open stage (Tom, 2026-12-07).
// The full view's disc spans 0.66 of the open stage (FILL in view.ts); this spans 1.56.
// Tom, 2026-12-07: 'zoom into the planet surface a bit more -- maybe 20% more': a third 20 % step.
const NEAR = 1.2 * 1.2 * 1.2 * 0.9 / 0.66;
// The orbit view's world size against the full view's, at z.
// Past the full view it pulls back as the stops do; below it, the eye closes in.
// box: the full view's box over the globe, as Saturn's rings widen it.
// The nearest stop frames the globe, so a wide box closes in farther.
// Every visit lands with the whole disc in view, as the First-light photos show it.
// Tom, 2026-12-07: 'stay at whole disc -- that is our standard from now on'.
// The disc spans FIT of the open stage; the full view's spans 0.66.
const FIT = 0.9;
export const FIT_Z = NOTCH * (1 - Math.log(FIT / 0.66) / Math.log(NEAR));
export const orbitScale = (z: number, box = 1) => z >= NOTCH ? 1 / pullBack(z) : (NEAR * box) ** ((NOTCH - Math.max(0, z)) / NOTCH);
export function orbitText(z: number, box = 1) {
  if (z >= NOTCH - 0.02) return zoomText(Math.max(z, NOTCH));
  const k = orbitScale(z, box);
  return `near ×${k < 9.95 ? k.toFixed(1) : Math.round(k)}`;
}

// One critically damped step toward X (the SmoothDamp integral); T is its time constant.
// Firm: the step never passes X.
export function follow(x: number, X: number, v: number, T: number, dt: number, firm = false): [number, number] {
  const w = 2 / T, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const c = x - X;
  // Faster than w|c| toward X runs past it; firm caps the speed there.
  if (firm && c * (v + w * c) < 0) v = -w * c;
  const tmp = (v + w * c) * dt;
  const nx = X + (c + tmp) * e, nv = (v - w * tmp) * e;
  // A long frame can still step past X; firm lands on it.
  if (firm && (X - x) * (nx - X) > 0) return [X, 0];
  return [nx, nv];
}

// The glide's even S-curve at k from 0 to 1, and its slope.
export function glide(k: number): [number, number] {
  const t = clamp(k);
  return [t * t * t * (t * (6 * t - 15) + 10), 30 * t * t * (t - 1) * (t - 1)];
}

// The eye's direction at azimuth psi round the up axis and elevation e, in radians.
// psi 0 is the full view's eye on +z.
export const eyeDir = (psi: number, e: number): [number, number, number] =>
  [Math.sin(psi) * Math.cos(e), Math.sin(e), Math.cos(psi) * Math.cos(e)];

// The elevation at azimuth psi that sees the equator plane open by angle b.
// n is the world's axis; the root nearest the orbit plane wins.
// The eye stays on its side of the equator plane, so the rings never flip face.
export function sinkTo(psi: number, n: [number, number, number], b: number) {
  const a = n[0] * Math.sin(psi) + n[2] * Math.cos(psi), r = Math.hypot(a, n[1]);
  const side = Math.sign(a) || 1, s = Math.sin(b) * side;
  if (r < 1e-6 || Math.abs(s) > r) return 0;
  const d = Math.atan2(n[1], a), q = Math.acos(s / r);
  const e1 = d - q, e2 = d + q;
  const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
  return Math.abs(wrap(e1)) < Math.abs(wrap(e2)) ? wrap(e1) : wrap(e2);
}

// The eye's distance in radii for a world radius of rpx pixels.
// h is the canvas height in pixels; lens is the vertical field of view in degrees.
export function distanceFor(rpx: number, h: number, lens: number) {
  const t = Math.atan(rpx / (h / 2) * Math.tan(lens * Math.PI / 360));
  return 1 / Math.sin(Math.max(1e-4, t));
}
