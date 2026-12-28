// The people of the place: where they board, where they come in and go out, and who rides. Pure: no three.js here.
import { makeCrowd } from '../../../shared/diorama/crowd.js';
import type { Stop as AnyStop } from '../../../shared/diorama/crowd.js';
import type { Spot as AnySpot } from '../../../shared/diorama/routes.js';
import { COACH, TRAINS } from '../../../shared/vehicles/sizes.js';
import { beside, BLOCK, path, within } from './dims.ts';
import { BROADWAY, DRIVE, EAST, pose, ROUTES as BUSES, WEST } from './lanes.ts';
import type { RouteId } from './lanes.ts';
import { STATION } from './map.ts';
import type { Point } from './map.ts';
import { besideKerb, ROUTES } from './routes.ts';
import type { FloorId } from './routes.ts';
import { roomy, through } from './shelters.ts';
import { grid } from './south.ts';
import type { Road } from './traffic.ts';
import { place } from './trains.ts';
import type { Train } from './trains.ts';

type Stop = AnyStop<FloorId>;
type Spot = AnySpot<FloorId>;
const { cars } = TRAINS.metro;
/** The doors are shut this long before a train or a bus starts. */
const SHUT = 3.6;
/** How many get off a train at one platform, and how often it is a goal. */
const LOAD = { upper: 15, lower: 20 }, WEIGHT = { upper: 3, lower: 5 };
/** The platforms' edge lies this far from the middle of a track. */
const EDGE = 1.42;

/** The stops of a train: one for each side that opens. */
function trainStops(a: Train): Stop[] {
  const { id, right, left, stop } = a.track, low = id.startsWith('lower'), spots = cars.map((_, i) => place({ ...a, s: stop }, i));
  return [1, -1].filter(n => n > 0 ? right : left).map(n => {
    const doors = cars.flatMap((car, i) => { const p = spots[i], h = Math.hypot(p.dx, p.dz), [dx, dz] = [p.dx / h, p.dz / h]; return car.doors.map((q): Point => { const u = car.back ? -q : q; return [p.x + dx * u - dz * n * EDGE, p.z + dz * u + dx * n * EDGE]; }); });
    const p = spots[1], h = Math.hypot(p.dx, p.dz), floor: FloorId = low ? 'lower' : within([p.x - p.dz / h * n * 4, p.z + p.dx / h * n * 4], STATION.outer) ? 'east' : 'west';
    return { floor, doors, nx: p.dz / h * n, nz: -p.dx / h * n, load: low ? LOAD.lower : LOAD.upper, weight: low ? WEIGHT.lower : WEIGHT.upper, now: 0, stands: () => a.state === 'stand' && a.door > 0.7 ? a.wait : 0 };
  });
}
/** Each bus stop: its corner, how many get off, and how often it is a goal. Nobody boards where the fast bus ends. */
const AT: Record<RouteId, [FloorId, number, number]> = { east: ['market', 5, 2], west: ['station', 5, 2], north: ['station', 9, 2], south: ['south', 9, 2], ends: ['station', 24, 0], starts: ['station', 0, 5] };
function busStop(id: RouteId, road: Road['all']): Stop {
  const { way, bus, halt } = BUSES[id], [floor, load, weight] = AT[id], p = { x: 0, z: 0, dx: 1, dz: 0 };
  const doors = (bus === 'trolley' ? COACH.solo : COACH.bendy).doors.map(d => besideKerb(pose(way, halt - d, p), 0));
  pose(way, halt - 4, p);
  return { floor, doors, nx: p.dz, nz: -p.dx, load, weight, now: 0, stands: () => { const a = road.find(b => b.route === id && !b.out && b.door > 0.7); return a ? a.wait + SHUT - 2 : 0; } };
}
/** The middle of a pavement at s metres along a street, off metres to the right of its middle line. It is the last point of it on the block, on the way from s on by step. */
function gate(floor: FloorId, line: readonly Point[], off: number, s: number, step: number): Spot {
  const l = path(beside(line, off));
  for (let u = s; u > 0 && u < l.long; u += step) { const { x, z } = l.at(u); if (ROUTES.free(floor, x, z) && x > BLOCK.x0 + 1.2 && x < BLOCK.x1 - 1.2 && z < BLOCK.front - 1.2 && z > -68) return { floor, x, z }; }
  throw new Error(`No gate on ${floor}`);
}
/** Where people come in and go out: the ends of the pavements. */
export const GATES: Spot[] = [
  gate('station', DRIVE, -11.4, 60, 1), gate('station', WEST, 6.8, 10, 1), gate('shops', DRIVE, 11.4, 80, 1), gate('shops', BROADWAY, -12.6, 40, 1),
  gate('south', BROADWAY, 13, 30, 1), gate('south', DRIVE, 12, 310, -1), gate('market', DRIVE, -8.4, 310, -1), gate('market', EAST, 6.8, 140, -1),
  // The pavement of 10th Avenue, to the east.
  gate('market', [grid(-4, 80.4), grid(80, 80.4)], 0, 83, -1),
];
/** The doors of the buses at their stops, by the floor where people wait for them. */
const DOORS = (Object.keys(AT) as RouteId[]).map(id => busStop(id, []));
/** True where nobody would have to walk through a shelter to the nearest door. People go straight to it when a bus opens. */
export function clearToDoor(floor: FloorId, x: number, z: number) {
  const all = DOORS.flatMap(s => s.floor === floor ? s.doors : []);
  if (!all.length) return true;
  const to = all.reduce((m, q) => Math.hypot(q[0] - x, q[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? q : m);
  return Math.hypot(to[0] - x, to[1] - z) > 9 || !through([x, z], to);
}
const PLACES: typeof ROUTES = { ...ROUTES, free: (floor, x, z) => ROUTES.free(floor, x, z) && roomy([x, z]) && clearToDoor(floor, x, z) };
/** Makes the crowd. count is the most people, and want how many are there. */
export const makePlace = (count: number, trains: Train[], road: Road, want = count * 0.78, seed = 11) => makeCrowd<FloorId>({
  count, want, seed, routes: PLACES, walks: road.walks, shut: SHUT, soft: true, plain: 340, gates: GATES,
  stops: [...trains.flatMap(trainStops), ...(Object.keys(AT) as RouteId[]).map(id => busStop(id, road.all))],
});
