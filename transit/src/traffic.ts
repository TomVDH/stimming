// The road traffic: lights, followers and how each kind drives. Pure: no three.js here.
import { bendTop, block, canStop, chance, comeIn, follow, lampAt, TRAFFIC } from '../../shared/trafficsim.js';
import type { Ahead, Lamp, Moves } from '../../shared/trafficsim.js';
import { BUS, LONG } from '../../shared/vehicles/sizes.js';
import { DOOR } from './dims.ts';
import { BONDS, GIVE, HOLD, IDS, LAST, LEADS, lengthOf, PATHS, STOPS_FOR, TRACK, TRACK_IDS, WAYS, YIELDS } from './lanes.ts';
import type { BayStop, Cross, Group, Heading, PathId, TrackId } from './lanes.ts';
import { ON, ZEBRAS } from './zebras.ts';

/** The lights: seconds of green for each group in turn, then yellow, then all red. */
export const LIGHTS = { green: { main: 20, mainLeft: 12, avenue: 16, avenueLeft: 12 } as Record<Group, number>, yellow: 3, clear: 2 };
const PLAN = { ...LIGHTS, turns: ['main', 'mainLeft', 'avenue', 'avenueLeft'] as const };
export type { Lamp };
export const lamp = (group: Group, t: number): Lamp => lampAt(PLAN, group, t);
/** People get a red light this many seconds before the end of the green, so that the last ones get over. */
export const WALK_OFF = 9;
/** True while people may step on a crossing beside the group's lanes. */
export const walk = (group: Group, t: number) => lamp(group, t) === 'green' && lamp(group, t + WALK_OFF) === 'green';

/** The kinds of shared/vehicles/car.ts. */
export const SMALL = ['hatch', 'estate', 'small', 'sedan', 'van', 'pickup', 'covered'] as const;
/** The rare car of the shared vehicles. Few pages have it, and then it is one car. */
export type Rare = 'compact';
export type Small = typeof SMALL[number] | Rare;
export type Kind = Small | 'bus' | 'bendy';
export { BUS, LONG };
/** This share of the buses wears the Brussels colours. The others are Flemish. */
export const BRUSSELS = 0.2;
/** One vehicle. paint is its colour, 0 to 1. A bus takes a new one each time it comes in from the dark. s is its front bumper on the path. a is its pull-away or its brakes now. keen is its driver, about 1. think is the time before it moves off. idle is how long it has stood, and bold is true for one that has waited too long at the ring. runs is true when it is too near to stop at the lights. wait counts down at a stop. door is 0 shut to 1 open. */
export interface Vehicle { kind: Kind; paint: number; path: PathId; s: number; v: number; a: number; keen: number; think: number; idle: number; bold: boolean; runs: boolean; long: number; wait: number; door: number; served: boolean; out: boolean }

const isBus = (a: Vehicle) => a.kind === 'bus' || a.kind === 'bendy';
// Top speed, pull-away, brakes and sideways pull in a turn, for each kind.
const MOVES: Record<Kind, Moves> = {
  sedan: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, hatch: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, small: { top: 13.9, a: 2, b: 2.4, side: 2.8 }, estate: { top: 13.9, a: 2, b: 2.4, side: 2.8 }, van: { top: 13, a: 1.7, b: 2.2, side: 2.4 },
  compact: { top: 13.9, a: 2, b: 2.4, side: 2.8 }, pickup: { top: 13, a: 1.8, b: 2.2, side: 2.4 }, covered: { top: 13, a: 1.8, b: 2.2, side: 2.4 },
  bus: { top: 11.5, a: 1.1, b: 1.5, side: 1.5 }, bendy: { top: 11.5, a: 1, b: 1.4, side: 1.4 },
};
// The seconds at the ring after which a driver goes at the first small gap.
const BOLD = 35;
// People keep a crossing for turn seconds while a vehicle waits.
// Then the vehicles have it for rest seconds.
const SHARED = { turn: 4, rest: 9 };
// Speed at a give-way line.
// A vehicle in the ring counts for the next arm from near metres before it.
// On the square's bus roads a bus goes at town speed.
const DRIVE = { square: 8, near: 26, ring: 6.5 };
/** The bus stops: the front bumper's x, and the seconds at the stop. */
export const HALT = { east: 24, west: 2, time: 14, square: 38 };
const haltAt = (id: PathId) => PATHS[id].stop?.halt ?? (id === 'eastKerb' ? HALT.east - PATHS[id].x : PATHS[id].x - HALT.west);

