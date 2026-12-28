// The timetable: the light trains run through under the hall, the other trains come up from the viaduct, stand, and go back down, and the metro passes below. Pure: no three.js here.
// The seconds are guesses, and shorter than the real ones for all but the light trains.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { TrainKind, Unit } from '../../../shared/vehicles/sizes.js';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { METRO, PLATFORMS_Z, RAIL, RUNS } from './dims.ts';
import { METRO as LINES_BELOW } from './map.ts';

export type Stock = 'light' | 'lightLong' | 'intercity' | 'commuter' | 'metro';
/** Each kind: the shared train that it is made of, its cars from its upper end down, the top speed here, how it gains and loses speed, and its seconds at the platform.
 * A kind with no seconds passes. */
const kind = (base: TrainKind, top: number, pull: number, stand: number, cars: readonly Unit[]) => {
  const { gap } = TRAINS[base];
  let end = -gap;
  const mids = cars.map(c => (end += gap + c.long) - c.long / 2);
  return { base, cars, top, pull, stand, mids, long: end };
};
const [light, , , lightBack] = TRAINS.metro.cars, [cab, coach] = TRAINS.commuter.cars, loco = TRAINS.commuter.cars[4], [sub, subMid] = TRAINS.subway.cars, subBack = TRAINS.subway.cars[TRAINS.subway.cars.length - 1];
export const STOCK: Record<Stock, ReturnType<typeof kind>> = {
  // The map gives 35 km/h for the light trains under the hall. The model is the driverless metro, until its own one stands.
  light: kind('metro', 9.7, 0.9, 28, [light, lightBack]), lightLong: kind('metro', 9.7, 0.9, 32, [light, lightBack, light, lightBack]),
  // The locomotive stands at the lower end, so the cab car leads the way up. The intercity train uses the commuter model, until its own one stands.
  intercity: kind('commuter', 8, 0.4, 210, [cab, coach, coach, coach, coach, loco]), commuter: kind('commuter', 8, 0.4, 130, [cab, coach, coach, coach, coach, loco]),
  metro: kind('subway', 14, 1, 0, [sub, ...Array.from({ length: 7 }, () => subMid), subBack]),
};
/** The lines run on past the block by this much, so that a car leaves it whole. */
export const MORE = 42;
/** Seconds: for the doors to move, and with shut doors before the train leaves. */
const DOOR = 2.5, SHUT = 5;
// The motor's pull grows over this many seconds, and the brakes ease off over about EASE seconds.
const RAMP = 1.6, EASE = 0.8;
// The bogies of a car along it from its middle, the front one first. With none given, they lie 9 m from it, and nearer in a short car.
const bogies = ({ long, bogies }: Unit): readonly [number, number] => { const half = Math.min(9, long / 2 - 4); return bogies ?? [half, -half]; };
/** A line that runs on past both its ends in a straight way. */
const longer = (l: readonly Point[], by: number): Point[] => {
  const past = (a: Point, b: Point): Point => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) * by / d, a[1] + (a[1] - b[1]) * by / d]; };
  return [past(l[0], l[1]), ...l, past(l[l.length - 1], l[l.length - 2])];
};
/** A track: its name, its way, the height of its rails, the place on it by the stop's middle, what runs on it in turn, and the seconds that it is empty between two trains.
 * right is the side of its platform, seen along the way. ends: the train goes back the way that it came. shares: only one train of all these moves at a time. */
export interface Track { name: string; way: ReturnType<typeof path>; y: number; mid: number; runs: Stock[]; away: number; right: boolean; ends: boolean; shares: boolean }
/** The middle of a stop: of the light trains, and of the others beside the stairs. */
export const STOP = { light: 8, other: 30 };
function track(name: string, line: readonly Point[], y: number, stop: number | null, runs: Stock[], away: number, ends: boolean, shares = false): Track {
  const way = path(longer(line, MORE)), up = line[0][0] < line[line.length - 1][0];
  let mid = 0;
  if (stop !== null) while (up ? way.at(mid).x < stop : way.at(mid).x > stop) mid += 0.1;
  const { z } = way.at(mid), near = PLATFORMS_Z.reduce((a, b) => Math.abs(b - z) < Math.abs(a - z) ? b : a);
  return { name, way, y, mid, runs, away, right: near > z === up, ends, shares };
}
/** Trains keep right here: the light trains go up on the track nearer to the front. Tracks 14, 17, 19 and 21 stay empty. */
export const LINES: Track[] = [
  track('REM 20', RUNS['REM 20'], RAIL, STOP.light, ['lightLong', 'light'], 75, false),
  track('REM 0', [...RUNS['REM 0']].reverse(), RAIL, STOP.light, ['light', 'lightLong'], 75, false),
  ...(['13', '15'] as const).map(n => track(n, RUNS[n], RAIL, STOP.other, ['intercity'], 170, true)),
  // These four come over one track of the viaduct.
  ...(['16', '18'] as const).map(n => track(n, RUNS[n], RAIL, STOP.other, ['intercity'], 200, true, true)),
  ...(['20', '22'] as const).map(n => track(n, RUNS[n], RAIL, STOP.other, ['commuter'], 230, true, true)),
  track('metro', LINES_BELOW[0], METRO.rail, null, ['metro'], 95, false), track('metro back', [...LINES_BELOW[1]].reverse(), METRO.rail, null, ['metro'], 95, false),
];

