// The people: the crowd that walks, boards and gets off, and a few who only stand where no way leads. Pure: no three.js here.
// How many there are, and where they go, are guesses.
import { poseOn } from '../../../shared/trafficsim.js';
import { makeCrowd } from '../../../shared/diorama/crowd.js';
import type { Person, Stop as AnyStop } from '../../../shared/diorama/crowd.js';
import type { Spot } from '../../../shared/diorama/routes.js';
import { BUS as SIZE } from '../../../shared/vehicles/sizes.js';
import type { Point } from '../lines.ts';
import { within } from '../lines.ts';
import type { Bus, Kind } from './buses.ts';
import { BLOCK, LOW, stops, STREET } from './dims.ts';
import { ROUTES as WAYS } from './floors.ts';
import { ROUTES } from './lanes.ts';
import { PLATFORMS, PLAZAS } from './map.ts';
import { place, STOCK, stopOf } from './trains.ts';
import type { Train } from './trains.ts';
import type { FloorId, Walk } from './zebras.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** Puts count people on the far side of the square and by the bicycles at the left end. No way leads there yet. */
export function standers(count: number): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const way = part(i, 3) * Math.PI * 2, line = PLAZAS[1], xs = line.map(p => p[0]), zs = line.map(p => p[1]), [a, c] = [Math.min(...xs), Math.min(...zs)], below = i % 2 > 0;
    let at: Point = [BLOCK.x0 + 3 + 7 * Math.floor(part(i, 11) * 18), -40 + 70 * part(i, 61)];
    for (let t = 0; t < 40 && !below; t++) { at = [a + (Math.max(...xs) - a) * part(i, 11 + t), c + (Math.max(...zs) - c) * part(i, 61 + t)]; if (within(at, line)) break; }
    return { x: at[0], y: below ? LOW.floor : STREET.walk - 0.05, z: at[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person;
  });
}

/** How many people the place holds, and the seconds that doors take to shut before the start. */
export const PEOPLE = 420, SHUT = 5;
type Stop = AnyStop<FloorId>;
/** The door of a train lies this far from the middle of the track, and that of a bus from the middle of its way. */
const EDGE = 1.45, SIDE = 1.35;
/** How many get off, and how often a stop is a goal. */
const TRAIN = { load: 15, weight: 4 }, BUS = { load: 4, weight: 1 };
/** The platform of a track as a place to board. */
function trainStop(a: Train): Stop {
  const { track } = a, kind = track.runs.find(k => STOCK[k].stand)!, stands = { ...a, kind }, side = track.right ? 1 : -1, spots = STOCK[kind].cars.map((_, i) => place({ ...stands, s: stopOf(stands) }, i));
  const doors = STOCK[kind].cars.flatMap(({ doors, back }, i) => { const { x, z, dx, dz } = spots[i]; return doors.map((q): Point => { const u = back ? -q : q; return [x + dx * u - dz * side * EDGE, z + dz * u + dx * side * EDGE]; }); });
  const { dx, dz } = spots[1], floor: FloorId = `p${PLATFORMS.findIndex(p => p.tracks.split(', ').includes(String(track.n)))}`;
  return { floor, doors, nx: dz * side, nz: -dx * side, ...TRAIN, now: 0, stands: () => a.state === 'stand' && a.door > 0.7 ? a.wait : 0 };
}
/** One of the 17 stops of the bus station. The doors are those of the bus that stands there. */
function busStop(i: number, all: readonly Bus[]): Stop {
  const route = ROUTES.find(r => r.stop === i)!, p = poseOn(route.line, route.halt - 5, { x: 0, z: 0, dx: 1, dz: 0 }), at = (kind: Kind) => SIZE.doors[kind].filter(d => d < 12).map((d): Point => { const u = 5 - d; return [p.x + p.dx * u - p.dz * SIDE, p.z + p.dz * u + p.dx * SIDE]; });
  const doors = { bus: at('bus'), bendy: at('bendy') }, here = () => all.find(b => b.route.stop === i && !b.out && b.door > 0.7);
  return { floor: `s${i}`, get doors() { return doors[here()?.kind ?? 'bus']; }, nx: p.dz, nz: -p.dx, ...BUS, now: 0, stands: () => { const b = here(); return b ? b.wait + SHUT - 2.6 : 0; } };
}
/** Where people come in and go out: the end of the station street, the square, two ways to the town, the left end, and the racks. */
export const GATES: Spot<FloorId>[] = [
  { floor: 'hall', x: 131, z: -53 }, { floor: 'town', x: -23, z: -127.5 }, { floor: 'town', x: -54, z: -120 }, { floor: 'yard', x: BLOCK.x0 + 2, z: 78 },
  { floor: 'bikes', x: 16.3, z: -6 }, { floor: 'bikes', x: 51.3, z: -12 },
];
/** Makes the crowd. count is the most people. */
export const makePlace = (count: number, trains: readonly Train[], buses: readonly Bus[], walks: Walk[], want = PEOPLE, seed = 11) => makeCrowd<FloorId>({
  count, want, seed, routes: WAYS, walks, shut: SHUT, soft: true, plain: PEOPLE, gates: GATES, stops: [...trains.map(trainStop), ...stops().map((_, i) => busStop(i, buses))],
});
