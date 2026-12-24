// The timetable: trams, trains and the subway run in, stand and leave. Pure: no three.js here.
import { TRAINS } from '../../shared/vehicles/sizes.js';
import type { TrainKind } from '../../shared/vehicles/sizes.js';
import { AVENUE, DOOR, FLOOR, LINE, SIDE, SQUARE, STATION, SUB } from './dims.ts';
import { GIVE, pose, TRACK } from './lanes.ts';
import type { TrackId } from './lanes.ts';
import type { Pose } from '../../shared/trafficsim.js';
import type { Road } from './traffic.ts';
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
  double: { ...make('double'), top: 15, pull: 0.65, stand: 36, away: 36 },
  sub: { ...make('subway'), top: 14, pull: 1, stand: 20, away: 26 },
};
export const longOf = (k: Stock) => STOCK[k].cars.reduce((sum, c) => sum + c.long + STOCK[k].gap, -STOCK[k].gap);
/** The middle of each car, behind the front bumper. */
export function midsOf(k: Stock): number[] {
  let x = 0;
  return STOCK[k].cars.map(c => (x += c.long + STOCK[k].gap) - STOCK[k].gap - c.long / 2);
}

/** A track: a point on it, the way that its vehicle goes there, a height, and the middle of the stop from that point.
 * The front runs from the dark at from until the rear is at to. way is the path of a track that bends. */
export interface Track { kind: Stock; x: number; z: number; y: number; dx: number; dz: number; stop: number; away: number; from: number; to: number; way?: TrackId }
/** A vehicle comes from the dark and goes to the dark, this far from the middle. */
export const RUN = 100;
const ends = { from: -RUN, to: RUN };
const level = (kind: Stock, z: number, dir: 1 | -1, mid: number, away = STOCK[kind].away): Track => ({ kind, x: 0, z, y: 0, dx: dir, dz: 0, stop: dir * mid, away, ...ends });
const [T1, T2, T3, T4, T5, T6] = STATION.tracks, cos = Math.cos(SUB.turn), sin = Math.sin(SUB.turn);
// The subway's near track goes to the right, the far one to the left.
const under = (side: number, floor: number, dir: 1 | -1): Track => ({ kind: 'sub', x: -dir * SUB.track * side * sin, z: SUB.z + dir * SUB.track * cos, y: floor - SUB.rise, dx: dir * cos, dz: dir * side * sin, stop: 0, away: STOCK.sub.away, ...ends });
export const TRACKS: Track[] = [
  level('tram', LINE.tram1, 1, 6), level('tram', LINE.tram2, -1, 6),
  level('train', T1, 1, 0), level('hst', T2, 1, 0), level('ic', T3, -1, 0), level('double', T4, -1, 0),
  level('ic', T5, 1, 0), level('train', T6, -1, 0),
  under(SIDE.A, FLOOR.subA, 1), under(SIDE.A, FLOOR.subA, -1), under(SIDE.B, FLOOR.subB, 1), under(SIDE.B, FLOOR.subB, -1),
  // The square's trams come less often than the others. They share the avenue with the cars.
  { ...level('tram', SQUARE.tracks[0], 1, 12, 60), way: 'tramIn', from: -TRACK.tramIn.zero },
  { ...level('tram', SQUARE.tracks[1], -1, 12, 60), way: 'tramOut', to: TRACK.tramOut.long - TRACK.tramOut.zero },
];
/** The point and heading at u metres along a track. */
export function onTrack(t: Track, u: number, out: Pose): Pose {
  if (t.way) return pose(t.way, u + TRACK[t.way].zero, out);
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
// The speed in a bend.
const SLOW = 5.5;
// The brakes ease off over about this many seconds.
const EASE = 0.8;

// The seconds until the first express.
const FIRST = 20;

/** One vehicle. u is its front, from the track's point. wait counts down at the stop or in the dark. door is 0 shut to 1 open. pull is the motor's share, 0 to 1. */
export interface Train { track: Track; gate: Gate | null; long: number; u: number; v: number; wait: number; state: 'away' | 'in' | 'stand' | 'out'; across: boolean; door: number; pull: number }

export function makeRail(seed = 11) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const about = (s: number) => s * (0.7 + 0.6 * next());
  const all = TRACKS.map((track): Train => ({ track, gate: gateOf(track), long: longOf(track.kind), u: track.from, v: 0, wait: 0, state: 'away', across: false, door: 0, pull: 0 }));
  const halt = (a: Train) => a.track.stop + a.long / 2;
  // The hub opens with half of the vehicles at their platforms.
  all.forEach((a, i) => {
    const { stand } = STOCK[a.track.kind], here = stand > 0 && [1, 3, 5, 6, 8, 11, 12].includes(i);
    a.state = here ? 'stand' : 'away';
    if (here) a.u = halt(a);
    a.wait = (here ? stand : a.track.away) * next();
    // The first express comes soon.
    if (!stand) a.wait = FIRST;
    a.door = here && a.wait > DOOR.shut ? 1 : 0;
  });
  function move(a: Train, dt: number, road: Road | null) {
    const k = STOCK[a.track.kind], { way } = a.track, open = a.state === 'stand' && a.wait > DOOR.shut;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR.time));
    if (a.state === 'away' || a.state === 'stand') {
      a.wait -= dt;
      if (a.wait > 0) return;
      if (a.state === 'away') {
        // On the avenue a tram comes in when its lane has room.
        const room = way && road ? road.open(road.trams[way]) - 8 : Infinity;
        if (room < 20) return;
        a.state = 'in';
        a.u = a.track.from;
        a.v = Math.min(k.top, Math.sqrt(k.pull * room));
        if (!k.stand) a.state = 'out';
      } else a.state = 'out';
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
    a.pull = a.v < top ? Math.min(1, a.pull + dt / 1.6) : 0;
    // For a car that stops short, the brakes work harder.
    a.v = Math.max(Math.min(a.v + k.pull * a.pull * dt, top), a.v - 2.5 * dt);
    a.u += Math.min(d, Math.max(a.v, d < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && halt(a) - a.u < 0.02) { a.state = 'stand'; a.v = 0; a.wait = about(k.stand); }
    if (a.state === 'out' && a.u - a.long > a.track.to) { a.state = 'away'; a.wait = about(a.track.away); }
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
    if (!road) return;
    road.tram = all.some(a => a.across);
    for (const a of all) if (a.track.way) {
      const { way } = a.track;
      Object.assign(road.trams[way], { s: a.u + TRACK[way].zero, v: a.v, long: a.long, out: a.state === 'away', calls: calls(a, way) });
    }
    ZEBRAS.forEach((c, i) => { road.walks[i].tram = Math.min(Infinity, ...c.tracks.map(p => until(all.find(a => a.track.way === p.id)!, p.at, p.past))); });
  }
  return { all, step };
}
