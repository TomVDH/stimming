// The cyclists: where they ride, and how. Pure: no three.js here.
// The cycle paths, and the places where one may ride over the square, are the map's. How many ride, and where each one goes, are guesses.
import { block, chance, follow } from '../../../shared/trafficsim.js';
import type { Ahead, Moves } from '../../../shared/trafficsim.js';
import { beside, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { look } from '../sight.ts';
import { spotsOn } from '../ways.ts';
import { ROOMS, STREET } from './dims.ts';
import { CYCLES, DRIVEN, ISLES } from './map.ts';
import { lineOf, round, settle } from './passes.ts';
import type { Lane, Mover } from './passes.ts';

/** One way of the cyclists. ys is its height at each metre. One walks between the two lengths of walk, beside the bicycle. inside: it starts or ends in the bicycle park. */
export interface Ride extends Lane { share: number; ys: Float32Array; walk: [number, number]; inside: 'start' | 'end' | null }

const back = (l: readonly Point[]) => [...l].reverse(), steps = ROOMS.steps, AISLE = (steps.c + steps.d) / 2;
/** The path beside the station, for both ways. It runs under the edge of the deck. */
export const STATION_PATH: Point[] = [[262, 14.6], [225, 24.6], [210, 27.4], [203, 27.4], [68, 27.3], [62, 27.9], [57.6, 29.5], [47, 32], [36, 35.4]];
/** Over the square, past the west gate of the station and beside the bicycles, to the tram street. */
const SQUARE: Point[] = [[30, 35.9], [0, 34.8], [-34, 33.8], [-60, 33.6], [-85, 33.6], [-128, 33.6], [-180, 33], [-188, 32]], CORNER: Point[] = [[-191.6, 34.6], [-194, 38], [-196.4, 47], [-201, 75]];
/** From the tram street behind the lane for buses, and over the two mouths of the road round the green. */
const EAST: Point[] = [...back(CORNER), [-188.6, 31], [-186.9, 26], [-186, 21], [-185.2, 16.6], [-182.9, 1], [-178.4, -23], [-177, -33.6], [-176.6, -40], [-178.2, -44.6], [-179.6, -50], [-179.4, -60], [-179.2, -72], [-172, -121]];
const DOWN: Point[] = [[-90, 33.4], [-86.5, 32], [-84.2, 28.8], [-81.6, AISLE], [steps.a, AISLE], [steps.b - 0.5, AISLE]];
/** Riders keep this far to the right of a path's middle, and farther on the steps. */
const SIDE = 0.65, WIDE = 1.1;
/** The way from the tram street to the head of the steps. */
const TO: Point[] = [...back(CORNER), ...back(SQUARE.slice(5))];
const LINES: Record<string, { line: Point[]; share: number; inside?: 'start' | 'end' }> = {
  // The two paths of the tram street, one for each way.
  bikeWest: { line: [[-194, -110], [-193.6, -85], ...CYCLES[2], ...CYCLES[1].slice(1), ...CYCLES[0].slice(1), [-219, 60], [-224, 88]], share: 24 },
  bikeEast: { line: beside(EAST, SIDE), share: 20 },
  // Along the station and over the square, both ways.
  bikeNorth: { line: beside([...STATION_PATH, ...SQUARE, ...CORNER], SIDE), share: 12 },
  bikeSouth: { line: beside(back([...STATION_PATH, ...SQUARE, ...CORNER]), SIDE), share: 12 },
  // To the bicycle park under the square, and out of it.
  bikeIn: { line: [...beside(TO, SIDE), ...beside(DOWN, WIDE)], share: 17, inside: 'end' },
  bikeOut: { line: [...beside(back(DOWN), WIDE), ...beside(back(TO), SIDE)], share: 15, inside: 'start' },
};
/** True where a point lies on the road. */
const onRoad = (p: Point) => DRIVEN.some(l => within(p, l)) && !ISLES.some(l => within(p, l));
const WALK = 0.012;
/** The height of the ground at a point: the pavement, the road, or the steps down to the bicycles. */
function ground(x: number, z: number): number {
  if (x > steps.a && x < steps.b && z > steps.c && z < steps.d) return Math.max(-4.9, (x - steps.a) / (steps.b - steps.a) * -4.9);
  return onRoad([x, z]) ? STREET.road + 0.01 : WALK;
}
export const RIDES: Ride[] = Object.entries(LINES).map(([id, { line, share, inside = null }]) => {
  const way = spotsOn(round(line)), n = way.long + 1, raw = Array.from({ length: n }, (_, s) => ground(way.spots[2 * s], way.spots[2 * s + 1]));
  // A lowered kerb: the way goes down over 2 m.
  const ys = Float32Array.from(raw, (_, s) => (raw[Math.max(0, s - 1)] + raw[s] + raw[Math.min(n - 1, s + 1)]) / 3), on = raw.findIndex(y => y < -0.3), last = n - 1 - [...raw].reverse().findIndex(y => y < -0.3);
  return { ...way, id, share, ys, inside, walk: inside === 'end' ? [on - 5, way.long] : inside ? [0, last + 5] : [Infinity, -Infinity], halts: [], gives: [], passes: [] };
});
export const COUNT = 20;
const MOVES: Moves = { a: 1, b: 1.8, side: 1.6, top: 5 }, PACE = 1.15, EYES = { sight: 16, near: 0.7, step: 0.6 }, LONG = 1.8;
/** Metres per second of one who rides at an even pace. */
const TOP = 4.8;

/** One cyclist. s is the front of the bicycle. ph turns the pedals, or moves the legs of one who walks. seen fades in and out in the bicycle park. */
export interface Cyclist extends Mover { route: Ride; walks: boolean; ph: number; seen: number; wait: number; tone: number }
export function makeCyclists(seed = 29) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, sum = RIDES.reduce((n, r) => n + r.share, 0);
  const all = Array.from({ length: COUNT }, (_, i): Cyclist => ({ route: RIDES[0], long: LONG, s: 0, v: 0, a: 0, keen: 0.8 + 0.36 * next(), think: 0, out: true, passed: 0, walks: false, ph: 6 * next(), seen: 0, wait: 2.5 * i, tone: Math.floor(100 * next()), holds: [], next: 0, asked: -1 }));
  /** The top speed at a place: slow in a bend, and on foot on the steps. */
  function top({ route: { bend, walk }, s, keen }: Cyclist) {
    const at = Math.max(0, Math.floor(s));
    let v = TOP * keen;
    for (let d = 0; d < 10; d++) { const b = bend[at + d]; if (b > 0.01) v = Math.min(v, Math.sqrt(MOVES.side / b + 2 * d)); }
    if (s < walk[1]) v = Math.min(v, Math.sqrt(PACE * PACE + 1.6 * Math.max(0, walk[0] - s)));
    return v;
  }
  function enter(a: Cyclist): boolean {
    let n = next() * sum;
    a.route = RIDES.find(r => (n -= r.share) < 0) ?? RIDES[0];
    a.s = LONG;
    look(a, all, ahead, EYES);
    const { spots } = a.route;
    // Nobody starts where another one is.
    if (ahead.gap < 8 || all.some(b => { if (b === a || b.out) return false; const k = 2 * Math.min(b.route.long, Math.round(b.s)); return Math.hypot(b.route.spots[k] - spots[0], b.route.spots[k + 1] - spots[1]) < 4; })) return false;
    const inside = a.route.inside === 'start';
    Object.assign(a, { v: inside ? 0 : 4 * a.keen, a: 0, out: false, walks: inside, seen: inside ? 0 : 1 });
    settle(a);
    return true;
  }
  function move(a: Cyclist, t: number, dt: number) {
    const { route } = a, line = lineOf(a);
    a.walks = a.s > route.walk[0] && a.s - a.long < route.walk[1];
    look(a, all, ahead, EYES);
    if (a.asked < 0 && ahead.gap > line && line < 5 + a.v * a.v / MOVES.b) a.asked = t;
    if (line < Infinity) block(ahead, Math.max(0.05, line + 0.6));
    follow(a, ahead, MOVES, top(a), dt, next);
    a.ph += dt * a.v * (a.walks ? 4.3 : 1.5);
    const left = route.long - a.s;
    a.seen = Math.min(1, a.seen + 1.5 * dt, route.inside === 'end' ? Math.max(0, left / 0.8) : 1);
    if (left < 0.05) Object.assign(a, { out: true, v: 0, wait: 3 + 12 * next() });
  }
  // The place opens with riders on every way, well apart, but not where they cross a road.
  RIDES.forEach((r, i) => [0.25, 0.7].forEach((share, k) => {
    const a = all[2 * i + k];
    let s = LONG + (r.long - 2 * LONG) * share;
    while (r.passes.some(p => s > p.from - 3 && s - LONG < p.upTo + 1) && s < r.long - 4) s += 1;
    Object.assign(a, { route: r, s, v: s > r.walk[0] && s < r.walk[1] ? PACE : 4 * a.keen, out: false, seen: 1 });
    settle(a);
  }));
  const api = {
    all,
    /** The share of the cyclists who ride, 0 to 1. */
    busy: 1,
    /** Moves the cyclists on by dt seconds at the time t. */
    step(t: number, dt: number) {
      all.forEach((a, i) => {
        if (!a.out) return move(a, t, dt);
        a.wait -= dt;
        if (a.wait <= 0 && (i >= Math.max(2, api.busy * COUNT) || !enter(a))) a.wait = 1;
      });
    },
  };
  return api;
}
