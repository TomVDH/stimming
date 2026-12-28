// The timetable: one train on each of the four tracks runs in, stands and leaves, at real speed. Pure: no three.js here.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { TrainKind } from '../../../shared/vehicles/sizes.js';
import { full, LOWER, lowerRail, nearest, path, WAY } from './dims.ts';
import { STATION, TRACKS } from './map.ts';
import type { Point } from './map.ts';

/** A kind of train: its cars, its length, the middle of each car behind its front, and how far a bogie stands from there. */
const fleet = (kind: TrainKind, bogie: number) => { const { cars, gap, floor } = TRAINS[kind]; return { cars, floor, bogie, long: cars.reduce((sum, c) => sum + c.long + gap, -gap), mids: cars.map((c, i) => c.long / 2 + i * (c.long + gap)) }; };
/** The newer trains run on the upper tracks, and the oldest ones, of 1985, on the lower tracks. */
export const FLEETS = { upper: fleet('metro', 5.2), lower: fleet('firstMetro', 3.8) };
/** Metres a second, and metres a second for each second. The motor's pull grows over RAMP seconds. */
const TOP = { upper: 11, lower: 14 }, PULL = 1, RAMP = 1.5;
/** Seconds: at the platform, away, for the doors to move, and with shut doors before the train leaves. */
const STAND = 24, AWAY = 26, DOOR = 2.2, SHUT = 3.6;
// The brakes ease off over about this many seconds.
const EASE = 0.8;

export type LineId = 'upperWest' | 'upperEast' | 'lowerNorth' | 'lowerSouth';
/** A track: its way, the rail's height, the front's place at the stop, the top speed, and the sides of its platforms. right is the right of the way. */
export interface Track { id: LineId; fleet: typeof FLEETS.upper; way: ReturnType<typeof path>; rail: (x: number) => number; stop: number; top: number; right: boolean; left: boolean }
const middle = (line: readonly Point[]): Point => [line.reduce((s, p) => s + p[0], 0) / line.length, line.reduce((s, p) => s + p[1], 0) / line.length];
function track(id: LineId, platforms: Point[]): Track {
  const line = full(TRACKS[id]), way = path(line), lower = id.startsWith('lower'), fleet = lower ? FLEETS.lower : FLEETS.upper, at = nearest(line, platforms[0]).s, p = way.at(at);
  const sides = platforms.map(([x, z]) => (z - p.z) * Math.cos(p.turn) - (x - p.x) * Math.sin(p.turn) > 0);
  return { id, fleet, way, rail: lower ? lowerRail : () => WAY.rail, stop: at + fleet.long / 2, top: lower ? TOP.lower : TOP.upper, right: sides.includes(true), left: sides.includes(false) };
}
const island = middle(STATION.island), below: Point = [(LOWER.x0 + LOWER.x1) / 2, LOWER.mid];
/** The tracks. Trains keep right. The upper track to the north-west has a platform at each side. */
export const LINES: Track[] = [track('upperEast', [island, middle(STATION.outer)]), track('upperWest', [island]), track('lowerSouth', [below]), track('lowerNorth', [below])];

/** One train. s is its front along the way, and v its speed. wait counts down at the platform or away. door is 0 shut to 1 open. */
export interface Train { track: Track; state: 'away' | 'in' | 'stand' | 'out'; s: number; v: number; wait: number; door: number; pull: number }
/** Where a car stands: its middle, and the unit vector of its way. */
export interface Place { x: number; y: number; z: number; dx: number; dy: number; dz: number }
/** Reads where car i of a train stands. */
export function place({ track: { way, rail, fleet: { mids, bogie } }, s }: Train, i: number): Place {
  const a = way.at(s - mids[i] + bogie), b = way.at(s - mids[i] - bogie), ya = rail(a.x), yb = rail(b.x), long = Math.hypot(a.x - b.x, ya - yb, a.z - b.z);
  return { x: (a.x + b.x) / 2, y: (ya + yb) / 2, z: (a.z + b.z) / 2, dx: (a.x - b.x) / long, dy: (ya - yb) / long, dz: (a.z - b.z) / long };
}
/** True while car i is on its line. */
export const shown = ({ track: { way, fleet: { mids, cars } }, state, s }: Train, i: number) => state !== 'away' && s - mids[i] > -cars[i].long && s - mids[i] < way.long + cars[i].long;

export function makeTrains(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (s: number) => s * (0.75 + 0.5 * next());
  // The place opens with a train at each station, one on the curve over the trench, and one on its way.
  const all = LINES.map((track): Train => {
    const { id, stop, top } = track, stands = id === 'upperEast' || id === 'lowerSouth';
    const s = stands ? stop : id === 'upperWest' ? nearest(full(TRACKS[id]), [-84, -58]).s + track.fleet.long / 2 : 0;
    return { track, state: stands ? 'stand' : id === 'upperWest' ? 'in' : 'away', s, v: id === 'upperWest' ? top : 0, wait: id === 'upperEast' ? 14 : stands ? 20 : 8, door: stands ? 1 : 0, pull: 0 };
  });
  function move(a: Train, dt: number) {
    const { track: { way, stop, top, fleet } } = a, open = a.state === 'stand' && a.wait > SHUT && a.wait > DOOR;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR));
    if (a.state === 'away' || a.state === 'stand') {
      a.wait -= dt;
      if (a.wait > 0) return;
      a.pull = 0;
      if (a.state === 'stand') a.state = 'out'; else { a.state = 'in'; a.s = 0; a.v = top; }
    }
    const free = a.state === 'in' ? Math.max(0, stop - a.s) : Infinity, most = Math.min(top, PULL * (Math.sqrt(EASE * EASE + 2 * free / PULL) - EASE));
    a.pull = a.v < most ? Math.min(1, a.pull + dt / RAMP) : 0;
    a.v = Math.min(most, a.v + PULL * a.pull * dt);
    a.s += Math.min(free, Math.max(a.v, free < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && stop - a.s < 0.02) { a.state = 'stand'; a.s = stop; a.v = 0; a.wait = about(STAND); }
    if (a.state === 'out' && a.s - fleet.long > way.long) { a.state = 'away'; a.v = 0; a.wait = about(AWAY); }
  }
  return { all, step(dt: number) { for (const a of all) move(a, dt); } };
}
