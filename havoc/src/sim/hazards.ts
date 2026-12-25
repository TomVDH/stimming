// Hazard bus: disasters emit hazards; things sample them. Nothing else touches a cow or a house.
import { TICK } from './clock.ts';
import { depthAt, velocityAt } from './water.ts';
import type { Fluid } from './water.ts';

export interface Emitter {
  id: number;
  ch: number;
  shape: number;
  x: number;
  y: number;
  z: number;
  r: number;
  speed: number;
  s: number;
  fear: number;
  fearR: number;
  t0: number;
  t1: number;
  rPrev: number;
  rNow: number;
}

// What a disaster asks for; the bus fills in the rest.
export interface EmitSpec {
  ch: number;
  shape: number;
  x?: number;
  y?: number;
  z?: number;
  r?: number;
  r0?: number;
  speed?: number;
  s?: number;
  fear?: number;
  fearR?: number;
  duration?: number;
}

export interface Bus {
  emitters: Emitter[];
  nextId: number;
  tick: number;
}

// Only the water of a world matters to a sample.
export type Wet = { fluid?: Fluid } | null | undefined;

export const CH = { WATER: 0, LAVA: 1, COAT: 2, HEAT: 3, BLAST: 4, WIND: 5, LIFT: 6, GRAV: 7, SHAKE: 8, DARK: 9, BLIGHT: 10, RAD: 11, FEAR: 12, ALARM: 13 };
export const SHAPE = { DISC: 0, RING: 1, VORTEX: 2, BEAM: 3, CONE: 4, GLOBAL: 5 };
export const SAMPLE = { D: 0, U: 1, V: 2, HEAT: 3, IMP: 4, IX: 5, IZ: 6, WX: 7, WY: 8, WZ: 9, LIFT: 10, GRAV: 11, SHAKE: 12, DARK: 13, BLIGHT: 14, RAD: 15, FEAR: 16, FGX: 17, FGZ: 18, ALARM: 19, COAT: 20, LAVA_D: 21, LAVA_T: 22 };
export const SAMPLE_LEN = 23;

const CH_TO_SAMPLE: Record<number, number | undefined> = { [CH.HEAT]: SAMPLE.HEAT, [CH.SHAKE]: SAMPLE.SHAKE, [CH.DARK]: SAMPLE.DARK, [CH.RAD]: SAMPLE.RAD, [CH.ALARM]: SAMPLE.ALARM, [CH.LIFT]: SAMPLE.LIFT };

export function createBus(): Bus {
  return { emitters: [], nextId: 1, tick: 0 };
}

// Durations are in seconds; the bus stores ticks.
export function emit(bus: Bus, e: EmitSpec) {
  if (e.shape === SHAPE.VORTEX || e.shape === SHAPE.BEAM || e.shape === SHAPE.CONE) throw new Error('shape not implemented until W2');
  const em = {
    id: bus.nextId++, ch: e.ch, shape: e.shape, x: e.x ?? 0, y: e.y ?? 0, z: e.z ?? 0, r: e.r ?? 1,
    speed: e.speed ?? 0, s: e.s ?? 1, fear: e.fear ?? 0, fearR: e.fearR ?? 3 * (e.r ?? 1),
    t0: bus.tick, t1: bus.tick + Math.max(1, Math.round((e.duration ?? 1) / TICK)),
    // Starting a hair inside r0 lets the first step hit the exact centre.
    rPrev: (e.r0 ?? 0) - 1e-6, rNow: (e.r0 ?? 0) - 1e-6,
  };
  bus.emitters.push(em);
  return em.id;
}

export function end(bus: Bus, id: number) {
  bus.emitters = bus.emitters.filter((e) => e.id !== id);
}

export function stepBus(bus: Bus, tick: number) {
  bus.tick = tick;
  bus.emitters = bus.emitters.filter((e) => tick <= e.t1);
  for (const e of bus.emitters) {
    if (e.shape !== SHAPE.RING) continue;
    e.rPrev = e.rNow;
    e.rNow += e.speed * TICK;
  }
}

// Fades from full strength at t0 to zero at t1.
const fade = (e: Emitter, tick: number) => Math.max(0, 1 - (tick - e.t0) / Math.max(1, e.t1 - e.t0));

export function sampleAt(bus: Bus, world: Wet, x: number, y: number, z: number, out: Float32Array) {
  out.fill(0);
  out[SAMPLE.GRAV] = 1;
  if (world?.fluid) {
    out[SAMPLE.D] = depthAt(world.fluid, x, z);
    if (out[SAMPLE.D] > 0) {
      const v = [0, 0];
      velocityAt(world.fluid, x, z, v);
      out[SAMPLE.U] = v[0];
      out[SAMPLE.V] = v[1];
    }
  }
  let fx = 0, fz = 0;
  for (const e of bus.emitters) {
    const dx = x - e.x, dz = z - e.z, d = Math.sqrt(dx * dx + dz * dz);
    const ux = d > 1e-6 ? dx / d : 1, uz = d > 1e-6 ? dz / d : 0;
    if (e.shape === SHAPE.RING && e.ch === CH.BLAST) {
      // Each entity takes the impulse once, as the front sweeps past.
      if (e.rPrev < d && d <= e.rNow) {
        const k = Math.max(0, 1 - d / (4 * e.r));
        const imp = e.s * k * k;
        if (imp > out[SAMPLE.IMP]) { out[SAMPLE.IMP] = imp; out[SAMPLE.IX] = ux; out[SAMPLE.IZ] = uz; }
      }
    } else if (e.shape === SHAPE.DISC && d <= e.r) {
      const slot = CH_TO_SAMPLE[e.ch];
      if (slot !== undefined) out[slot] = Math.max(out[slot], e.s * (1 - (d / e.r) * (d / e.r)));
    } else if (e.shape === SHAPE.GLOBAL) {
      if (e.ch === CH.GRAV) out[SAMPLE.GRAV] *= e.s;
      else {
        const slot = CH_TO_SAMPLE[e.ch];
        if (slot !== undefined) out[slot] = Math.max(out[slot], e.s * fade(e, bus.tick));
      }
    }
    if (e.fear > 0 && d < e.fearR) {
      const level = e.fear * (1 - d / e.fearR);
      out[SAMPLE.FEAR] = Math.max(out[SAMPLE.FEAR], level);
      fx += ux * level;
      fz += uz * level;
    }
  }
  const fl = Math.sqrt(fx * fx + fz * fz);
  if (fl > 0) { out[SAMPLE.FGX] = fx / fl; out[SAMPLE.FGZ] = fz / fl; }
  return out;
}

const scratch = new Float32Array(SAMPLE_LEN);
export function sampleBatch(bus: Bus, world: Wet, xs: ArrayLike<number>, ys: ArrayLike<number>, zs: ArrayLike<number>, count: number, out: Float32Array) {
  for (let i = 0; i < count; i++) {
    sampleAt(bus, world, xs[i], ys[i], zs[i], scratch);
    out.set(scratch, i * SAMPLE_LEN);
  }
  return out;
}
