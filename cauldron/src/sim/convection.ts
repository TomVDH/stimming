import type { Fluid } from './fluid.ts';
import type { Imp } from '../scene/ripples.ts';

export function createConvection(initial: number) {
  let heat = initial, clock = 0;
  return {
    drag: 0.36,
    reset(value: number) { heat = value; clock = 0; },
    step(dt: number, flame: number, thick: number, active: boolean, fluid: Fluid,
      plumes: readonly { x: number; z: number }[], imps: Imp[]) {
      // The iron keeps heating the broth after the flame drops.
      const tau = (flame > heat ? 1.4 : 2.6) * (1 + thick * 0.4);
      heat += (flame - heat) * -Math.expm1(-dt / tau);
      if (Math.abs(flame - heat) < 0.005) heat = flame;
      if (!active || heat < 0.04) return heat;

      const drive = heat * heat / (1 + 1.5 * thick);
      const elapsed = dt * (0.35 + heat) / (1 + thick * 0.65);
      clock += elapsed;
      for (let i = 0; i < plumes.length; i++) {
        const p = plumes[i], frequency = 0.71 + i * 0.13;
        const cycle = clock * frequency + i * 0.37;
        const phase = cycle - Math.floor(cycle);
        const angle = i * 2.4 + clock * (i % 2 ? -0.83 : 0.69);
        const pulse = 0.55 + 0.45 * Math.cos(phase * Math.PI * 2);
        fluid.roll(p.x, p.z, angle, dt * drive * pulse * 1.65);
        // A rising patch draws its volume from a wider ring.
        if (phase < elapsed * frequency && imps.length <= 14) {
          const lift = 0.005 * heat ** 3;
          imps.push([p.x, p.z, 0.12, lift], [p.x, p.z, 0.24, -lift * 0.25]);
        }
      }
      return heat;
    },
  };
}
