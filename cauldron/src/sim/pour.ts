// The liquids: poured, not thrown. Each tints the soup; some add fat that floats, or glitter.
// The stream lands in lumps, about 30 a second, and drifts with the stir. The same as index.html.
import type { Emit, Lab } from './tint.ts';
import type { Imp } from '../scene/ripples.ts';
import type { Held, PourHandle } from '../input.ts';

// r is the size of each lump in the stream; mass is the whole pour's colour.
export const LIQ: Record<string, { tint: Lab; mass: number; r: number; fat: number; glit: number }> = {
  cream: { tint: [0.95, 0.02, 88], mass: 0.9, r: 0.07, fat: 0.7, glit: 0 },
  ink: { tint: [0.16, 0.03, 290], mass: 0.85, r: 0.05, fat: 0, glit: 0 },
  chillioil: { tint: [0.55, 0.2, 33], mass: 0.35, r: 0.045, fat: 1, glit: 0 },
  saffron: { tint: [0.82, 0.17, 84], mass: 0.45, r: 0.06, fat: 0, glit: 0.6 },
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type Pour = PourHandle & { kind: string; x: number; z: number; acc: number; sounded: number };
export type PourWorld = {
  cookFX?: boolean;
  sprinkle?(x: number, z: number): void;
  rs: number; level: number; reduced: boolean;
  flow(x: number, z: number): [number, number];
  emit(e: Emit): void; imps: Imp[];
  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, col: Lab): void;
  sound(kind: string, x: number): void;
};

export function createPours() {
  const list: Pour[] = [];
  return {
    list,
    // A pour at soup point (x, z); a held pour follows the hand until it lets go.
    start(kind: string, x: number, z: number, held: Held | null, w: PourWorld): Pour {
      const p: Pour = { kind, x, z, t: 0, dur: held ? Infinity : 1.2, acc: 0, held, sounded: 0 };
      list.push(p);
      w.sound(kind, x);
      return p;
    },
    step(dt: number, w: PourWorld) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i], L = LIQ[p.kind];
        p.t += dt;
        if (p.held) {
          const kp = 1 - Math.exp(-dt * 14);
          p.x += (p.held.tx - p.x) * kp; p.z += (p.held.tz - p.z) * kp;
          if (p.t - p.sounded > 1.1) { p.sounded = p.t; w.sound(p.kind, p.x); }
        } else {
          const [u, v] = w.flow(p.x, p.z);
          p.x += u * dt * 0.6; p.z += v * dt * 0.6;
        }
        const r = Math.hypot(p.x, p.z);
        if (r > 0.9) { p.x *= 0.9 / r; p.z *= 0.9 / r; }
        const style = w.cookFX && !w.reduced ? p.kind : '';
        // Count the part of the final frame that still belongs to the pour.
        p.acc += (w.cookFX ? Math.min(dt, Math.max(0, p.dur - p.t + dt)) : dt) * 30;
        while (p.acc >= (w.cookFX ? 1 - 1e-8 : 1) && (w.cookFX || p.t < p.dur)) {
          p.acc -= 1;
          const n = Math.round(Math.min(p.t, p.dur) * 30 - p.acc);
          let x = p.x + rand(-0.03, 0.03), z = p.z + rand(-0.03, 0.03), radius = L.r * rand(0.7, 1.3);
          if (style === 'cream') {
            x = p.x + 0.151 * Math.sin(n * 0.245);
            z = p.z + 0.087 * Math.sin(n * 0.49);
            radius = 0.052 + 0.012 * Math.cos(n * 0.245);
          } else if (style === 'ink') {
            const phase = (n % 3) * Math.PI * 2 / 3 + n * 0.028;
            const reach = 0.016 + 0.216 * ((n - 1) % 36) / 35;
            x = p.x + reach * Math.cos(phase);
            z = p.z + reach * Math.sin(phase);
            radius = 0.04 - reach * 0.094;
          } else if (style === 'saffron' && n % 4 === 0) w.sprinkle?.(x, z);
          const limit = Math.max(1, Math.hypot(x, z) / 0.985);
          x /= limit; z /= limit;
          w.emit({ x, z, r: radius, mass: L.mass / 36, tint: L.tint, type: 0 });
          if (style === 'chillioil') {
            const a = n * 2.4, d = 0.045 + 0.092 * (n % 7) / 6;
            const ox = x + d * Math.cos(a), oz = z + d * Math.sin(a);
            const bound = Math.max(1, Math.hypot(ox, oz) / 0.985);
            w.emit({ x: ox / bound, z: oz / bound, r: n % 5 ? 0.021 : 0.054,
              mass: n % 5 ? 0.22 : 0.87, tint: null, type: 1 });
          } else if (L.fat && Math.random() < 0.5) w.emit({ x: x + rand(-0.06, 0.06), z: z + rand(-0.06, 0.06), r: rand(0.02, 0.045), mass: rand(0.5, 0.9) * L.fat, tint: null, type: 1 });
          if (L.glit && Math.random() < 0.5) w.emit({ x, z, r: rand(0.04, 0.08), mass: rand(0.4, 0.8) * L.glit, tint: null, type: 2 });
          // The stream digs a small dent and sends out rings.
          w.imps.push([x, z, 0.05, -0.014]);
          if (Math.random() < 0.15) w.imps.push([x, z, 0.1, -0.02]);
          // A thin stream of drops from above, in the liquid's own colour.
          if (!w.reduced) w.drop(x * w.rs, w.level + rand(0.4, 1.0), z * w.rs, 0, -2.8, 0, rand(0.013, 0.022), L.tint);
        }
        if (p.t >= p.dur) list.splice(i, 1);
      }
    },
    clear() { list.length = 0; },
  };
}
