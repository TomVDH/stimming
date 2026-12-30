// The trains: the SkyTrain that turns behind the station, the commuter train by the hour, and the yard's locomotive. Pure: no three.js here.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { BodyId, Unit } from '../../../shared/vehicles/sizes.js';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, RAIL, through } from './dims.ts';
import { TRACKS } from './map.ts';

/** A row of cars: each car's middle behind the front, and the length of all. */
export interface Row { cars: readonly Unit[]; mids: number[]; long: number }
export function rowOf(cars: readonly Unit[], gap: number): Row {
  let at = 0;
  const mids = cars.map(({ long }) => { const mid = at + long / 2; at += long + gap; return mid; });
  return { cars, mids, long: at - gap };
}
/** Where a car stands: its middle, and the unit vector of its way. */
export interface Place { x: number; y: number; z: number; dx: number; dz: number }
export type Way = ReturnType<typeof path>;
/** Reads where a car stands on a way: on its two bogies, mid metres behind a front at s. */
export function placeOn(way: Way, y: number, s: number, mid: number, long: number): Place {
  const a = way.at(s - mid + 0.37 * long), b = way.at(s - mid - 0.37 * long), d = Math.hypot(a.x - b.x, a.z - b.z) || 1;
  return { x: (a.x + b.x) / 2, y, z: (a.z + b.z) / 2, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** True while a part of a car is over the block. */
export const seen = ({ x }: Place, long: number) => x > BLOCK.x0 - long / 2 + 0.2 && x < BLOCK.x1 + long / 2 - 0.2;

/** The line from a point on, and straight ahead past its two ends. */
function lay(line: readonly Point[], before: number, after: number): Point[] {
  const on = (a: Point, b: Point, far: number): Point => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] + (b[0] - a[0]) / d * far, b[1] + (b[1] - a[1]) / d * far]; };
  const n = line.length;
  return [...(before ? [on(line[1], line[0], before)] : []), ...line, ...(after ? [on(line[n - 2], line[n - 1], after)] : [])];
}
const ends = TRACKS.flatMap(t => t.line), start = (x: number, z: number) => ends.find(p => Math.abs(p[0] - x) < 0.01 && Math.abs(p[1] - z) < 0.3)!;
/** How far along a way it reaches x. */
export function reach(way: Way, x: number): number {
  let lo = 0, hi = way.long;
  const up = way.at(hi).x > way.at(0).x;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (way.at(m).x < x === up) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** A run from one stop to the next: how long it takes, and how far the train is after t seconds. */
export function leg(far: number, top: number, pull: number) {
  const v = Math.min(top, Math.sqrt(far * pull)), up = v / pull, slow = v * up / 2, time = 2 * up + (far - 2 * slow) / v;
  const at = (t: number) => t <= 0 ? 0 : t >= time ? far : t < up ? pull * t * t / 2 : t > time - up ? far - pull * (time - t) ** 2 / 2 : slow + v * (t - up);
  return { time, at };
}

// ---- The SkyTrain ----
const HIDDEN = 170;
export const SKY = { row: rowOf(TRAINS.metro.cars, TRAINS.metro.gap), y: RAIL.metro };
/** In on the south track to the tail behind the station, and back over the switch on the north track. */
export const IN = path(lay(through(start(BLOCK.x0, 31.16), 'metro'), HIDDEN, 0)), BACK = path(lay(through(start(BLOCK.x1, 39.37), 'metro', -1), 0, HIDDEN));
/** The end of both stops, behind the station. The joint after two cars lies at the block's edge, so no half car hangs out there. */
export const END = BLOCK.x0 + 2 * (SKY.row.cars[0].long + TRAINS.metro.gap) - 0.3;
const STOP = reach(IN, END), TAIL = IN.long - 1.5, FIRST = SKY.row.long + 1.5, HOME = reach(BACK, END) + SKY.row.long;
const TOP = 9, PULL = 0.9, SLIDE = 2.2;
/** Seconds: at the platform where people get off, in the tail, and at the platform where people get on. */
const STAND = { off: 22, tail: 9, on: 28 };
const LEGS = [leg(STOP, TOP, PULL), leg(TAIL - STOP, TOP, PULL), leg(HOME - FIRST, TOP, PULL), leg(BACK.long - HOME, TOP, PULL)];
const T = [LEGS[0].time, STAND.off, LEGS[1].time, STAND.tail, LEGS[2].time, STAND.on, LEGS[3].time];
/** One turn of a train, and the time between two. */
export const TURN = T.reduce((a, b) => a + b), METROS = 2, HEADWAY = TURN / METROS;
const doors = (t: number, stand: number) => Math.min(1, Math.max(0, Math.min((t - 0.8) / SLIDE, (stand - 3 - t) / SLIDE)));
/** A SkyTrain: its way, its front along it, and its doors. Its platform lies to its left on both tracks. */
export interface Metro { way: Way; s: number; door: number; leg: number }
/** Reads SkyTrain k at a time. */
export function metroAt(t: number, k: number): Metro {
  let c = ((t + k * HEADWAY) % TURN + TURN) % TURN, i = 0;
  while (i < T.length - 1 && c >= T[i]) c -= T[i++];
  const at = (way: Way, s: number, door = 0): Metro => ({ way, s, door, leg: i });
  return [() => at(IN, LEGS[0].at(c)), () => at(IN, STOP, doors(c, STAND.off)), () => at(IN, STOP + LEGS[1].at(c)), () => at(IN, TAIL), () => at(BACK, FIRST + LEGS[2].at(c)), () => at(BACK, HOME, doors(c, STAND.on)), () => at(BACK, HOME + LEGS[3].at(c))][i]();
}
/** The seconds that a SkyTrain still stands with open doors: at the platform where people get off, and at the one where they get on. */
export function standsAt(t: number): { off: number; on: number } {
  const out = { off: 0, on: 0 };
  for (let k = 0; k < METROS; k++) {
    const m = metroAt(t, k), c = ((t + k * HEADWAY) % TURN + TURN) % TURN;
    if (m.door > 0.7 && m.leg === 1) out.off = T[0] + T[1] - c;
    if (m.door > 0.7 && m.leg === 5) out.on = TURN - T[6] - c;
  }
  return out;
}
/** The doors of the SkyTrain beside its platform, over the block: at the stop where people get off, or where they get on. */
export function metroDoors(on: boolean): Point[] {
  const { way, s } = on ? { way: BACK, s: HOME } : { way: IN, s: STOP };
  return SKY.row.cars.flatMap((car, i) => doorsOf(placeOn(way, 0, s, SKY.row.mids[i], car.long), car, -1, 1.42)).filter(p => p[0] > BLOCK.x0 + 0.6);
}
/** The middles of a car's doors on one side: 1 is to the right of its way. edge is how far they lie from the middle. */
function doorsOf({ x, z, dx, dz }: Place, { doors, back }: Unit, side: 1 | -1, edge: number): Point[] {
  return doors.map((q): Point => { const u = back ? -q : q; return [x + dx * u - dz * side * edge, z + dz * u + dx * side * edge]; });
}
/** The place opens with a train at the platform where people get off. */
export const OPENS = T[0] + 4;

// ---- The commuter train ----
export const COMMUTER = { row: rowOf(TRAINS.commuter.cars, TRAINS.commuter.gap), y: RAIL.yard };
/** The two tracks, from the east. The island platform lies to the left of the north one, and to the right of the south one. */
export const MAINS = [[6.48, false], [16.74, true]].map(([z, right]) => ({ way: path(lay([...through(start(BLOCK.x0, z as number), 'main')].reverse(), HIDDEN, 0)), right: right as boolean }));
/** What the hour asks for: full trains come in the morning, and leave in the afternoon. At other hours one stands empty. */
export type Service = 'arrive' | 'leave' | 'rest';
export const serviceAt = (hour: number): Service => hour > 6.3 && hour < 9.2 ? 'arrive' : hour > 15.6 && hour < 18.6 ? 'leave' : 'rest';
/** Seconds that a train stands, and that its track is empty. */
const TIMES = { arrive: { stand: 70, away: 95 }, leave: { stand: 110, away: 60 }, rest: { stand: 40, away: 60 } };
export type State = 'away' | 'in' | 'stand' | 'out';
/** A train that comes in and goes out the same way. off is how far it is from its stop. */
export interface Shuttle { state: State; off: number; v: number; wait: number; door: number }
/** Moves one on: to its stop, or away until off is far. */
function drive(a: Shuttle, dt: number, far: number, top: number, pull: number) {
  if (a.state === 'in') {
    a.v = Math.min(top, a.v + pull * dt, Math.sqrt(2 * pull * a.off) + 0.05);
    a.off = Math.max(0, a.off - a.v * dt);
    if (a.off < 0.02) Object.assign(a, { state: 'stand', off: 0, v: 0 });
  } else if (a.state === 'out') {
    a.v = Math.min(top, a.v + pull * dt);
    a.off += a.v * dt;
    if (a.off > far) Object.assign(a, { state: 'away', off: far, v: 0 });
  }
}
/** The front's place at the stop, near the west end of the platform. */
export const HALT = MAINS.map(({ way }) => reach(way, BLOCK.x0 + 3));
/** The doors of a commuter train at its stop. */
export function commuterDoors(k: number): Point[] {
  const { way, right } = MAINS[k];
  return COMMUTER.row.cars.flatMap((car, i) => doorsOf(placeOn(way, 0, HALT[k], COMMUTER.row.mids[i], car.long), car, right ? 1 : -1, 1.6));
}
/** How far a train goes until it is off the block. */
const FAR = BLOCK.x1 - BLOCK.x0 + 6;
export function makeCommuter() {
  const all: Shuttle[] = [{ state: 'stand', off: 0, v: 0, wait: 60, door: 1 }, { state: 'away', off: FAR, v: 0, wait: 25, door: 0 }];
  let service: Service = 'rest';
  return {
    all,
    /** What the hour asks for now. */
    get service() { return service; },
    /** Takes the hour of the day. */
    set(hour: number) { service = serviceAt(hour); },
    step(dt: number) {
      all.forEach((a, i) => {
        const was = a.state, t = TIMES[service];
        a.wait -= dt;
        // At rest one train stays on the north track.
        const keep = service === 'rest' && !i;
        if (a.state === 'stand' && a.wait <= 0 && !keep) a.state = 'out';
        if (a.state === 'away' && a.wait <= 0 && (service !== 'rest' || !i)) Object.assign(a, { state: 'in', v: 8 });
        drive(a, dt, FAR, 8, 0.45);
        if (a.state !== was && (a.state === 'stand' || a.state === 'away')) a.wait = t[a.state];
        const open = a.state === 'stand' && a.wait > 5 && a.wait < t.stand - 1;
        a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / SLIDE));
      });
    },
  };
}

