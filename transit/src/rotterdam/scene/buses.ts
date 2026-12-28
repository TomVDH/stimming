// The buses: the shared city bus and bendy bus where the traffic has them, with those who ride in them.
import { busesOf } from '../../scene/buses.ts';
import { stand, traffic } from './cars.ts';
import { V } from './light.ts';

export const buses = busesOf(V, 'flemish', traffic.buses.map(of => ({ of, kind: of.model === 'bendy' ? 'bendy' as const : 'bus' as const, get out() { return of.out; }, get v() { return of.v; }, get a() { return of.a; }, get door() { return of.door; } })), (at, { of }, mid, axle) => stand(at, of, mid, axle));

