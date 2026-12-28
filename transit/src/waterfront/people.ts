// The people of the place: where they board and get off, where they come in, and how many. Pure: no three.js here.
// How many there are, and where they go, are guesses.
import { makeCrowd } from '../../../shared/diorama/crowd.js';
import type { Stop as AnyStop } from '../../../shared/diorama/crowd.js';
import type { Spot } from '../../../shared/diorama/routes.js';
import { COACH, SHIPS } from '../../../shared/vehicles/sizes.js';
import type { Point } from '../lines.ts';
import { moored, SLIPS } from './dims.ts';
import { HOME, openFor } from './ferry.ts';
import { ROUTES } from './floors.ts';
import type { FloorId } from './floors.ts';
import { STOPS } from './lanes.ts';
import type { StopId } from './lanes.ts';
import { kerbAt } from './stops.ts';
import type { Road } from './traffic.ts';
import { ROUTES as BUSES } from './lanes.ts';
import { commuterDoors, MAINS, metroDoors, standsAt } from './trains.ts';
import type { makeCommuter } from './trains.ts';

type Stop = AnyStop<FloorId>;
/** Doors shut this long before a train, a bus or the ferry starts. */
const SHUT = 3.6;
/** The people of a plain hour, which the loads fit. */
export const PLAIN = 300;
/** How many get off, and how often a stop is a goal. */
const LOAD = { metro: 26, commuter: 60, ferry: 60, bus: 7 }, WEIGHT = { metro: 6, commuter: 2, ferry: 3, bus: 2 };
/** The unit vector from a platform to its doors, across a line of doors. to is a point on the platform's side. */
function across(doors: readonly Point[], from: Point): { nx: number; nz: number } {
  const [a, b] = [doors[0], doors[doors.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, d = Math.sign((a[0] - from[0]) * nx + (a[1] - from[1]) * nz);
  return { nx: nx * d, nz: nz * d };
}
/** The clocks of all that people board. */
export interface Clocks { metro: () => number; ferry: () => number; commuter: ReturnType<typeof makeCommuter>; road: Road }
function stopsOf({ metro, ferry, commuter, road }: Clocks): Stop[] {
  const now = 0, [off, on] = [metroDoors(false), metroDoors(true)], mid: Point = [-56, 26.5];
  const bus = (id: StopId): Stop => {
    // Both kinds of bus have their front door at the same place.
    const kinds = { trolley: COACH.solo.doors, trolleyBendy: COACH.bendy.doors }, here = () => road.buses.find(b => !b.out && b.line && BUSES[b.line].stop === id && b.door > 0.7), at = (d: number): Point => { const { x, z } = kerbAt(id, d); return [x, z]; }, all = { trolley: kinds.trolley.map(at), trolleyBendy: kinds.trolleyBendy.map(at) }, { dx, dz } = kerbAt(id, 4);
    return { floor: 'station', get doors() { return all[here()?.kind as keyof typeof all ?? 'trolley']; }, nx: dz, nz: -dx, load: LOAD.bus, weight: WEIGHT.bus, now, stands: () => { const b = here(); return b ? b.wait + SHUT - 2 : 0; } };
  };
  const train = (k: number): Stop => {
    const doors = commuterDoors(k), a = commuter.all[k];
    // In the morning people get off, and in the afternoon they get on.
    return { floor: 'coach', doors, ...across(doors, [0, 15.3]), get load() { return commuter.service === 'arrive' ? LOAD.commuter : 0; }, weight: WEIGHT.commuter, now, stands: () => a.state === 'stand' && a.door > 0.7 ? a.wait - 2 : 0 };
  };
  const { doors, wide } = SHIPS.ferry, [x, z] = moored(SLIPS[HOME]), [u, v] = SLIPS[HOME].way;
  // The people leave on the west side, and board from the middle of the pier.
  const ship = (side: 1 | -1): Stop => ({ floor: 'pier', doors: doors.map((s): Point => [x + u * s - v * side * (wide / 2 + 0.1), z + v * s + u * side * (wide / 2 + 0.1)]), nx: v * side, nz: -u * side, load: side < 0 ? LOAD.ferry : 0, weight: side < 0 ? 0 : WEIGHT.ferry, now, stands: () => side < 0 ? openFor(ferry()).off : openFor(ferry()).on });
  return [
    ...STOPS.map(bus),
    { floor: 'metro', doors: off, ...across(off, mid), load: LOAD.metro, weight: 0, now, stands: () => standsAt(metro()).off },
    { floor: 'metro', doors: on, ...across(on, mid), load: 0, weight: WEIGHT.metro, now, stands: () => standsAt(metro()).on },
    ...MAINS.map((_, k) => train(k)), ship(1), ship(-1),
  ];
}
/** Where people come in and go out: the ends of the pavements, of the plaza and of both platforms. */
export const GATES: Spot<FloorId>[] = [
  { floor: 'station', x: -63.5, z: 60 }, { floor: 'station', x: 86, z: 106.5 }, { floor: 'station', x: -63.5, z: -12 }, { floor: 'towers', x: -63.5, z: 84 }, { floor: 'towers', x: 7.8, z: 113.5 },
  { floor: 'corner', x: 25.5, z: 113.5 }, { floor: 'corner', x: 44, z: 113 }, { floor: 'metro', x: -63.6, z: 26.2 },
];
/** Makes the crowd. count is the most people, and want how many are there. */
export function makePlace(count: number, clocks: Clocks, want = PLAIN, seed = 11) {
  // Nobody goes down to the commuter train while none leaves.
  const routes: typeof ROUTES = { ...ROUTES, route: (a, b) => b.floor === 'coach' && clocks.commuter.service !== 'leave' ? null : ROUTES.route(a, b) };
  return makeCrowd<FloorId>({ count, want, seed, routes, walks: clocks.road.walks, shut: SHUT, soft: true, plain: PLAIN, gates: GATES, stops: stopsOf(clocks) });
}
