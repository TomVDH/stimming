// The world: seed, clock and systems in a fixed tick order.
import { createRng, hashString } from './rng.ts';
import { createClock, TICK } from './clock.ts';
import { createHasher } from './hash.ts';
import { planSkeleton } from './skeleton.ts';
import { buildTerrain } from './terrain.ts';
import { FINE, FLUID, HALF, makeGridSpec } from './grid.ts';
import { createFluid, fillSea, hashFluid, stepFluid, syncBed, awakeTiles } from './water.ts';
import { planLayout, gradePlots, fillLayout, hashLayout } from './layout.ts';
import { buildNav } from './nav.ts';
import { createStructures, hashStructures, stepStructures } from './structures.ts';
import { createBus, stepBus } from './hazards.ts';
import { createGround, hashGround } from './ground.ts';
import { createDebris, stepDebris, drainDetached, hashDebris } from './debris.ts';
import { stepMeteors, hashMeteors } from './meteor.ts';
import { stepTsunami, hashTsunami } from './tsunami.ts';
import { createCows, stepCows, hashCows } from './agents/cows.ts';
import { stepStrikes, stepAircraft, hashStrikes } from './military.ts';
import type { Hasher } from './hash.ts';
import type { Rng } from './rng.ts';
import type { Clock } from './clock.ts';
import type { Skeleton } from './skeleton.ts';
import type { Terrain } from './terrain.ts';
import type { Fluid } from './water.ts';
import type { Layout } from './layout.ts';
import type { Structures } from './structures.ts';
import type { Nav } from './nav.ts';
import type { Bus } from './hazards.ts';
import type { Ground } from './ground.ts';
import type { WorldEvent } from './events.ts';
import type { Snapshot } from './snapshot.ts';
import type { Debris } from './debris.ts';
import type { Cows } from './agents/cows.ts';
import type { Meteor } from './meteor.ts';
import type { Jet, Strike } from './military.ts';
import type { Tsunami } from './tsunami.ts';

export interface System {
  name: string;
  step?(w: World): void;
  hash?(w: World, h: Hasher): void;
}

export interface World {
  seed: string;
  rng: Rng;
  tick: number;
  time: number;
  clock: Clock;
  systems: System[];
  options: { fluidCell: number };
  skeleton: Skeleton;
  terrain: Terrain;
  fluid: Fluid;
  layout: Layout;
  structures: Structures;
  nav: Nav;
  bus: Bus;
  ground: Ground;
  events: WorldEvent[];
  // The tick of the first trigger after a calm spell.
  havocSince: number | null;
  // The world before the first trigger, for Reset.
  calm?: Snapshot;
  debris: Debris;
  debrisRng?: Rng;
  cows: Cows;
  meteors: Meteor[];
  strikes: Strike[];
  aircraft: Jet[];
  tsunami: Tsunami | null;
}

// Fluid steps allowed to settle a new sea during the build.
const SETTLE_MAX = 300;

export const SYSTEM_ORDER = ['director', 'fluid', 'hazards', 'structures', 'cows', 'people', 'cars', 'debris', 'ground', 'bedSync', 'events'];

export function createWorld(seed: string | number = 'havoc-1'): World {
  // buildWorld fills the fields that this literal leaves out.
  return { seed: String(seed), rng: createRng(seed), tick: 0, time: 0, clock: createClock(), systems: [] } as Partial<World> as World;
}

