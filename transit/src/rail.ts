// The timetable: trams, trains and the subway run in, stand and leave. Pure: no three.js here.
import { TRAINS } from '../../shared/vehicles/sizes.js';
import type { TrainKind } from '../../shared/vehicles/sizes.js';
import { AVENUE, DOOR, FLOOR, LINE, SIDE, SQUARE, STATION, SUB, SUBWAY } from './dims.ts';
import { GIVE, pose, TRACK } from './lanes.ts';
import type { TrackId } from './lanes.ts';
import { pen, poseOn } from '../../shared/trafficsim.js';
import type { Chain, Pose } from '../../shared/trafficsim.js';
import { ROUTES, SIGNALS, swerve } from './switches.ts';
import type { SignalId } from './switches.ts';
import type { Road } from './traffic.ts';
import { ask, blades, makeShunter, REAR, THIRD, throwOver } from './yard.ts';
import type { Blades } from './yard.ts';
import { ZEBRAS } from './zebras.ts';

export type Stock = 'tram' | 'train' | 'ic' | 'hst' | 'double' | 'sub';
/** One car: its length, and its doors from its middle. */
export interface Car { long: number; doors: number[] }
const make = (k: TrainKind) => ({ cars: TRAINS[k].cars, gap: TRAINS[k].gap });
/** Each kind: its cars from front to rear, the coupling, top speed, pull-away and brakes, seconds at the platform and seconds away.
 * A kind with no seconds at the platform passes at full speed. */
export const STOCK: Record<Stock, { cars: Car[]; gap: number; top: number; pull: number; stand: number; away: number }> = {
  tram: { ...make('tram'), top: 10, pull: 1, stand: 16, away: 22 },
  train: { ...make('train'), top: 15, pull: 0.7, stand: 32, away: 38 },
  // A locomotive pulls the IC, so it gains speed slowly.
  ic: { ...make('ic'), top: 15, pull: 0.5, stand: 40, away: 34 },
  hst: { ...make('hst'), top: 22, pull: 0.5, stand: 0, away: 220 },
  // The driver of the two-floor IR walks to the other end.
  double: { ...make('double'), top: 15, pull: 0.65, stand: 46, away: 36 },
  sub: { ...make('subway'), top: 14, pull: 1, stand: 20, away: 26 },
};
export const longOf = (k: Stock) => STOCK[k].cars.reduce((sum, c) => sum + c.long + STOCK[k].gap, -STOCK[k].gap);
/** The middle of each car, behind the front bumper. */
export function midsOf(k: Stock): number[] {
  let x = 0;
  return STOCK[k].cars.map(c => (x += c.long + STOCK[k].gap) - STOCK[k].gap - c.long / 2);
}

/** A track: a point on it, the way that its vehicle goes there, a height, and the middle of the stop from that point.
 * The front runs from the dark at from until the rear is at to. way is the path of a tram's track that bends.
 * over is a way over a switch: zero is the track's point along it. */
