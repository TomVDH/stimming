// The buses: where they drive, where they stop, and how they move. Pure: no three.js here.
// The streets and the stops are the map's, and so is which street is for buses only. Which bus takes which way after its stop, how often they come and how long they stand are guesses.
import { block, chance, comeIn, follow, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import type { Point } from '../lines.ts';
import { MOVES } from '../moves.ts';
import { TRAM_WAYS } from './map.ts';
import { look } from '../sight.ts';
import { paceAt, spotsOn } from '../ways.ts';
import { lineOf, nearestS, round, settle } from './passes.ts';
import type { Lane, Mover } from './passes.ts';

export type Kind = 'bus' | 'bendy';
export type RouteId = 'town' | 'lane' | 'square' | 'north' | 'south';
/** One way of the buses. halt is the front's place at its stop. every is the time between two buses. */
export interface Route extends Lane { id: RouteId; halt: number; every: number; first: number }

/** The way out to the east: from behind the trams' platform on to the tracks of the trams, as the lane there is one. */
const OUT: Point[] = [[-180.6, -32], [-181.2, -37], [-183.6, -43.5], [-184.7, -50], ...TRAM_WAYS.east.filter(p => p[1] < -54)];
/** The way in from the west: the lane for buses and trams. */
const IN: Point[] = [...TRAM_WAYS.east.filter(p => p[1] > 39), [-198.3, 33]];
/** Each way as a line, with its stop. The cars use some of them too. */
export const WAYS: Record<RouteId, { line: Point[]; stop: Point | null; every: number; first: number }> = {
  // From the east through the tram street, on the north side. Most regional lines stop here.
  town: { line: [[-187, -118], [-190.8, -71], [-192.8, -56.6], [-194.2, -50], [-197.8, -38.5], [-201.1, -25.6], [-208.1, 16.7], [-209.3, 24], [-210.4, 31.4], [-211.8, 38.4], [-213.6, 48], [-222, 92]], stop: [-206.6, 9.5], every: 80, first: 34 },
  // From the west by the lane behind the trams' platform, which is for buses only.
  lane: { line: [...IN, [-196.4, 28.6], [-191.6, 23.4], [-189.4, 16.5], [-188.2, 9], [-181, -29], ...OUT], stop: [-184.4, -11.5], every: 130, first: 16 },
  // From the west round the green, on the side of the pavement until the bend.
  square: { line: [...IN, [-195.6, 28.4], [-190, 25], [-182, 23.6], [-174, 23.2], [-116, 23.2], [-109, 22.6], [-103.6, 19.6], [-98.6, 15.4], [-95, 9.6], [-93, 3], [-92.2, -4], [-92.4, -12], [-93.4, -18], [-96, -23], [-100.4, -26.8], [-105.4, -28.5], [-111, -28.95], [-166, -29.3], [-173, -30.3], [-178, -33], [-181.4, -38], ...OUT.slice(2)], stop: [-92.5, -13], every: 230, first: 62 },
  // Along the station, in both ways.
  north: { line: [[300, 8], [240, 23.4], [225, 28.5], [217, 30.4], [200.8, 31.8], [146, 31.2], [70, 30.5], [60, 31.7], [47.4, 35.4], [23.4, 43.2], [-20, 58]], stop: [46.8, 35.6], every: 115, first: 24 },
  south: { line: [[-20, 62], [24.6, 46.8], [48.8, 39.2], [58, 36.2], [66, 34.4], [74, 34.1], [146, 34.6], [200.8, 35.3], [218.6, 33.8], [226, 31.9], [241, 26.6], [300, 11.4]], stop: null, every: 125, first: 50 },
};
export const ROUTES: Route[] = (Object.keys(WAYS) as RouteId[]).map(id => {
  const { line, stop, every, first } = WAYS[id], way = spotsOn(round(line)), halt = stop ? nearestS(way, stop) : Infinity;
  return { ...way, id, halt, halts: stop ? [halt] : [], every, first, gives: [], passes: [] };
});
export const FLEET: Kind[] = ['bus', 'bendy', 'bus', 'bus', 'bendy', 'bus', 'bus', 'bendy'];
/** Another one this near to a bus's way is in the way, in metres. */
export const NEAR = 2.6;
/** Seconds: at the stop, for the doors to move, and with shut doors before it leaves. */
const STAND = 20, DOOR = 1.6, SHUT = 2.6;
/** The limit in these streets, 30 km/h. The map has 50 in the tram street, and nobody drives that there. */
export const LIMIT = 30 / 3.6;

/** One bus. wait counts down at its stop, and door is 0 shut to 1 open. */
export interface Bus extends Mover { route: Route; kind: Kind; served: boolean; still: boolean; wait: number; door: number }
export function makeBuses(seed = 7) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, about = (s: number) => s * (0.75 + 0.5 * next());
  const all: Bus[] = FLEET.map(kind => ({ kind, route: ROUTES[0], s: 0, v: 0, a: 0, keen: 0.95 + 0.1 * next(), think: 0, long: LONG[kind], out: true, passed: 0, served: false, still: false, wait: 0, door: 0, holds: [], next: 0, asked: -1 }));
  const due = ROUTES.map(r => ({ r, in: r.first }));
  let queue = [...all];
  function put(r: Route, s: number): Bus | null {
    const a = queue.find(b => b.out);
    if (!a) return null;
    Object.assign(a, { route: r, s, v: 0, a: 0, out: false, served: r.halt === Infinity, still: false, wait: 0, door: 0 });
    settle(a);
    // The next one is another bus.
    queue = [...queue.filter(b => b !== a), a];
    return a;
  }
  /** Sends a bus in when the start of its way is free. */
  function enter(r: Route, met: Mover[]): boolean {
    const a = put(r, 0);
    if (!a) return false;
    look(a, met, ahead, { sight: 50, near: NEAR, step: 1.4 });
    if (ahead.gap < a.long + 6) { a.out = true; return false; }
    a.v = comeIn(ahead, MOVES[a.kind], LIMIT);
    met.push(a);
    return true;
  }
  function move(a: Bus, met: readonly Mover[], t: number, dt: number) {
    const { route } = a, k = MOVES[a.kind], line = lineOf(a);
    a.door = Math.min(1, Math.max(0, a.door + (a.still && a.wait > SHUT ? dt : -dt) / DOOR));
    look(a, met, ahead, { sight: 45, near: NEAR, step: 1.4 });
    // It asks for its way in time to drive on, but not before its own stop. Only the first one at a line asks.
    if (a.asked < 0 && ahead.gap > line && line < 14 + a.v * a.v / k.b && (a.served || a.still && a.wait < SHUT + 1 || route.halt > a.s + line)) a.asked = t;
    if (a.still) {
      // One that stands close before a line keeps its doors open until its way is free.
      if (a.wait > SHUT || line > 6 || line < 0) a.wait -= dt;
      if (a.wait > 0) return;
      a.still = false;
      a.served = true;
    }
    if (!a.served && route.halt - a.s < 0.6 && a.v < 0.3) { Object.assign(a, { still: true, wait: about(STAND), v: 0, a: 0 }); return; }
    if (line < Infinity) block(ahead, Math.max(0.05, line + 0.6));
    if (!a.served) block(ahead, Math.max(0.05, route.halt + TRAFFIC.gap - a.s));
    follow(a, ahead, k, paceAt(route, a.s, LIMIT, k, a.keen), dt, next);
    if (a.s - a.long > route.long) a.out = true;
  }
  // The place opens with a bus at two of the stops.
  for (const [i, wait] of [[0, 9], [3, 16]]) { const r = ROUTES[i], a = put(r, r.halt)!; Object.assign(a, { still: true, wait, door: 1 }); }
  const api = {
    all,
    /** How often the buses come, 0 to 1. */
    busy: 1,
    /** Moves the buses on by dt seconds at the time t. met are all in the street, the buses too. One that comes in joins them. */
    step(t: number, dt: number, met: Mover[]) {
      for (const d of due) if ((d.in -= dt * Math.max(0.15, api.busy)) < 0) d.in = enter(d.r, met) ? about(d.r.every) : 2;
      for (const a of all) if (!a.out) move(a, met, t, dt);
    },
  };
  return api;
}
