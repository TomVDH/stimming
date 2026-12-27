// All that drives in the streets: the cars, the buses and the trams. They share the junctions. Pure: no three.js here.
import { makeBuses } from './buses.ts';
import { makeCars } from './cars.ts';
import { grant } from './junctions.ts';
import { makeTrams } from './trams.ts';

export function makeTraffic(seed = 7) {
  const trams = makeTrams(seed + 4), buses = makeBuses(seed + 8), cars = makeCars(seed), met = [...cars.all, ...buses.all, ...trams.all];
  let t = 0;
  function step(dt: number) { t += dt; for (const who of [trams, buses, cars]) who.step(t, dt, met); grant(met); }
  // The scene opens on streets in use.
  for (let i = 0; i < 15 * 86; i++) step(1 / 15);
  return { cars: cars.all, buses: buses.all, trams: trams.all, step };
}
