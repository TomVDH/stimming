// Impact rings and foam on the Toy's Aqua sea.
// The sim pushes a 'blast' event for every meteor, strike and test blast.
// Debris that falls fast into water pushes a 'debris.splash' event.
// Hits that land in water stamp the Aqua ripple field; the blast view keeps the spray.
import type * as THREE from 'three/webgpu';
import { createImpacts } from './impact.ts';
import { HALF } from '../../sim/grid.ts';
import { depthAt, DRY } from '../../sim/water.ts';
import type { WorldEvent } from '../../sim/events.ts';
import type { WaterView } from '../water.ts';
import type { SeaUniforms } from './sea.ts';
import type { ParticleView } from '../particles.ts';
import type { RippleWindow } from './impact.ts';
import type { World } from '../../sim/world.ts';

// One ripple window over the whole slab: 3 m per texel at 512 texels.
export const RIPPLE_WINDOW = { size: 2 * HALF, centre: { x: 0, z: 0 } };
// One ring to stamp: place, bowl radius and depth in metres.
export interface RingHit {
  x: number;
  z: number;
  R: number;
  depth: number;
  debris: boolean;
}
type DepthOf = (x: number, z: number) => number;
// Events older than this many ticks are history.
// The blast view uses 15 too.
const FRESH = 15;
// A ring never gets smaller than three texels; at two it breaks into squares.
const MIN_R = (3 * RIPPLE_WINDOW.size) / 512;
// Debris rings: at most 20 a second and 6 at once.
// A piece under 0.5 m makes no ring.
export const DEBRIS = { rate: 20, burst: 6, minSize: 0.5 };
// Blast stamps per frame; a cluster bomb lands 20 to 40 bomblets.
const MAX_PER_FRAME = 12;

// A token bucket: take(t) is true while the rate allows one more at time t.
export function createLimiter(rate: number, burst: number) {
  let tokens = burst, last: number | null = null;
  return {
    take(t: number) {
      if (last !== null) tokens = Math.min(burst, tokens + Math.max(0, t - last) * rate);
      last = t;
      if (tokens < 1) return false;
      tokens -= 1;
      return true;
    },
    reset() { tokens = burst; last = null; },
  };
}

// The deepest water at the hit or half its radius out.
// The sim's own displace may already have scooped the centre dry.
export function wetDepth(depthOf: DepthOf, x: number, z: number, r: number) {
  const h = r * 0.5;
  return Math.max(depthOf(x, z), depthOf(x + h, z), depthOf(x - h, z), depthOf(x, z + h), depthOf(x, z - h));
}

// The ring for one event: radius R and bowl depth in metres, or null when none.
// A blast ring takes half the blast radius; a meteor of 100 m makes a 50 m bowl.
export function ringOf(e: Pick<WorldEvent, 'type' | 'a'>): Pick<RingHit, 'R' | 'depth' | 'debris'> | null {
  if (e.type === 'blast') return { R: Math.max(MIN_R, e.a * 0.5), depth: Math.min(8, e.a / 8), debris: false };
  if (e.type === 'debris.splash' && e.a >= DEBRIS.minSize) return { R: Math.max(MIN_R, e.a * 2), depth: Math.min(0.8, 0.25 * e.a), debris: true };
  return null;
}

// Appends new water hits to out, each once, as { x, z, R, depth, debris }.
// seen is a WeakSet that remembers events across calls.
export function waterHits(events: readonly WorldEvent[], { seen, tick, depthOf }: { seen: WeakSet<WorldEvent>; tick: number; depthOf: DepthOf }, out: RingHit[] = []): RingHit[] {
  for (const e of events) {
    if (seen.has(e)) continue;
    const ring = ringOf(e);
    if (!ring) continue;
    seen.add(e);
    if (tick - e.tick >= FRESH) continue;
    if (wetDepth(depthOf, e.x, e.z, ring.R) <= DRY) continue;
    out.push({ x: e.x, z: e.z, ...ring });
  }
  return out;
}

// Stamps up to max hits from the front of queue; the rest wait.
// A hit that allow() refuses is dropped, as the rate limit wants.
export function drainHits<T>(queue: T[], max: number, allow: (hit: T) => boolean, stamp: (hit: T) => void): number {
  let i = 0, n = 0;
  for (; i < queue.length && n < max; i++) {
    if (!allow(queue[i])) continue;
    stamp(queue[i]);
    n++;
  }
  queue.splice(0, i);
  return n;
}

// The view: water is the Aqua water view, particles the Toy's particle view.
// now() is the render time; the field steps by its change.
// window overrides the ripple window, for a bench to compare.
// The Toy has no wind source, so the particle wind stays at zero.
export interface ToyImpactOpts {
  renderer: THREE.WebGPURenderer;
  camera: THREE.PerspectiveCamera;
  water: WaterView & { seaUniforms: SeaUniforms };
  particles: ParticleView;
  now: () => number;
  window?: RippleWindow;
}
export type ToyImpacts = ReturnType<typeof createToyImpacts>;
export function createToyImpacts(scene: THREE.Object3D, world: World, { renderer, camera, water, particles, now, window = RIPPLE_WINDOW }: ToyImpactOpts) {
  const impacts = createImpacts({
    renderer, scene, camera, uniforms: water.seaUniforms, fx: particles, window,
    sizeOf: () => 40, timeOf: now,
    // Soft bowls send their water outward, so no spike springs back.
    soft: true,
  });
  const seen = new WeakSet<WorldEvent>(), debris = createLimiter(DEBRIS.rate, DEBRIS.burst);
  const depthOf: DepthOf = (x, z) => depthAt(world.fluid, x, z);
  let last = now();
  // Hits wait here; a frame takes at most MAX_PER_FRAME of them.
  const queue: RingHit[] = [];
  return {
    impacts,
    sync() {
      const t = now();
      waterHits(world.events, { seen, tick: world.tick, depthOf }, queue);
      drainHits(queue, MAX_PER_FRAME, (h) => !h.debris || debris.take(t), (h) => impacts.ring(h.x, h.z, h.R, h.depth));
      // Time runs back on a reset; the field then holds still for a frame.
      impacts.update(Math.max(0, t - last));
      last = t;
    },
    reset() {
      queue.length = 0;
      impacts.reset();
      debris.reset();
      last = now();
    },
    dispose() { impacts.dispose(); },
  };
}
