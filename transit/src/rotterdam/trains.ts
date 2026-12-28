// The timetable: on each of the fourteen through tracks, and on two tracks of the metro, trains run in, stand and leave, at real speed. Pure: no three.js here.
// Which train uses which track, and the seconds, are guesses.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { TrainKind, Unit } from '../../../shared/vehicles/sizes.js';
import { nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, DAM, METRO_ISLES, METRO_Y, middle, PLATFORMS } from './dims.ts';
import { METRO, TRACKS } from './map.ts';

export type Stock = 'one' | 'metro' | 'short' | 'long' | 'pass' | 'ic' | 'hstRed' | 'hstBlue';
/** Each kind: the shared train that it is made of, its cars from front to rear, the top speed here, how it gains and loses speed, and its seconds at the platform.
 * A kind with no seconds passes. */
const kind = (base: TrainKind, top: number, pull: number, stand: number, cars: readonly Unit[] = TRAINS[base].cars) => {
  const { gap } = TRAINS[base];
  let end = -gap;
  const mids = cars.map(c => (end += gap + c.long) - c.long / 2);
  return { base, cars, top, pull, stand, mids, long: end };
};
const [front, inner, rear] = TRAINS.train.cars, [sub, subMid, subRear] = TRAINS.subway.cars;
const [cab, mid, tail] = TRAINS.double.cars, [loco, coach] = TRAINS.ic.cars, four = [cab, mid, mid, tail], six = [cab, mid, mid, mid, mid, tail];
export const STOCK: Record<Stock, ReturnType<typeof kind>> = {
  short: kind('double', 15, 0.65, 45, four), long: kind('double', 15, 0.6, 55, six), pass: kind('double', 22, 0.5, 0, four),
  // The train with one floor, in the Dutch colours.
  one: kind('train', 15, 0.65, 45, [front, inner, inner, rear]),
  metro: kind('subway', 12, 1, 24, [sub, subMid, subMid, subMid, subRear]),
  // The train to Brussels: a locomotive with four coaches, so it gains speed slowly.
  ic: kind('ic', 15, 0.5, 60, [loco, coach, coach, coach, { ...coach, back: true }]),
  hstRed: kind('hstRed', 15, 0.45, 75), hstBlue: kind('hstBlue', 15, 0.4, 90),
};
/** What runs on each track, in turn. Tracks 5 and 10 have no platform. */
const RUNS: Record<number, Stock[]> = {
  2: ['short'], 3: ['one', 'long'], 4: ['ic', 'one'], 5: ['pass'], 6: ['one', 'ic', 'short'], 7: ['hstRed', 'long', 'hstBlue', 'short'], 8: ['short', 'hstRed', 'long', 'hstBlue'],
  9: ['long'], 10: ['pass'], 11: ['one', 'short'], 12: ['short', 'one'], 13: ['one'], 14: ['long', 'short'], 15: ['short'],
};
/** The middle of the metro's stops, beside its two platforms. */
const METRO_STOP: Point[] = [0, 1].map(i => METRO_ISLES[i].reduce((s, p, _, l): Point => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]));
/** Every stop has its middle here, between the stairs. */
const STOP = 122;
/** The lines run on past the block by this much, so that a car leaves it whole. */
export const MORE = 42;
/** Seconds: away, for the doors to move, and with shut doors before the train leaves. */
const AWAY = 70, DOOR = 2.5, SHUT = 5;
// The motor's pull grows over this many seconds, and the brakes ease off over about EASE seconds.
const RAMP = 1.6, EASE = 0.8;
// The bogies of a car along it from its middle, the front one first. With none given, they lie 9 m from it, and nearer in a short locomotive.
const bogies = ({ long, bogies }: Unit): readonly [number, number] => { const half = Math.min(9, long / 2 - 4); return bogies ?? [half, -half]; };

