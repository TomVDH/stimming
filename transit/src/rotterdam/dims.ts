// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the square in front of the station. The heights under the ground, and those of the platforms, come from the architects' section.
import { beside } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, METRO, METRO_HALL, ROOFS, TRACKS, TUBES } from './map.ts';

export { BLOCK };
/** The foot of the soil under the block. */
export const BASE = -14;
/** The ground at the north entrance lies lower than the square. */
export const NORTH = -0.8;
/** The ground's slab, and how high each surface lies on it. */
export const STREET = { slab: -0.6, road: 0.03, cycle: 0.05, island: 0.12, grass: 0.1, tram: 0.02 };
/** The dam with the tracks: the floor of the passage, the deck over it, the rails and the platforms. */
export const DAM = { floor: -0.6, under: 2.6, top: 3.2, rail: 3.64, platform: 4.4 };
/** The south side of the dam, and its other side: it steps in to the east. */
export const DAM_LINE: Point[] = [[BLOCK.x0, 26.1], [BLOCK.x1, 26.1], [BLOCK.x1, -108], [198.9, -108], [198.9, -119.5], [107, -119.5], [107, -118.4], [73, -118.4], [73, -124.5], [-3, -124.5], [-3, -130], [BLOCK.x0, -130]];
/** The passage under the tracks with its shops, the way between the shops, and the tunnel for cyclists. x from and to. */
export const PASSAGE = { x0: 129, x1: 185, way: [144, 170], north: -122 } as const;
export const CYCLE = { x0: 117.5, x1: 125.5 } as const;

