// All that drives in the streets: the cars, the buses and the trams. They share the junctions. Pure: no three.js here.
import { lookOut, makeWalks } from '../crossings.ts';
import type { Rolls, Walk } from '../crossings.ts';
import { makeBuses } from './buses.ts';
import { makeCars } from './cars.ts';
import { grant } from './junctions.ts';
import { makeTrams } from './trams.ts';
import { WAITS, ZEBRAS } from './zebras.ts';

/** walks are the crossings: those who drive let people go there. */
export function makeTraffic(seed = 7, walks: Walk[] = makeWalks(ZEBRAS.length)) {
  const trams = makeTrams(seed + 4, walks), buses = makeBuses(seed + 8, walks), cars = makeCars(seed, walks), met = [...cars.all, ...buses.all, ...trams.all];
  // The same people see all of them at the crossings.
  const rolls = met.map((a): Rolls => ({ get s() { return a.s; }, get v() { return a.v; }, get long() { return a.long; }, get out() { return a.out; }, get parts() { return a.route.parts; }, get still() { return 'still' in a && !!a.still; }, rail: a.long > 20 }));
  let t = 0;
  function step(dt: number) { t += dt; lookOut(walks, rolls, dt, WAITS); for (const who of [trams, buses, cars]) who.step(t, dt, met); grant(met); }
  // The scene opens on streets in use.
  for (let i = 0; i < 15 * 86; i++) step(1 / 15);
  /** Sets the share of all that drives, 0 to 1. */
  const busy = (n: number) => { cars.busy = buses.busy = trams.busy = n; };
  return { cars: cars.all, buses: buses.all, trams: trams.all, walks, step, busy };
}
