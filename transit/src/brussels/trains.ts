// The timetable: trains on tracks 3 to 21, and the metro and the trams under the street, at real speed. Pure: no three.js here.
// Which train uses which track, and the seconds, are guesses. The ways through the switches are the map's.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { TrainKind, Unit } from '../../../shared/vehicles/sizes.js';
import { fine, nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { DECK, METRO_WAYS, railOf } from './dims.ts';
import { PLATFORMS } from './map.ts';
import { WAYS } from './tracks.ts';

export type Stock = 'train' | 'pair' | 'ic' | 'hst' | 'hstRed' | 'hstBlue' | 'metro' | 'tram';
/** Each kind: its cars from front to rear, the space between them, the top speed here, how it gains and loses speed, and its seconds at the platform. */
const kind = (of: TrainKind, top: number, pull: number, stand: number, cars: Unit[] = TRAINS[of].cars) => {
  const { gap } = TRAINS[of];
  let end = -gap;
  const mids = cars.map(c => (end += gap + c.long) - c.long / 2);
  return { of, cars, gap, top, pull, stand, mids, long: end };
};
const [loco, coach] = TRAINS.ic.cars, [cab, mid, last] = TRAINS.subway.cars;
export const STOCK: Record<Stock, ReturnType<typeof kind>> = {
  // 13 m/s is 47 km/h: the switches allow no more.
  train: kind('train', 13, 0.7, 42),
  pair: kind('train', 13, 0.65, 48, [...TRAINS.train.cars, ...TRAINS.train.cars]),
  // A locomotive pulls five coaches, so it gains speed slowly.
  ic: kind('ic', 13, 0.5, 55, [loco, coach, coach, coach, coach, { ...coach, back: true }]),
  hst: kind('hst', 12, 0.45, 95), hstRed: kind('hstRed', 12, 0.45, 95), hstBlue: kind('hstBlue', 12, 0.45, 110),
  // The real metro train fills the platform of 95 m.
  metro: kind('subway', 12, 1, 24, [cab, mid, mid, mid, last]),
  tram: kind('tram', 10, 1, 22),
};
const WIDE = 2.9;
/** Two ways cross, or join, where their middles come nearer than this. */
export const FOUL = WIDE + 0.2;
/** What runs on each track, in turn. The high-speed trains have the west side. */
const RUNS: Record<number, Stock[]> = {
  3: ['hstBlue', 'hstRed'], 4: ['hstRed', 'hstBlue'], 5: ['hst', 'hstRed'], 6: ['hstRed', 'hst'],
  7: ['ic', 'pair'], 8: ['train'], 9: ['ic'], 10: ['pair', 'train'], 11: ['ic', 'train'], 12: ['pair'], 13: ['train', 'ic'], 14: ['ic'],
  15: ['train'], 16: ['train', 'pair'], 17: ['ic'], 18: ['pair', 'ic'], 19: ['train'], 20: ['train'], 21: ['pair'],
};
/** Seconds: away, for the doors to move, and with shut doors before the train leaves. */
const AWAY = 40, DOOR = 2.5, SHUT = 5;
// The motor's pull grows over this many seconds, and the brakes ease off over about EASE seconds.
const RAMP = 1.6, EASE = 0.8;
/** The way goes on this far past the map at the platforms' end, in the dark, so that a train of 400 m has room. */
const BEYOND = 460;

/** A track: its way in the direction of travel, the height of its rails, and where a train's front (or its rear) stops.
 * city: the train leaves towards the city, over the switches. If not, it comes in over them. under: it lies under the street.
 * fouls holds the tracks whose way through the switches it crosses or joins. right and left are the sides of its platforms. */
export interface Track { n: number; way: ReturnType<typeof path>; y: number; mark: number; city: boolean; under: boolean; runs: Stock[]; fouls: Set<number>; right: boolean; left: boolean; from: number }
const through = WAYS.filter(w => w.length > 4);
/** Belgian trains keep left. Of each two tracks into the city, the one to the north-west leads there. The ways' ends name them. */
const CITY = (z: number) => z < -4 || z > 3 && z < 7 || z > 13 && z < 16;
const point = (line: readonly Point[], x: number): Point => { const i = Math.max(1, line.findIndex(p => p[0] >= x)), [a, b] = [line[i - 1], line[i]]; return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; };

/** The trains on the viaduct. Way 0 is track 3. */
const UPPER: Track[] = through.map((line, i) => {
  const n = i + 3, city = CITY(line[line.length - 1][1]), own = PLATFORMS.find(p => p.tracks.split(', ').includes(String(n)) && Math.max(...p.line.map(q => q[0])) > -40)!;
  // A train stands clear of the first place where another way comes near, and on its platform.
  const clear = Math.min(...through.filter(w => w !== line).flatMap(w => fine(line, 2).filter(p => nearest(w, p).d < FOUL).map(p => p[0])));
  // Near its end a platform bends away from the track, and a train stops before that.
  const beside = Math.max(...fine(line, 2).filter(p => nearest([...own.line, own.line[0]], p).d < 1.9).map(p => p[0]));
  const x = Math.min(beside - 2 - 5 * (n * 3 % 4), clear - 6), foot = nearest([...own.line, own.line[0]], point(line, x - 12)), edge = path([...own.line, own.line[0]]).at(foot.s);
  const [a, b] = line, long = Math.hypot(b[0] - a[0], b[1] - a[1]), far: Point = [a[0] - (b[0] - a[0]) / long * BEYOND, a[1] - (b[1] - a[1]) / long * BEYOND], whole = [far, ...line], ahead = city ? whole : whole.reverse();
  const south = edge.z > point(line, x - 12)[1];
  return { n, way: path(ahead), y: DECK.rail, mark: nearest(ahead, point(line, x)).s, city, under: false, runs: RUNS[n], fouls: new Set(), right: south === city, left: south !== city, from: city ? BEYOND : 0 };
});
// Two ways foul each other if they come near between their marks and the end of the map.
const used = UPPER.map((t, i) => { const x = t.way.at(t.mark).x; return fine(through[i], 2).filter(p => p[0] > x); });
UPPER.forEach((t, i) => UPPER.forEach((o, k) => { if (k !== i && used[i].some(p => nearest(used[k], p).d < FOUL)) { t.fouls.add(o.n); o.fouls.add(t.n); } }));

/** The middle of the metro's platforms along z. */
const HALT = 9.5;
/** Under the street each level has one direction: on the upper one the metro runs north and the tram south, and on the lower one the other way round. */
const LOWER: Track[] = (['upperMetro', 'upperTram', 'lowerMetro', 'lowerTram'] as const).map((id, i) => {
  const metro = id.endsWith('Metro'), upper = id.startsWith('upper'), line = METRO_WAYS[id], ahead = metro === upper ? [...line].reverse() : [...line], way = path(ahead);
  return { n: 101 + i, way, y: railOf(upper ? 'upper' : 'lower'), mark: nearest(ahead, [ahead[0][0], HALT]).s, city: false, under: true, runs: [metro ? 'metro' : 'tram'], fouls: new Set<number>(), right: true, left: true, from: 0 };
});
export const LINES: Track[] = [...UPPER, ...LOWER];

/** One train. turn counts its track's runs. s is its front along the way, and v its speed. wait counts down at the platform or away. door is 0 shut to 1 open. held: the way through the switches is its own. */
export interface Train { track: Track; kind: Stock; turn: number; state: 'away' | 'in' | 'stand' | 'out'; s: number; v: number; wait: number; door: number; pull: number; held: boolean; late: number }
/** Where a car stands: its middle, and the unit vector of its way. */
export interface Place { x: number; y: number; z: number; dx: number; dz: number }
/** The front's place at the stop. A train to the city stops with its front at the mark, and one from the city with its rear there. */
export const stopOf = ({ track: { mark, city, under }, kind: k }: Pick<Train, 'track' | 'kind'>) => mark + (under ? STOCK[k].long / 2 : city ? 0 : STOCK[k].long);
// The bogies of a car along it from its middle, the front one first. A short part of a tram has them near its ends.
const bogies = ({ long, bogies }: Unit): readonly [number, number] => { const half = long < 14 ? long * 0.3 : Math.min(9, long / 2 - 4); return bogies ?? [half, -half]; };
/** What place() and joint() need: a way with its height, the kind, and the front's place on the way. */
export interface OnWay { track: Pick<Track, 'way' | 'y'>; kind: Stock; s: number }
/** Reads where car i of a train stands. */
export function place({ track: { way, y }, kind: k, s }: OnWay, i: number): Place {
  // f is -1 for a car that faces the rear.
  const { mids, cars } = STOCK[k], [u, v] = bogies(cars[i]), f = cars[i].back ? -1 : 1, a = way.at(s - mids[i] + f * u), b = way.at(s - mids[i] + f * v), d = f * Math.hypot(a.x - b.x, a.z - b.z), t = u / (u - v);
  return { x: a.x + (b.x - a.x) * t, y, z: a.z + (b.z - a.z) * t, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** Reads where the joint behind car i stands. */
export function joint({ track: { way, y }, kind: k, s }: OnWay, i: number): Place {
  const { mids, cars, gap } = STOCK[k], at = s - mids[i] - cars[i].long / 2 - gap / 2, a = way.at(at + 1), b = way.at(at - 1), d = Math.hypot(a.x - b.x, a.z - b.z);
  return { x: (a.x + b.x) / 2, y, z: (a.z + b.z) / 2, dx: (a.x - b.x) / d, dz: (a.z - b.z) / d };
}
/** True while the whole of car i is on its line and not yet in the dark past the block. */
export function shown({ track, kind: k, state, s }: Train, i: number): boolean {
  const { mids, cars } = STOCK[k], at = s - mids[i], half = cars[i].long / 2;
  return state !== 'away' && at > half && at < track.way.long - half && (track.under || track.way.at(at).x > -128);
}

/** The trains at their platforms when the place opens. The other tracks are empty. */
const HERE = [3, 4, 6, 7, 9, 11, 13, 14, 15, 18, 20, 21, 101, 104];
export function makeTrains(seed = 7) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (s: number) => s * (0.7 + 0.6 * next());
  const all = LINES.map((track, i): Train => {
    const k = track.runs[0], here = HERE.includes(track.n), a: Train = { track, kind: k, turn: 0, state: here ? 'stand' : 'away', s: 0, v: 0, wait: here ? 9 + 7 * (i * 5 % 9) : 2 + 7 * (i % 5), door: here ? 1 : 0, pull: 0, held: false, late: 0 };
    if (here) a.s = stopOf(a);
    return a;
  });
  /** True if a train may take its way through the switches: nobody else holds one that it crosses. */
  const free = ({ track }: Train) => !all.some(o => o.held && track.fouls.has(o.track.n));
  /** True if a train needs the switches for what it does next. */
  const needs = (a: Train) => !a.track.under && !a.held && (a.track.city ? a.state === 'stand' && a.wait <= SHUT : a.state === 'away' && a.wait <= 0);
  function move(a: Train, dt: number) {
    const { way, runs, city, under, from } = a.track, stops = needs(a), open = a.state === 'stand' && a.wait > SHUT || a.state === 'stand' && stops;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR));
    if (a.state === 'away' || a.state === 'stand') {
      // A train that has no way yet waits, with its doors open if it stands.
      if (stops) return;
      a.wait -= dt;
      if (a.wait > 0 || needs(a)) return;
      a.pull = 0;
      if (a.state === 'stand') a.state = 'out'; else { a.state = 'in'; a.s = from; a.v = STOCK[a.kind].top; }
    }
    const { top, pull, stand, long } = STOCK[a.kind], stop = stopOf(a), left = a.state === 'in' ? Math.max(0, stop - a.s) : Infinity;
    const most = Math.min(top, pull * (Math.sqrt(EASE * EASE + 2 * left / pull) - EASE));
    a.pull = a.v < most ? Math.min(1, a.pull + dt / RAMP) : 0;
    a.v = Math.min(most, a.v + pull * a.pull * dt);
    a.s += Math.min(left, Math.max(a.v, left < 1 ? 0.1 : 0) * dt);
    if (a.state === 'in' && stop - a.s < 0.02) { Object.assign(a, { state: 'stand', s: stop, v: 0, wait: about(stand) }); if (!city) a.held = false; }
    // A train to the platforms' end is gone once it is in the dark there.
    const gone = city || under ? way.long : way.long - BEYOND + 14;
    if (a.state === 'out' && a.s - long > gone) { Object.assign(a, { state: 'away', v: 0, wait: about(under ? AWAY * 0.7 : AWAY) / Math.max(0.25, api.busy) ** 1.5, held: false }); a.kind = runs[++a.turn % runs.length]; }
  }
  const api = {
    all,
    /** How busy the tracks are, 0 to 1. With less, a track is empty for longer. */
    busy: 1,
    /** Moves the trains on by dt seconds. Who waits longest for the switches gets them first. */
    step(dt: number) {
      const waiting = all.filter(needs);
      for (const a of all) a.late = waiting.includes(a) ? a.late + dt : 0;
      for (const a of waiting.sort((p, q) => q.late - p.late)) if (free(a)) a.held = true;
      for (const a of all) move(a, dt);
    },
  };
  return api;
}
