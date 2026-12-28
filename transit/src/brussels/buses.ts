// The buses: on the trams' lane, round the covered street, over the tracks to the second street, and round the bus station. Pure: no three.js here.
// The ways and the stops are the map's. How often the buses come is a guess.
import { chance, comeIn, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import type { Livery } from '../../../shared/vehicles/sizes.js';
import { partsOf } from '../crossings.ts';
import type { Part, Walk } from '../crossings.ts';
import { fine } from '../lines.ts';
import type { Point } from '../lines.ts';
import { MOVES } from '../moves.ts';
import { look } from '../sight.ts';
import type { Stop } from '../sight.ts';
import { spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { drive, LIMIT } from './drive.ts';
import type { Drives } from './drive.ts';
import { passer, passesOf } from './junctions.ts';
import type { Pass, Passer } from './junctions.ts';
import { BUS_WAYS, TRAM_WAYS } from './map.ts';
import { ENDS, lay, nearestOn, over } from './streets.ts';
import type { Piece } from './streets.ts';
import { ZEBRAS } from './zebras.ts';

export type Kind = 'bus' | 'bendy';
/** One way of the buses: the colours that they wear there, where the front stops, and how many seconds lie between two buses. */
export interface BusRoute extends Spots { id: string; livery: Livery; halt: number; every: number; gives: Stop[]; passes: Pass[]; parts: Part[] }

/** A corner is rounded over this many metres to each side: a bus needs more room than a car. */
const ROUND = 9;
/** The pieces of a line, off metres to the right of it. */
const along = (line: readonly Point[], off = 0): Piece[] => line.slice(1).map((b, i) => ({ a: line[i], b, off }));
/** Parts of a way in a row. A straight piece closes the space between two parts. */
const join = (...parts: Piece[][]): Piece[] => parts.flatMap((l, i) => i ? [{ a: parts[i - 1][parts[i - 1].length - 1].b, b: l[0].a, off: 0 }, ...l] : l).filter(q => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > 0.05);
const back = (line: readonly Point[]) => [...line].reverse();
/** The bend between the trams' lane and the covered street. Buses use it in both ways. */
const BEND: Point[] = [[-39.8, 60.6], [-36, 58.2], [-32, 56.3]], HALF = 1.4;
const lane = TRAM_WAYS.in.filter(p => p[0] < -46), west = TRAM_WAYS.out.filter(p => p[0] < -50 && p[1] > 50);
const { in: TOWN_IN, out: TOWN_OUT } = ENDS.town, { in: HOTEL_IN, out: HOTEL_OUT } = ENDS.hotel, { in: CITY_IN, out: CITY_OUT } = ENDS.back, CROSS: Point = [52.2, 62.5], SECOND: Point = [144, -78.4];
/** On the avenue the bus to the west leaves the lane of the cars for its stop. */
const KERB = 6, stopBay = (pieces: Piece[]) => pieces.flatMap(({ a, b, off }) => along(fine([a, b], 3), off)).map(q => { const x = (q.a[0] + q.b[0]) / 2; return x < 32 && x > -11 && q.a[1] < 64 ? { ...q, off: q.off + KERB } : q; });

/** Half the width that a bus needs at a junction, where its corners swing out. */
const WIDE = 1.8;
function route(id: string, livery: Livery, every: number, stop: Point, pieces: Piece[]): BusRoute {
  const way = spotsOn(lay(pieces, ROUND));
  return { ...way, id, livery, every, halt: nearestOn(way, stop).s, gives: [], passes: passesOf({ ...way, gives: [] }, WIDE), parts: partsOf(ZEBRAS, way.spots) };
}
// In a turn to the left a bus keeps to the outside.
const turn = BUS_WAYS.covered.findIndex(p => p[1] < -60), after = BUS_WAYS.covered.findIndex((p, i) => i > turn && p[0] < -24);
const covered = [along(lane), along(BEND, HALF), along(BUS_WAYS.covered.slice(0, turn + 1), 0.4), along(BUS_WAYS.covered.slice(turn, after), 1.3), along(BUS_WAYS.covered.slice(after - 1), 0.8)], home = [along(back(BEND), HALF), along(west)];
/** The trams' tracks along the square and under the viaduct. */
const square = (line: readonly Point[]) => line.filter(([x, z]) => x > 57 && z > -71 && (x > 100 || z > 40));
/** From the city to the bus station, round its tip, and out again. At the platform a bus keeps to the left of the map's line. WIDER is a corner of the map that is too sharp for a bus. */
const WIDER: Point[] = [[163.1, -221.5]], LOOP = BUS_WAYS.station, at = (x: number) => LOOP.findIndex(p => p[0] === x), first = at(107.9), last = at(88);
const station = [...over(CITY_IN, LOOP[0]), ...along(LOOP.slice(0, first + 1), 0.6), ...along(LOOP.slice(first, last + 1), -1.8), ...along(LOOP.slice(last)), ...over(LOOP[LOOP.length - 1], CITY_OUT, WIDER)];
export const ROUTES: BusRoute[] = [
  route('covered south', 'brussels', 290, [-29.4, -53.8], join(...covered, ...home)),
  route('covered middle', 'brussels', 290, [-30.4, 5.3], join(...covered, ...home)),
  route('covered to town', 'brussels', 290, [-31, 44.7], join(...covered, along(BUS_WAYS.side))),
  route('town to west', 'brussels', 260, [1.2, 56], join(stopBay(over(TOWN_IN, [-39.8, 60.6])), along(west))),
  route('town to hotel', 'flemish', 270, [5.1, -137.8], join(over(TOWN_IN, CROSS), along([CROSS, [52.4, 49.4]], 0.4), along(square(TRAM_WAYS.loop).filter(([x, z]) => x > 68 && z > -66)), along([[147, -79.4], [142, -80.8]]), over([136.6, -80.8], HOTEL_OUT))),
  route('hotel to town', 'flemish', 270, [-2.5, -154.8], join(over(HOTEL_IN, [136.6, -80.8]), along([[136.6, -80.8], [147.4, -77.3]], 1.3), along([[147, -76], [145.6, -63]]), along(square(TRAM_WAYS.home).filter(([, z]) => z > -50)), along(back(BUS_WAYS.cross.slice(0, 2)), 1.4), over(CROSS, TOWN_OUT))),
  route('station', 'brussels', 110, [44.7, -163.7], station), route('station', 'flemish', 95, [30, -171], station),
];
/** The buses that this place has, by their colours. */
export const FLEET: { kind: Kind; livery: Livery }[] = [...Array.from({ length: 10 }, (_, i) => ({ kind: i % 3 === 2 ? 'bendy' as const : 'bus' as const, livery: 'brussels' as const })), ...Array.from({ length: 7 }, (_, i) => ({ kind: i % 3 === 2 ? 'bendy' as const : 'bus' as const, livery: 'flemish' as const }))];
/** Metres: another one this near to a bus's way is in the way. Seconds: at the stop, for the doors to move, and with shut doors before it leaves. */
const NEAR = 2.8, STAND = 20, DOOR = 1.6, SHUT = 2.6;

/** One bus. wait counts down at its stop, and door is 0 shut to 1 open. served is true after the stop. */
export interface Bus extends Drives { kind: Kind; livery: Livery; route: BusRoute; path: string; served: boolean; still: boolean; wait: number; door: number }
export function makeBuses(seed = 3, walks: readonly Walk[] = []) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, about = (s: number) => s * (0.75 + 0.5 * next());
  const all: Bus[] = FLEET.map(({ kind, livery }) => ({ kind, livery, route: ROUTES[0], path: '', s: 0, v: 0, a: 0, keen: 0.95 + 0.1 * next(), think: 0, long: LONG[kind], out: true, passed: 0, served: false, still: false, wait: 0, door: 0, ...passer() }));
  /** The seconds until the next bus of each way. */
  const due = ROUTES.map((r, i) => ({ r, in: 2 + (i * 31) % 90 }));
  let queue = [...all];
  /** Sends a bus in when the start of its way is free. */
  function enter(r: BusRoute, met: readonly Passer[]): boolean {
    const a = queue.find(b => b.out && b.livery === r.livery);
    if (!a) return false;
    Object.assign(a, { route: r, path: r.id, s: 0, passed: 0 });
    look(a, met, ahead, { sight: 40, near: NEAR, step: 1.4 });
    if (ahead.gap < 20) return false;
    Object.assign(a, { v: comeIn(ahead, MOVES[a.kind], LIMIT), a: 0, out: false, served: false, still: false, wait: 0, door: 0, ...passer() });
    // The next one of these colours is another bus.
    queue = [...queue.filter(b => b !== a), a];
    return true;
  }
  function move(a: Bus, met: readonly Passer[], t: number, dt: number) {
    a.door = Math.min(1, Math.max(0, a.door + (a.still && a.wait > SHUT ? dt : -dt) / DOOR));
    if (a.still) { a.wait -= dt; if (a.wait > 0) return; a.still = false; a.served = true; }
    const { route } = a, to = route.halt - a.s;
    if (!a.served && to < 0.6 && a.v < 0.3) { Object.assign(a, { still: true, wait: about(STAND), v: 0, a: 0 }); return; }
    drive(a, met, ahead, MOVES[a.kind], NEAR, t, dt, next, walks, a.served ? Infinity : route.halt + TRAFFIC.gap);
    if (a.s - a.long > route.long) a.out = true;
  }
  const api = {
    all,
    /** How often the buses come, 0 to 1. */
    busy: 1,
    /** Moves the buses on by dt seconds at the time t. met are all in the streets, the buses too. */
    step(t: number, dt: number, met: readonly Passer[]) {
      for (const d of due) if ((d.in -= dt * api.busy) < 0) d.in = enter(d.r, met) ? about(d.r.every) : 2;
      for (const a of all) if (!a.out) move(a, met, t, dt);
    },
  };
  return api;
}