export interface Track { kind: Stock; x: number; z: number; y: number; dx: number; dz: number; stop: number; away: number; from: number; to: number; way?: TrackId; over?: Chain & { zero: number } }
/** A vehicle comes from the dark and goes to the dark, this far from the middle. */
export const RUN = 100;
const ends = { from: -RUN, to: RUN };
const level = (kind: Stock, z: number, dir: 1 | -1, mid: number, away = STOCK[kind].away): Track => ({ kind, x: 0, z, y: 0, dx: dir, dz: 0, stop: dir * mid, away, ...ends });
const [T1, T2, T3, T4, T5, T6] = STATION.tracks, cos = Math.cos(SUB.turn), sin = Math.sin(SUB.turn);
// The subway's near track goes to the right, the far one to the left.
const under = (side: number, floor: number, dir: 1 | -1): Track => ({ kind: 'sub', x: -dir * SUB.track * side * sin, z: SUB.z + dir * SUB.track * cos, y: floor - SUB.rise, dx: dir * cos, dz: dir * side * sin, stop: 0, away: STOCK.sub.away, ...ends });
/** The two-floor IR's way in: on track 5's line from the right, then over to track 4. */
const over = (() => {
  const p = pen(RUN, T5, -1, 0);
  p.to(ROUTES.cross.x1);
  swerve(p, T5 - T4);
  const zero = p.to(0);
  p.to(-RUN);
  return { ...p.chain(), zero };
})();
// The IC stops so that its third coach ends at the shunter's place.
const IC3 = REAR - THIRD - longOf('ic') / 2;
// Belgian trains keep left. In each pair the near track goes to the left, and the far one to the right. Trams and the subway keep right.
export const TRACKS: Track[] = [
  level('tram', LINE.tram1, 1, 6), level('tram', LINE.tram2, -1, 6),
  level('train', T1, -1, 0), level('hst', T2, 1, 0), level('ic', T3, -1, IC3), { ...level('double', T4, -1, 0), over, from: -over.zero },
  level('ic', T5, -1, 0), level('train', T6, 1, 0),
  ...(SUBWAY ? [under(SIDE.A, FLOOR.subA, 1), under(SIDE.A, FLOOR.subA, -1), under(SIDE.B, FLOOR.subB, 1), under(SIDE.B, FLOOR.subB, -1)] : []),
  // The square's trams come less often than the others. They share the avenue with the cars.
  { ...level('tram', SQUARE.tracks[0], 1, 12, 60), way: 'tramIn', from: -TRACK.tramIn.zero },
  { ...level('tram', SQUARE.tracks[1], -1, 12, 60), way: 'tramOut', to: TRACK.tramOut.long - TRACK.tramOut.zero },
];
/** The two-floor IR's way out: straight on along track 4, to the right. */
export const OUT: Track = level('double', T4, 1, 0);
/** The point and heading at u metres along a track. */
export function onTrack(t: Track, u: number, out: Pose): Pose {
  if (t.way) return pose(t.way, u + TRACK[t.way].zero, out);
  if (t.over) return poseOn(t.over, u + t.over.zero, out);
  out.x = t.x + u * t.dx;
  out.z = t.z + u * t.dz;
  out.dx = t.dx;
  out.dz = t.dz;
  return out;
}
// The road on a tram's way: its front stops at the gate, and its rear is clear at the far side.
interface Gate { at: number; clear: number }
const [K0, K1] = AVENUE.kerb;
const gateOf = (t: Track): Gate | null => t.kind !== 'tram' || t.way ? null : t.dx > 0 ? { at: K0 - 2, clear: K1 + 1 } : { at: -K1 - 2, clear: 1 - K0 };
// The cars at the ring see a tram this many seconds before it moves off, or this many metres before the ring.
const EARLY = 3, NEAR = 30;
// The speed of a tram in a bend, and of a train over the crossover.
const SLOW = 5.5, CROSS = 8;
// The way in is set this many seconds before a train comes.
const AHEAD = 7;
// The brakes ease off over about this many seconds.
const EASE = 0.8;

// The seconds until the first express.
const FIRST = 20;

/** One vehicle. u is its front, from the track's point. wait counts down at the stop or in the dark. door is 0 shut to 1 open. pull is the motor's share, 0 to 1.
 * turned: its rear leads. third: it has a third coach at its rear. */
export interface Train { track: Track; gate: Gate | null; long: number; u: number; v: number; wait: number; state: 'away' | 'in' | 'stand' | 'out'; across: boolean; door: number; pull: number; turned: boolean; third: boolean }