const hold = (l: readonly Point[], x: number) => { const i = Math.min(l.length - 1, Math.max(1, l.findIndex(p => p[0] >= x))), a = l[i - 1], b = l[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
/** The z of a line at x. */
export const zOf = hold;
/** From the middle of a track to a platform's edge. */
export const EDGE = 1.65;
/** The seven platforms, from the city to the back: the z of both edges, x from and to. Each lies between two tracks, but for the first one. */
const T = TRACKS.map(l => { const zs = l.map(p => p[1]); return { back: Math.min(...zs), front: Math.max(...zs) }; });
export const PLATFORMS: { back: number; front: number; x0: number; x1: number }[] = [
  { back: T[0].front + EDGE, front: 26, x0: BLOCK.x0, x1: BLOCK.x1 },
  ...[[2, 1], [5, 4], [7, 6], [10, 9], [12, 11]].map(([b, f]) => ({ back: T[b].front + EDGE, front: T[f].back - EDGE, x0: BLOCK.x0, x1: BLOCK.x1 })),
  { back: -109.3, front: T[13].back - EDGE, x0: BLOCK.x0, x1: 200 },
];
export const middle = ({ back, front }: (typeof PLATFORMS)[number]) => (back + front) / 2;
/** The middle of the stairs on each platform. The outer two stand off the platform's own middle. */
export const STAIRS_Z = PLATFORMS.map((p, i) => (i === 0 ? 23.4 : i === 6 ? -106.2 : middle(p)));
const RUN = Math.sqrt(3);
/** The flights from the passage: three escalators on the west side, and one with stairs beside it on the east side. The upper end, then the lower one. */
export const FLIGHTS = STAIRS_Z.flatMap(z => {
  const down = (x1: number, dir: 1 | -1, off: number, w: number) => ({ x1, y1: DAM.platform, x2: x1 + dir * (DAM.platform - DAM.floor) * RUN, y2: DAM.floor, z: z + off, w });
  return [down(132.5, 1, -1.35, 2.4), down(132.5, 1, 1.35, 2.4), down(181.5, -1, -1.35, 2.2), down(181.5, -1, 1.35, 2.2)];
});
/** The holes in the deck and the platform over the flights. */
export const WELLS: Point[][] = STAIRS_Z.flatMap(z => [[132.3, 141.4], [172.6, 181.7]].map(([a, b]): Point[] => [[a, z - 2.7], [b, z - 2.7], [b, z + 2.7], [a, z + 2.7]]));

/** The metro: its hall, its platforms and its rails. thick is the slab under each. */
export const METRO_Y = { hall: -4.1, platform: -7.5, rail: -8.6, bed: -8.8, thick: 0.5 };
/** The room with the metro's platforms, and the three tunnels that leave it on both sides. */
export const METRO_X = { x0: 88, x1: 206, in: 91.5, out: 202.5 };
const part = (l: readonly Point[], a: number, b: number): Point[] => [[a, hold(l, a)], ...l.filter(p => p[0] > a && p[0] < b), [b, hold(l, b)]];
const strip = (l: readonly Point[], left: number, right: number): Point[] => [...beside(l, left), ...beside(l, right).reverse()];
export const METRO_ROOM: Point[] = [...part(METRO[0], METRO_X.x0, METRO_X.x1).map((p): Point => [p[0], p[1] - 4.2]), ...part(METRO[2], METRO_X.x0, METRO_X.x1).map((p): Point => [p[0], p[1] + 4.2]).reverse()];
export const METRO_TUBES: Point[][] = METRO.map(l => strip([[l[0][0] - (l[0][0] < BLOCK.x0 + 0.1 ? 1 : 0), l[0][1]], ...l.slice(1, -1), [l[l.length - 1][0] + 1, l[l.length - 1][1]]], -2.4, 2.4));
/** The two island platforms of the metro, between the tracks. At their east end the middle track splits in two. */
const isle = (a: (x: number) => number, b: (x: number) => number): Point[] => { const xs = Array.from({ length: 13 }, (_, i) => METRO_X.in + (METRO_X.out - METRO_X.in) * i / 12), lean = 1.5; return [...xs.map((x): Point => [x, a(x) + lean]), ...xs.reverse().map((x): Point => [x, b(x) - lean])]; };
const split = (x: number) => [hold(METRO[1], x), ...(x > METRO[3][0][0] ? [hold(METRO[3], x)] : [])];
export const METRO_ISLES: Point[][] = [isle(x => hold(METRO[0], x), x => Math.min(...split(x))), isle(x => Math.max(...split(x)), x => hold(METRO[2], x))];
/** A flight of stairs under the ground: its upper end, its lower end, their heights and its width. */
export interface Steps { a: Point; b: Point; high: number; low: number; wide: number }
/** From the hall to the metro's hall, from the square to it, then from the metro's hall to the two platforms. The places are the map's. */
export const STEPS: Steps[] = [
  ...[153, 161].map((x): Steps => ({ a: [x, 57], b: [x, 65.2], high: 0, low: METRO_Y.hall, wide: 3.4 })),
  { a: [193, 148], b: [193, 139.8], high: 0, low: METRO_Y.hall, wide: 6 },
  { a: [72.6, 74.9], b: [80.6, 76.8], high: 0, low: METRO_Y.hall, wide: 5 },
  { a: [113.5, 75.7], b: [120.5, 78], high: METRO_Y.hall, low: METRO_Y.platform, wide: 3 },
  { a: [180, 102.8], b: [173.4, 99.6], high: METRO_Y.hall, low: METRO_Y.platform, wide: 3 },
  { a: [110.5, 91.3], b: [117.2, 93.8], high: METRO_Y.hall, low: METRO_Y.platform, wide: 3 },
  { a: [176.5, 114.4], b: [169.8, 112], high: METRO_Y.hall, low: METRO_Y.platform, wide: 3 },
];
/** The hole over a flight. */
export function wellOf({ a, b, wide }: Steps): Point[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = wide / 2 + 0.15, at = (s: number, k: number): Point => [a[0] + u[0] * s - u[1] * k, a[1] + u[1] * s + u[0] * k];
  return [at(-0.05, -w), at(l - 0.6, -w), at(l - 0.6, w), at(-0.05, w)];
}
/** The bicycle park: its floor is a guess. The ramp leads down to it from the city side of its glass entrance. */
export const PARK = { floor: -3.6, ramp: { a: [137.4, 172.6], b: [131.3, 149.8], wide: 12 } as { a: Point; b: Point; wide: number } };
/** The road under the Weena: the lowest height of its road, where the ramps end, half a tube's width, and the thickness of its walls. */
export const TUBE = { floor: -5.3, half: 3.2, roof: [106.6, 242.4] as const, from: 197.4 };
/** The tunnel road's height at x: down on the west side, and level from the roof on. The height map gives it. */
export const tubeY = (x: number) => TUBE.floor + Math.max(0, 102 - x) * 0.0405;
export const TUBE_LINES: Point[][] = TUBES.map(l => strip([[l[0][0] - 1, l[0][1]], ...l.slice(1, -1), [l[l.length - 1][0] + 1, l[l.length - 1][1]]], -TUBE.half, TUBE.half));

export type RoofName = keyof typeof ROOFS;
/** The height of a leaning roof at x and z. */
export const leanOf = (name: RoofName) => { const [a, b, c] = ROOFS[name].lean; return (x: number, z: number) => a + b * x + c * z; };
/** The glass roof over the tracks: its two ends, its back, the end of its glass, its height, and its columns. Its folds stand in glass.ts. */
export const GLASS = { x0: 0.3, x1: 249.2, back: -127.6, front: -7, top: 17, columns: { first: 10.7, step: 32.6, count: 8 } };
/** The steel of the roofs is this thick. */
export const STEEL = 1;
/** The office block: its roof, the tower across it, and the tower at its corner. x from and to, z from and to, top. */
export const OFFICE_Y = 30.3;
export const OFFICE_TOPS = [[19, 37, 100, 176.5, 35], [71.5, 89, 137, 156, 38.8]] as const;
/** The walkway over the tracks: x from and to, z from and to, its floor, and where the stairs land. */
export const WALK = { x0: 16.8, x1: 23.2, back: -107.5, front: 26.1, floor: 11.2, foot: 35 };
export { METRO_HALL };