// Builds the full world for a seed; later tasks add their systems here.
// options.fluidCell sets the water cell in metres: 8, 4 (default) or 2.
export function buildWorld(seed: string | number = 'havoc-1', { fluidCell = 4 } = {}): World {
  if (![8, 4, 2].includes(fluidCell)) throw new Error(`fluidCell ${fluidCell} is not 8, 4 or 2`);
  const w = createWorld(seed);
  w.options = { fluidCell };
  w.skeleton = planSkeleton(w.rng.fork('skeleton'));
  w.terrain = buildTerrain(w.skeleton, w.rng.fork('terrain'));
  registerSystem(w, { name: 'terrain', hash: (world: World, h: Hasher) => h.array(world.terrain.h) });
  w.fluid = seaFluid(w.terrain);
  // Roads and plots grade the land, so the sea fills again afterwards.
  const plan = planLayout(w.skeleton, w.terrain, w.fluid, w.rng.fork('layout'));
  gradePlots(w.terrain, plan, w.fluid, w.skeleton);
  w.fluid = seaFluid(w.terrain);
  w.terrain.dirty = null;
  w.terrain.bedDirty = null;
  w.layout = fillLayout(plan, w.skeleton, w.terrain, w.fluid, w.rng.fork('fill'));
  registerSystem(w, { name: 'layout', hash: (world: World, h: Hasher) => hashLayout(world.layout, h) });
  w.structures = createStructures(w);
  // Nav opens the real door cells, so structures come first.
  w.nav = buildNav(w);
  registerSystem(w, { name: 'structures', step: stepStructures, hash: (world: World, h: Hasher) => hashStructures(world.structures, h) });
  // The village is planned on the 4 m water, so resolution never moves it.
  if (fluidCell !== FLUID.cell) w.fluid = seaFluid(w.terrain, makeGridSpec((2 * HALF) / fluidCell, fluidCell));
  // The new sea settles here, about 0.1 s, so the first seconds of play do not stutter.
  for (let k = 0; k < SETTLE_MAX && awakeTiles(w.fluid) > 0; k++) stepFluid(w.fluid, TICK);
  w.bus = createBus();
  w.ground = createGround();
  w.events = [];
  w.havocSince = null;
  // The bus advances first, so rings move before anything samples them.
  registerSystem(w, { name: 'hazards', step: (world: World) => stepBus(world.bus, world.tick + 1) });
  registerSystem(w, { name: 'ground', hash: (world: World, h: Hasher) => hashGround(world.ground, h) });
  w.debris = createDebris();
  w.cows = createCows(w);
  registerSystem(w, { name: 'cows', step: (world: World) => stepCows(world.cows, world, TICK), hash: (world: World, h: Hasher) => hashCows(world.cows, h) });
  w.meteors = [];
  // Shells, rods, bombs and cluster bombs wait here until they land.
  w.strikes = [];
  // Jets on their pass over the map.
  w.aircraft = [];
  // Reset restores only keys the calm world had, so the tsunami slot exists from the start.
  w.tsunami = null;
  // Timed disasters land first in each tick.
  registerSystem(w, {
    name: 'director',
    step: (world: World) => { stepMeteors(world); stepStrikes(world); stepAircraft(world); stepTsunami(world); },
    hash: (world: World, h: Hasher) => { hashMeteors(world, h); hashStrikes(world, h); hashTsunami(world, h); },
  });
  // Parts the structures released join the pool, then everything moves.
  registerSystem(w, { name: 'debris', step: (world: World) => { drainDetached(world); stepDebris(world.debris, world, TICK); }, hash: (world: World, h: Hasher) => hashDebris(world.debris, h) });
  registerSystem(w, { name: 'fluid', step: (world: World) => stepFluid(world.fluid, TICK), hash: (world: World, h: Hasher) => hashFluid(world.fluid, h) });
  registerSystem(w, { name: 'bedSync', step: syncTerrainBed });
  return w;
}

function seaFluid(terrain: Terrain, spec = FLUID) {
  const f = createFluid(spec, new Float32Array(spec.n * spec.n));
  syncBed(f, terrain, { x0: 0, z0: 0, x1: FINE.n - 1, z1: FINE.n - 1 });
  fillSea(f, f.etaSea);
  return f;
}

// Terrain edits reach the fluid bed at the end of the tick.
function syncTerrainBed(world: World) {
  const t = world.terrain;
  if (!t.bedDirty) return;
  syncBed(world.fluid, t, t.bedDirty);
  t.bedDirty = null;
}

export function registerSystem(w: World, sys: System) {
  if (sys.step && !SYSTEM_ORDER.includes(sys.name)) throw new Error(`system "${sys.name}" steps but is not in SYSTEM_ORDER`);
  w.systems.push(sys);
  // Step-less systems sort first; the order of the rest is fixed.
  w.systems.sort((a, b) => SYSTEM_ORDER.indexOf(a.name) - SYSTEM_ORDER.indexOf(b.name));
}

export function tickWorld(w: World) {
  for (const sys of w.systems) if (sys.step) sys.step(w);
  w.tick += 1;
  w.time = w.tick * TICK;
}

export function hashWorld(w: World) {
  const parts: Record<string, number> = {};
  for (const sys of w.systems) {
    if (!sys.hash) continue;
    const h = createHasher();
    sys.hash(w, h);
    parts[sys.name] = h.digest();
  }
  const all = createHasher();
  all.u32(hashString(w.seed));
  all.u32(w.tick);
  for (const name of Object.keys(parts).sort()) {
    all.u32(hashString(name));
    all.u32(parts[name]);
  }
  return { hash: all.digest(), parts };
}
