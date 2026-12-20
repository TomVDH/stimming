// A run of meltwater freezes to the outer edge of the cornice.
import { noise } from '../snow/grid.ts';

export interface Drop { x: number; radius: number; length: number; lean: number }
export interface Lip { start: number; end: number; drops: Drop[] }

/** Keep the gaps and the long drips in place across visits. */
export function runs(x0: number, x1: number): Lip[] {
  const lips: Lip[] = [];
  let n = 0;
  const rand = () => noise(++n, Math.round(x0 * 100), 42);
  let start = x0 + 0.14 + rand() * 0.48;
  while (start < x1 - 0.36) {
    const end = Math.min(x1 - 0.1, start + 0.38 + rand() ** 2 * 1.65);
    const drops: Drop[] = [];
    const wet = 0.45 + 0.55 * rand();
    let x = start + 0.035;
    while (x < end - 0.035) {
      // Most tips end just below the lip.
      const length = 0.055 + wet * (0.11 * rand() + 0.61 * rand() ** 4);
      const radius = 0.012 + 0.032 * length + rand() * 0.012;
      drops.push({ x, radius, length, lean: (rand() - 0.5) * length * 0.075 });
      x += radius * 2 + 0.009 + 0.062 * rand() ** 2;
    }
    lips.push({ start, end, drops });
    start = end + 0.54 + rand() * 1.83;
  }
  return lips;
}

/** Local +z points out of the wall. Lengths are in metres. */
export function iceEdge(x0: number, x1: number, y: number, z: number) {
  const positions: number[] = [], indices: number[] = [];
  const sides = 7;
  let pole = false;
  function ring(x: number, h: number, depth: number, r: number, across: boolean, first: boolean) {
    const base = positions.length / 3;
    if (!r) {
      positions.push(x, h, depth);
      if (!first) for (let i = 0; i < sides; i++) {
        indices.push(base - sides + i, base - sides + (i + 1) % sides, base);
      }
      pole = true;
      return;
    }
    for (let i = 0; i < sides; i++) {
      const angle = i * 2 * Math.PI / sides;
      const a = r * Math.cos(angle), b = r * Math.sin(angle);
      positions.push(across ? x : x + a, across ? h + a * 1.3 : h, depth + b);
      if (first) continue;
      const u = base + i, v = base + (i + 1) % sides;
      if (pole) indices.push(u, base - 1, v);
      else indices.push(u - sides, v - sides, u, u, v - sides, v);
    }
    pole = false;
  }
  for (const { start, end, drops } of runs(x0, x1)) {
    ring(start, y, z, 0, true, true);
    for (const d of drops) {
      ring(d.x, y, z, d.radius + 0.012, true, false);
    }
    ring(end, y, z, 0, true, false);
    for (const d of drops) {
      // The neck narrows quickly. The tip tapers more slowly.
      for (const [t, width] of [[0, 1.23], [0.18, 0.91], [0.48, 0.68], [0.84, 0.31], [1, 0]]) {
        ring(d.x + d.lean * t, y - d.length * t, z + 0.008 + 0.006 * t, d.radius * width, false, !t);
      }
    }
  }
  return { positions, indices };
}
