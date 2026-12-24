// The timetable: trams, trains and the subway run in, stand and leave. Pure: no three.js here.
import { AVENUE, DOOR, FLOOR, LINE, RING, SIDE, SQUARE, STATION, SUB } from './dims.ts';
import type { Road } from './traffic.ts';

export type Stock = 'tram' | 'train' | 'sub';
/** One car: its length, and its doors from its middle. */
export interface Car { long: number; doors: number[] }
const cars = (n: number, long: number, doors: number[]): Car[] => Array.from({ length: n }, () => ({ long, doors }));
/** Each kind: its cars from front to rear, the coupling, top speed, pull-away and brakes, seconds at the platform and seconds away. */
export const STOCK: Record<Stock, { cars: Car[]; gap: number; top: number; pull: number; stand: number; away: number }> = {
  // The tram's second and fourth parts hang between the others.
  tram: { cars: [{ long: 6.7, doors: [0.72] }, { long: 6.5, doors: [-1.6, 1.6] }, { long: 3.6, doors: [] }, { long: 6.5, doors: [-1.6, 1.6] }, { long: 6.7, doors: [-0.72] }], gap: 0.5, top: 10, pull: 1, stand: 16, away: 22 },
  train: { cars: cars(3, 25, [-7, 7]), gap: 0.5, top: 15, pull: 0.7, stand: 32, away: 38 },
  sub: { cars: cars(3, 17.2, [-6.45, -2.15, 2.15, 6.45]), gap: 0.5, top: 14, pull: 1, stand: 20, away: 26 },
};
export const longOf = (k: Stock) => STOCK[k].cars.reduce((sum, c) => sum + c.long + STOCK[k].gap, -STOCK[k].gap);
/** The middle of each car, behind the front bumper. */
export function midsOf(k: Stock): number[] {
  let x = 0;
  return STOCK[k].cars.map(c => (x += c.long + STOCK[k].gap) - STOCK[k].gap - c.long / 2);
}

/** A track: a point on it, the way that its vehicle goes, a height, and the middle of the stop from that point. */
export interface Track { kind: Stock; x: number; z: number; y: number; dx: number; dz: number; stop: number; away: number }
const level = (kind: Stock, z: number, dir: 1 | -1, mid: number, away = STOCK[kind].away): Track => ({ kind, x: 0, z, y: 0, dx: dir, dz: 0, stop: dir * mid, away });
const [T1, T2, T3, T4, T5, T6] = STATION.tracks, cos = Math.cos(SUB.turn), sin = Math.sin(SUB.turn);
// The subway's near track goes to the right, the far one to the left.
const under = (side: number, floor: number, dir: 1 | -1): Track => ({ kind: 'sub', x: -dir * SUB.track * side * sin, z: SUB.z + dir * SUB.track * cos, y: floor - SUB.rise, dx: dir * cos, dz: dir * side * sin, stop: 0, away: STOCK.sub.away });
export const TRACKS: Track[] = [
  level('tram', LINE.tram1, 1, 6), level('tram', LINE.tram2, -1, 6),
  level('train', T1, 1, 0), level('train', T2, 1, 0), level('train', T3, -1, 0), level('train', T4, -1, 0),
  level('train', T5, 1, 0), level('train', T6, -1, 0),
  under(SIDE.A, FLOOR.subA, 1), under(SIDE.A, FLOOR.subA, -1), under(SIDE.B, FLOOR.subB, 1), under(SIDE.B, FLOOR.subB, -1),
  // The square's trams come less often than the others.
  level('tram', SQUARE.tracks[0], 1, 12, 45), level('tram', SQUARE.tracks[1], -1, 12, 45),
];
/** A vehicle comes from the dark and goes to the dark, this far from the middle. */
export const RUN = 100;
// The road on a tram's way: its front stops at the gate, and its rear is clear at the far side.
interface Gate { at: number; clear: number; ring: boolean }
const [K0, K1] = AVENUE.kerb, RIM = RING.out + 1;
// At the ring a tram waits before the crossing for people.
const [WEST, EAST] = [SQUARE.west - 2.5, SQUARE.cross[0] + 2.7];
const gateOf = (t: Track): Gate | null => t.kind !== 'tram' ? null : t.z === SQUARE.tracks[0] ? { at: WEST, clear: RING.x + RIM, ring: true } : t.z === SQUARE.tracks[1] ? { at: -EAST, clear: RIM - RING.x, ring: true }
  : t.dx > 0 ? { at: K0 - 2, clear: K1 + 1, ring: false } : { at: -K1 - 2, clear: 1 - K0, ring: false };
