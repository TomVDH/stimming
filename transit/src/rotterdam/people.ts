// The people: where they board, and where they come in and go out. Pure: no three.js here.
// How many there are, and where they go, are guesses.
import { makeCrowd } from '../../../shared/diorama/crowd.js';
import type { Stop as AnyStop } from '../../../shared/diorama/crowd.js';
import type { Spot } from '../../../shared/diorama/routes.js';
import { BUS as SIZE, TRAINS } from '../../../shared/vehicles/sizes.js';
import type { Walk } from '../crossings.ts';
import { onAxles } from '../driving.ts';
import type { Point } from '../lines.ts';
import { PLATFORMS } from './dims.ts';
import { FLOORS, WAYS } from './floors.ts';
import { tramPart } from './traffic.ts';
import type { Mover } from './traffic.ts';
import { place, STOCK, stopOf } from './trains.ts';
import type { Stock, Train } from './trains.ts';
import { BUSES, TRAM_ROUTES } from './ways.ts';
import type { Route } from './ways.ts';
import type { FloorId } from './zebras.ts';

/** The people of a plain hour, which the loads of the trains and the trams fit. */
export const PEOPLE = 820;
/** The seconds that the doors of a train take to shut before the start. */
export const SHUT = 5;
type Stop = AnyStop<FloorId>;
/** A door lies this far from the middle of the track or of the way. */
const EDGE = { train: 1.45, tram: 1.2, bus: 1.35 };
/** How many get off at one stop, and how often it is a goal. */
const TRAIN = { load: 16, weight: 4 }, TRAM = { load: 8, weight: 7 }, BUS = { load: 5, weight: 4 };

