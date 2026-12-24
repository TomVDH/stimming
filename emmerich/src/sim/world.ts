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

// Fluid steps allowed to settle a new sea during the build.
const SETTLE_MAX = 300;

export const SYSTEM_ORDER = ['director', 'fluid', 'hazards', 'structures', 'cows', 'people', 'cars', 'debris', 'ground', 'bedSync', 'events'];

export function createWorld(seed = 'havoc-1') {
  return { seed: String(seed), rng: createRng(seed), tick: 0, time: 0, clock: createClock(), systems: [] };
}

// Builds the full world for a seed; later tasks add their systems here.
// options.fluidCell sets the water cell in metres: 8, 4 (default) or 2.
export function buildWorld(seed = 'havoc-1', { fluidCell = 4 } = {}) {
  if (![8, 4, 2].includes(fluidCell)) throw new Error(`fluidCell ${fluidCell} is not 8, 4 or 2`);
  const w = createWorld(seed);
  w.options = { fluidCell };
  w.skeleton = planSkeleton(w.rng.fork('skeleton'));
  w.terrain = buildTerrain(w.skeleton, w.rng.fork('terrain'));
  registerSystem(w, { name: 'terrain', hash: (world, h) => h.array(world.terrain.h) });
  w.fluid = seaFluid(w.terrain);
  // Roads and plots grade the land, so the sea fills again afterwards.
  const plan = planLayout(w.skeleton, w.terrain, w.fluid, w.rng.fork('layout'));
  gradePlots(w.terrain, plan, w.fluid, w.skeleton);
  w.fluid = seaFluid(w.terrain);
  w.terrain.dirty = null;
  w.terrain.bedDirty = null;
  w.layout = fillLayout(plan, w.skeleton, w.terrain, w.fluid, w.rng.fork('fill'));
  registerSystem(w, { name: 'layout', hash: (world, h) => hashLayout(world.layout, h) });
  w.structures = createStructures(w);
  // Nav opens the real door cells, so structures come first.
  w.nav = buildNav(w);
  registerSystem(w, { name: 'structures', step: stepStructures, hash: (world, h) => hashStructures(world.structures, h) });
  // The village is planned on the 4 m water, so resolution never moves it.
  if (fluidCell !== FLUID.cell) w.fluid = seaFluid(w.terrain, makeGridSpec((2 * HALF) / fluidCell, fluidCell));
  // The new sea settles here, about 0.1 s, so the first seconds of play do not stutter.
  for (let k = 0; k < SETTLE_MAX && awakeTiles(w.fluid) > 0; k++) stepFluid(w.fluid, TICK);
  w.bus = createBus();
  w.ground = createGround();
  w.events = [];
  w.havocSince = null;
  // The bus advances first, so rings move before anything samples them.
  registerSystem(w, { name: 'hazards', step: (world) => stepBus(world.bus, world.tick + 1) });
  registerSystem(w, { name: 'ground', hash: (world, h) => hashGround(world.ground, h) });
  w.debris = createDebris();
  w.cows = createCows(w);
  registerSystem(w, { name: 'cows', step: (world) => stepCows(world.cows, world, TICK), hash: (world, h) => hashCows(world.cows, h) });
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
    step: (world) => { stepMeteors(world); stepStrikes(world); stepAircraft(world); stepTsunami(world); },
    hash: (world, h) => { hashMeteors(world, h); hashStrikes(world, h); hashTsunami(world, h); },
  });
  // Parts the structures released join the pool, then everything moves.
  registerSystem(w, { name: 'debris', step: (world) => { drainDetached(world); stepDebris(world.debris, world, TICK); }, hash: (world, h) => hashDebris(world.debris, h) });
  registerSystem(w, { name: 'fluid', step: (world) => stepFluid(world.fluid, TICK), hash: (world, h) => hashFluid(world.fluid, h) });
  registerSystem(w, { name: 'bedSync', step: syncTerrainBed });
  return w;
}

function seaFluid(terrain, spec = FLUID) {
  const f = createFluid(spec, new Float32Array(spec.n * spec.n));
  syncBed(f, terrain, { x0: 0, z0: 0, x1: FINE.n - 1, z1: FINE.n - 1 });
  fillSea(f, f.etaSea);
  return f;
}

// Terrain edits reach the fluid bed at the end of the tick.
function syncTerrainBed(world) {
  const t = world.terrain;
  if (!t.bedDirty) return;
  syncBed(world.fluid, t, t.bedDirty);
  t.bedDirty = null;
}

export function registerSystem(w, sys) {
  if (sys.step && !SYSTEM_ORDER.includes(sys.name)) throw new Error(`system "${sys.name}" steps but is not in SYSTEM_ORDER`);
  w.systems.push(sys);
  // Step-less systems sort first; the order of the rest is fixed.
  w.systems.sort((a, b) => SYSTEM_ORDER.indexOf(a.name) - SYSTEM_ORDER.indexOf(b.name));
}

export function tickWorld(w) {
  for (const sys of w.systems) if (sys.step) sys.step(w);
  w.tick += 1;
  w.time = w.tick * TICK;
}

export function hashWorld(w) {
  const parts = {};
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
