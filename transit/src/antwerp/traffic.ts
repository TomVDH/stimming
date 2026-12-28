// All that drives in the streets and in the tram tunnels, in one step. Pure: no three.js here.
import { LONG } from '../../../shared/vehicles/sizes.js';
import { makeBuses, ROUTES } from './buses.ts';
import { grant, plan } from './passes.ts';
import type { Mover } from './passes.ts';
import { LINES, LONG as TRAM, makeTrams, STREET_LINES } from './trams.ts';
import type { LineId } from './trams.ts';

const TRAMS = STREET_LINES.map(id => LINES[id]);
/** All ways in the street. Each knows where it meets the others. */
export const LANES = [...TRAMS, ...ROUTES];
plan(LANES, l => l.id in LINES ? TRAM : LONG.bendy);

export function makeTraffic(seed = 23) {
  const trams = makeTrams(seed), buses = makeBuses(seed + 1), street = (id: LineId) => STREET_LINES.includes(id);
  let t = 0;
  /** All who are in the street now. */
  const inStreet = (): Mover[] => [...trams.all.filter(a => !a.out && street(a.route.id)), ...buses.all.filter(a => !a.out)];
  return {
    trams, buses,
    /** Sets how busy it is, 0 to 1. */
    set busy(v: number) { trams.busy = buses.busy = v; },
    /** Moves all on by dt seconds. */
    step(dt: number) {
      t += dt;
      grant([...trams.all.filter(a => street(a.route.id)), ...buses.all]);
      const met = inStreet();
      trams.step(t, dt, met);
      buses.step(t, dt, met);
    },
  };
}
