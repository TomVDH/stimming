// The cars: where they drive, and how. Pure: no three.js here.
// The streets are the map's, and so is which of them has one direction. How many cars there are, and where each one goes, are guesses.
import { block, chance, comeIn, follow } from '../../../shared/trafficsim.js';
import type { Ahead } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { LIMIT, WAYS } from './buses.ts';
import { GARAGE, ROOMS, STREET } from './dims.ts';
import type { Point } from '../lines.ts';
import { MOVES } from '../moves.ts';
import { look } from '../sight.ts';
import { paceAt, spotsOn } from '../ways.ts';
import { TRAM_WAYS } from './map.ts';
import { lineOf, round, settle } from './passes.ts';
import type { Lane, Mover } from './passes.ts';

/** The share of each kind, of a hundred. */
const MIX = { hatch: 26, suv: 18, estate: 16, small: 13, van: 11, sedan: 9, evhatch: 7 } as const;
export type Kind = keyof typeof MIX;
export const KINDS = Object.keys(MIX) as Kind[];
/** One way of the cars. share is how many of a hundred take it. y is the height of the road. */
export interface CarWay extends Lane { share: number; y: (x: number, z: number) => number }

/** The way in from the west, on the south side of the tram street, up to the trams' platform. */
const WEST: Point[] = [[-217, 104], [-213, 62], [-210.9, 51], [-209, 41.5], [-208.2, 37.9]];
/** Round the green, as the buses go: past the west side, the bend and the east side. */
const GREEN = WAYS.square.line.filter(([x, z]) => x > -183 && z > -31 || x > -176), CARNOT = TRAM_WAYS.east.filter(p => p[1] < -54), ramp = ROOMS.ramp, mid = (ramp.c + ramp.d) / 2;
const LINES: Record<string, { line: Point[]; share: number }> = {
  // Through the tram street, both ways.
  carWest: { line: WAYS.town.line, share: 25 },
  carEast: { line: [...WEST, [-206.8, 31.2], [-206, 28], [-204.95, 21], [-204.75, 15.6], [-203.8, 11.5], [-196.1, -31.7], [-194.4, -38.4], [-190.4, -44], [-186.6, -49.8], ...CARNOT], share: 25 },
  // Round the green, and back to the east or to the west.
  carGreen: { line: [...WEST, [-205.4, 32], [-199, 28.6], [-191, 25], ...GREEN, [-178, -33], [-181.4, -38], [-183.6, -43.5], [-184.7, -50], ...CARNOT], share: 10 },
  carBack: { line: [...WEST, [-205.4, 32], [-199, 28.6], [-191, 25], ...GREEN, [-179.5, -33.6], [-188, -36.4], [-195.4, -37.6], [-199.2, -34.4], ...WAYS.town.line.filter(p => p[1] > -27)], share: 8 },
  // Down the ramp to the car park under the square.
  carPark: { line: [...WEST, [-205.4, 32], [-199, 28.6], [-191, 25], ...GREEN.filter(p => p[0] < -170 && p[1] > 0), [-131, 23.2], [-126.4, 24.8], [-122, 27.2], [-117.5, mid], [ramp.b, mid], [ramp.b + 14, mid]], share: 8 },
  // From the east into the narrow street beside the white office.
  carRight: { line: [...WAYS.town.line.filter(p => p[1] < -52), [-194.6, -48.6], [-198.4, -42.4], [-203.6, -40.8], [-215, -41.2], [-260, -43]], share: 6 },
  // Along the station.
  carNorth: { line: WAYS.north.line, share: 9 }, carSouth: { line: WAYS.south.line, share: 9 },
};
/** The ramp falls to the first floor of the car park. */
export const rampY = (x: number) => Math.min(STREET.road, (x - ramp.a) / (ramp.b - ramp.a) * GARAGE[0]);
export const CAR_WAYS: CarWay[] = Object.entries(LINES).map(([id, { line, share }]) => ({ ...spotsOn(round(line)), id, share, y: id === 'carPark' ? (x, z) => z > ramp.c - 0.5 && x > ramp.a ? Math.max(GARAGE[0], rampY(x)) : STREET.road : () => STREET.road, halts: [], gives: [], passes: [] }));
/** The cars that this place has. */
export const COUNT = 22;
/** Another one this near to a car's way is in the way, in metres. */
export const NEAR = 2.2;

/** One car. paint is its colour, 0 to 1. path is the name of its way. */
export interface Car extends Mover { route: CarWay; kind: Kind; paint: number; path: string; wait: number }
export function makeCars(seed = 3) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, total = CAR_WAYS.reduce((sum, w) => sum + w.share, 0);
  const kindOf = (n: number): Kind => KINDS.find(k => (n -= MIX[k]) < 0)!;
  const all: Car[] = Array.from({ length: COUNT }, (_, i) => { const kind = kindOf((i * 37 + 11) % 100); return { kind, paint: next(), route: CAR_WAYS[0], path: '', s: 0, v: 0, a: 0, keen: 0.88 + 0.17 * next(), think: 0, long: LONG[kind], out: true, passed: 0, wait: 1.5 * i, holds: [], next: 0, asked: -1 }; });
  /** Sends a car in on a way at random, when the start of that way is free. */
  function enter(a: Car, met: Mover[]): boolean {
    let n = next() * total;
    const route = CAR_WAYS.find(w => (n -= w.share) < 0) ?? CAR_WAYS[0];
    Object.assign(a, { route, path: route.id, s: 0, v: 0, a: 0 });
    look(a, met, ahead, { sight: 45, near: NEAR, step: 1.4 });
    if (ahead.gap < 14) return false;
    a.out = false;
    settle(a);
    a.v = comeIn(ahead, MOVES[a.kind], LIMIT);
    met.push(a);
    return true;
  }
  function move(a: Car, met: readonly Mover[], t: number, dt: number) {
    const k = MOVES[a.kind], line = lineOf(a);
    look(a, met, ahead, { sight: 40, near: NEAR, step: 1.4 });
    // It asks for its way in time to drive on without a brake. Only the first one at a line asks.
    if (a.asked < 0 && ahead.gap > line && line < 9 + a.v * a.v / k.b) a.asked = t;
    if (line < Infinity) block(ahead, Math.max(0.05, line + 0.6));
    follow(a, ahead, k, paceAt(a.route, a.s, LIMIT, k, a.keen), dt, next);
    if (a.s - a.long > a.route.long) { a.out = true; a.wait = 1 + 6 * next(); }
  }
  const api = {
    all,
    /** The share of the cars that drive, 0 to 1. */
    busy: 1,
    /** Moves the cars on by dt seconds at the time t. met are all in the street, the cars too. One that comes in joins them. */
    step(t: number, dt: number, met: Mover[]) {
      all.forEach((a, i) => {
        if (!a.out) return move(a, met, t, dt);
        a.wait -= dt;
        // A quiet hour wants only the first ones of the list.
        if (a.wait <= 0 && (i >= Math.max(2, api.busy * COUNT) || !enter(a, met))) a.wait = 1;
      });
    },
  };
  return api;
}
