// The buses: the shared city bus and bendy bus where the traffic has them, in the Brussels colours and in the Flemish ones, with those who ride in them.
import { busesOf } from '../../scene/buses.ts';
import type { Ride } from '../../scene/riders.ts';
import { stand, traffic } from './cars.ts';
import { V } from './light.ts';

const SETS = (['brussels', 'flemish'] as const).map(livery => busesOf(V, livery, traffic.buses.filter(b => b.livery === livery), stand));
/** Puts each bus where the traffic has it, dt seconds on. */
export function placeBuses(dt = 0) { for (const s of SETS) s.place(dt); }
export const BUS_PLACES = SETS.reduce((sum, s) => sum + s.seats, 0);
/** Calls put for each person in a bus. */
export function busRiders(put: Ride) { let first = 0; for (const s of SETS) { const from = first; s.riders((k, ...at) => put(from + k, ...at)); first += s.seats; } }
