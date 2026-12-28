// The hub's stops and gates, for the shared diorama crowd. Pure: no three.js here.
import { BAYS, DOOR, FAR_BACK, RING, SQUARE, STATION, STRIP, SUB, SUBWAY } from './dims.ts';
import type { PathId } from './lanes.ts';
import { longOf, midsOf, STOCK } from './rail.ts';
import type { Train } from './rail.ts';
import { ROUTES } from './routes.ts';
import type { FloorId } from './routes.ts';
import { BUS, HALT } from './traffic.ts';
import type { Road, Vehicle } from './traffic.ts';
import { makeCrowd as crowd } from '../../shared/diorama/crowd.js';
import type { Stop as AnyStop } from '../../shared/diorama/crowd.js';
import type { Spot as AnySpot } from '../../shared/diorama/routes.js';

type Stop = AnyStop<FloorId>;
type Spot = AnySpot<FloorId>;

const PLATFORM: { floor: FloorId; edge: number; n: 1 | -1 }[] = [
  { floor: 'island', edge: STRIP.island[1], n: -1 }, { floor: 'hall', edge: STRIP.fore[0], n: 1 },
  { floor: 'station1', edge: STATION.platforms[0][0], n: 1 }, { floor: 'station1', edge: STATION.platforms[0][1], n: -1 },
  { floor: 'station2', edge: STATION.platforms[1][0], n: 1 }, { floor: 'station2', edge: STATION.platforms[1][1], n: -1 },
  { floor: 'station3', edge: STATION.platforms[2][0], n: 1 }, { floor: 'station3', edge: STATION.platforms[2][1], n: -1 },
  ...(SUBWAY ? [{ floor: 'aNear', edge: 0, n: -1 }, { floor: 'aFar', edge: 0, n: 1 }, { floor: 'bNear', edge: 0, n: -1 }, { floor: 'bFar', edge: 0, n: 1 }] as const : []),
  { floor: 'standNear', edge: SQUARE.trams[0], n: -1 }, { floor: 'standFar', edge: SQUARE.trams[1], n: 1 },
];
// How many people get off each kind, and how often it is a goal.
const LOAD = { tram: [14, 3], train: [26, 3], ic: [24, 3], hst: [0, 0], double: [32, 3], sub: [22, 3] } as const;
function railStop(a: Train, i: number): Stop {
  const { track: t } = a, p = PLATFORM[i], [load, weight] = LOAD[t.kind];
  // Across the track, to the viewer. Only the subway lies askew.
  const c = Math.abs(t.dx), s = t.dz * Math.sign(t.dx), nx = -s * p.n, nz = c * p.n;
  const off = t.kind === 'sub' ? SUB.edge - SUB.track : Math.abs(p.edge - t.z);
  const doors: [number, number][] = [];
  const mids = midsOf(t.kind);
  STOCK[t.kind].cars.forEach((car, i) => car.doors.forEach(q => {
    const u = t.stop + longOf(t.kind) / 2 - mids[i] + q;
    doors.push([t.x + t.dx * u - nx * off, t.z + t.dz * u - nz * off]);
  }));
  return { floor: p.floor, doors, nx, nz, load, weight, stands: () => a.door > 0.7 ? a.wait : 0, now: 0 };
}
const busStop = (all: Vehicle[], path: PathId, floor: FloorId, xs: number[], z: number, nz: number): Stop =>
  ({ floor, doors: xs.map(x => [x, z]), nx: 0, nz, load: 7, weight: 2, now: 0, stands: () => Math.max(0, ...all.filter(v => v.path === path && v.door > 0.7).map(v => v.wait)) });

/** The square's six bus stops. */
const bays = (all: Vehicle[]): Stop[] => (['near', 'far'] as const).flatMap(kerb => BAYS[kerb].map(({ front, long }, i) => {
  const near = kerb === 'near', dir = near ? 1 : -1;
  return busStop(all, `${kerb}${i + 1}` as PathId, near ? 'hall' : 'plaza', BUS.doors[long === 18 ? 'bendy' : 'bus'].map(d => front - dir * d), near ? SQUARE.busOut[0] : SQUARE.busIn[1], -dir);
}));

// The middle of the pavement past the station's front.
const FRONT = SQUARE.fore[1] + SQUARE.side / 2;
// The middle of the pavement past the plaza.
const BACK = SQUARE.busIn[1] - SQUARE.side / 2;
// Where people come in from the dark and go out to it.
const GATES: Spot[] = [{ floor: 'pavement', x: 91, z: 17.4 }, { floor: 'pavement', x: -27.5, z: 67 }, { floor: 'hall', x: 91, z: -19.5 }, { floor: 'hall', x: 91, z: FRONT },
  { floor: 'plaza', x: 91, z: BACK }, { floor: 'plaza', x: RING.x + RING.half + 2, z: FAR_BACK + 4 }, { floor: 'westPlaza', x: -91, z: BACK }, { floor: 'westBack', x: -91, z: FRONT }];
const WEST: Spot[][] = [
  [{ floor: 'westBack', x: -91, z: -19.5 }, { floor: 'westBack', x: -91, z: FRONT }],
  [{ floor: 'westFront', x: -91, z: 17.4 }, { floor: 'westFront', x: -52.5, z: 67 }],
];
/** The crowd. count is the most people, and want how many the hub holds now. */
export const makeCrowd = (count: number, trains: Train[], { all: road, walks }: Pick<Road, 'all' | 'walks'>, seed = 5, want = count * 0.8) => crowd<FloorId>({
  count, want, seed, walks, routes: ROUTES, gates: GATES, passers: WEST, shut: DOOR.shut,
  // The loads above fit a hub with this many people.
  plain: 700,
  stops: [
    // Nobody waits for the express.
    ...trains.map(railStop).filter(s => s.weight), ...bays(road),
    busStop(road, 'eastKerb', 'pavement', BUS.doors.bus.map(d => HALT.east - d), STRIP.pavement[1], -1),
    busStop(road, 'westKerb', 'island', BUS.doors.bendy.map(d => HALT.west + d), STRIP.island[0], 1),
  ],
});