// ---- The yard ----
export const YARD_WAY = path(lay([...through(start(BLOCK.x0, -5.19), 'yard')].reverse(), HIDDEN, 0));
const SIZE = Object.fromEntries(TRAINS.freight.cars.map(c => [c.body, c])) as Partial<Record<BodyId, Unit>>;
export const wagon = (body: BodyId): Unit => SIZE[body]!;
/** The wagons that the yard's locomotive pushes in, one set after the other. The locomotive stands behind them. */
export const CUTS: Row[] = ([['hopper', 'hopper', 'hopper', 'hopper'], ['tankCar', 'tankCar', 'hopper'], ['wellCar', 'wellCar', 'wellCar']] as BodyId[][]).map(list => rowOf([...list, 'dieselLoco' as const].map(b => ({ ...wagon(b), back: b === 'dieselLoco' })), TRAINS.freight.gap));
/** Where its first wagon stops. */
export const SPOT = reach(YARD_WAY, 6);
const YARD_FAR = BLOCK.x1 - 6 + 8;
export function makeShunt() {
  const a: Shuttle & { cut: number } = { state: 'in', off: 60, v: 2, wait: 0, door: 0, cut: 0 };
  return {
    a,
    step(dt: number) {
      const was = a.state;
      a.wait -= dt;
      if (a.wait <= 0 && a.state === 'stand') a.state = 'out';
      if (a.wait <= 0 && a.state === 'away') Object.assign(a, { state: 'in', v: 2, cut: (a.cut + 1) % CUTS.length });
      drive(a, dt, YARD_FAR, 2.2, 0.15);
      if (a.state !== was) a.wait = a.state === 'stand' ? 55 : a.state === 'away' ? 90 : a.wait;
    },
  };
}
