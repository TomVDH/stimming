// The office facade: its size, its parts and its UVs.
// The wall lies in the plane z = 0 and faces +z.
// x runs 0 to w, y runs 0 to h, in metres.

export const WALL = { w: 30, h: 30, floor: 3.6, bay: 1.5, sill: 1.2, blank: 24 };

// A mullion is this wide on each side of a bay line.
const MUL = 0.05;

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
  if (x < 0 || x > WALL.w || y < 0 || y > WALL.h) return null;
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
