// The cars and the buses on Broadway and the Drive: the corner's lights, and who drives where. Pure: no three.js here.
import { bendTop, block, canStop, chance, comeIn, follow, lampAt, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Driver, Lamp } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import type { BusKind, CarKind } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { IDS, NEXT, ON, ROUTES, SHIFT, WAYS } from './lanes.ts';
import type { Group, RouteId, WayId } from './lanes.ts';
import { OVER, ZEBRAS } from './zebras.ts';
import type { Way as Walk } from '../../../shared/diorama/crowd.js';

/** The lights: seconds of green for each group in turn, then yellow, then red for all. */
export const LIGHTS = { turns: ['broadway', 'left', 'drive'] as const, green: { broadway: 30, left: 14, drive: 33 } as Record<Group, number>, yellow: 3.5, clear: 2 };
export const lamp = (group: Group, t: number): Lamp => lampAt(LIGHTS, group, t);
/** The seconds from t until the next group gets green, while this group has it. Else 0. */
export function timeLeft(group: Group, t: number): number {
  if (lamp(group, t) !== 'green') return 0;
  const { turns, green, yellow, clear } = LIGHTS;
  let u = t % turns.reduce((sum, g) => sum + green[g] + yellow + clear, 0);
  for (const g of turns) { if (g === group) return green[g] + yellow + clear - u; u -= green[g] + yellow + clear; }
  return 0;
}

/** The share of each kind, of a hundred. Large cars and pickups are common here. */
export const MIX = { suv: 28, sedan: 20, pickup: 13, hatch: 12, evsedan: 9, van: 7, small: 5, evhatch: 4, covered: 2 } as const;
export type Rare = 'compact';
/** The buses that stand ready, by kind. */
export const FLEET = { trolley: 4, trolleyBendy: 4, rapid: 8 } as const satisfies Partial<Record<BusKind, number>>;
export type Bus = keyof typeof FLEET;
export type Kind = keyof typeof MIX | Rare | Bus;
/** The seconds at a stop, with the doors open for all but the last ones. The doors take one second. */
const HALT = { time: 15, shut: 2 }, PATIENCE = 6;
/** The seconds that the fast bus waits behind the trench, with its doors shut. The next one queues behind it. */
const REST = 50;
export const KINDS = Object.keys(MIX) as (keyof typeof MIX)[];
/** One car. paint is its colour, 0 to 1. runs is true when it is too near to stop at the lights. out is true while it waits in the dark.
 * A bus has a route. wait is its time left at the stop, door is 0 shut to 1 open, and served is true after the stop.
 * idle is how long it stands before a lane that it cannot join. */
export interface Vehicle extends Driver { kind: Kind; paint: number; path: WayId; runs: boolean; out: boolean; route: RouteId | null; wait: number; door: number; served: boolean; idle: number }