/** One train. turn counts its track's runs. s is its upper end along the way, and v its speed. wait counts down at the platform or away. door is 0 shut to 1 open. */
export interface Train { track: Track; kind: Stock; turn: number; state: 'away' | 'in' | 'stand' | 'out' | 'back'; s: number; v: number; wait: number; door: number; pull: number }
/** Where a car stands: its middle, and the unit vector of its way. */
export interface Place { x: number; z: number; dx: number; dz: number }
export const stopOf = ({ track, kind: k }: Pick<Train, 'track' | 'kind'>) => track.mid + STOCK[k].long / 2;
/** Reads where car i of a train stands. */
export function place({ track: { way }, kind: k, s }: Pick<Train, 'track' | 'kind' | 's'>, i: number): Place {
  // f is -1 for a car that faces the lower end.
  const { mids, cars } = STOCK[k], [u, v] = bogies(cars[i]), f = cars[i].back ? -1 : 1, a = way.at(s - mids[i] + f * u), b = way.at(s - mids[i] + f * v), d = f * Math.hypot(a.x - b.x, a.z - b.z), t = u / (u - v);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** True while the whole of car i is on its line. The line ends in the dark, past the block. */
export function shown({ track, kind: k, state, s }: Train, i: number): boolean {
  const { mids, cars } = STOCK[k], at = s - mids[i], half = cars[i].long / 2;
  return state !== 'away' && at > half && at < track.way.long - half;
}
const moves = (a: Train) => a.state === 'in' || a.state === 'out' || a.state === 'back';

export function makeTrains(seed = 7, lines: readonly Track[] = LINES) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (s: number) => s * (0.7 + 0.6 * next());
  // The place opens with trains at their platforms, and a light train soon on its way.
  const all = lines.map((track, i): Train => {
    const k = track.runs[0], here = ['REM 20', '13', '16', '22'].includes(track.name), a: Train = { track, kind: k, turn: 0, state: here ? 'stand' : 'away', s: 0, v: 0, wait: here ? track.ends ? 45 + 30 * i : 14 : 4 + 11 * (i * 3 % 5), door: here ? 1 : 0, pull: 0 };
    if (here) a.s = stopOf(a);
    return a;
  });
  function move(a: Train, dt: number) {
    const { way, runs, ends, shares, away } = a.track, open = a.state === 'stand' && a.wait > SHUT;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR));
    if (!moves(a)) {
      a.wait -= dt;
      // The shared track of the viaduct has to be free.
      if (a.wait > 0 || shares && all.some(b => b !== a && b.track.shares && moves(b))) return;
      a.pull = 0;
      if (a.state === 'stand') a.state = ends ? 'back' : 'out'; else { a.state = STOCK[a.kind].stand ? 'in' : 'out'; a.s = 0; a.v = STOCK[a.kind].top; }
    }
    const { top, pull, stand, long } = STOCK[a.kind], stop = stopOf(a), free = a.state === 'in' ? Math.max(0, stop - a.s) : Infinity;
    const most = Math.min(top, pull * (Math.sqrt(EASE * EASE + 2 * free / pull) - EASE));
    a.pull = a.v < most ? Math.min(1, a.pull + dt / RAMP) : 0;
    a.v = Math.min(most, a.v + pull * a.pull * dt);
    a.s += (a.state === 'back' ? -1 : 1) * Math.min(free, Math.max(a.v, free < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && stop - a.s < 0.02) { a.state = 'stand'; a.s = stop; a.v = 0; a.wait = about(stand); }
    if (a.state === 'out' && a.s - long > way.long || a.state === 'back' && a.s < 0) { a.state = 'away'; a.v = 0; a.wait = about(away) / Math.max(0.25, api.busy) ** 1.5; a.kind = runs[++a.turn % runs.length]; }
  }
  const api = { all, /** How busy the tracks are, 0 to 1. With less, a track is empty for longer. */ busy: 1, step(dt: number) { for (const a of all) move(a, dt); } };
  return api;
}