/** What the followers look at. */
interface Body { path: PathId | TrackId; s: number; v: number; long: number; out: boolean; served?: boolean }
/** A tram on the avenue. The timetable moves it, and calls when it wants to pass the ring.
 * goes is true from the lights until its rear is over, on from the ring's edge until its rear is clear.
 * since counts the seconds that the cars wait for it. */
export interface Tram extends Body { path: TrackId; calls: boolean; goes: boolean; on: boolean; since: number }
/** A crossing now. The crowd sets on, the people on it, and asks, true when somebody wants to cross.
 * go is true when people may step on it. tram is the seconds until the next tram gets there; the timetable sets it.
 * turn counts the seconds that vehicles stand for people, and rest the seconds that people let vehicles pass. */
export interface Walk { on: number; asks: boolean; go: boolean; tram: number; turn: number; rest: number }
/** The rear of b on a's path, or null when b is not on it. */
function rearOn(a: Body, b: Body): number | null {
  const rear = b.s - b.long, { way, past } = BONDS[a.path][b.path];
  // A bus that leaves its stop has the passing lane behind it.
  const left = past && a.served && way && way.from < 0;
  if (way && !left && rear < way.upTo && b.s > way.from) return rear + way.shift;
  // Before its own stop a bus does not look at the stops ahead: it halts short of them.
  return past && a.served && rear < past.upTo && b.s > past.from ? rear + past.shift : null;
}

