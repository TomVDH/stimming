// The road traffic: lights, followers and how each kind drives. Pure: no three.js here.
import { DOOR } from './dims.ts';
import { BONDS, GIVE, HOLD, IDS, LAST, LEADS, lengthOf, PATHS, TRACK, TRACK_IDS, WAYS, YIELDS } from './lanes.ts';
import type { BayStop, Cross, Group, Heading, PathId, TrackId } from './lanes.ts';
import { ON, ZEBRAS } from './zebras.ts';

/** The lights: seconds of green for each group in turn, then yellow, then all red. */
export const LIGHTS = { green: { main: 20, mainLeft: 12, avenue: 16, avenueLeft: 12 } as Record<Group, number>, yellow: 3, clear: 2 };
const TURNS: Group[] = ['main', 'mainLeft', 'avenue', 'avenueLeft'];
export type Lamp = 'green' | 'yellow' | 'red';
export function lamp(group: Group, t: number): Lamp {
  const gap = LIGHTS.yellow + LIGHTS.clear;
  let u = t % TURNS.reduce((sum, g) => sum + LIGHTS.green[g] + gap, 0);
  for (const g of TURNS) {
    if (g === group) return u < 0 ? 'red' : u < LIGHTS.green[g] ? 'green' : u < LIGHTS.green[g] + LIGHTS.yellow ? 'yellow' : 'red';
    u -= LIGHTS.green[g] + gap;
  }
  return 'red';
}

/** The kinds of shared/cars.js. */
export type Small = 'sedan' | 'hatch' | 'van';
export type Kind = Small | 'bus' | 'bendy';
export const LONG: Record<Kind, number> = { sedan: 4.7, hatch: 4.1, van: 4.9, bus: 12, bendy: 18 };
/** The buses. front is the front bumper from the middle of the first two axles, axle half their distance.
 * All else counts back from the front bumper: the bendy bus's joint and last axle, and the middle of each door.
 * fold is half the length of the bellows. */
export const BUS = { front: 5.65, axle: 2.95, joint: 10.25, last: 14.6, fold: 0.7, doors: { bus: [1.35, 5.85, 10], bendy: [1.35, 5.85, 12.5, 16] } };
/** One vehicle. paint is its colour, 0 to 1. s is its front bumper on the path. a is its pull-away or its brakes now. keen is its driver, about 1. think is the time before it moves off. runs is true when it is too near to stop at the lights. wait counts down at a stop. door is 0 shut to 1 open. */
export interface Vehicle { kind: Kind; paint: number; path: PathId; s: number; v: number; a: number; keen: number; think: number; runs: boolean; long: number; wait: number; door: number; served: boolean; out: boolean }

