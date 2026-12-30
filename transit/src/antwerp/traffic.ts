// All that drives in the streets and in the tram tunnels, in one step. Pure: no three.js here.
import { LONG } from '../../../shared/vehicles/sizes.js';
import { makeBuses, NEAR as BUS_NEAR, ROUTES } from './buses.ts';
import { CAR_WAYS, makeCars, NEAR as CAR_NEAR } from './cars.ts';
import { makeCyclists, RIDES } from './cyclists.ts';
import { grant, plan } from './passes.ts';
import type { Mover } from './passes.ts';
import { HALF, LINES, LONG as TRAM, makeTrams, NEAR as TRAM_NEAR, STREET_LINES } from './trams.ts';
import type { LineId } from './trams.ts';

const TRAMS = STREET_LINES.map(id => LINES[id]);
/** All ways in the street. Each knows where it meets the others. */
export const LANES = [...TRAMS, ...ROUTES, ...CAR_WAYS, ...RIDES];
plan(LANES, l => l.id in LINES ? { long: TRAM, half: HALF, near: TRAM_NEAR } : l.id.startsWith('bike') ? { long: 1.8, half: 0.32, near: 0 } : l.id.startsWith('car') ? { long: LONG.van, half: 0.98, near: CAR_NEAR } : { long: LONG.bendy, half: 1.28, near: BUS_NEAR });

export function makeTraffic(seed = 23) {
  const trams = makeTrams(seed), buses = makeBuses(seed + 1), cars = makeCars(seed + 2), cyclists = makeCyclists(seed + 3), street = (id: LineId) => STREET_LINES.includes(id);
  let t = 0;
  /** All in the road now. A cyclist rides on the paths, and crosses the road only when it has the way. */
  const inStreet = (): Mover[] => [...trams.all.filter(a => !a.out && street(a.route.id)), ...buses.all.filter(a => !a.out), ...cars.all.filter(a => !a.out)];
  return {
    trams, buses, cars, cyclists,
    /** Sets how busy it is, 0 to 1. */
    set busy(v: number) { trams.busy = buses.busy = cars.busy = cyclists.busy = v; },
    /** Moves all on by dt seconds. */
    step(dt: number) {
      t += dt;
      grant([...trams.all.filter(a => street(a.route.id)), ...buses.all, ...cars.all, ...cyclists.all]);
      const met = inStreet();
      trams.step(t, dt, met);
      buses.step(t, dt, met);
      cars.step(t, dt, met);
      cyclists.step(t, dt);
    },
  };
}
