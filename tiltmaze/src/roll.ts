// The ball: rolling, wall bounces and holes. No three.js here.
// One unit is 10 cm. The board lies in x and z.
// A positive tilt lowers the +x or +z edge.

export const G = 98.1;
export const BALL_R = 0.065;
export const HOLE_R = 0.085;
export const MAX_TILT = 8 * Math.PI / 180;
// The longest sim step; a longer one can pass through a wall.
export const STEP = 1 / 240;

// The Dev sheet (?dev) edits these.
export const ROLL = {
  // The share of speed a wall bounce keeps.
  bounce: 0.3,
  // A faster ball skips over a hole.
  capture: 4,
  // Rolling resistance in units a second, each second.
  resist: 0.12,
  // Speed lost each second, as a rate.
  drag: 0.35,
};
// A slower hit does not bounce, so the ball rests on a wall.
const SOFT = 0.12;

export interface Ball { x: number, z: number, vx: number, vz: number }
export interface Box { x0: number, z0: number, x1: number, z1: number }
export interface Spot { x: number, z: number }

// A solid ball that rolls takes 5/7 of the slope's pull.
export const accel = (tilt: number) => 5 / 7 * G * Math.sin(tilt);

// Pushes the ball out of one wall; returns the hit speed.
export function bounce(b: Ball, w: Box): number {
  const cx = Math.min(w.x1, Math.max(w.x0, b.x));
  const cz = Math.min(w.z1, Math.max(w.z0, b.z));
  let nx = b.x - cx, nz = b.z - cz;
  const d = Math.hypot(nx, nz);
  if (d >= BALL_R) return 0;
  let push = BALL_R - d;
  if (d > 1e-9) { nx /= d; nz /= d; } else {
    // The centre is inside the wall: leave by the nearest face.
    const faces = [[b.x - w.x0, -1, 0], [w.x1 - b.x, 1, 0], [b.z - w.z0, 0, -1], [w.z1 - b.z, 0, 1]];
    const [depth, fx, fz] = faces.reduce((a, f) => f[0] < a[0] ? f : a);
    nx = fx; nz = fz; push = depth + BALL_R;
  }
  b.x += nx * push;
  b.z += nz * push;
  const into = -(b.vx * nx + b.vz * nz);
  if (into <= 0) return 0;
  const back = into > SOFT ? ROLL.bounce : 0;
  b.vx += (1 + back) * into * nx;
  b.vz += (1 + back) * into * nz;
  return into;
}

// One step of at most STEP seconds; returns the hardest hit speed.
export function roll(b: Ball, tiltX: number, tiltZ: number, walls: readonly Box[], dt: number): number {
  b.vx += accel(tiltX) * dt;
  b.vz += accel(tiltZ) * dt;
  const v = Math.hypot(b.vx, b.vz);
  if (v > 0) {
    const k = Math.max(0, v - ROLL.resist * dt) * Math.exp(-ROLL.drag * dt) / v;
    b.vx *= k;
    b.vz *= k;
  }
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  let hit = 0;
  for (const w of walls) hit = Math.max(hit, bounce(b, w));
  return hit;
}

// A hole takes a slow ball whose centre is over it.
export function capture(b: Ball, holes: readonly Spot[]): Spot | null {
  if (Math.hypot(b.vx, b.vz) > ROLL.capture) return null;
  return holes.find(h => Math.hypot(b.x - h.x, b.z - h.z) < HOLE_R) ?? null;
}
