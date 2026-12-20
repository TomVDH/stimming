// The boil: four wandering hot spots, and the bubbles over them.
// Positions are soup units; the soup's radius is 1.
// The maths is stepPlumes and stepBubbles in index.html.
// The paddle's froth and eddies stay out.
import type { Emit } from './tint.ts';
import type { Imp } from '../scene/ripples.ts';

// Bubble slots: the boil takes the first 20 of 64.
export const NBUB = 64, NBOIL = 20;
const TAU = Math.PI * 2;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export type Plume = { a: number; b: number; sa: number; sb: number; x: number; z: number };
// A bubble: centre, radius, dome height, full radius, age and life in seconds.
export type Bubble = { x: number; z: number; r: number; h: number; rMax: number; age: number; life: number };
// The frost's disc: centre in soup units, radius in world units.
export type Frost = { x: number; z: number; r: number } | null | undefined;

export type BoilStep = {
  rolling?: boolean;
  time: number; heat: number; thick: number; rs: number; draining: boolean; reduced: boolean; frost?: Frost;
  flow(x: number, z: number): [number, number];
  emit(e: Emit): void; imps: Imp[];
  // The rest of a burst: the puff, the drops, the rocking and the sound.
  pop?(b: Bubble): void;
};

export function createBoil() {
  const plumes: Plume[] = [0, 1, 2, 3].map(i => ({ a: i * 1.7 + 0.4, b: i * 2.3 + 1.1, sa: 0.05 + 0.02 * i, sb: 0.037 + 0.015 * i, x: 0, z: 0 }));
  const bubbles: Bubble[] = [];
  let acc = 0;
  const stepPlumes = (t: number) => {
    for (const p of plumes) {
      p.x = 0.5 * Math.cos(p.a + t * p.sa) * Math.cos(t * p.sb * 0.7);
      p.z = 0.5 * Math.sin(p.b + t * p.sb);
    }
  };
  stepPlumes(0);
  // A burst: a crater, a hole in the skin, sometimes fat; the caller does the rest.
  const pop = (b: Bubble, o: BoilStep) => {
    // Thick soup keeps a crater where a glop burst.
    o.imps.push([b.x, b.z, b.rMax * 0.7, -b.rMax * 0.12 * (1 + 2 * o.thick)]);
    // A burst through set skin leaves a ring; calm soup heals it over.
    o.emit({ x: b.x, z: b.z, r: b.rMax * 1.3, mass: 1, tint: null, type: 4 });
    // Fat rises with the boil.
    if (Math.random() < 0.35) o.emit({ x: b.x + rand(-0.05, 0.05), z: b.z + rand(-0.05, 0.05), r: rand(0.025, 0.05), mass: rand(0.4, 0.75), tint: null, type: 1 });
    o.pop?.(b);
  };
  return {
    plumes, bubbles,
    step(dt: number, o: BoilStep) {
      stepPlumes(o.time);
      const T = o.thick, heat = o.heat;
      // Gentle simmer to rolling boil; thick soup bubbles less, but bigger.
      const rate = heat < 0.04 ? 0 : (0.5 + 7 * heat * heat) * (1 - 0.45 * T) * (o.draining ? 0 : 1);
      acc += rate * dt * (o.rolling ? 1 + 2.4 * smooth(0.62, 1, heat) : 1);
      while (acc >= 1 && !o.reduced) {
        acc -= 1;
        if (bubbles.length >= NBOIL) { acc %= 1; break; }
        const pl = plumes[Math.floor(Math.random() * plumes.length)];
        let x = pl.x + rand(-0.35, 0.35), z = pl.z + rand(-0.35, 0.35);
        // Over half rise anywhere, so a rolling boil spreads over the whole pot.
        if (Math.random() < 0.55) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 0.85; x = Math.cos(a) * r; z = Math.sin(a) * r; }
        if (Math.hypot(x, z) > 0.88) continue;
        if (o.frost && Math.hypot(x - o.frost.x, z - o.frost.z) * o.rs < o.frost.r) continue;
        const rMax = rand(0.025, 0.06) * (1 + 0.7 * T) * (0.8 + 0.3 * heat);
        // A new bubble keeps clear of the others: no clumps.
        if (bubbles.some(q => Math.hypot(q.x - x, q.z - z) < 2.5 * (rMax + q.rMax))) continue;
        bubbles.push({ x, z, r: 0, h: 0, rMax, age: 0, life: rand(0.5, 1.1) * (1 + 1.6 * T) });
      }
      if (o.reduced) acc = 0;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.age += dt;
        const s = b.age / b.life;
        // Thick soup holds a bubble longer, so it grows bigger.
        b.r = b.rMax * Math.sqrt(Math.min(1, s / 0.7));
        b.h = b.r * (0.14 + 0.36 * smooth(0, 1, s));
        // It rides the flow.
        b.x += o.flow(b.x, b.z)[0] * dt;
        b.z += o.flow(b.x, b.z)[1] * dt;
        if (s >= 1 || Math.hypot(b.x, b.z) > 0.95) { bubbles.splice(i, 1); pop(b, o); }
      }
    },
    clear() { bubbles.length = 0; acc = 0; },
  };
}
export type Boil = ReturnType<typeof createBoil>;

// A burst's throw, for the caller's pop: drops, a jet, spatter.
// Nearby things rock.
// drop takes world units; bodies take soup units.
export function burst(b: Bubble, w: {
  rs: number; reduced: boolean;
  surfY(wx: number, wz: number): number;
  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number): void;
  bodies: { x: number; z: number; vy: number; pitchV: number; rollV: number; fly: unknown }[];
}) {
  const rs = w.rs, wx = b.x * rs, wz = b.z * rs, wy = w.surfY(wx, wz);
  if (!w.reduced) {
    // A big burst throws a crown of drops round its edge and a jet up the middle.
    if (b.rMax > 0.055) {
      const n = 6, a0 = rand(0, TAU), rr = b.rMax * rs * 0.8;
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU;
        w.drop(wx + Math.cos(a) * rr, wy + 0.02, wz + Math.sin(a) * rr, Math.cos(a) * 0.3, rand(0.8, 1.2), Math.sin(a) * 0.3, rand(0.006, 0.009));
      }
      w.drop(wx, wy + 0.03, wz, 0, rand(2, 2.6), 0, rand(0.01, 0.014));
    }
    // Spatter flies wide; some of it reaches the rim.
    const ns = b.rMax > 0.045 ? Math.min(5, Math.round((b.rMax - 0.04) * 100)) : 0;
    for (let i = 0; i < ns; i++) {
      const a = rand(0, TAU), sp = rand(0.5, 1.2);
      w.drop(wx, wy + 0.03, wz, Math.cos(a) * sp, rand(1.4, 2.2), Math.sin(a) * sp, rand(0.007, 0.012));
    }
  }
  // Nearby things rock.
  for (const t of w.bodies) {
    if (t.fly) continue;
    const d = Math.hypot(t.x - b.x, t.z - b.z);
    if (d < 0.3) { const k = (0.3 - d) * b.rMax * 40; t.vy += k * 0.8; t.pitchV += rand(-1, 1) * k * 6; t.rollV += rand(-1, 1) * k * 6; }
  }
}
