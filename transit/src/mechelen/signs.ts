// Where the signs hang and stand, and what each one shows. Pure: no three.js here.
// All places are guesses. No sign has a name, a line number or a logo. The numbers are those of the tracks and the bus stops.
import type { Board, Mark, RoadSign, Screen } from '../boards.ts';
import { nearest } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, BUSES, CLIMB, DECK, flights, middle, offSlant, POLE_AT, STAIR, stops, STREET, WELL } from './dims.ts';
import { offCycles, offStreets, TREES } from './green.ts';
import { POSTS } from './lamps.ts';
import { PLATFORMS } from './map.ts';
import { LANES, LIGHTS } from './streets.ts';
import { paintOf, ZEBRAS } from './zebras.ts';

/** The tracks beside a platform: behind it, then before it. Two platforms on each end have one track. */
export const sidesOf = (i: number): [number | null, number | null] => { const n = PLATFORMS[i].tracks.split(', ').map(Number); return n.length > 1 ? [n[0], n[1]] : i === 0 || i === 6 ? [null, n[0]] : [n[0], null]; };
/** The lamp posts that carry the track numbers, and those that carry a screen, by x. */
export const NUMBERED = [-94, -42, 9, 61, 101] as const, SHOWS = [-5, 76] as const;
const has = (x: number, z: number) => POSTS.some(p => p.x === x && p.z === z && p.foot === DECK.platform);
const over = PLATFORMS.map((row, i) => ({ row, i }));
/** One board for each track, on the arm of a lamp post at the track's side. A reader of its front looks to the left of the block. */
const numbers: Board[] = over.flatMap(({ row, i }) => NUMBERED.filter(x => has(x, middle(row, x))).flatMap(x => sidesOf(i).flatMap((n, k): Board[] => {
  if (n === null) return [];
  const away: Mark[] = ['left', n], near: Mark[] = [n, 'right'];
  return [{ x, y: DECK.platform + 3.35, z: middle(row, x) + (k ? 0.58 : -0.58), dx: 1, dz: 0, wide: 0.95, high: 0.5, marks: k ? away : near, back: k ? near : away, hang: DECK.platform + 4.3 }];
})));
/** Under the deck, the rods end at the boards of the ceiling. */
const CEILING = DECK.ceiling - 0.06, HIGH = CEILING - 0.74;
/** Before the foot of each escalator: the numbers of the tracks up there. */
const climbs: Board[] = flights().map((f, k) => {
  const [foot, dir] = CLIMB.feet[k % 2];
  return { x: foot - dir * 1.9, y: HIGH, z: f.z, dx: -dir, dz: 0, wide: 2.3, high: 0.5, marks: ['up', 'train', ...sidesOf(k >> 1).filter(n => n !== null)], hang: CEILING };
});
/** The ways through the hall: from the city side, from the buses, and down to the bicycles. */
const ways: Board[] = [
  ...[27, 60].map((x): Board => ({ x, y: HIGH, z: -42.6, dx: 0, dz: -1, wide: 2.9, high: 0.5, marks: ['up', 'train', 'bus', 'bike'], hang: CEILING })),
  { x: 40.5, y: HIGH, z: 50.4, dx: 0, dz: 1, wide: 2.9, high: 0.5, marks: ['up', 'train', 'bike'], back: ['up', 'bus'], hang: CEILING },
  { x: (STAIR.x0 + STAIR.x1) / 2, y: HIGH, z: WELL.d + 1.2, dx: 0, dz: 1, wide: 1.9, high: 0.5, marks: ['down', 'bike'], hang: CEILING },
];
/** The point of a stop, along metres from its middle to the station, and across to its right. */
const TURN = BUSES.turn, C = Math.cos(TURN), N = Math.sin(TURN);
const onStop = ([x, z]: Point, along: number, across = 0): Point => [x + C * along - N * across, z + N * along + C * across];
/** The number of each bus stop, on both sides of its lamp post. */
const bays: Board[] = stops().flatMap((p, i) => [1, -1].map((s): Board => { const [x, z] = onStop(p, s * 0.14); return { x, y: STREET.walk + 3.4, z, dx: s * C, dz: s * N, wide: 1.15, high: 0.5, marks: ['bus', i + 1], hang: 0 }; }));
export const BOARDS: Board[] = [...numbers, ...climbs, ...ways, ...bays];

