// The people: where they board, where they come in and go out, and a few who only stand where no way leads. Pure: no three.js here.
// How many there are, and where they go, are guesses.
import { makeCrowd } from '../../../shared/diorama/crowd.js';
import type { Person, Stop as AnyStop } from '../../../shared/diorama/crowd.js';
import type { Spot } from '../../../shared/diorama/routes.js';
import { BUS as SIZE } from '../../../shared/vehicles/sizes.js';
import type { Walk } from '../crossings.ts';
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { ROUTES as BUSES } from './buses.ts';
import type { Bus, Kind } from './buses.ts';
import { BLOCK, DECK, DEEP, lineAt, lowOf } from './dims.ts';
import type { Level } from './dims.ts';
import { onAxles } from './drive.ts';
import { FLOORS, WAYS } from './floors.ts';
import { PLATFORMS, STANDS } from './map.ts';
import { place, STOCK, stopOf } from './trains.ts';
import type { OnWay, Stock, Train } from './trains.ts';
import { LINES } from './trams.ts';
import type { LineId, Tram } from './trams.ts';
import type { FloorId } from './zebras.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** The height of the floor on a platform under the street: the metro's side is high, and the tram's side low. */
export const standY = (level: Level, p: Point) => lineAt(level, p) === 'metro' ? DEEP[level] : lowOf(level);
/** Puts count people where no stairs lead yet: on the narrow platforms under the street, and on that of track 21. */
export function standers(count: number): Person[] {
  const last = PLATFORMS[PLATFORMS.length - 1], sides: { level?: Level; line: Point[] }[] = [...STANDS.filter(s => Math.max(...s.line.map(p => p[0])) - Math.min(...s.line.map(p => p[0])) < 8), last];
  return Array.from({ length: count }, (_, i) => {
    const { level, line } = sides[i % sides.length], way = part(i, 3) * Math.PI * 2, xs = line.map(p => Math.max(BLOCK.x0 + 1, p[0])), zs = line.map(p => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs);
    let at: Point = [0, 0];
    for (let t = 0; t < 90; t++) { at = [Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * part(i, 11 + t), z0 + (z1 - z0) * part(i, 71 + t)]; if ([[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([u, v]) => within([at[0] + u, at[1] + v], line))) break; }
    return { x: at[0], y: level ? standY(level, at) : DECK.platform, z: at[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person;
  });
}

/** The people of a plain hour, which the loads of the trains and the buses fit, and the seconds that doors take to shut before the start. */
export const PEOPLE = 640, SHUT = 5;
type Stop = AnyStop<FloorId>;
/** The door of a train lies this far from the middle of its track, that of a tram a little less, and that of a bus from the middle of its way. */
const EDGE = { train: 1.45, tram: 1.2, bus: 1.35 };
/** How many get off at one stop, and how often it is a goal. */
const TRAIN = { load: 14, weight: 3 }, METRO = { load: 16, weight: 6 }, TRAM = { load: 8, weight: 7 }, BUS = { load: 5, weight: 3 };
/** The doors of a train or a tram that stands at s, on its right side or its left one, where the floor has room for people. */
function doorsOf(floor: FloorId, a: OnWay, side: 1 | -1, edge: number): Point[] {
  return STOCK[a.kind].cars.flatMap(({ doors, back }, i) => { const { x, z, dx, dz } = place(a, i); return doors.map((q): Point => { const u = back ? -q : q; return [x + dx * u - dz * side * edge, z + dz * u + dx * side * edge]; }).filter(([u, v]) => FLOORS[floor].inside(u - dz * side * 0.9, v + dx * side * 0.9)); });
}
/** A platform as a place to board: a train on it, by its kind. */
function trainStop(a: Train): Stop[] {
  const { track } = a, { n, under, runs } = track, level = track.y > -13 ? 'upper' : 'lower', metro = runs.includes('metro');
  const i = PLATFORMS.findIndex((p, k) => k > 1 && p.tracks.split(', ').includes(String(n))), floor: FloorId = under ? `${level}${metro ? 'Metro' : 'Tram'}` : `p${i}`;
  // Under the street the wide platform lies between the metro and the trams.
  if (i === PLATFORMS.length - 1) return [];
  const p = place({ track, kind: runs[0], s: stopOf({ track, kind: runs[0] }) }, 1), side = under ? (-p.dz * (-17 - p.x) > 0 ? 1 : -1) : track.right ? 1 : -1;
  const doors = Object.fromEntries([...new Set(runs)].map(kind => [kind, doorsOf(floor, { track, kind, s: stopOf({ track, kind }) }, side, EDGE.train)])) as Record<Stock, Point[]>;
  if (runs.some(k => !doors[k].length)) return [];
  return [{ floor, get doors() { return doors[a.kind]; }, nx: p.dz * side, nz: -p.dx * side, ...(under ? METRO : TRAIN), now: 0, stands: () => a.state === 'stand' && a.door > 0.7 ? a.wait : 0 }];
}
/** A platform of the trams in the covered street. ids are the ways that stop there. */
function tramStop(floor: FloorId, ids: readonly LineId[], all: readonly Tram[]): Stop {
  const line = LINES[ids[0]], a: OnWay = { track: line.track, kind: 'tram', s: line.halt }, p = place(a, 1);
  return { floor, doors: doorsOf(floor, a, 1, EDGE.tram), nx: p.dz, nz: -p.dx, ...TRAM, now: 0, stands: () => { const t = all.find(b => !b.out && b.still && b.door > 0.7 && ids.includes(b.path) && Math.abs(b.s - LINES[b.path].halt) < 90 && (b.path !== 'loop' || b.calls.length === 1)); return t ? t.wait : 0; } };
}
/** Only six stops have a pavement that people can reach. */
const STOPS: Record<string, FloorId> = { 'covered south': 'station', 'covered middle': 'station', 'covered to town': 'station', 'town to west': 'mid', 'town to hotel': 'back', 'hotel to town': 'north' };
function busStop(id: string, floor: FloorId, all: readonly Bus[]): Stop {
  const r = BUSES.find(b => b.id === id)!;
  function at(kind: Kind, s: number) {
    const front = { x: 0, z: 0, dx: 1, dz: 0 }, rear = { ...front }, mid = (SIZE.joint + SIZE.last) / 2;
    onAxles(r, s, SIZE.front, SIZE.axle, front);
    if (kind === 'bendy') onAxles(r, s, mid, (SIZE.last - SIZE.joint) / 2, rear);
    const doors: Point[] = [];
    for (const d of SIZE.doors[kind]) {
      const back = d > SIZE.joint, p = back ? rear : front, u = (back ? mid : SIZE.front) - d;
      const x = p.x + p.dx * u - p.dz * EDGE.bus, z = p.z + p.dz * u + p.dx * EDGE.bus;
      if (FLOORS[floor].inside(x - p.dz * 1.9, z + p.dx * 1.9)) doors.push([x, z]);
    }
    return { doors, nx: front.dz, nz: -front.dx };
  }
  // Wait by the mark until the driver opens the doors.
  const mark = at('bus', r.halt);
  let open: Bus | undefined;
  const stop: Stop = { floor, ...mark, ...BUS, now: 0, stands() {
    const b = all.find(b => b.route === r && !b.out && b.still && b.door > 0.7);
    if (b !== open) {
      open = b;
      Object.assign(stop, b ? at(b.kind, b.s) : mark);
    }
    return b ? b.wait + SHUT - 2.6 : 0;
  } };
  return stop;
}
/** Where people come in and go out: the hall and the pavements at the faces of the block, the far ends of the platforms, and the ticket hall's ends. */
export const GATES: Spot<FloorId>[] = [
  { floor: 'station', x: -70.8, z: -83 }, { floor: 'station', x: -70.8, z: -44 }, { floor: 'station', x: -70.8, z: -28 },
  { floor: 'corner', x: -70.6, z: 75 }, { floor: 'near', x: -28.6, z: 78.8 }, { floor: 'near', x: 46.6, z: 78.7 }, { floor: 'far', x: 58.4, z: 78.6 }, { floor: 'far', x: 146, z: 78.6 },
  { floor: 'north', x: -12, z: -163.4 }, { floor: 'north', x: 141, z: -47 }, { floor: 'back', x: 2.6, z: -163.4 }, { floor: 'back', x: 140.6, z: -109.6 }, { floor: 'front', x: 137, z: 30 },
  { floor: 'under', x: -56, z: 59 }, { floor: 'under', x: 34, z: 59 }, { floor: 'under', x: -17, z: -69 },
  ...[2, 3, 5, 7, 9].flatMap((i): Spot<FloorId>[] => { const zs = Array.from({ length: 300 }, (_, k) => -125 + k * 0.5).filter(z => FLOORS[`p${i}`].inside(-71, z)); return [{ floor: `p${i}`, x: -71, z: zs[zs.length >> 1] }]; }),
];
/** Makes the crowd. count is the most people. */
export const makePlace = (count: number, trains: readonly Train[], buses: readonly Bus[], trams: readonly Tram[], walks: Walk[], want = PEOPLE, seed = 11) => makeCrowd<FloorId>({
  count, want, seed, routes: WAYS, walks, shut: SHUT, soft: true, plain: PEOPLE, gates: GATES,
  stops: [...trains.flatMap(trainStop), tramStop('front', ['in', 'home'], trams), tramStop('south', ['out', 'loop'], trams), ...Object.entries(STOPS).map(([id, floor]) => busStop(id, floor, buses))],
});
