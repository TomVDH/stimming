// The cars: they drive through the tunnel, over the square and round the car park. Pure: no three.js here.
// How many there are is a guess. The Tangent carries 20,000 a day, says the city, which is about one car each four seconds in the day.
import { block, chance, comeIn, follow, lampAt } from '../../../shared/trafficsim.js';
import type { Ahead, Driver, Lamp } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { clear, look } from '../sight.ts';
import { paceAt } from '../ways.ts';
import { heed, partsOf } from '../crossings.ts';
import type { Part, Walk } from '../crossings.ts';
import { ZEBRAS } from './zebras.ts';
import { LANES } from './streets.ts';
import type { Group, Lane } from './streets.ts';

/** The share of each kind, of a hundred: hatchbacks are the most common here. */
const MIX = { hatch: 30, estate: 24, small: 16, sedan: 12, van: 10, evhatch: 8 } as const;
export type Kind = keyof typeof MIX;
export const KINDS = Object.keys(MIX) as Kind[];
/** The cars of each place. */
export const CARS = { tunnel: 17, square: 9, park: 3 } as const;
/** The lights: seconds of green for each group in turn, then yellow, then red for all. */
const PLAN = { turns: ['west', 'north', 'east'] as const, green: { west: 13, north: 11, east: 9 } as Record<Group, number>, yellow: 3, clear: 4 };
export const lamp = (group: Group, t: number): Lamp => lampAt(PLAN, group, t);
const EYES = { sight: 40, near: 1.7, step: 1.6 }, COMES = 6, LOOK = 4;

/** One car. paint is its colour, 0 to 1. path is the name of its lane. runs is true when it is too near to stop at the lights. */
export interface Car extends Driver { kind: Kind; place: keyof typeof CARS; paint: number; route: Lane; path: string; out: boolean; passed: number; runs: boolean; wait: number; parts: Part[] }
/** The crossings on each street. */
const PARTS = new Map(LANES.map(l => [l, l.place === 'square' ? partsOf(ZEBRAS, l.spots, 1) : []]));

export function makeCars(seed = 11, walks: Walk[] = []) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, all: Car[] = [];
  let t = 0;
  // Each kind gets its share of the cars, in a mixed order.
  const pool: Kind[] = Array.from({ length: CARS.tunnel + CARS.square + CARS.park }, (_, i) => { let n = (i * 37 + 11) % 100; return KINDS.find(k => (n -= MIX[k]) < 0)!; });
  for (const place of ['tunnel', 'square', 'park'] as const) for (let i = 0; i < CARS[place]; i++) {
    const kind = pool.pop()!, route = LANES.filter(l => l.place === place)[place === 'park' ? i : 0];
    all.push({ kind, place, paint: next(), route, path: '', s: 0, v: 0, a: 0, keen: 0.88 + 0.2 * next(), think: 0, long: LONG[kind], out: place !== 'park', passed: 0, runs: false, wait: place === 'tunnel' ? 0.7 * i : 1.6 * i, parts: PARTS.get(route)! });
  }
  const groups = { tunnel: all.filter(a => a.place === 'tunnel'), square: all.filter(a => a.place === 'square'), park: all.filter(a => a.place === 'park') };
  /** Sends a car in on a lane at random, when the start of the lane is free. */
  function enter(a: Car): boolean {
    let n = next() * 100;
    a.route = LANES.filter(l => l.place === a.place).find(l => (n -= l.share) < 0) ?? LANES[0];
    a.path = a.route.id;
    a.parts = PARTS.get(a.route)!;
    a.s = 0;
    look(a, groups[a.place], ahead, EYES);
    if (ahead.gap < 13) return false;
    Object.assign(a, { v: comeIn(ahead, MOVES[a.kind], a.route.top), a: 0, out: false, passed: 0, runs: false });
    return true;
  }
  /** True while the hour wants this car. The first ones of each place run at every hour. */
  const wanted = (a: Car) => groups[a.place].indexOf(a) < Math.max(1, api.busy * groups[a.place].length);
  function move(a: Car, dt: number) {
    if (a.out) {
      a.wait -= dt;
      if (a.wait <= 0 && (!wanted(a) || !enter(a))) a.wait = 1;
      return;
    }
    const { route } = a, k = MOVES[a.kind], own = groups[a.place], give = route.gives[a.passed];
    look(a, own, ahead, EYES);
    heed(a, walks, ahead);
    if (route.light) {
      const line = route.light.at - a.s, state = lamp(route.light.group, t);
      if (line > 0) {
        // One that can no longer stop with ease goes through on yellow.
        a.runs = state !== 'red' && a.v * a.v > 2 * 2.6 * line || a.runs && a.v > 2;
        if (state !== 'green' && !a.runs) block(ahead, line + 0.6);
      }
    }
    if (give) {
      const d = give.s - a.s;
      if (d < LOOK && clear(a, give, own, 1.6, b => Math.max(9, b.v * COMES), b => b.route === route, 2.6)) a.passed++; else block(ahead, Math.max(0.05, d + 0.6));
    }
    follow(a, ahead, k, paceAt(route, a.s, route.top, k, a.keen), dt, next);
    if (route.round) { if (a.s > route.long) a.s -= route.long; } else if (a.s - a.long > route.long) { a.out = true; a.wait = (a.place === 'tunnel' ? 2 : 5) * (0.4 + 1.6 * next()); }
  }
  groups.park.forEach((a, i) => { a.path = a.route.id; a.s = 40 + 130 * i; a.v = 3; });
  // The place opens with the tunnel and the square in use.
  const api = { all, /** The share of the cars that drive, 0 to 1. */ busy: 1, step(dt: number) { t += dt; for (const a of all) move(a, dt); }, lamp: (g: Group) => lamp(g, t) };
  for (let i = 0; i < 30 * 40; i++) api.step(1 / 30);
  return api;
}