export const GATES = TRACKS.map(gateOf);
// The cars at the ring see a tram this many seconds before it moves off, or comes out of the dark.
const EARLY = 3;
// The brakes ease off over about this many seconds.
const EASE = 0.8;

/** One vehicle. u is its front, from the track's point. wait counts down at the stop or in the dark. door is 0 shut to 1 open. pull is the motor's share, 0 to 1. */
export interface Train { track: Track; gate: Gate | null; long: number; u: number; v: number; wait: number; state: 'away' | 'in' | 'stand' | 'out'; across: boolean; door: number; pull: number }

export function makeRail(seed = 11) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const about = (s: number) => s * (0.7 + 0.6 * next());
  const all = TRACKS.map((track, i): Train => ({ track, gate: GATES[i], long: longOf(track.kind), u: -RUN, v: 0, wait: 0, state: 'away', across: false, door: 0, pull: 0 }));
  const halt = (a: Train) => a.track.stop + a.long / 2;
  // The hub opens with half of the vehicles at their platforms.
  all.forEach((a, i) => {
    const here = [1, 3, 5, 6, 8, 11, 12].includes(i);
    a.state = here ? 'stand' : 'away';
    if (here) a.u = halt(a);
    a.wait = (here ? STOCK[a.track.kind].stand : a.track.away) * next();
    a.door = here && a.wait > DOOR.shut ? 1 : 0;
  });
  function move(a: Train, dt: number, road: Road | null) {
    const k = STOCK[a.track.kind], open = a.state === 'stand' && a.wait > DOOR.shut;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR.time));
    if (a.state === 'away' || a.state === 'stand') {
      a.wait -= dt;
      if (a.wait > 0) return;
      if (a.state === 'away') { a.state = 'in'; a.u = -RUN; a.v = k.top; a.pull = 0; } else { a.state = 'out'; a.pull = 0; }
    }
    // The free way ahead: to the stop, or to the gate.
    let d = a.state === 'in' ? halt(a) - a.u : Infinity;
    const g = a.gate, way = g ? g.at - a.u : -9;
    if (g && road && way > -0.5 && !a.across) {
      // A tram goes when the main road has green and the avenue is empty, or when the ring is.
      if (way < a.v * a.v / (2 * k.pull) + 1 && (g.ring ? road.clear : road.free('main'))) a.across = true; else d = Math.min(d, Math.max(0, way));
    }
    if (g && a.across && a.u - a.long > g.clear) a.across = false;
    // The brakes ease off before the stop, and the motor takes up its pull with care.
    const top = Math.min(k.top, k.pull * (Math.sqrt(EASE * EASE + 2 * Math.max(0, d) / k.pull) - EASE));
    a.pull = a.v < top ? Math.min(1, a.pull + dt / 1.6) : 0;
    a.v = Math.min(a.v + k.pull * a.pull * dt, top);
    a.u += Math.min(d, Math.max(a.v, d < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && halt(a) - a.u < 0.02) { a.state = 'stand'; a.v = 0; a.wait = about(k.stand); }
    if (a.state === 'out' && a.u - a.long > RUN) { a.state = 'away'; a.wait = about(a.track.away); }
  }
  // True while a tram is on its way to the ring's gate, or will be soon.
  function calls(a: Train): boolean {
    const g = a.gate;
    if (!g?.ring || a.across) return false;
    const [still, moves] = g.at < halt(a) ? ['away', 'in'] : ['stand', 'out'];
    return a.state === still ? a.wait < EARLY : a.state === moves && a.u < g.at + 0.5;
  }
  /** Moves every vehicle on by dt seconds. The trams share the crossroads and the roundabout with the road. */
  function step(dt: number, road: Road | null = null) {
    for (const a of all) move(a, dt, road);
    if (!road) return;
    road.tram = all.some(a => a.across && !a.gate!.ring);
    road.trams(all.some(calls), all.some(a => a.across && a.gate!.ring));
  }
  return { all, step };
}