/** A track: its number, its way, the height of its rails, y, the place on it by the stop's middle, and the side of its platform. right is the right of the way. east: it runs to the right end of the block. */
export interface Track { n: number; way: ReturnType<typeof path>; y: number; mid: number; runs: Stock[]; east: boolean; right: boolean }
/** Dutch trains keep right: of two tracks side by side, the one on the city side runs east. */
const EAST = new Set([2, 4, 7, 9, 10, 12, 14]);
export const LINES: Track[] = TRACKS.slice(0, 14).map((line, i) => {
  const n = i + 2, east = EAST.has(n), z0 = line[0][1], z1 = line[line.length - 1][1];
  const whole: Point[] = [[BLOCK.x0 - MORE, z0], ...line, [BLOCK.x1 + MORE, z1]], way = path(east ? whole : [...whole].reverse());
  let mid = 0;
  while (east ? way.at(mid).x < STOP : way.at(mid).x > STOP) mid += 0.1;
  const { z } = way.at(mid), near = PLATFORMS.map(middle).sort((a, b) => Math.abs(a - z) - Math.abs(b - z))[0];
  return { n, way, y: DAM.rail, mid, runs: RUNS[n], east, right: near > z === east };
});
/** The outer two tracks of the metro. The one on the city side runs east. The one in the middle stays empty. */
export const METRO_LINES: Track[] = [0, 2].map((k, i) => {
  const line = METRO[k], [a, z] = [line[0], line[line.length - 1]], east = k === 2, whole: Point[] = [[BLOCK.x0 - MORE, a[1]], ...line, [BLOCK.x1 + MORE, z[1]]], way = path(east ? whole : [...whole].reverse()), { s } = nearest(east ? whole : [...whole].reverse(), METRO_STOP[i]);
  // The platform lies between the two tracks.
  return { n: 101 + i, way, y: METRO_Y.rail, mid: s, runs: ['metro'], east, right: false };
});

/** One train. turn counts its track's runs. s is its front along the way, and v its speed. wait counts down at the platform or away. door is 0 shut to 1 open. */
export interface Train { track: Track; kind: Stock; turn: number; state: 'away' | 'in' | 'stand' | 'out'; s: number; v: number; wait: number; door: number; pull: number }
/** Where a car stands: its middle, and the unit vector of its way. */
export interface Place { x: number; z: number; dx: number; dz: number }
export const stopOf = ({ track, kind: k }: Pick<Train, 'track' | 'kind'>) => track.mid + STOCK[k].long / 2;
/** Reads where car i of a train stands. */
export function place({ track: { way }, kind: k, s }: Pick<Train, 'track' | 'kind' | 's'>, i: number): Place {
  // f is -1 for a car that faces the rear.
  const { mids, cars } = STOCK[k], [u, v] = bogies(cars[i]), f = cars[i].back ? -1 : 1, a = way.at(s - mids[i] + f * u), b = way.at(s - mids[i] + f * v), d = f * Math.hypot(a.x - b.x, a.z - b.z), t = u / (u - v);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** True while the whole of car i is on its line. The line ends in the dark, past the block. */
export function shown({ track, kind: k, state, s }: Train, i: number): boolean {
  const { mids, cars } = STOCK[k], at = s - mids[i], half = cars[i].long / 2;
  return state !== 'away' && at > half && at < track.way.long - half;
}

export function makeTrains(seed = 7, lines: readonly Track[] = LINES) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (s: number) => s * (0.7 + 0.6 * next());
  // The place opens with six trains at their platforms, and others soon on their way.
  const all = lines.map((track, i): Train => {
    const k = track.runs[0], here = [2, 4, 7, 9, 12, 15, 101].includes(track.n), a: Train = { track, kind: k, turn: 0, state: here ? 'stand' : 'away', s: 0, v: 0, wait: here ? 12 + 7 * (i * 5 % 7) : 5 + 13 * (i * 3 % 7), door: here ? 1 : 0, pull: 0 };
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
    if (a.state === 'out' && a.s - long > way.long) { a.state = 'away'; a.v = 0; a.wait = about(STOCK[a.kind].stand ? AWAY : 3 * AWAY) / Math.max(0.25, api.busy) ** 1.5; a.kind = runs[++a.turn % runs.length]; }
  }
  const api = { all, /** How busy the tracks are, 0 to 1. With less, a track is empty for longer. */ busy: 1, step(dt: number) { for (const a of all) move(a, dt); } };
  return api;
}
/** One train rests at the back, at the platform of track 16, whose track ends there. The two sidings stay empty. */
export const RESTING = [{ line: TRACKS[14], end: 93 }].map(({ line, end }) => {
  const z = line[0][1], way = path([[BLOCK.x0 - 140, z], [end, z]]), track: Track = { n: 0, way, y: DAM.rail, mid: 0, runs: ['short'], east: true, right: true };
  return { track, kind: 'short' as Stock, s: way.long };
});