const TOTAL = IDS.reduce((sum, id) => sum + WAYS[id].share, 0);
/** want is the number of cars on the roads, and most the highest number that an hour asks for. The rest wait in the dark. The buses come by the clock. rare: the kind that one early car takes, or null. */
export function makeTraffic(seed = 5, want = 40, rare: Rare | null = null, most = want) {
  const next = chance(seed), pool = Math.round(most * 1.25), all: Vehicle[] = [];
  let t = 0;
  // Each kind gets its share of the pool, one at least.
  const kinds: Kind[] = KINDS.flatMap(k => Array.from({ length: Math.max(1, Math.round(pool * MIX[k] / 100)) }, () => k));
  if (rare) kinds.push(rare);
  const put = (kind: Kind, route: RouteId | null = null) => all.push({ kind, paint: next(), path: 'eastInner', s: -1e3, v: 0, a: 0, keen: 0.86 + next() * 0.2, think: 0, runs: false, long: LONG[kind], out: true, route, wait: 0, door: 0, served: false, idle: 0 });
  for (const kind of kinds) put(kind);
  const cars = [...all];
  for (const kind of Object.keys(FLEET) as Bus[]) for (let i = 0; i < FLEET[kind]; i++) put(kind, (Object.keys(ROUTES) as RouteId[]).find(r => ROUTES[r].bus === kind));
  const buses = all.slice(cars.length);
  // The seconds until the next bus of each route. The first ones come one after the other.
  const due = (Object.keys(ROUTES) as RouteId[]).map((id, i) => ({ id, in: 3 + 11 * i }));
  const chained = new Set(Object.values(NEXT).map(n => n.to));
  // The cars in the dark, first come first.
  let queue = cars.map(a => ({ a, at: a.kind === rare ? -1 : next() })).sort((p, q) => p.at - q.at).map(q => q.a);
  /** The crossings: who is on them, and when a person may go. */
  const walks: Walk[] = ZEBRAS.map(() => ({ on: 0, asks: false, go: false, tram: 0 }));
  // The groups with a car in the corner.
  const inside = new Set<Group>(), busy = (g: Group) => inside.size > (inside.has(g) ? 1 : 0);

  const ahead: Ahead = { gap: 0, v: 0 };
  // The free space ahead of a, and the speed of what drives there.
  function look(a: Vehicle) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of all) {
      if (b === a || b.out) continue;
      const on = ON[a.path][b.path], parts = Math.max(2, Math.ceil(b.long / 4));
      // Any part of b in a's lane counts, so a car that comes in from the side does too.
      for (let k = parts; k >= 0; k--) {
        const u = b.s - b.long * k / parts;
        const i = Math.round(u), s = u < 0 ? on[0] + u : on[Math.min(i, on.length - 1)] + u - Math.min(i, on.length - 1);
        if (!(s > a.s)) continue;
        if (s - a.s < ahead.gap) { ahead.gap = s - a.s; ahead.v = b.v; }
        break;
      }
    }
  }
  // A vehicle moves over into a lane when nobody is beside it there, or so near behind that they must brake hard.
  function joins(a: Vehicle, dt: number) {
    const shift = SHIFT[a.path], join = WAYS[a.path].joins.find(j => j.from >= a.s);
    if (!join || !shift || join.from - a.s > 30) { a.idle = 0; return; }
    // Who waits too long for the right turn goes straight on.
    a.idle = a.v < 0.05 && join.from - a.s < 3 ? a.idle + dt : 0;
    if (a.path === 'westRight' && a.idle > PATIENCE) { a.s = ON.westOuter.westRight[Math.round(a.s)] + a.s - Math.round(a.s); a.path = 'westOuter'; a.idle = 0; return; }
    for (const b of all) {
      // The place of b's front on the way of a. One that stands does not count behind.
      const s = b.s + shift[b.path];
      if (b !== a && !b.out && s > join.from - 1 - (b.v > 0.3 ? 7 + 3 * b.v : 0) && s - b.long < join.from + 6) block(ahead, join.from - a.s + 1);
    }
  }
  // A driver lets one in that has begun to move over.
  function lets(a: Vehicle) {
    for (const b of all) {
      const shift = SHIFT[b.path]?.[a.path] ?? NaN;
      if (b === a || b.out || !WAYS[b.path].joins.some(j => b.s > j.from + 0.5 && b.s < j.upTo + 8)) continue;
      const gap = b.s - b.long - shift - a.s;
      if (gap > 0.5 && gap < ahead.gap) { ahead.gap = gap; ahead.v = b.v; }
    }
  }
  function drive(a: Vehicle, dt: number) {
    const w = WAYS[a.path], k = MOVES[a.kind], line = w.line - a.s, go = line > 0 && lamp(w.group, t) === 'green' && !busy(w.group) && !OVER[a.path].some(c => !c.beside && walks[c.i].on > 0);
    look(a);
    // A car that can no longer stop with ease goes through on yellow.
    a.runs = go ? a.v * a.v > 5 * line : a.runs && a.v > 2;
    if (line > 0 && !go && !a.runs) block(ahead, line + 1);
    // Who turns right gives way to the people who walk beside the cars.
    for (const c of OVER[a.path]) if (c.beside && a.s < c.at && c.at - a.s < 30 && (walks[c.i].on > 0 || walks[c.i].asks && walks[c.i].go) && canStop(a.v, c.at - a.s, 4.5, 0.1)) block(ahead, c.at - a.s + 0.6);
    if (a.route) {
      const to = ROUTES[a.route].halt - a.s;
      a.door = Math.min(1, Math.max(0, a.door + (a.wait > HALT.shut && a.route !== 'waits' ? dt : -dt)));
      if (a.wait > 0) { a.wait -= dt; a.v = a.a = 0; a.served = a.wait <= 0; return; }
      if (!a.served) {
        if (to < 0.6 && a.v < 0.3) { a.wait = a.route === 'waits' ? REST : HALT.time; a.v = a.a = 0; return; }
        block(ahead, to + TRAFFIC.gap);
      }
    }
    joins(a, dt);
    lets(a);
    follow(a, ahead, k, bendTop(a, w.segs, k, k.top * a.keen), dt, next);
  }
  // A car that waits in the dark takes a way at random, and comes in when its lane has room.
  function enter(a: Vehicle) {
    let n = next() * TOTAL;
    a.path = a.route ? ROUTES[a.route].way : IDS.find(id => (n -= WAYS[id].share) < 0) ?? IDS[0];
    // Just behind the start, so that one that came in this step counts as ahead.
    a.s = -0.01;
    look(a);
    if (ahead.gap < 11) return false;
    a.v = comeIn(ahead, MOVES[a.kind], 12);
    a.a = a.s = 0;
    a.out = a.runs = a.served = false;
    a.wait = a.door = 0;
    return true;
  }
  let pause = 0;
  /** Moves the traffic on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    inside.clear();
    for (const a of all) if (!a.out && a.s > WAYS[a.path].line && a.s - a.long < WAYS[a.path].clear) inside.add(WAYS[a.path].group);
    for (const d of due) {
      if ((d.in -= dt) > 0) continue;
      const a = buses.find(b => b.out && b.kind === ROUTES[d.id].bus);
      if (!a) continue;
      a.route = d.id;
      // The first bus alone comes from the dark where the one before drives on.
      if (enter(a)) d.in = chained.has(d.id) ? Infinity : ROUTES[d.id].every * (0.85 + 0.3 * next());
    }
    let on = 0;
    for (const a of all) if (!a.out) {
      drive(a, dt);
      const then = a.route && a.served ? NEXT[a.route] : undefined;
      if (then && a.s >= then.from) { a.s += then.by; a.path = ROUTES[then.to].way; a.route = then.to; a.served = false; }
      if (a.s - a.long > WAYS[a.path].long) { a.out = true; a.v = a.a = 0; a.s = -1e3; if (!a.route) queue.push(a); } else if (!a.route) on++;
    }
    // People may go while their light is green, and no car is on the crossing or still in the corner from before.
    ZEBRAS.forEach(({ group, parts }, i) => {
      const w = walks[i];
      w.go = lamp(group, t) === 'green' && !busy(group) && !all.some(a => !a.out && parts.some(p => p.id === a.path && a.s > p.at - 0.3 && a.s - a.long < p.past));
      w.tram = timeLeft(group, t) - 1;
    });
    // They come in one by one, and not in a pack.
    if (on < want && queue.length && (pause -= dt) < 0) { pause = 0.3 + 1.2 * next(); if (enter(queue[0])) queue = queue.slice(1); }
  }
  // The scene opens on full roads.
  for (let i = 0; i < 1500; i++) step(0.1);
  return { all, step, walks, get t() { return t; }, get want() { return want; }, set want(n: number) { want = n; } };
}
export type Road = ReturnType<typeof makeTraffic>;