export function makeRail(seed = 11) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const about = (s: number) => s * (0.7 + 0.6 * next());
  const all = TRACKS.map((track): Train => ({ track, gate: gateOf(track), long: longOf(track.kind), u: track.from, v: 0, wait: 0, state: 'away', across: false, door: 0, pull: 0, turned: false, third: false }));
  // A third coach does not move the stop.
  const halt = (a: Train) => a.track.stop + longOf(a.track.kind) / 2;
  const on = (z: number) => all.find(a => a.track.z === z)!, ic = on(T3), double = on(T4), fifth = on(T5);
  // The hub opens with half of the vehicles at their platforms.
  all.forEach((a, i) => {
    const { stand } = STOCK[a.track.kind], here = stand > 0 && [1, 3, 4, 5, 6, 8, 11, 12].includes(i);
    a.state = here ? 'stand' : 'away';
    if (here) a.u = halt(a);
    a.wait = (here ? stand : a.track.away) * next();
    // The first express comes soon.
    if (!stand) a.wait = FIRST;
    a.door = here && a.wait > DOOR.shut ? 1 : 0;
  });
  ic.third = true;
  ic.long += THIRD;
  const cross = blades(), siding = blades(), shunter = makeShunter(siding, ic);
  // The blades that a train needs, on its way in or out: 0 straight on, 1 turned off.
  function needs(a: Train, out: boolean): [Blades, 0 | 1] | null {
    if (a === double) return [cross, out ? 0 : 1];
    if (a === fifth && !out) return [cross, 0];
    return a === ic && !out ? [siding, 0] : null;
  }
  const ready = (a: Train, out: boolean) => { const n = needs(a, out); return !n || ask(n[0], a, n[1]); };
  const release = (a: Train) => { cross.users.delete(a); siding.users.delete(a); };
  // A signal is green when the way is set, until the front is past it.
  const past = (a: Train, id: SignalId) => a.state !== 'away' && a.u > SIGNALS[id].x * SIGNALS[id].dir;
  const green = (a: Train, b: Blades, way: 0 | 1, id: SignalId) => b.at === way && b.users.get(a) === way && !past(a, id);
  /** The small signals. True is green. */
  const signals = (): Record<SignalId, boolean> => ({
    track4: green(double, cross, 0, 'track4'), track5: green(fifth, cross, 0, 'track5') || green(double, cross, 1, 'track5'), track3: green(ic, siding, 0, 'track3'),
    siding: shunter.busy && siding.at === 1 && siding.to === 1 && shunter.out,
  });
  function move(a: Train, dt: number, road: Road | null) {
    const k = STOCK[a.track.kind], { way } = a.track, open = a.state === 'stand' && a.wait > DOOR.shut;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR.time));
    if (a.state === 'away' || a.state === 'stand') {
      a.wait -= dt;
      // The doors shut when the way out is free and set.
      if (a.state === 'stand' && a.wait < DOOR.shut + 3 && !ready(a, true)) a.wait = Math.max(a.wait, DOOR.shut + 0.01);
      // The blades lie right a while before a train comes in.
      if (a.state === 'away' && a.wait < AHEAD) ready(a, false);
      if (a.wait > 0) return;
      if (a.state === 'away') {
        // On the avenue a tram comes in when its lane has room.
        const room = way && road ? road.open(road.trams[way]) - 8 : Infinity;
        if (room < 20 || !ready(a, false)) return;
        if (a === double) { a.track = TRACKS[all.indexOf(a)]; a.turned = false; }
        a.state = 'in';
        a.u = a.track.from;
        a.v = Math.min(a.track.over ? CROSS : k.top, Math.sqrt(k.pull * room));
        if (!k.stand) a.state = 'out';
      } else {
        a.state = 'out';
        // The way out starts where the train stands, so its front keeps its number.
        if (a === double) { a.track = OUT; a.turned = true; }
      }
      a.pull = 0;
    }
    // The free way ahead: to the stop, or to the gate.
    let d = a.state === 'in' ? halt(a) - a.u : Infinity;
    const g = a.gate, gap = g ? g.at - a.u : -9;
    if (g && road && gap > -0.5 && !a.across) {
      // A tram goes when the main road has green and the avenue is empty.
      if (gap < a.v * a.v / (2 * k.pull) + 1 && road.free('main')) a.across = true; else d = Math.min(d, Math.max(0, gap));
    }
    if (way && road) d = Math.min(d, Math.max(0, road.way(road.trams[way], k.pull)));
    if (g && a.across && a.u - a.long > g.clear) a.across = false;
    // The brakes ease off before the stop, and the motor takes up its pull with care.
    let top = Math.min(k.top, k.pull * (Math.sqrt(EASE * EASE + 2 * Math.max(0, d) / k.pull) - EASE));
    if (way) {
      // The whole tram goes slowly round a bend.
      const s = a.u + TRACK[way].zero;
      for (const b of TRACK[way].segs) if (b.r && s - a.long < b.s + b.long) top = Math.min(top, Math.sqrt(SLOW ** 2 + 1.8 * k.pull * Math.max(0, b.s - s)));
    }
    if (a.track.over) for (const b of a.track.over.segs) if (b.r && a.u + a.track.over.zero - a.long < b.s + b.long) top = Math.min(top, CROSS);
    a.pull = a.v < top ? Math.min(1, a.pull + dt / 1.6) : 0;
    // For a car that stops short, the brakes work harder.
    a.v = Math.max(Math.min(a.v + k.pull * a.pull * dt, top), a.v - 2.5 * dt);
    a.u += Math.min(d, Math.max(a.v, d < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && halt(a) - a.u < 0.02) { a.state = 'stand'; a.u = halt(a); a.v = 0; a.wait = about(k.stand); release(a); }
    if (a.state === 'out' && a.u - a.long > a.track.to) { a.state = 'away'; a.wait = about(a.track.away); release(a); }
  }
  // True while a tram wants to pass the ring, or will soon.
  function calls(a: Train, way: TrackId): boolean {
    if (way === 'tramOut') return a.state === 'stand' ? a.wait < EARLY : a.state === 'out';
    return a.state === 'in' && a.u + TRACK[way].zero > GIVE[way] - NEAR;
  }
  /** The least seconds until a tram gets to a crossing between at and past. 0 while it is there. */
  function until(a: Train, at: number, past: number): number {
    const k = STOCK.tram, { zero } = TRACK[a.track.way!], here = a.u + zero, stop = halt(a) + zero;
    const fast = (d: number, v: number) => Math.max(d / k.top, (Math.sqrt(v * v + 2 * k.pull * d) - v) / k.pull);
    const calm = k.stand * 0.7;
    if (a.state === 'away') return Math.max(0, a.wait) + (at - a.track.from - zero) / k.top + (at > stop ? calm : 0);
    if (here - a.long > past + 0.5) return Infinity;
    if (here > at - 1) return 0;
    if (a.state === 'stand') return a.wait + fast(at - here, 0);
    return a.state === 'in' && at > stop ? fast(stop - here, a.v) + calm : fast(at - here, a.v);
  }
  /** Moves every vehicle on by dt seconds. The trams share the crossroads and the avenue with the road. */
  function step(dt: number, road: Road | null = null) {
    for (const a of all) move(a, dt, road);
    shunter.step(dt);
    for (const b of [cross, siding]) throwOver(b, dt);
    if (!road) return;
    road.tram = all.some(a => a.across);
    for (const a of all) if (a.track.way) {
      const { way } = a.track;
      Object.assign(road.trams[way], { s: a.u + TRACK[way].zero, v: a.v, long: a.long, out: a.state === 'away', calls: calls(a, way) });
    }
    ZEBRAS.forEach((c, i) => { road.walks[i].tram = Math.min(Infinity, ...c.tracks.map(p => until(all.find(a => a.track.way === p.id)!, p.at, p.past))); });
  }
  return { all, step, ic, shunter, blades: { cross, siding }, signals };
}
