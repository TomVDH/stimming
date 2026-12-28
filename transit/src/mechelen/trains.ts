// The timetable: on each of the twelve tracks trains run in, stand and leave, at real speed. Pure: no three.js here.
// Which train uses which track, and the seconds, are guesses.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { Unit } from '../../../shared/vehicles/sizes.js';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { edges, RAILS } from './dims.ts';
import { PLATFORMS } from './map.ts';

export type Stock = 'train' | 'ic' | 'double' | 'hst' | 'hstRed' | 'hstBlue';
/** Each kind: its cars from front to rear, the space between them, the top speed here, how it gains and loses speed, and its seconds at the platform.
 * A kind with no seconds passes: 28 m/s is the 100 km/h of the bypass today. */
const kind = (k: Stock, top: number, pull: number, stand: number, cars: Unit[] = TRAINS[k].cars) => {
  const { gap } = TRAINS[k];
  let end = -gap;
  const mids = cars.map(c => (end += gap + c.long) - c.long / 2);
  return { cars, gap, top, pull, stand, mids, long: end };
};
const [loco, coach] = TRAINS.ic.cars;
export const STOCK: Record<Stock, ReturnType<typeof kind>> = {
  train: kind('train', 15, 0.7, 38),
  // A locomotive pulls four coaches, so it gains speed slowly.
  ic: kind('ic', 15, 0.5, 48, [loco, coach, coach, coach, { ...coach, back: true }]),
  double: kind('double', 15, 0.65, 46),
  hst: kind('hst', 28, 0.5, 0),
  hstRed: kind('hstRed', 28, 0.5, 0),
  hstBlue: kind('hstBlue', 28, 0.5, 0),
};
/** What runs on tracks 1 to 12, in turn. */
const RUNS: Stock[][] = [['train'], ['ic'], ['ic'], ['train'], ['double'], ['train'], ['train'], ['ic'], ['train'], ['ic'], ['hst', 'train', 'hstRed', 'train', 'hstBlue', 'train'], ['train', 'hstBlue', 'train', 'hst', 'train', 'hstRed']];
/** Every stop has its middle here, under the middle of the roof. */
const STOP = 10;
/** Seconds: away, for the doors to move, and with shut doors before the train leaves. */
const AWAY = 55, DOOR = 2.5, SHUT = 5;
// The motor's pull grows over this many seconds, and the brakes ease off over about EASE seconds.
const RAMP = 1.6, EASE = 0.8;
// The bogies of a car along it from its middle, the front one first. With none given, they lie 9 m from it, and nearer in a short locomotive.
const bogies = ({ long, bogies }: Unit): readonly [number, number] => { const half = Math.min(9, long / 2 - 4); return bogies ?? [half, -half]; };

/** A track: its way, the place on it by the stop's middle, and the side of its platform. right is the right of the way. */
export interface Track { n: number; way: ReturnType<typeof path>; mid: number; runs: Stock[]; right: boolean }
/** Belgian trains keep left: the tracks with an odd number go to the right end, and the others to the left one. */
export const LINES: Track[] = RAILS.map((line, i) => {
  const n = i + 1, out = n % 2 === 1, ahead: Point[] = out ? line : [...line].reverse(), way = path(ahead);
  let mid = 0;
  while (out ? way.at(mid).x < STOP : way.at(mid).x > STOP) mid += 0.1;
  const { back, front } = edges(PLATFORMS.find(p => p.tracks.split(', ').includes(String(n)))!, STOP);
  return { n, way, mid, runs: RUNS[i], right: (back + front) / 2 > way.at(mid).z === out };
});

/** One train. turn counts its track's runs. s is its front along the way, and v its speed. wait counts down at the platform or away. door is 0 shut to 1 open. */
export interface Train { track: Track; kind: Stock; turn: number; state: 'away' | 'in' | 'stand' | 'out'; s: number; v: number; wait: number; door: number; pull: number }
/** Where a car stands: its middle, and the unit vector of its way. */
export interface Place { x: number; z: number; dx: number; dz: number }
export const stopOf = ({ track, kind: k }: Train) => track.mid + STOCK[k].long / 2;
/** Reads where car i of a train stands. */
export function place({ track: { way }, kind: k, s }: Train, i: number): Place {
  // f is -1 for a car that faces the rear.
  const { mids, cars } = STOCK[k], [u, v] = bogies(cars[i]), f = cars[i].back ? -1 : 1, a = way.at(s - mids[i] + f * u), b = way.at(s - mids[i] + f * v), d = f * Math.hypot(a.x - b.x, a.z - b.z), t = u / (u - v);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** True while the whole of car i is on its line. The line ends in the dark, past the block. */
export function shown({ track, kind: k, state, s }: Train, i: number): boolean {
  const { mids, cars } = STOCK[k], at = s - mids[i], half = cars[i].long / 2;
  return state !== 'away' && at > half && at < track.way.long - half;
}

export function makeTrains(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (s: number) => s * (0.7 + 0.6 * next());
  const all = LINES.map((track, i): Train => {
    // The place opens with seven trains at their platforms, and a high-speed train on its way.
    const k = track.runs[0], here = [2, 3, 5, 6, 8, 9, 12].includes(track.n), a: Train = { track, kind: k, turn: 0, state: here ? 'stand' : 'away', s: 0, v: 0, wait: here ? 9 + 6 * (i * 5 % 7) : track.n === 11 ? 12 : 6 + 11 * (i % 4), door: here ? 1 : 0, pull: 0 };
    if (here) a.s = stopOf(a);
    return a;
  });
  function move(a: Train, dt: number) {
    const { way, runs } = a.track, open = a.state === 'stand' && a.wait > SHUT;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR));
    if (a.state === 'away' || a.state === 'stand') {
      a.wait -= dt;
      if (a.wait > 0) return;
      a.pull = 0;
      if (a.state === 'stand') a.state = 'out'; else { a.state = STOCK[a.kind].stand ? 'in' : 'out'; a.s = 0; a.v = STOCK[a.kind].top; }
    }
    const { top, pull, stand, long } = STOCK[a.kind], stop = stopOf(a), free = a.state === 'in' ? Math.max(0, stop - a.s) : Infinity;
    const most = Math.min(top, pull * (Math.sqrt(EASE * EASE + 2 * free / pull) - EASE));
    a.pull = a.v < most ? Math.min(1, a.pull + dt / RAMP) : 0;
    a.v = Math.min(most, a.v + pull * a.pull * dt);
    a.s += Math.min(free, Math.max(a.v, free < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && stop - a.s < 0.02) { a.state = 'stand'; a.s = stop; a.v = 0; a.wait = about(stand); }
    if (a.state === 'out' && a.s - long > way.long) { a.state = 'away'; a.v = 0; a.wait = about(AWAY) / Math.max(0.25, api.busy) ** 1.5; a.kind = runs[++a.turn % runs.length]; }
  }
  const api = { all, /** How busy the tracks are, 0 to 1. With less, a track is empty for longer. */ busy: 1, step(dt: number) { for (const a of all) move(a, dt); } };
  return api;
}
