// All that drives in the streets: the cars, the buses, the trams and the bicycles. They share the junctions. Pure: no three.js here.
// How many there are is a guess.
import { chance, comeIn, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Moves, Pose } from '../../../shared/trafficsim.js';
import { BIKE, LONG, TRAINS } from '../../../shared/vehicles/sizes.js';
import { lookOut, makeWalks } from '../crossings.ts';
import type { Rolls, Walk } from '../crossings.ts';
import { drive, LIMIT } from '../driving.ts';
import type { Drives } from '../driving.ts';
import { grant, lineOf, passer } from '../junctions.ts';
import { MOVES } from '../moves.ts';
import { look } from '../sight.ts';
import { poseAt } from '../ways.ts';
import { STREET } from './dims.ts';
import { BUSES, CARS, RIDES, TRAM_ROUTES } from './ways.ts';
import type { Route } from './ways.ts';
import { WAITS, ZEBRAS } from './zebras.ts';

/** The share of each kind of car, of a hundred. */
const MIX = { hatch: 28, suv: 18, estate: 16, small: 14, van: 11, sedan: 8, evhatch: 5 } as const;
export type CarModel = keyof typeof MIX;
export const MODELS = Object.keys(MIX) as CarModel[];
/** Picks a kind for a number from 0 to 99, so that each kind gets its share. */
export const modelOf = (n: number): CarModel => MODELS.find(k => (n -= MIX[k]) < 0)!;
export type Model = CarModel | 'bus' | 'bendy' | 'tram' | 'bike';
/** How many of each there are at most. */
export const COUNT = { car: 26, bus: 6, tram: 9, bike: 20 };
const TRAM: Moves = { top: 30 / 3.6, a: 1, b: 1.1, side: 0.9 }, CYCLE: Moves = { top: 5, a: 1, b: 1.8, side: 1.6 };
/** The length of a tram. */
export const TRAM_LONG = TRAINS.tram.cars.reduce((sum, c) => sum + c.long + TRAINS.tram.gap, -TRAINS.tram.gap);
const MIDS = TRAINS.tram.cars.map((c, i, l) => l.slice(0, i).reduce((sum, b) => sum + b.long + TRAINS.tram.gap, 0) + c.long / 2), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Where two points of a tram's way hold a part: its middle, and the unit vector of its way. */
export function between(route: Route, a: number, b: number) {
  poseAt(route, a, fore);
  poseAt(route, b, aft);
  const d = Math.hypot(fore.x - aft.x, fore.z - aft.z);
  return { x: (fore.x + aft.x) / 2, y: STREET.tram + 0.05, z: (fore.z + aft.z) / 2, dx: (fore.x - aft.x) / d, dz: (fore.z - aft.z) / d };
}
/** Part i of a tram whose front stands at s. */
export function tramPart(route: Route, s: number, i: number) { const at = s - MIDS[i], half = TRAINS.tram.cars[i].long * 0.3; return between(route, at + half, at - half); }
/** True while the whole of part i is on its way. */
export function tramShown({ out, s, route }: Mover, i: number) { const at = s - MIDS[i], half = TRAINS.tram.cars[i].long / 2; return !out && at > half && at < route.long - half; }
/** The joint behind part i. */
export function tramJoint({ s, route }: Mover, i: number) { const at = s - MIDS[i] - TRAINS.tram.cars[i].long / 2 - TRAINS.tram.gap / 2; return between(route, at + 1, at - 1); }
/** Another one this near to the way is in the way, in metres. */
const NEAR: Record<Route['kind'], number> = { car: 2.2, bus: 2.7, tram: 2.5, bike: 1.15 };
/** Seconds: at the stop, for the doors to move, and with shut doors before it leaves. */
const STAND = { bus: 18, tram: 22 }, DOOR = 2, SHUT = 3.5;
/** After this many seconds a cyclist goes round the people. */
const ROUNDS = 3;
/** The speed of one who pushes a bicycle on the ramp. */
const WALK = 1.2;

/** One who drives. tone is its colour, 0 to 1. halt is the number of the next stop. still is true while it stands there, wait counts down, and door is 0 shut to 1 open.
 * ph turns the pedals or moves the legs, walks is true for one who pushes the bicycle, and seen fades that one in and out. */
