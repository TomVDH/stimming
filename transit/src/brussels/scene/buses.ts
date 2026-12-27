// The buses: the shared city bus and bendy bus where the traffic has them, in the Brussels colours and in the Flemish ones. Nobody rides in them yet.
import { busesOf } from '../../scene/buses.ts';
import { stand, traffic } from './cars.ts';
import { V } from './light.ts';

const SETS = (['brussels', 'flemish'] as const).map(livery => busesOf(V, livery, traffic.buses.filter(b => b.livery === livery), stand));
/** Puts each bus where the traffic has it, dt seconds on. */
export function placeBuses(dt = 0) { for (const place of SETS) place(dt); }