// How many vehicles take each path on every arm.
type Share = Partial<Record<'mid' | 'left' | 'right' | 'kerb' | 'out' | 'back', number>>;
const SHARE: Record<Heading | 'left', Share> = { east: { mid: 12, left: 4, right: 3, out: 4 }, west: { mid: 12, left: 6 }, north: { mid: 12, left: 6, right: 4 }, south: { mid: 9, left: 5, right: 3, kerb: 5, out: 4 }, left: { kerb: 5, back: 6 } };
/** want is the number of cars and vans that may be on the roads. The rest wait in the dark. rare: the kind that one early car takes, or null. */
export function makeTraffic(seed = 7, want = 62, rare: Rare | null = null) {
  // The buses' colours have their own dice, so they move no vehicle.
  const next = chance(seed), dice = chance(seed + 90);
  const all: Vehicle[] = [];
  let t = 0;
  const put = (path: PathId, kind: Kind) => all.push({ kind, paint: next(), path, s: -1e3, v: 0, a: 0, keen: 0.88 + next() * 0.2, think: 0, idle: 0, bold: false, runs: false, long: LONG[kind], wait: 0, door: 0, served: false, out: true });
  // Hatchbacks, large and small, are the most common, as in Belgium. Then come the estates.
  // Pickups are very rare here: one open and one covered among all the cars.
  let cars = 0;
  const small = (): Kind => { const k = next(), n = cars++; return n === 2 && rare ? rare : n === 23 ? 'pickup' : n === 52 ? 'covered' : k < 0.15 ? 'van' : k < 0.48 ? 'hatch' : k < 0.62 ? 'small' : k < 0.85 ? 'estate' : 'sedan'; };
  for (let i = 0; i < 12; i++) {
    for (const h of ['east', 'west', 'north', 'south', 'left'] as const) for (const [way, id] of [['kerb', 'Kerb'], ['right', 'Right'], ['mid', 'Mid'], ['left', 'Left'], ['out', 'Out'], ['back', 'Back']] as const) {
      if (i < (SHARE[h][way] ?? 0)) put(`${h}${id}` as PathId, small());
    }
    if (i < 3) put('eastKerb', 'bus');
    if (i < 2) put('westKerb', 'bendy');
  }
  // Each stop on the square has its own route, with one bus.
  for (const id of IDS) if (PATHS[id].stop) put(id, id === 'near1' || id === 'far3' ? 'bendy' : 'bus');
  // The vehicles in the dark, first come first. The rare car never waits, so a quiet night shows it too.
  let queue = [...all].sort((a, b) => +(b.kind === rare) - +(a.kind === rare));
  // The groups with a vehicle in the junction.
  const inside = new Set<Group>();
  let tram = false;
  const trams = Object.fromEntries(TRACK_IDS.map(path => [path, { path, s: 0, v: 0, long: 0, out: true, calls: false, goes: false, on: false, since: 0 }])) as Record<TrackId, Tram>;
  const guests = Object.values(trams), bodies: Body[] = [...all, ...guests];
  const busy = (g: Group) => inside.size > (inside.has(g) ? 1 : 0);

  // The free space ahead of a, and the speed of what stands there.
  const ahead: Ahead = { gap: 0, v: 0 };
  function look(a: Body) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of bodies) {
      if (b === a || b.out) continue;
      // One in the ring that stops for a is not ahead of it. Else the two would wait for each other.
      if (a.s > GIVE[a.path] && b.s < (STOPS_FOR[a.path]?.[b.path] ?? -Infinity)) continue;
      const rear = rearOn(a, b);
      if (rear === null || rear + b.long <= a.s || rear - a.s >= ahead.gap) continue;
      ahead.gap = rear - a.s;
      ahead.v = b.v;
    }
  }
  // A vehicle stops before the ring while one that has the right of way comes round.
  const come = (c: Cross) => all.some(b => b.path === c.j && !b.out && b.s > Math.max(GIVE[c.j], c.from - DRIVE.near) && b.s - b.long < c.upTo);
  // One that has waited long goes when all who come round can stop for it with ease.
  const presses = (c: Cross) => all.some(b => b.path === c.j && !b.out && b.s > Math.max(GIVE[c.j], c.from - DRIVE.near) && b.s - b.long < c.upTo && !(b.s < c.from - 1 && canStop(b.v, c.from - 1 - b.s, 2, 0.6)));
  // One in the ring stops for a vehicle that is still on its way in.
  const joins = (c: Cross) => all.some(b => b.path === c.i && !b.out && b.s > GIVE[c.i] && b.s - b.long < c.past);
  // The metres that the vehicles on a's way take up between two points of their own.
  const filled = (a: Body, from: (b: Body) => number, upTo: (b: Body) => number) =>
    bodies.reduce((sum, b) => b !== a && !b.out && WAYS[b.path].arm && BONDS[a.path][b.path].way && b.s > from(b) && b.s - b.long < upTo(b) ? sum + b.long + 2.5 : sum, 0);
  // A vehicle to the ring goes at the lights only when the avenue has room for it, so that no queue stands in the junction.
  const room = (a: Body) => WAYS[a.path].arm !== 'N' || LAST[a.path] - WAYS[a.path].clear - a.long > filled(a, b => WAYS[b.path].line, b => LAST[b.path]);
  // A tram asks the ring to wait when it has no car before it, and room behind the ring.
  function ready(g: Tram) {
    if (g.path === 'tramOut') return TRACK.tramOut.line - TRACK.tramOut.leave - g.long > filled(g, b => LAST[b.path], b => WAYS[b.path].line);
    look(g);
    return ahead.gap > GIVE[g.path] - g.s;
  }
  // The ring is clear for a tram when no vehicle stands or drives in its way.
  const clear = (g: Tram) => g.since > 1.5 && !all.some(a => { const h = HOLD[g.path][a.path]; return h && !a.out && a.s > h.at && a.s - a.long < h.past + 1; });
  // At each kerb of the square one bus at a time swings in or pulls out.
  const moves: Record<'near' | 'far', Vehicle | null> = { near: null, far: null };
  // True when a may pull out: no other bus moves, and none stands at a stop ahead.
  const goes = (a: Vehicle, p: BayStop) => !moves[p.kerb] && !all.some(b => { const q = PATHS[b.path].stop; return q && q.kerb === p.kerb && q.order > p.order && !b.out && b.s > q.halt - 1 && b.s - b.long < q.end; });
  const walks: Walk[] = ZEBRAS.map(() => ({ on: 0, asks: false, go: false, tram: Infinity, turn: 0, rest: 0 }));
  // True while the vehicles must leave a crossing to the people.
  const held = (w: Walk) => w.on > 0 || w.asks && w.rest <= 0;
  // People step on only before vehicles that can brake with ease.
  const eases = (a: Vehicle, d: number) => canStop(a.v, d, 3, 0.5, 0.05);
  const stops = (a: Vehicle, d: number) => canStop(a.v, d, 4.5, 0.1);
  function drive(a: Vehicle, dt: number) {
    const p = PATHS[a.path], k = MOVES[a.kind], bus = isBus(a), { stop } = p, mine = stop && moves[stop.kerb] === a;
    look(a);
    const line = p.line - a.s, go = line > 0 && lamp(p.group, t) === 'green' && !busy(p.group) && room(a);
    // A vehicle that can no longer stop with ease goes through on yellow.
    a.runs = go ? a.v * a.v > 5 * line : a.runs && a.v > 2;
    if (line > 0 && !go && !a.runs) block(ahead, line + 1);
    if (bus && !a.served) {
      const d = haltAt(a.path) - a.s;
      if (a.wait > 0) { a.wait -= dt; a.v = a.a = 0; a.served = a.wait <= 0; return; }
      if (d < 0.6 && a.v < 0.3) { a.wait = stop ? HALT.square : HALT.time; a.v = a.a = 0; if (mine) moves[stop!.kerb] = null; return; }
      block(ahead, d + TRAFFIC.gap);
      const pull = (stop?.pull ?? -1) - a.s;
      if (stop && !mine && pull > 0 && pull < 25) { if (moves[stop.kerb] || ahead.gap < pull) block(ahead, pull + 1); else moves[stop.kerb] = a; }
    }
    if (stop && a.served) {
      // It pulls out when the kerb is free, and lets the next bus move when it is past the last stop.
      if (!mine && a.s < stop.halt + 1) { if (goes(a, stop)) moves[stop.kerb] = a; else { a.v = a.a = 0; return; } }
      if (mine && a.s - a.long > stop.end) moves[stop.kerb] = null;
    }
    let top = stop && a.s - a.long < (stop.kerb === 'near' ? 1e3 : stop.end) && a.s > (stop.kerb === 'near' ? stop.halt - 60 : 0) ? DRIVE.square : k.top * a.keen;
    top = bendTop(a, p.segs, k, top);
    const give = GIVE[a.path] - a.s;
    a.idle = a.v < 0.05 ? a.idle + dt : 0;
    a.bold = give > 0 && (a.bold || give < 3 && a.idle > BOLD);
    if (YIELDS[a.path].length && give > 0 && give < 40) {
      top = Math.min(top, Math.sqrt(DRIVE.ring ** 2 + 4 * give));
      if (stops(a, give) && YIELDS[a.path].some(a.bold ? presses : come)) block(ahead, give + 1);
    }
    for (const g of guests) if (g.since) {
      const h = HOLD[g.path][a.path], d = h && g.s - g.long < h.over ? h.at - a.s : 0;
      if (d > 0 && d < 40 && stops(a, d)) block(ahead, d + 1);
    }
    for (const c of LEADS[a.path]) if (a.s < c.from && c.from - a.s < 40 && stops(a, c.from - a.s) && joins(c)) block(ahead, c.from - a.s + 1);
    for (const c of ON[a.path]) {
      const d = c.at - a.s;
      // A bus that halts before the crossing takes its stop as its line.
      if (d < -0.1 || d > 45 || !stops(a, d) || stop && !a.served && stop.halt < c.at + 0.3) continue;
      // Where the rear comes to rest behind the vehicle ahead. No vehicle stands on a crossing.
      const rest = a.s + ahead.gap - TRAFFIC.gap + ahead.v ** 2 / 6 - a.long;
      if (held(walks[c.i]) || rest < c.past - 0.3) block(ahead, d + 0.6);
    }
    follow(a, ahead, k, top, dt, next);
  }
  // A vehicle that waits in the dark comes in when the lane has room.
  function enter(a: Vehicle) {
    // Just behind the start, so that one that came in this step counts as ahead.
    a.s = -0.01;
    look(a);
    if (ahead.gap < 9) return;
    a.v = comeIn(ahead, MOVES[a.kind]);
    if (isBus(a)) a.paint = dice();
    a.a = a.s = 0;
    a.out = false;
  }
  /** People and vehicles take turns on a crossing. */
  function share(dt: number) {
    for (const w of walks) { w.go = w.asks && w.rest <= 0; if (!w.on) w.rest -= dt; }
    const queued = new Set<number>();
    for (const a of all) if (!a.out) for (const { i, at, past } of ON[a.path]) {
      const d = at - a.s;
      if (d < -0.1 ? a.s - a.long < past : d < 60 && !eases(a, d)) walks[i].go = false;
      if (d > -0.1 && d < 8 && a.v < 0.5 && !(a.wait > 0)) queued.add(i);
    }
    walks.forEach((w, i) => {
      w.turn = held(w) && queued.has(i) ? w.turn + dt : 0;
      if (w.turn > SHARED.turn && w.rest <= 0) w.rest = SHARED.rest;
    });
  }
  /** Moves the traffic on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    for (const g of guests) {
      const w = TRACK[g.path], rear = g.s - g.long;
      if (g.out || rear > w.clear) g.goes = false;
      if (g.out || rear > w.leave) g.on = false;
      g.since = !g.out && (g.on || g.calls && ready(g)) ? g.since + dt : 0;
    }
    inside.clear();
    // A tram crosses with the main road.
    if (tram) inside.add('main');
    for (const g of guests) if (g.goes) inside.add('avenue');
    for (const a of all) if (!a.out && a.s > PATHS[a.path].line && a.s - a.long < PATHS[a.path].clear) inside.add(PATHS[a.path].group);
    share(dt);
    for (const a of all) if (!a.out) { drive(a, dt); a.door = Math.min(1, Math.max(0, a.door + (a.wait > DOOR.shut ? dt : -dt) / DOOR.time)); }
    for (const a of all) if (!a.out && a.s - a.long > lengthOf(PATHS[a.path])) { a.out = true; a.served = a.runs = false; a.wait = 0; a.s = -1e3; if (a.kind === rare) queue.unshift(a); else queue.push(a); }
    let on = all.reduce((n, a) => n + (a.out || isBus(a) ? 0 : 1), 0);
    for (const a of queue) if (isBus(a) || on < want) { enter(a); if (!a.out && !isBus(a)) on++; }
    if (queue.some(a => !a.out)) queue = queue.filter(a => a.out);
  }
  // The scene opens on full roads.
  for (let i = 0; i < 1000; i++) step(0.1);
  return {
    all, step,
    get want() { return want; },
    set want(n: number) { want = n; },
    get t() { return t; },
    /** True when a group has green and the junction is empty of the others. */
    free: (g: Group) => lamp(g, t) === 'green' && !busy(g),
    /** True while a tram is on the avenue, or can no longer stop before it. */
    get tram() { return tram; },
    set tram(on: boolean) { tram = on; if (on) inside.add('main'); },
    /** The trams on the avenue. */
    trams,
    /** The crossings of the square, as in ZEBRAS. */
    walks,
    /** The free way of a tram that brakes at b: to a car, to the lights, or to the ring. */
    way(g: Tram, b: number): number {
      look(g);
      const w = WAYS[g.path], near = g.v * g.v / (2 * b) + g.v + 1, line = w.line - g.s, give = GIVE[g.path] - g.s;
      let d = ahead.gap - 2.5 + ahead.v * ahead.v / 4;
      if (line > -0.5 && !g.goes) {
        // It goes when it can be over the line before the light is red.
        g.goes = line < near && lamp(w.group, t) === 'green' && lamp(w.group, t + line / Math.max(g.v, 2)) !== 'red' && !busy(w.group) && room(g);
        if (g.goes) inside.add('avenue'); else d = Math.min(d, line);
      }
      if (give > -0.5 && !g.on) {
        g.on = give < near && clear(g);
        if (!g.on) d = Math.min(d, give);
      }
      return d;
    },
    /** The free way of a tram that wants to come in from the dark. */
    open(g: Tram): number { g.s = 0; look(g); return ahead.gap; },
  };
}
export type Road = ReturnType<typeof makeTraffic>;
