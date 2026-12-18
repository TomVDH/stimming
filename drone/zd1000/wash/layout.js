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

/** The window ledge at or below y, or null (blank bay, or under the first ledge). */
export function ledgeBelow(x, y) {
  if (x >= WALL.blank) return null;
  const k = Math.floor((y - WALL.sill) / WALL.floor);
  return k < 0 ? null : k * WALL.floor + WALL.sill;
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
  float k = floor((p.y - W_SILL) / W_FLOOR);
  return k < 0.0 ? 99.0 : p.y - (k * W_FLOOR + W_SILL);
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
 * The curtain wall's frame: aluminium caps that stand out from the glass.
 * Mullions run full height on every bay line; transoms run along each sill and floor line.
 * @returns {{ x0: number, y0: number, x1: number, y1: number, d: number }[]} metres; d is depth out of the wall
 */
export function frameBoxes() {
  const out = [];
  for (let x = 0; x <= WALL.blank + 1e-9; x += WALL.bay) {
    out.push({ x0: Math.max(0, x - MUL), y0: 0, x1: Math.min(WALL.blank + MUL, x + MUL), y1: WALL.h, d: 0.07 });
  }
  const bar = (y) => out.push({ x0: 0, y0: y - 0.04, x1: WALL.blank, y1: y + 0.04, d: 0.06 });
  for (let k = 0; k * WALL.floor < WALL.h; k++) {
    if (k > 0) bar(k * WALL.floor);
    if (k * WALL.floor + WALL.sill < WALL.h) bar(k * WALL.floor + WALL.sill);
  }
  return out;
}