export interface Mover extends Drives { kind: Route['kind']; model: Model; tone: number; route: Route; halt: number; still: boolean; wait: number; door: number; ph: number; walks: boolean; seen: number }
const movesOf = ({ model }: Mover): Moves => model === 'tram' ? TRAM : model === 'bike' ? CYCLE : MOVES[model];

/** Someone on foot who may stand in a cyclist's way. */
export interface Walker { x: number; y: number; z: number; seen: number; state: string }
/** walks are the crossings: those who drive let people go there. */
export function makeTraffic(seed = 7, walks: Walk[] = makeWalks(ZEBRAS.length)) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, about = (s: number) => s * (0.7 + 0.6 * next());
  const make = (kind: Mover['kind'], model: Model, long: number, route: Route, i: number): Mover => ({ kind, model, tone: next(), route, path: '', s: 0, v: 0, a: 0, keen: kind === 'car' ? 0.88 + 0.17 * next() : kind === 'bike' ? 0.8 + 0.36 * next() : 1, think: 0, long, out: true, passed: 0, halt: 0, still: false, wait: 1.1 * i, door: 0, ph: 6 * next(), walks: false, seen: 1, ...passer() });
  const cars = Array.from({ length: COUNT.car }, (_, i) => { const m = modelOf((i * 37 + 11) % 100); return make('car', m, LONG[m], CARS[0], i); });
  const buses = Array.from({ length: COUNT.bus }, (_, i) => { const m = i % 3 === 2 ? 'bendy' : 'bus'; return make('bus', m, LONG[m], BUSES[0], 0); });
  const trams = Array.from({ length: COUNT.tram }, () => make('tram', 'tram', TRAM_LONG, TRAM_ROUTES[0], 0));
  const bikes = Array.from({ length: COUNT.bike }, (_, i) => make('bike', 'bike', BIKE.long, RIDES[0], i));
  const all = [...trams, ...buses, ...cars, ...bikes], total = (l: readonly Route[]) => l.reduce((sum, r) => sum + r.share, 0), SUM = { car: total(CARS), bike: total(RIDES) };
  /** The seconds until the next bus or tram of each way. */
  const due = [...BUSES, ...TRAM_ROUTES].map((route, i) => ({ route, in: 3 + (i * 47) % 130 }));
  /** Those who may meet: all in the open, or all in the road tunnel. */
  let open: Mover[] = [], under: Mover[] = [];
  const met = (r: Route) => r.deep ? under : open;
  /** Sends one in when the start of its way is free. */
  function enter(a: Mover, route: Route): boolean {
    const inside = route.inside === 'start', k = movesOf(a);
    Object.assign(a, { route, path: route.id, s: 0, v: 0, passed: 0 });
    look(a, met(route), ahead, { sight: 45, near: NEAR[a.kind], step: 1.4 });
    // A tram or a bus needs space for all of its length.
    if (ahead.gap < (a.kind === 'bike' ? 7 : a.kind === 'car' ? 13 : a.long + 4)) return false;
    // Nobody comes in where another one still drives in.
    if (met(route).some(b => b !== a && !b.out && b.route.spots[0] === route.spots[0] && b.route.spots[1] === route.spots[1] && b.s - b.long < 2)) return false;
    Object.assign(a, { v: inside ? 0 : comeIn(ahead, k, (route.top ?? LIMIT) * (a.kind === 'bike' ? 0.55 : 0.95)), a: 0, out: false, halt: 0, still: false, wait: 0, door: 0, walks: inside, seen: inside ? 0 : 1, ...passer() });
    met(route).push(a);
    return true;
  }
  /** Picks a way for a car or a bicycle by its share. */
  function pick(l: readonly Route[], sum: number) { let n = next() * sum; return l.find(r => (n -= r.share) < 0) ?? l[0]; }
  function move(a: Mover, t: number, dt: number, i: number) {
    const { route, kind } = a;
    if (a.out) {
      if (kind !== 'car' && kind !== 'bike') return;
      a.wait -= dt;
      const l = kind === 'car' ? CARS : RIDES;
      // A quiet hour wants only the first ones of the list.
      if (a.wait <= 0 && (i >= Math.max(2, api.busy * COUNT[kind]) || !enter(a, pick(l, SUM[kind])))) a.wait = 1;
      return;
    }
    a.door = Math.min(1, Math.max(0, a.door + (a.still && a.wait > SHUT ? dt : -dt) / DOOR));
    if (a.still) {
      a.wait -= dt;
      // A driver at a line asks for the junction before the doors shut.
      if (a.wait < SHUT && a.asked < 0 && lineOf(a) < 25) a.asked = t;
      if (a.wait > 0) return;
      a.still = false;
      a.halt++;
    }
    const stop = route.halts[a.halt];
    if (stop !== undefined && stop - a.s < 0.6 && a.v < 0.3) { Object.assign(a, { still: true, v: 0, a: 0, wait: about(STAND[kind as 'bus' | 'tram']) }); return; }
    drive(a, met(route), ahead, movesOf(a), NEAR[kind], t, dt, next, walks, kind === 'bike' ? personAhead(a, dt) : stop === undefined ? Infinity : stop + TRAFFIC.gap);
    if (kind === 'bike') pedal(a, dt);
    if (a.s - (route.inside === 'end' ? 0 : a.long) > route.long - (route.inside === 'end' ? 0.1 : 0)) { a.out = true; a.wait = kind === 'bike' ? 2 + 9 * next() : 1 + 5 * next(); }
  }
  let people: readonly Walker[] = [];
  /** The place where a cyclist stops for someone on the way. After a few seconds the cyclist goes round. */
  function personAhead(a: Mover, dt: number): number {
    a.wait = a.v < 0.2 ? a.wait + dt : a.v > 1.5 ? 0 : a.wait;
    if (a.wait > ROUNDS) return Infinity;
    const { spots, y } = a.route, at = Math.floor(a.s), last = spots.length / 2 - 1, x = spots[2 * at], z = spots[2 * at + 1], h = y(x, z);
    let stop = Infinity;
    for (const p of people) {
      if (p.state === 'away' || p.seen < 0.5 || Math.abs(p.x - x) > 8 || Math.abs(p.z - z) > 8 || Math.abs(p.y - h) > 1) continue;
      for (let d = 1; d < 8 && at + d <= last; d++) if ((spots[2 * (at + d)] - p.x) ** 2 + (spots[2 * (at + d) + 1] - p.z) ** 2 < 0.6) { stop = Math.min(stop, a.s + Math.max(0.2, d - 0.4)); break; }
    }
    return stop;
  }
  /** Turns the pedals, or slows one who gets off for the ramp. */
  function pedal(a: Mover, dt: number) {
    const { route: { down, inside, long } } = a, on = inside === 'end' ? a.s - down : inside === 'start' ? down - a.s : -Infinity;
    a.walks = on > 0;
    if (inside) a.v = Math.min(a.v, on > 0 ? WALK : inside === 'end' ? Math.sqrt(WALK * WALK + 1.4 * -on) : Infinity);
    a.seen = Math.min(1, a.seen + 1.5 * dt, inside === 'end' ? Math.max(0, (long - a.s) / 1.5) : 1);
    a.ph += dt * a.v * (a.walks ? 4.3 : 1.5);
  }
  let t = 0;
  // The same people see all of them at the crossings.
  const rolls = all.map((a): Rolls => ({ get s() { return a.s; }, get v() { return a.v; }, get long() { return a.long; }, get out() { return a.out; }, get parts() { return a.route.parts; }, get still() { return a.still; }, rail: a.kind === 'tram' }));
  function step(dt: number, around: readonly Walker[] = []) {
    t += dt;
    people = around;
    lookOut(walks, rolls, dt, WAITS);
    open = all.filter(a => !a.out && !a.route.deep);
    under = all.filter(a => !a.out && a.route.deep);
    for (const d of due) if ((d.in -= dt * api.busy) < 0) { const a = (d.route.kind === 'bus' ? buses : trams).find(b => b.out); d.in = a && enter(a, d.route) ? about(d.route.every) : 2; if (a?.out === false) { const l = a.kind === 'bus' ? buses : trams; l.push(l.splice(l.indexOf(a), 1)[0]); } }
    for (const l of [trams, buses, cars, bikes]) l.forEach((a, i) => move(a, t, dt, i));
    grant(open);
  }
  const api = { all, walks, cars, buses, trams, bikes, /** The share of all that drives, 0 to 1. */ busy: 1, step };
  // The place opens on streets in use.
  for (let i = 0; i < 8 * 80; i++) step(1 / 8);
  return api;
}
