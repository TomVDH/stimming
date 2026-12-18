// The office facade: its size, its parts and its UVs.
// The wall lies in the plane z = 0 and faces +z.
// x runs 0 to w in metres; y runs without end, up and down.
// h is the height the full maps hold: eight floors round the drone.

export const WALL = { w: 30, h: 30.4, floor: 3.8, bay: 3, sill: 0.9, blank: 24 };

// A mullion is this wide on each side of a bay line.
const MUL = 0.04;

/** @returns {[number, number]} */
export const toUV = (x, y) => [x / WALL.w, y / WALL.h];
/** @returns {[number, number]} */
export const toXY = (u, v) => [u * WALL.w, v * WALL.h];

/** @returns {'glass'|'mullion'|'spandrel'|'blank'} */
export function partAt(x, y) {
  if (x >= WALL.blank) return 'blank';
  const fy = y - Math.floor(y / WALL.floor) * WALL.floor;
  if (fy < WALL.sill) return 'spandrel';
  const bx = x - Math.round(x / WALL.bay) * WALL.bay;
  if (Math.abs(bx) < MUL) return 'mullion';
  return 'glass';
}

/**
 * Cast a ray at the wall.
 * @param {number[]} o origin
 * @param {number[]} d direction, any length
 * @returns {{ x: number, y: number, u: number, v: number, t: number } | null}
 */
export function rayToWall(o, d) {
  if (d[2] >= 0) return null;
  const t = -o[2] / d[2];
  const x = o[0] + d[0] * t, y = o[1] + d[1] * t;
  if (x < 0 || x > WALL.w) return null;
  const [u, v] = toUV(x, y);
  return { x, y, u, v, t };
}

/**
 * Pointer pixels to wall metres, for a camera at a distance from the wall.
 * @returns {[number, number]} screen y runs down; wall y runs up
 */
export function dragToWall(dxPx, dyPx, fovDeg, dist, heightPx) {
  const m = 2 * Math.tan(fovDeg * Math.PI / 360) * dist / heightPx;
  return [dxPx * m, -dyPx * m];
}

/** The window ledge at or below y, or null on the blank bay. */
export function ledgeBelow(x, y) {
  if (x >= WALL.blank) return null;
  return Math.floor((y - WALL.sill) / WALL.floor) * WALL.floor + WALL.sill;
}

/** Ledge water pours off at the nearest mullion line. */
export const nearestDrip = x => Math.round(x / WALL.bay) * WALL.bay;

const f = n => Number.isInteger(n) ? n.toFixed(1) : String(n);

// The same parts and ledges in GLSL, from the same numbers.
// wallPart: 0 glass, 1 mullion, 2 spandrel, 3 blank.
// ledgeDist: metres above the ledge below, or 99.0 with none.
export const PART_GLSL = /* glsl */`
const float W_FLOOR = ${f(WALL.floor)}, W_BAY = ${f(WALL.bay)}, W_SILL = ${f(WALL.sill)}, W_BLANK = ${f(WALL.blank)}, W_MUL = ${f(MUL)};
float wallPart(vec2 p) {
  if (p.x >= W_BLANK) return 3.0;
  float fy = p.y - floor(p.y / W_FLOOR) * W_FLOOR;
  if (fy < W_SILL) return 2.0;
  float bx = p.x - floor(p.x / W_BAY + 0.5) * W_BAY;
  return abs(bx) < W_MUL ? 1.0 : 0.0;
}
float ledgeDist(vec2 p) {
  if (p.x >= W_BLANK) return 99.0;
  return p.y - (floor((p.y - W_SILL) / W_FLOOR) * W_FLOOR + W_SILL);
}`;

/**
 * Drift from a pointer held near the canvas edge, in -1..1 per axis.
 * x right, y up the wall; it eases in across a band 12% of the short side.
 * @returns {[number, number]}
 */
export function edgeDrift(px, py, w, h) {
  const band = 0.12 * Math.min(w, h);
  const ease = d => { const t = Math.min(1, Math.max(0, (band - d) / band)); return t * t * (3 - 2 * t); };
  return [ease(w - px) - ease(px), ease(py) - ease(h - py)];
}

/**
 * The curtain wall's frame for floors k0 to k1: slim caps that stand off the glass.
 * Mullions sit on every bay line; a transom runs along each sill and floor line.
 * @returns {{ x0: number, y0: number, x1: number, y1: number, d: number }[]} metres; d is depth out of the wall
 */
export function frameBoxes(k0 = 0, k1 = Math.round(WALL.h / WALL.floor)) {
  const out = [], y0 = k0 * WALL.floor, y1 = k1 * WALL.floor;
  for (let x = 0; x <= WALL.blank + 1e-9; x += WALL.bay) {
    out.push({ x0: Math.max(0, x - MUL), y0, x1: Math.min(WALL.blank + MUL, x + MUL), y1, d: 0.045 });
  }
  const bar = (y, h) => out.push({ x0: 0, y0: y - h, x1: WALL.blank, y1: y + h, d: 0.06 });
  for (let k = k0; k < k1; k++) {
    bar(k * WALL.floor, 0.05);
    bar(k * WALL.floor + WALL.sill, 0.035);
  }
  return out;
}

// The full maps are a ring of eight floors round the drone; see ring.js.
// The drone stays this many floors clear of each end of the ring.
const KEEP = 2;
const FLOORS = Math.round(WALL.h / WALL.floor);

/**
 * The base that keeps height y clear of the ring's ends.
 * @returns {number} metres, a whole number of floors
 */
export function baseFor(y, base) {
  const F = WALL.floor, k = Math.floor(y / F), b = Math.round(base / F);
  if (k < b + KEEP) return (k - KEEP) * F;
  if (k >= b + FLOORS - KEEP) return (k - FLOORS + KEEP + 1) * F;
  return base;
}

/**
 * A full-wall UV box as one or two boxes in ring UV.
 * @param {number[]} r u0, v0, u1, v1; v unwrapped
 * @returns {number[][]}
 */
export function ringBoxes(r) {
  const v0 = r[1] - Math.floor(r[1]), v1 = v0 + (r[3] - r[1]);
  const u0 = Math.max(0, r[0]), u1 = Math.min(1, r[2]);
  return v1 <= 1 ? [[u0, v0, u1, v1]] : [[u0, v0, u1, 1], [u0, 0, u1, v1 - 1]];
}
