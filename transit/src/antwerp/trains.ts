// The timetable: ten tracks with a dead end on two levels, and four through tracks at the bottom that share a tunnel to the north. Pure: no three.js here.
// Trains keep left. Which train uses which track, and the seconds, are guesses.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { Unit } from '../../../shared/vehicles/sizes.js';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, LEVELS } from './dims.ts';
import { PLATFORMS, TRACKS } from './map.ts';
import type { Level } from './map.ts';

export type Stock = 'train' | 'ic' | 'hst' | 'hstRed' | 'hstBlue';
/** Each kind: its cars from front to rear, how it gains and loses speed, and its seconds at the platform. */
const kind = (k: Stock, pull: number, stand: number, cars: readonly Unit[] = TRAINS[k].cars) => {
  const { gap } = TRAINS[k];
  let end = -gap;
  const mids = cars.map(c => (end += gap + c.long) - c.long / 2);
  return { cars, pull, stand, mids, long: end };
};
const [loco, coach] = TRAINS.ic.cars;
export const STOCK: Record<Stock, ReturnType<typeof kind>> = {
  train: kind('train', 0.7, 60),
  // A locomotive with four coaches gains speed slowly.
  ic: kind('ic', 0.5, 70, [loco, coach, coach, coach, { ...coach, back: true }]),
  hst: kind('hst', 0.45, 80), hstRed: kind('hstRed', 0.45, 75), hstBlue: kind('hstBlue', 0.4, 90),
};
/** What runs on each track, in turn. The white high-speed train to Cologne starts here, so it uses a dead end. */
const RUNS: Record<number, Stock[]> = {
  1: ['train'], 2: ['ic', 'train'], 3: ['train'], 4: ['ic'], 5: ['train'], 6: ['train', 'ic'],
  11: ['hst', 'train'], 12: ['train'], 13: ['ic'], 14: ['train', 'ic'],
  21: ['train', 'ic'], 22: ['hstRed', 'train', 'hstBlue', 'ic'], 23: ['ic', 'hstRed', 'train', 'hstBlue'], 24: ['train', 'ic'],
};
/** The top speed on each level, in metres a second. */
const TOP: Record<Level, number> = { up: 10, low: 10, deep: 14 };
/** Seconds: a track stands empty, the doors move, and the doors are shut before the train leaves. */
const AWAY = 45, DOOR = 2.5, SHUT = 5;
/** The space from a train's front to the buffers, and the x where the high end of a through train stops. */
const BUFFER = 3.2, HEAD = 76;
// The motor's pull grows over this many seconds, and the brakes ease off over about EASE seconds.
const RAMP = 1.6, EASE = 0.8;
/** Trains come out of the dark this far south of the block. The longest train hides there. */
const DARK = 430;

