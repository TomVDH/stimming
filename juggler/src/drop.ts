// Loose balls: fall, bounce, roll and knock each other. Pure; no three.js.
export interface Loose { x: number, y: number, z: number, vx: number, vy: number, vz: number }

const G = 9.81;
// The boards in view: half width, back and front.
const WALL_X = 1.05;
const BACK = -0.8;
const FRONT = 0.7;

export function stepDrop(balls: Loose[], dt: number, r: number) {
  const steps = Math.ceil(dt / (1 / 240)), h = dt / steps;
  for (let k = 0; k < steps; k++) {
    for (const b of balls) {
      b.vy -= G * h;
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      if (b.y < r) {
        b.y = r;
        if (b.vy < -0.35) { b.vy *= -0.55; b.vx *= 0.85; b.vz *= 0.85; } else b.vy = 0;
      }
      // Rolling drag on the floor.
      if (b.y <= r + 1e-4) { const d = Math.exp(-0.9 * h); b.vx *= d; b.vz *= d; }
      if (Math.abs(b.x) > WALL_X) { b.x = Math.sign(b.x) * WALL_X; b.vx *= -0.5; }
      if (b.z < BACK) { b.z = BACK; b.vz *= -0.5; }
      if (b.z > FRONT) { b.z = FRONT; b.vz *= -0.5; }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) bump(balls[i], balls[j], r);
  }
}

// Two balls of equal mass push apart and trade speed.
function bump(a: Loose, b: Loose, r: number) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const d = Math.hypot(dx, dy, dz);
  if (d >= 2 * r || d < 1e-6) return;
  const nx = dx / d, ny = dy / d, nz = dz / d, push = (2 * r - d) / 2;
  a.x -= nx * push; a.y -= ny * push; a.z -= nz * push;
  b.x += nx * push; b.y += ny * push; b.z += nz * push;
  const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
  if (closing >= 0) return;
  const j = -(1 + 0.7) * closing / 2;
  a.vx -= j * nx; a.vy -= j * ny; a.vz -= j * nz;
  b.vx += j * nx; b.vy += j * ny; b.vz += j * nz;
}
