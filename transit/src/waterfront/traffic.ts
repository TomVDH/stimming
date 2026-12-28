// The cars and the trolleybuses: the lights at Seymour Street, who drives where, and the stops. Pure: no three.js here.
// The times of the lights, and how many cars and buses there are, are guesses.
import { block, canStop, chance, comeIn, follow, lampAt, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Driver, Lamp } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import type { CarKind } from '../../../shared/vehicles/sizes.js';
import { heed, makeWalks } from '../crossings.ts';
import { MOVES } from '../moves.ts';
import { look } from '../sight.ts';
import { paceAt } from '../ways.ts';
import { IDS, LANES, OVER, ROUTE_IDS, ROUTES } from './lanes.ts';
import type { Group, Lane, LaneId, Place, Route, RouteId } from './lanes.ts';
import { PARTS } from './zebras.ts';

/** The lights: seconds of green for each street in turn, then yellow, then red for all. */
export const LIGHTS = { turns: ['cordova', 'seymour'] as const, green: { cordova: 30, seymour: 30 } as Record<Group, number>, yellow: 3.5, clear: 2 };
export const lamp = (group: Group, t: number): Lamp => lampAt(LIGHTS, group, t);
/** The seconds from t until the other street gets green, while this one has it. Else 0. */
export function timeLeft(group: Group, t: number): number {
  if (lamp(group, t) !== 'green') return 0;
  let u = t % LIGHTS.turns.reduce((sum, g) => sum + LIGHTS.green[g] + LIGHTS.yellow + LIGHTS.clear, 0);
  for (const g of LIGHTS.turns) { const all = LIGHTS.green[g] + LIGHTS.yellow + LIGHTS.clear; if (g === group) return all - u; u -= all; }
  return 0;
}
/** The share of each kind, of a hundred: as at Commercial–Broadway. */
export const MIX = { suv: 28, sedan: 20, pickup: 13, hatch: 12, evsedan: 9, van: 7, small: 5, evhatch: 4, covered: 2 } as const satisfies Partial<Record<CarKind, number>>;
export const KINDS = Object.keys(MIX) as (keyof typeof MIX)[];
/** The buses that stand ready, by kind. */
export const FLEET = { trolley: 6, trolleyBendy: 4 } as const;
export type Rare = 'compact';
export type Kind = keyof typeof MIX | Rare | keyof typeof FLEET;
/** This share of the cars drives on the harbour road. */
const QUAY = 0.2;
/** Seconds at a stop, and how long before the start the doors shut. They take one second. */
export const HALT = { time: 16, shut: 2 };
/** How far a driver looks, how near to its way another one is in the way, and the step of the look. */
const EYES = { sight: 45, near: 1.7, step: 1.6 };
/** One vehicle. paint is its colour, 0 to 1. path is the name of its lane. runs is true when it is too near to stop at the lights.
 * A bus has a line. wait is its time left at the stop, door is 0 shut to 1 open, and served is true after the stop. */
export interface Vehicle extends Driver { kind: Kind; paint: number; path: LaneId; route: Lane; place: Place; line: RouteId | null; out: boolean; passed: number; runs: boolean; wait: number; door: number; served: boolean }