// Top speed, pull-away, brakes and sideways pull in a turn, for each kind.
const MOVES: Record<Kind, { top: number; a: number; b: number; side: number }> = {
  sedan: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, hatch: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, van: { top: 13, a: 1.7, b: 2.2, side: 2.4 },
  bus: { top: 11.5, a: 1.1, b: 1.5, side: 1.5 }, bendy: { top: 11.5, a: 1, b: 1.4, side: 1.4 },
};
// People keep a crossing for turn seconds while a vehicle waits.
// Then the vehicles have it for rest seconds.
const SHARED = { turn: 4, rest: 9 };
// Speed at a give-way line, headway in seconds, gap at rest, and how fast a foot changes the pull and the brakes.
// A vehicle in the ring counts for the next arm from near metres before it.
// On the square's bus roads a bus goes at town speed.
const DRIVE = { square: 8, near: 26, ring: 6.5, head: 1.1, gap: 1.6, pull: 2.5, brake: 9 };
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
const SHARE: Record<Heading | 'left', Share> = { east: { mid: 8, left: 3, right: 2, out: 3 }, west: { mid: 8, left: 4 }, north: { mid: 9, left: 4, right: 3 }, south: { mid: 6, left: 4, right: 2, kerb: 4, out: 3 }, left: { kerb: 4, back: 4 } };
export function makeTraffic(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const all: Vehicle[] = [];
  let t = 0;
  const put = (path: PathId, kind: Kind) => all.push({ kind, paint: next(), path, s: -1e3, v: 0, a: 0, keen: 0.88 + next() * 0.2, think: 0, runs: false, long: LONG[kind], wait: 0, door: 0, served: false, out: true });
  const small = (): Kind => { const k = next(); return k < 0.18 ? 'van' : k < 0.6 ? 'hatch' : 'sedan'; };
  for (let i = 0; i < 9; i++) {
    for (const h of ['east', 'west', 'north', 'south', 'left'] as const) for (const [way, id] of [['kerb', 'Kerb'], ['right', 'Right'], ['mid', 'Mid'], ['left', 'Left'], ['out', 'Out'], ['back', 'Back']] as const) {
      if (i < (SHARE[h][way] ?? 0)) put(`${h}${id}` as PathId, small());
    }
    if (i < 3) put('eastKerb', 'bus');
    if (i < 2) put('westKerb', 'bendy');
  }
  // Each stop on the square has its own route, with one bus.
  for (const id of IDS) if (PATHS[id].stop) put(id, id === 'near1' || id === 'far3' ? 'bendy' : 'bus');
  // The vehicles in the dark, first come first.
  let queue = [...all];
  // The groups with a vehicle in the junction.
  const inside = new Set<Group>();
  let tram = false;
  const trams = Object.fromEntries(TRACK_IDS.map(path => [path, { path, s: 0, v: 0, long: 0, out: true, calls: false, goes: false, on: false, since: 0 }])) as Record<TrackId, Tram>;
  const guests = Object.values(trams), bodies: Body[] = [...all, ...guests];
  const busy = (g: Group) => inside.size > (inside.has(g) ? 1 : 0);

  // The free space ahead of a, and the speed of what stands there.
  const ahead = { gap: 0, v: 0 };
  function look(a: Body) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of bodies) {
      if (b === a || b.out) continue;
      const rear = rearOn(a, b);
      if (rear === null || rear + b.long <= a.s || rear - a.s >= ahead.gap) continue;
      ahead.gap = rear - a.s;
      ahead.v = b.v;
    }
  }
  // A line ahead acts as a vehicle that stands still.
  const block = (d: number) => { if (d < ahead.gap) { ahead.gap = d; ahead.v = 0; } };
  // A vehicle stops before the ring while one that has the right of way comes round.
  const come = (c: Cross) => all.some(b => b.path === c.j && !b.out && b.s > Math.max(GIVE[c.j], c.from - DRIVE.near) && b.s - b.long < c.upTo);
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
  const eases = (a: Vehicle, d: number) => a.v * a.v < 6 * Math.max(d - a.v * 0.5, 0.05);
  const stops = (a: Vehicle, d: number) => a.v * a.v < 9 * Math.max(d - a.v * 0.1, 0.1);
  function drive(a: Vehicle, dt: number) {
    const p = PATHS[a.path], k = MOVES[a.kind], bus = a.kind === 'bus' || a.kind === 'bendy', { stop } = p, mine = stop && moves[stop.kerb] === a;
    look(a);
    const line = p.line - a.s, go = line > 0 && lamp(p.group, t) === 'green' && !busy(p.group) && room(a);
    // A vehicle that can no longer stop with ease goes through on yellow.
    a.runs = go ? a.v * a.v > 5 * line : a.runs && a.v > 2;
    if (line > 0 && !go && !a.runs) block(line + 1);
    if (bus && !a.served) {
      const d = haltAt(a.path) - a.s;
      if (a.wait > 0) { a.wait -= dt; a.v = a.a = 0; a.served = a.wait <= 0; return; }
      if (d < 0.6 && a.v < 0.3) { a.wait = stop ? HALT.square : HALT.time; a.v = a.a = 0; if (mine) moves[stop!.kerb] = null; return; }
      block(d + DRIVE.gap);
      const pull = (stop?.pull ?? -1) - a.s;
      if (stop && !mine && pull > 0 && pull < 25) { if (moves[stop.kerb] || ahead.gap < pull) block(pull + 1); else moves[stop.kerb] = a; }
    }
    if (stop && a.served) {
      // It pulls out when the kerb is free, and lets the next bus move when it is past the last stop.
      if (!mine && a.s < stop.halt + 1) { if (goes(a, stop)) moves[stop.kerb] = a; else { a.v = a.a = 0; return; } }
      if (mine && a.s - a.long > stop.end) moves[stop.kerb] = null;
    }
    let top = stop && a.s - a.long < (stop.kerb === 'near' ? 1e3 : stop.end) && a.s > (stop.kerb === 'near' ? stop.halt - 60 : 0) ? DRIVE.square : k.top * a.keen;
    // A driver slows before a bend, and speeds up when most of the body is out of it.
    for (const g of p.segs) if (g.r && a.s - a.long * 0.6 < g.s + g.long) top = Math.min(top, Math.sqrt(k.side * a.keen * g.r + 1.6 * k.b * Math.max(0, g.s - a.s)));
    const give = GIVE[a.path] - a.s;
    if (YIELDS[a.path].length && give > 0 && give < 40) {
      top = Math.min(top, Math.sqrt(DRIVE.ring ** 2 + 4 * give));
      if (stops(a, give) && YIELDS[a.path].some(come)) block(give + 1);
    }
    for (const g of guests) if (g.since) {
      const h = HOLD[g.path][a.path], d = h && g.s - g.long < h.over ? h.at - a.s : 0;
      if (d > 0 && d < 40 && stops(a, d)) block(d + 1);
    }
    for (const c of LEADS[a.path]) if (a.s < c.from && c.from - a.s < 40 && stops(a, c.from - a.s) && joins(c)) block(c.from - a.s + 1);
    for (const c of ON[a.path]) {
      const d = c.at - a.s;
      // A bus that halts before the crossing takes its stop as its line.
      if (d < -0.1 || d > 45 || !stops(a, d) || stop && !a.served && stop.halt < c.at + 0.3) continue;
      // Where the rear comes to rest behind the vehicle ahead. No vehicle stands on a crossing.
      const rest = a.s + ahead.gap - DRIVE.gap + ahead.v ** 2 / 6 - a.long;
      if (held(walks[c.i]) || rest < c.past - 0.3) block(d + 0.6);
    }
    // The intelligent driver model: https://en.wikipedia.org/wiki/Intelligent_driver_model
    const want = DRIVE.gap + Math.max(0, a.v * DRIVE.head + a.v * (a.v - ahead.v) / (2 * Math.sqrt(k.a * k.b)));
    // No driver brakes much harder than the space needs.
    const need = 1.5 * Math.max(0, a.v - ahead.v * 0.8) ** 2 / (2 * Math.max(ahead.gap - 1, 0.1));
    const acc = Math.max(-7, -Math.max(k.b, need), k.a * (1 - (a.v / top) ** 4 - (want / Math.max(ahead.gap, 0.1)) ** 2));
    if (a.v < 0.15 && acc < 0.2) {
      // It stands. The next driver needs a moment to see that the road is free.
      a.v = a.a = 0;
      a.think = 0.3 + 0.5 * next();
      return;
    }
    if (a.v === 0 && (a.think -= dt) > 0) return;
    a.a += Math.min(DRIVE.pull * dt, Math.max(-DRIVE.brake * dt, acc - a.a));
    a.v = Math.max(0, a.v + a.a * dt);
    a.s += a.v * dt;
  }
  // A vehicle that waits in the dark comes in when the lane has room.
  function enter(a: Vehicle) {
    // Just behind the start, so that one that came in this step counts as ahead.
    a.s = -0.01;
    look(a);
    if (ahead.gap < 9) return;
    // The fastest start that needs no hard brakes.
    const k = MOVES[a.kind];
    a.v = 10;
    while (a.v > 1 && DRIVE.gap + a.v * DRIVE.head + a.v * (a.v - ahead.v) / (2 * Math.sqrt(k.a * k.b)) > ahead.gap) a.v -= 0.5;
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
    for (const a of all) if (!a.out && a.s - a.long > lengthOf(PATHS[a.path])) { a.out = true; a.served = a.runs = false; a.wait = 0; a.s = -1e3; queue.push(a); }
    for (const a of queue) enter(a);
    if (queue.some(a => !a.out)) queue = queue.filter(a => a.out);
  }
  // The scene opens on full roads.
  for (let i = 0; i < 1000; i++) step(0.1);
  return {
    all, step,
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
