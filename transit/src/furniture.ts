// What stands on the pavements: the stop poles, the street lamps and the bollards. Pure.
import { AVENUE, BAYS, FLIGHTS, FLOOR, holeOf, PARK, RING, SQUARE, standY, STATION, STRIP } from './dims.ts';
import { BUS_SIGNS, PEOPLE, POSTS, RING_SIGNS, TRAM_LIGHTS } from './lanes.ts';
import { HALT } from './traffic.ts';

/** A stop's pole. out points from the edge to the people, in z. lines are the places of its lines in the list of colours. */
export interface StopPole { x: number; y: number; z: number; out: 1 | -1; tram: boolean; lines: number[] }
const [R0, R1] = STRIP.road, { busOut, busIn, near, far } = SQUARE, BACK = 0.95;
const bus = (x: number, edge: number, out: 1 | -1, y: number, lines: number[]): StopPole => ({ x, y, z: edge + out * BACK, out, tram: false, lines });
const tram = (x: number, edge: number, out: 1 | -1, y: number, lines: number[]): StopPole => ({ ...bus(x, edge, out, y, lines), tram: true });
/** One pole at the front door of each bus stop, and one on each tram platform. */
export const STOP_POLES: StopPole[] = [
  ...BAYS.near.map((b, i) => bus(b.front - 0.3, busOut[0], 1, FLOOR.pavement, [[0, 1, 2, 3], [2, 4], [1, 3, 0]][i])),
  ...BAYS.far.map((b, i) => bus(b.front + 0.3, busIn[1], -1, FLOOR.pavement, [[3, 0], [4, 1, 2], [0, 2, 4, 1]][i])),
  bus(HALT.east - 0.4, R0, 1, FLOOR.pavement, [1, 4, 0]), bus(HALT.west + 0.4, R1, -1, FLOOR.platform, [2, 0, 3, 4]),
  tram(18, STRIP.island[1], 1, FLOOR.platform, [3, 1]), tram(-6, STRIP.fore[0], -1, FLOOR.pavement, [3, 1]),
  tram(24, near[1], 1, standY(24, 4), [0, 2]), tram(0, far[0], -1, standY(0, 4), [0, 2]),
];

// How far the holes in the platforms reach, with room for a head under the slab.
const HOLES = Object.values(FLIGHTS).filter(f => Math.max(f.y1, f.y2) > FLOOR.station - 0.1).map(f => holeOf(f, 1.2));
/** The lamp posts along the middle of the train platforms, clear of the escalators. platform counts from the front, and top is the height of the arms. */
export const PLATFORM_POSTS = STATION.platforms.flatMap(([p, q], platform) => [-36, -24, -12, 0, 12, 24, 36].map(x => ({ x, z: (p + q) / 2, platform, top: FLOOR.station + 4.44 })))
  .filter(({ x, z }) => !HOLES.some(h => x > h.a - 0.6 && x < h.b + 0.6 && z > h.c - 0.4 && z < h.d + 0.4));

/** A street lamp on a post of its own. dz is the way of its arm over the road, and 0 is a low lamp in the park. */
export interface LampPost { x: number; z: number; dz: -1 | 0 | 1 }
const lawn = (i: number, x: number, z: number): LampPost => ({ x: PARK.lawns[i].line[0][0] + x, z, dz: 0 });
export const LAMP_POSTS: LampPost[] = [
  ...[-62, -14, 4, 27, 46, 64].map((x): LampPost => ({ x, z: R0 + 0.45, dz: -1 })),
  { x: -65, z: near[0] - 0.6, dz: 1 }, { x: -65, z: far[1] + 0.6, dz: -1 },
  // Each low lamp stands on a lawn, beside a path.
  lawn(0, 11.1, -126.5), lawn(0, 25.2, -121), lawn(1, -2.6, -128), lawn(1, 19.4, -123), lawn(2, -2.6, -127),
];

const [K0, K1] = AVENUE.kerb, W = RING.x - RING.half, E = RING.x + RING.half, IN = 0.3, STEP = 1.4, BEND = 4;
/** Places along a curb's corner at (x, z). a and b tell where its ground lies in x and z. u and v are how far the row runs past the bend, and arc keeps the bend itself. */
function corner(x: number, z: number, a: number, b: number, u: number, v: number, arc = true): [number, number][] {
  const r = BEND - IN, bend = Math.PI / 2 * r, out: [number, number][] = [], n = Math.floor((u + v + bend) / STEP), from = ((u + v + bend) - n * STEP) / 2;
  for (let i = 0; i <= n; i++) {
    const s = from + i * STEP, t = (s - v) / r;
    if (s < v) out.push([x + a * IN, z + b * (BEND + v - s)]);
    else if (s > v + bend) out.push([x + a * (BEND + s - v - bend), z + b * IN]);
    else if (arc) out.push([x + a * (BEND - r * Math.cos(t)), z + b * (BEND - r * Math.sin(t))]);
  }
  return out;
}
const TAKEN = [...Object.values(POSTS).map(([x, z]) => ({ x, z })), ...PEOPLE, ...TRAM_LIGHTS, ...RING_SIGNS, ...BUS_SIGNS, ...LAMP_POSTS];
/** The bollards keep the cars off the corners. They stand on the curb's edge, where nobody walks, and leave the crossings free. */
export const BOLLARDS: [number, number][] = [
  ...corner(K0, R0, -1, 1, 6, 0, false), ...corner(K1, R0, 1, 1, 6, 0, false),
  ...[K0 - IN, K1 + IN].flatMap(x => [0, 1, 2, 3, 4].map((i): [number, number] => [x, -21.6 - i * STEP])),
  ...corner(W, busOut[0], -1, 1, W - BEND - SQUARE.west - 2.1, 0), ...corner(E, busOut[0], 1, 1, SQUARE.cross[0] - 2.1 - E - BEND, 0),
  ...corner(W, busIn[1], -1, -1, W - BEND - SQUARE.west - 2.1, 0), ...corner(E, busIn[1], 1, -1, SQUARE.cross[0] - 2.1 - E - BEND, 0),
].filter(([x, z]) => TAKEN.every(p => Math.hypot(p.x - x, p.z - z) > 0.5));
