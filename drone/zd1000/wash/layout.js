// The office facade: its size, its parts and its UVs.
// The wall lies in the plane z = 0 and faces +z.
// x runs 0 to w in metres; y runs without end, up and down.
// h is the height the full maps hold: eight floors round the drone.
// A floor is 4.4 m: a 1.4 m spandrel band above the slab, then a 3 m by 3 m pane.

export const WALL = { w: 30, h: 35.2, floor: 4.4, bay: 3, sill: 1.4, blank: 1e6 };
// The glass runs on this far past each side of the washable wall, so no edge shows.
export const SIDE = 24;

// The offices behind the glass, as bake-rooms.js draws them and interior.js reads them, in metres.
// The glazed front is the floor less its sill and the head under the next slab.
const ROOM_SILL = 0.05, ROOM_HEAD = 0.32;
export const ROOM = { w: 9.2, glassW: 9, d: 8, eye: 3.5, sill: ROOM_SILL, glassH: WALL.floor - ROOM_SILL - ROOM_HEAD };

// A mullion is this wide on each side of a bay line.
const MUL = 0.045;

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
 * The jet's unit direction from the nozzle to a wall point (z = 0).
 * The nozzle swings at most cone radians off straight at the wall.
 * @returns {[number, number, number]}
 */
export function aimDir(o, p, cone) {
  const dx = p[0] - o[0], dy = p[1] - o[1], dz = -o[2];
  const side = Math.hypot(dx, dy);
  if (side < 1e-9) return [0, 0, -1];
  const a = Math.min(Math.atan2(side, -dz), cone);
  const s = Math.sin(a) / side;
  return [dx * s, dy * s, -Math.cos(a)];
}

// The jet's aim is heavy: a spring a little under critical, with a speed cap.
const HEAVY = { omega: 5.5, zeta: 0.72, cap: 14 };

/**
 * One step of the jet's aim spring toward a wall point, in place.
 * @param {{ x: number, y: number, vx: number, vy: number }} s
 * @param {number[]} goal
 */
export function heavyStep(s, goal, dt) {
  const { omega: w, zeta: z, cap } = HEAVY;
  s.vx += (w * w * (goal[0] - s.x) - 2 * z * w * s.vx) * dt;
  s.vy += (w * w * (goal[1] - s.y) - 2 * z * w * s.vy) * dt;
  const v = Math.hypot(s.vx, s.vy);
  if (v > cap) { s.vx *= cap / v; s.vy *= cap / v; }
  s.x += s.vx * dt; s.y += s.vy * dt;
}

/** A frame centre that moves only when the point strays past half from it. */
export function deadZone(frame, p, half) {
  return p > frame + half ? p - half : p < frame - half ? p + half : frame;
}

/**
 * The curtain wall's frame for floors k0 to k1.
 * Fins stand on every bay line. A thin transom runs along each floor line.
 * A deep ledge runs along each sill: its top is the line water holds at, and it shades the spandrel below.
 * @returns {{ x0: number, y0: number, x1: number, y1: number, d: number }[]} metres; d is depth out of the wall
 */
export function frameBoxes(k0 = 0, k1 = Math.round(WALL.h / WALL.floor), xa = 0, xb = WALL.w) {
  const out = [], y0 = k0 * WALL.floor, y1 = k1 * WALL.floor;
  for (let x = xa; x <= xb + 1e-9; x += WALL.bay) {
    out.push({ x0: Math.max(xa, x - MUL), y0, x1: Math.min(xb, x + MUL), y1, d: 0.1 });
  }
  const bar = (ya, yb, d) => out.push({ x0: xa, y0: ya, x1: xb, y1: yb, d });
  for (let k = k0; k < k1; k++) {
    const f = k * WALL.floor;
    bar(f - 0.04, f + 0.04, 0.07);
    bar(f + WALL.sill - 0.14, f + WALL.sill, 0.2);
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
