import type { Body, World } from './bodies.ts';
import type { Ladle } from '../things/types.ts';

// The first knot stays in the nest. The others drift with the soup.
export function createStrand(phase: number) {
  const knots = Array.from({ length: 19 }, () => ({ x: 0, z: 0, lift: 0 }));
  let ready = false;
  return {
    knots,
    step(b: Body, dt: number, w: World, spoon: Ladle) {
      const a = phase - b.yaw, root = knots[0];
      const soft = Math.min(1, b.cook * 2.8);
      const link = (0.021 + 0.005 * soft) / w.rs;
      root.x = b.x + 0.068 * Math.cos(a);
      root.z = b.z + 0.068 * Math.sin(a);
      if (!ready || b.fly || w.reduced) {
        for (let i = 1; i < knots.length; i++) {
          const p = knots[i], theta = a + i * 0.29;
          p.x = b.x + 0.079 * Math.cos(theta);
          p.z = b.z + 0.079 * Math.sin(theta);
          p.lift = 0;
        }
        ready = !b.fly;
        return;
      }
      for (let i = 1; i < knots.length; i++) {
        const p = knots[i], [u, v] = w.flow(p.x, p.z);
        const radius = 0.078 + soft * i * 0.016;
        const theta = a + i * (0.29 - soft * 0.26) + soft * Math.sin(i * 0.42) * 0.24;
        const spring = dt * (4 - 3.3 * soft);
        p.x += u * dt + (b.x + radius * Math.cos(theta) - p.x) * spring;
        p.z += v * dt + (b.z + radius * Math.sin(theta) - p.z) * spring;
        p.lift *= Math.exp(-dt * 7);
        if (spoon.on && Math.hypot(p.x - spoon.x, p.z - spoon.z) < 0.11) {
          p.x += spoon.vx * dt * 0.65;
          p.z += spoon.vz * dt * 0.65;
          p.lift = Math.min(0.065, p.lift + dt * 0.42);
        }
      }
      // Forward and backward sweeps limit stretch around the blade.
      for (let pass = 0; pass < 6; pass++) {
        for (let j = 1; j < knots.length; j++) {
          const i = pass % 2 ? knots.length - j : j;
          const p = knots[i], prev = knots[i - 1], dx = p.x - prev.x, dz = p.z - prev.z;
          const pull = (1 - link / Math.max(1e-6, Math.hypot(dx, dz))) * (i === 1 ? 1 : 0.5);
          p.x -= dx * pull; p.z -= dz * pull;
          if (i > 1) { prev.x += dx * pull; prev.z += dz * pull; }
          if (spoon.on) {
            const x = p.x - spoon.x, z = p.z - spoon.z, d = Math.hypot(x, z);
            if (d < 0.052) {
              p.x = spoon.x + (d ? x / d : 1) * 0.052;
              p.z = spoon.z + (d ? z / d : 0) * 0.052;
            }
          }
          const r = Math.hypot(p.x, p.z);
          if (r > 0.975) { p.x *= 0.975 / r; p.z *= 0.975 / r; }
        }
      }
    },
  };
}