export const SCREENS: Screen[] = [
  // The big board of the hall, to be read from both sides.
  ...[1, -1].map((dz): Screen => ({ x: 40.5, y: CEILING - 0.8, z: 30 + dz * 0.12, dx: 0, dz, wide: 5.2, high: 1.1, rows: 7, hang: CEILING })),
  ...over.flatMap(({ row }) => SHOWS.filter(x => has(x, middle(row, x))).flatMap(x => [1, -1].map((dx): Screen => ({ x: x + dx * 0.14, y: DECK.platform + 2.95, z: middle(row, x), dx, dz: 0, wide: 1.5, high: 0.75, rows: 4, hang: 0 })))),
];

const clear = (p: Point) => offStreets(p) > 0.35 && offCycles(p) > 0.3 && offSlant(p, 0.3) && TREES.every(t => Math.hypot(t.x - p[0], t.z - p[1]) > 1) && [...POSTS.map((q): Point => [q.x, q.z]), ...LIGHTS.map(l => l.at)].every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.8)
  && ZEBRAS.every(z => nearest([[...z.a], [...z.b]], p).d > z.half + 0.4);
/** The first free place near a point: a little on along u, and a little out along v. */
function near([x, z]: Point, u: Point, v: Point): Point | null {
  for (const s of [0, 0.5, 1, 1.5, 2, 3]) for (const d of [0.6, 0.9, 1.3, 1.8, 2.4]) { const p: Point = [x + u[0] * s + v[0] * d, z + u[1] * s + v[1] * d]; if (clear(p)) return p; }
  return null;
}
/** True where a car passes near a point that way. */
const driven = (p: Point, h: Point) => LANES.some(({ place, spots, long }) => { if (place !== 'square') return false; for (let s = 1; s < long; s++) { const x = spots[2 * s], z = spots[2 * s + 1]; if (Math.hypot(x - p[0], z - p[1]) < 3 && (x - spots[2 * s - 2]) * h[0] + (z - spots[2 * s - 1]) * h[1] > 0.7) return true; } return false; });
/** The blue sign before each crossing over a street, on the right of those who drive there. */
const crossings = ZEBRAS.map((z, i) => ({ z, i })).slice(-4).flatMap(({ z, i }) => { const [a, b] = paintOf(i); return ([[a, b], [b, a]] as const).flatMap(([p, q]): RoadSign[] => {
  // r runs to the right of the driver, and h is the way of the car.
  const long = Math.hypot(p[0] - q[0], p[1] - q[1]), r: Point = [(p[0] - q[0]) / long, (p[1] - q[1]) / long], h: Point = [r[1], -r[0]];
  if (!driven([p[0] - r[0] * 1.8, p[1] - r[1] * 1.8], h)) return [];
  const at = near([p[0] - h[0] * (z.half + 0.9), p[1] - h[1] * (z.half + 0.9)], [-h[0], -h[1]], r);
  return at ? [{ kind: 'crossing', x: at[0], z: at[1], dx: -h[0], dz: -h[1] }] : [];
}); });
/** A pole with a timetable on each stop, between its middle and the station. */
export const POLES = stops().map(p => onStop(p, POLE_AT));
export const ROAD_SIGNS: RoadSign[] = [
  ...crossings,
  // Cars may not follow the buses under the station.
  { kind: 'closed', x: BLOCK.x0 + 9, z: -61.2, dx: -1, dz: 0 },
  // The cycle path along the front, at both ends, and the one from the station street.
  { kind: 'cycle', x: BLOCK.x0 + 6, z: 103.9, dx: -1, dz: 0 }, { kind: 'cycle', x: BLOCK.x1 - 6, z: 103.9, dx: 1, dz: 0 }, { kind: 'cycle', x: 90.3, z: -83, dx: 0, dz: -1 },
  ...POLES.map(([x, z]): RoadSign => ({ kind: 'stop', x, z, dx: C, dz: N })),
];
export const footOf = ({ kind }: RoadSign) => kind === 'stop' ? STREET.walk : 0;