/** A line, straight ahead past its south end. */
function on(line: readonly Point[], far: number): Point[] {
  const [a, b] = line.slice(-2), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [...line, [b[0] + (b[0] - a[0]) / d * far, b[1] + (b[1] - a[1]) / d * far]];
}
/** The line of a side track and then the tunnel that it joins, from the south to the north. */
function joined(own: readonly Point[], main: readonly Point[]): Point[] {
  const [x] = own[0], before = main.filter(p => p[0] < x - 0.5), a = main[0], b = main[1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  // The tunnel goes on past the block, as far as the longest train is.
  const past: Point = [a[0] + (a[0] - b[0]) / d * DARK, a[1] + (a[1] - b[1]) / d * DARK];
  return [past, ...before, ...own];
}
export type Way = ReturnType<typeof path>;
/** One track. way runs as the train goes in. stop is the front's place on it, for each kind. dead: the train goes back the way it came.
 * right: the platform lies on the right of the way. shares: the track that uses the same tunnel, and the part of the way in it. */
export interface Track { n: number; level: Level; way: Way; dead: boolean; right: boolean; runs: Stock[]; stop: (k: Stock) => number; tunnel?: readonly [from: number, to: number] }
/** The distance along a way where it reaches x. */
function reach(way: Way, x: number): number {
  let lo = 0, hi = way.long;
  const up = way.at(hi).x > way.at(0).x;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (way.at(m).x < x === up) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** The x where the two tracks of one tunnel lie clear of each other. */
export const FORK = 66;
const lineOf = (n: number) => TRACKS.find(t => t.track === n)!.line;
export const LINES: Track[] = TRACKS.map(({ track: n, level, line }) => {
  const dead = level !== 'deep', north = n === 21 || n === 22, main = lineOf(north ? 22 : 23), full = dead ? on(line, DARK) : on(n === 21 || n === 24 ? joined(line, main) : joined(line, line), DARK);
  // A dead-end train and one to the north go in from the south. The others come out of the tunnel.
  const way = path(dead || north ? [...full].reverse() : full), mid = way.at(reach(way, 140));
  const ring = PLATFORMS.find(p => p.tracks.split(', ').includes(String(n)))!.line, z = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  // z points west. So the right of a way to the north is the east.
  const right = (z > mid.z) !== (dead || north);
  const stop = (k: Stock) => dead ? way.long - BUFFER : north ? reach(way, HEAD) : reach(way, HEAD) + STOCK[k].long;
  return { n, level, way, dead, right, runs: RUNS[n], stop, tunnel: dead ? undefined : north ? [reach(way, FORK), way.long] : [0, reach(way, FORK)] };
});

/** One train. turn counts its track's runs. s is its front along the way, and v its speed. wait counts down at the platform or away. door is 0 shut to 1 open. */
export interface Train { track: Track; kind: Stock; turn: number; state: 'away' | 'in' | 'stand' | 'out'; s: number; v: number; wait: number; door: number; pull: number }
/** Where a car stands: its middle, and the unit vector to the train's front. */
export interface Place { x: number; z: number; dx: number; dz: number }
// The bogies of a car along it from its middle, the front one first. With none given, they lie 9 m from it, and nearer in a short locomotive.
const bogies = ({ long, bogies }: Unit): readonly [number, number] => { const half = Math.min(9, long / 2 - 4); return bogies ?? [half, -half]; };
/** Reads where car i of a train stands. */
export function place({ track: { way }, kind: k, s }: Train, i: number): Place {
  // f is -1 for a car that faces the rear.
  const { mids, cars } = STOCK[k], [u, v] = bogies(cars[i]), f = cars[i].back ? -1 : 1, a = way.at(s - mids[i] + f * u), b = way.at(s - mids[i] + f * v), d = f * Math.hypot(a.x - b.x, a.z - b.z), t = u / (u - v);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** True while a part of car i is on the block. */
export function shown(a: Train, i: number): boolean {
  if (a.state === 'away') return false;
  const { mids, cars } = STOCK[a.kind], at = a.s - mids[i], half = cars[i].long / 2;
  if (at < half || at > a.track.way.long - half) return false;
  const { x } = a.track.way.at(at);
  return x > BLOCK.x0 - half + 0.3 && x < BLOCK.x1 + half - 0.3;
}
/** True while a part of the train is in the tunnel that two tracks share. */
export function inTunnel(a: Train): boolean {
  if (!a.track.tunnel || a.state === 'away') return false;
  const [from, to] = a.track.tunnel;
  return a.s > from && a.s - STOCK[a.kind].long < to;
}
/** The height of a track's rails. */
export const railOf = (t: Track) => LEVELS[t.level].rail;

export function makeTrains(seed = 11) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (s: number) => s * (0.7 + 0.6 * next());
  // The place opens with trains at eight platforms.
  const here = [1, 2, 4, 6, 11, 13, 22, 24];
  const all = LINES.map((track, i): Train => {
    const k = track.runs[0], stands = here.includes(track.n), a: Train = { track, kind: k, turn: 0, state: stands ? 'stand' : 'away', s: 0, v: 0, wait: stands ? 14 + 9 * (i * 5 % 8) : 5 + 9 * (i % 4), door: stands ? 1 : 0, pull: 0 };
    if (stands) a.s = track.stop(k);
    return a;
  });
  /** The other train that uses the same tunnel. */
  const twin = new Map(all.filter(a => !a.track.dead).map(a => [a, all.find(b => b.track.n === { 21: 22, 22: 21, 23: 24, 24: 23 }[a.track.n])!]));
  /** True when nobody else is in the tunnel or on the way into it. */
  const clear = (a: Train) => { const b = twin.get(a); return !b || !(inTunnel(b) || (b.track.n > 22 ? b.state === 'in' : b.state === 'out')); };
  function move(a: Train, dt: number) {
    const { way, runs, dead, level, tunnel } = a.track, open = a.state === 'stand' && a.wait > SHUT, { pull, stand, long } = STOCK[a.kind];
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR));
    if (a.state === 'away' || a.state === 'stand') {
      a.wait -= dt;
      if (a.wait > 0) return;
      // A train to the north waits at the platform for the tunnel, and one from the north waits in the dark.
      const needs = tunnel && (a.track.n > 22 ? a.state === 'away' : a.state === 'stand');
      if (needs && !clear(a)) return;
      a.pull = 0;
      if (a.state === 'stand') { a.state = 'out'; a.v = 0; } else {
        a.state = 'in';
        a.v = TOP[level];
        // It starts just out of sight.
        const x = a.track.n > 22 ? BLOCK.x0 - 4 : BLOCK.x1 + 4;
        a.s = reach(way, x);
      }
    }
    const stop = a.track.stop(a.kind), free = a.state === 'in' ? Math.max(0, stop - a.s) : Infinity;
    const most = Math.min(TOP[level], pull * (Math.sqrt(EASE * EASE + 2 * free / pull) - EASE));
    a.pull = a.v < most ? Math.min(1, a.pull + dt / RAMP) : 0;
    a.v = Math.min(most, a.v + pull * a.pull * dt);
    const step = Math.min(free, Math.max(a.v, free < 1 ? 0.1 : 0) * dt), back = a.state === 'out' && dead;
    a.s += back ? -step : step;
    if (a.state === 'in' && stop - a.s < 0.02) { a.state = 'stand'; a.s = stop; a.v = 0; a.wait = about(stand); }
    if (a.state !== 'out') return;
    const gone = dead ? way.at(Math.max(0, a.s)).x > BLOCK.x1 + 4 : a.track.n > 22 ? way.at(Math.max(0, a.s - long)).x > BLOCK.x1 + 4 : way.at(Math.max(0, a.s - long)).x < BLOCK.x0 - 4;
    if (gone) { a.state = 'away'; a.v = 0; a.wait = about(AWAY) / Math.max(0.25, api.busy) ** 1.5; a.kind = runs[++a.turn % runs.length]; }
  }
  const api = { all, /** How busy the tracks are, 0 to 1. With less, a track is empty for longer. */ busy: 1, step(dt: number) { for (const a of all) move(a, dt); } };
  return api;
}