/** A platform as a place to board the train on it, or nothing where no train stops. */
function trainStop(a: Train): Stop[] {
  const { track } = a, kinds = [...new Set(track.runs)], z = place({ track, kind: kinds[0], s: stopOf({ track, kind: kinds[0] }) }, 1).z, side = track.right ? 1 : -1;
  if (kinds.some(k => !STOCK[k].stand)) return [];
  const i = PLATFORMS.reduce((best, p, k) => Math.min(Math.abs(p.back - z), Math.abs(p.front - z)) < Math.min(Math.abs(PLATFORMS[best].back - z), Math.abs(PLATFORMS[best].front - z)) ? k : best, 0), floor: FloorId = `p${i}`;
  const doors = Object.fromEntries(kinds.map(kind => [kind, STOCK[kind].cars.flatMap(({ doors: own, back }, c) => {
    const p = place({ track, kind, s: stopOf({ track, kind }) }, c);
    // A car that faces the rear counts its doors from the other end. Its way points back too.
    return own.map((u): Point => [p.x + p.dx * (back ? -u : u) - p.dz * side * EDGE.train, p.z + p.dz * (back ? -u : u) + p.dx * side * EDGE.train]).filter(([x, y]) => FLOORS[floor].inside(x - p.dz * side * 0.9, y + p.dx * side * 0.9));
  })])) as Record<Stock, Point[]>;
  const p = place({ track, kind: kinds[0], s: stopOf({ track, kind: kinds[0] }) }, 1);
  return [{ floor, get doors() { return doors[a.kind]; }, nx: p.dz * side, nz: -p.dx * side, ...TRAIN, now: 0, stands: () => a.state === 'stand' && a.door > 0.7 ? a.wait : 0 }];
}
/** The platform of each tram that stops, by the first letter of its way's stop. */
const HALTS: [FloorId, string[]][] = [['square', ['a to south']], ['standB', ['b to east', 'b to south']], ['standC', ['south to c']], ['east', ['east to d', 'south to d']]];
function tramStop([floor, ids]: (typeof HALTS)[number], all: readonly Mover[]): Stop {
  const r = TRAM_ROUTES.find(t => t.id === ids[0])!, { cars } = TRAINS.tram, first = tramPart(r, r.halts[0], 0);
  const doors = cars.flatMap(({ doors: own, back }, i) => { const p = tramPart(r, r.halts[0], i); return own.map((u): Point => { const q = back ? -u : u; return [p.x + p.dx * q - p.dz * EDGE.tram, p.z + p.dz * q + p.dx * EDGE.tram]; }); });
  return { floor, doors, nx: first.dz, nz: -first.dx, ...TRAM, now: 0, stands: () => { const t = all.find(b => !b.out && b.still && b.door > 0.7 && ids.includes(b.route.id)); return t ? t.wait + SHUT - 3.5 : 0; } };
}
/** Stop n of a bus way. The doors move to those of the bus that stands there. */
function busStop(r: Route, n: number, all: readonly Mover[]): Stop {
  function at(kind: 'bus' | 'bendy', s: number) {
    const front = { x: 0, z: 0, dx: 1, dz: 0 }, rear = { ...front }, mid = (SIZE.joint + SIZE.last) / 2, doors: Point[] = [];
    onAxles(r, s, SIZE.front, SIZE.axle, front);
    if (kind === 'bendy') onAxles(r, s, mid, (SIZE.last - SIZE.joint) / 2, rear);
    for (const d of SIZE.doors[kind]) {
      const p = d > SIZE.joint ? rear : front, u = (d > SIZE.joint ? mid : SIZE.front) - d, x = p.x + p.dx * u - p.dz * EDGE.bus, z = p.z + p.dz * u + p.dx * EDGE.bus;
      if (FLOORS.bus.inside(x - p.dz * 1.9, z + p.dx * 1.9)) doors.push([x, z]);
    }
    return { doors, nx: front.dz, nz: -front.dx };
  }
  const mark = at('bus', r.halts[n]);
  let open: Mover | undefined;
  const stop: Stop = { floor: 'bus', ...mark, ...BUS, now: 0, stands() {
    const b = all.find(b => b.route === r && !b.out && b.still && b.halt === n && b.door > 0.7);
    if (b !== open) { open = b; Object.assign(stop, b ? at(b.model === 'bendy' ? 'bendy' : 'bus', b.s) : mark); }
    return b ? b.wait + SHUT - 3.5 : 0;
  } };
  return stop;
}
/** Where people come in and go out: the pavements at the faces of the block, the north entrance, the far ends of the platforms, and the metro. */
export const GATES: Spot<FloorId>[] = [
  { floor: 'square', x: -9.1, z: 183 }, { floor: 'square', x: -9.1, z: 93.7 }, { floor: 'square', x: -9.1, z: 52.4 }, { floor: 'southWest', x: -9.1, z: 238.3 }, { floor: 'south', x: 172, z: 239 }, { floor: 'south', x: 167, z: 239 },
  { floor: 'hall', x: 157, z: -136 }, { floor: 'hall', x: 120, z: -136 }, { floor: 'hall', x: 176, z: -136 }, { floor: 'east', x: 249, z: 170 }, { floor: 'east', x: 249, z: 125 },
  { floor: 'metro', x: 153, z: 69 }, { floor: 'metro', x: 161, z: 69 }, { floor: 'metro', x: 193, z: 136 }, { floor: 'metro', x: 84, z: 78 },
  ...[1, 2, 3, 4, 5].map((i): Spot<FloorId> => ({ floor: `p${i}`, x: -9, z: (PLATFORMS[i].back + PLATFORMS[i].front) / 2 + 1.5 })),
];
/** Makes the crowd. count is the most people, and want how many are there now. */
export const makePlace = (count: number, trains: readonly Train[], buses: readonly Mover[], trams: readonly Mover[], walks: Walk[], want = PEOPLE, seed = 11) => makeCrowd<FloorId>({
  count, want, seed, routes: WAYS, walks, shut: SHUT, soft: true, plain: PEOPLE, gates: GATES,
  stops: [...trains.flatMap(trainStop), ...HALTS.map(h => tramStop(h, trams)), ...BUSES.flatMap(r => r.halts.map((_, n) => busStop(r, n, buses)))],
});