const share = (place: Place) => IDS.filter(id => LANES[id].place === place).reduce((sum, id) => sum + LANES[id].share, 0), TOTAL = { city: share('city'), harbour: share('harbour') };
/** Past its last crossing a vehicle is out of the corner. */
const CLEAR = Object.fromEntries(IDS.map(id => [id, Math.max(0, ...PARTS[id].map(p => p.past))])) as Record<LaneId, number>;
/** want is the number of cars on the roads, and most the highest number that an hour asks for. The rest wait off the block. The buses come by the clock. rare: the kind that one early car takes, or null. */
export function makeTraffic(seed = 5, want = 20, rare: Rare | null = null, most = want) {
  const next = chance(seed), all: Vehicle[] = [], pool = Math.round(most * 1.25), ahead: Ahead = { gap: 0, v: 0 }, walks = makeWalks(OVER.length);
  const kinds: Kind[] = KINDS.flatMap(k => Array.from({ length: Math.max(1, Math.round(pool * MIX[k] / 100)) }, () => k));
  if (rare) kinds.push(rare);
  const put = (kind: Kind, place: Place, line: RouteId | null = null) => all.push({ kind, paint: next(), path: 'eastInner', route: LANES.eastInner, place, line, s: -1e3, v: 0, a: 0, keen: 0.86 + next() * 0.2, think: 0, long: LONG[kind], out: true, passed: 0, runs: false, wait: 0, door: 0, served: false });
  kinds.forEach((k, i) => put(k, k !== rare && (i * 0.618) % 1 < QUAY ? 'harbour' : 'city'));
  const cars = [...all];
  for (const kind of Object.keys(FLEET) as (keyof typeof FLEET)[]) for (let i = 0; i < FLEET[kind]; i++) put(kind, 'city', ROUTE_IDS.find(r => ROUTES[r].bus === kind));
  const buses = all.slice(cars.length), of = { city: all.filter(a => a.place === 'city'), harbour: all.filter(a => a.place === 'harbour') };
  // The first buses come one after the other.
  const due = ROUTE_IDS.map((id, i) => ({ id, in: 3 + 17 * i }));
  // First come, first served. The rare car leads.
  let queue = cars.map(a => ({ a, at: a.kind === rare ? -1 : next() })).sort((p, q) => p.at - q.at).map(q => q.a), t = 0, pause = 0;
  const inside = new Set<Group>(), busy = (g: Group) => inside.size > (inside.has(g) ? 1 : 0);

  function drive(a: Vehicle, dt: number) {
    const { route: w } = a, k = MOVES[a.kind], parts = PARTS[a.path];
    look(a, of[a.place], ahead, EYES);
    heed({ s: a.s, v: a.v, long: a.long, out: false, parts }, walks, ahead);
    if (w.light) {
      const line = w.light.at - a.s, go = line > 0 && lamp(w.light.group, t) === 'green' && !busy(w.light.group);
      // One that can no longer stop with ease goes through on yellow.
      a.runs = go ? a.v * a.v > 5 * line : a.runs && a.v > 2;
      if (line > 0 && !go && !a.runs) block(ahead, line + 0.6);
      // Who turns gives way to people who have green too.
      if (line <= 0) for (const p of parts) { const d = p.at - a.s; if (d > 0 && d < 30 && walks[p.i].asks && walks[p.i].go && canStop(a.v, d, 4.5, 0.1)) block(ahead, d + 0.6); }
    }
    const bus: Route | null = a.line && ROUTES[a.line];
    if (bus) {
      a.door = Math.min(1, Math.max(0, a.door + (a.wait > HALT.shut ? dt : -dt)));
      if (a.wait > 0) { a.wait -= dt; a.v = a.a = 0; a.served = a.wait <= 0; return; }
      if (!a.served && bus.stop) {
        const to = bus.halt - a.s;
        if (to < 0.6 && a.v < 0.3) { a.wait = HALT.time; a.v = a.a = 0; return; }
        block(ahead, to + TRAFFIC.gap);
      }
    }
    follow(a, ahead, k, paceAt(w, a.s, Math.min(w.top, k.top), k, a.keen), dt, next);
  }
  /** Sends one in at the start of its lane, when that is free. */
  function enter(a: Vehicle): boolean {
    let n = next() * TOTAL[a.place];
    a.path = a.line ? ROUTES[a.line].lane : IDS.find(id => LANES[id].place === a.place && (n -= LANES[id].share) < 0)!;
    a.route = LANES[a.path];
    a.s = 0;
    look(a, of[a.place], ahead, EYES);
    if (ahead.gap < 12) { a.s = -1e3; return false; }
    Object.assign(a, { v: comeIn(ahead, MOVES[a.kind], a.route.top), a: 0, out: false, runs: false, wait: 0, door: 0, served: false });
    return true;
  }
  /** Moves all on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    inside.clear();
    for (const a of all) if (!a.out && a.route.light && a.s > a.route.light.at + 0.5 && a.s - a.long < CLEAR[a.path]) inside.add(a.route.light.group);
    for (const d of due) {
      if ((d.in -= dt) > 0) continue;
      const a = buses.find(b => b.out && b.kind === ROUTES[d.id].bus);
      if (!a) continue;
      a.line = d.id;
      if (enter(a)) d.in = ROUTES[d.id].every * (0.85 + 0.3 * next());
    }
    let on = 0;
    for (const a of all) if (!a.out) {
      drive(a, dt);
      if (a.s - a.long > a.route.long) { Object.assign(a, { out: true, v: 0, a: 0, s: -1e3 }); if (!a.line) queue.push(a); } else if (!a.line) on++;
    }
    // People go with their green, when nobody drives on the crossing or stands in the corner.
    OVER.forEach(({ group }, i) => {
      const w = walks[i];
      w.go = lamp(group, t) === 'green' && !busy(group) && !of.city.some(a => !a.out && PARTS[a.path].some(p => p.i === i && a.s > p.at - 0.3 && a.s - a.long < p.past));
      w.tram = timeLeft(group, t) - 1;
    });
    // They come in one by one, and not in a pack.
    if (on < want && queue.length && (pause -= dt) < 0) { pause = 0.4 + 1.8 * next(); if (enter(queue[0])) queue = queue.slice(1); else queue = [...queue.slice(1), queue[0]]; }
  }
  // The place opens with full streets.
  for (let i = 0; i < 1500; i++) step(0.1);
  return { all, buses, walks, step, get t() { return t; }, get want() { return want; }, set want(n: number) { want = n; } };
}
export type Road = ReturnType<typeof makeTraffic>;
