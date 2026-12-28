// The white frames of the upper station: trusses on the bridge over Broadway, a lattice on the new platform's hall, and round hoops over the old platform. Pure: no three.js here.
// The outlines are on the map. The frames, their steps and their heights are read from Street View (July 2019 and July 2024).
import { UPPER, WAY, within } from './dims.ts';
import { STATION } from './map.ts';
import type { Point } from './map.ts';

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const long = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** The point d metres to the left of the way from a to b. That is out to the street for a wall that the street sees from a to b. */
const out = (a: Point, b: Point, p: Point, d: number): Point => [p[0] - (b[1] - a[1]) / long(a, b) * d, p[1] + (b[0] - a[0]) / long(a, b) * d];
/** One side of an outline as the street sees it, from its left end to its right end. */
export function sideOf(line: readonly Point[], i: number): [Point, Point] { const a = line[i], b = line[(i + 1) % line.length]; return within(out(a, b, mix(a, b, 0.5), 0.05), line) ? [b, a] : [a, b]; }

/** The heights of the bridges: the foot of their frames, the glass, and the roof. */
export const BRIDGE = { foot: UPPER - 0.65, glass: UPPER, roof: 11 };
// On the map the hall's west wall lies in the way of the trains. So its south corner and a bend 13.6 m north of it move in.
const [h0, h1, h2, ...rest] = STATION.houseEast, inward = (t: number, d: number) => out(h1, h2, mix(h1, h2, t / long(h1, h2)), within(out(h1, h2, mix(h1, h2, 0.5), 0.05), STATION.houseEast) ? d : -d);
const corner = inward(0, 0.35);
/** The upper hall north of Broadway with its new west wall, and the bridge from it to the new platform. */
export const EAST_HALL: readonly Point[] = [h0, corner, inward(13.6, 0.95), h2, ...rest], EAST_BRIDGE: readonly Point[] = [...STATION.overEast.slice(0, 4), corner];
/** The sides with a truss: both sides of that bridge, and the hall's sides. */
export const TRUSSES: readonly [Point, Point][] = [...[0, 1, 3].map(i => sideOf(EAST_BRIDGE, i)), ...[1, 2, 3, 4, 5].map(i => sideOf(EAST_HALL, i))];
/** From one top corner of a truss to the next. */
export const STEP = 3.3;
/** The sides of the bridge to the old platform. */
export const PLAIN: readonly [Point, Point][] = [sideOf(STATION.overWest, 1), sideOf(STATION.overWest, 3)];

/** The hall over the new platform: its lattice in two rows, and its roof, which comes down to the old platform. over is the roof's width as a share of the platform's. */
export const HALL = { foot: UPPER - 0.1, middle: 11, east: 13.6, west: 12.8, over: 1.46, step: 1.36 };
const [a, b, c, d] = STATION.outer;
/** The hall's east side as the street sees it, and its two ends over the platform and the track. */
export const LATTICE = sideOf(STATION.outer, 2);
export const WEST_EDGE: [Point, Point] = [mix(c, b, HALL.over), mix(d, a, HALL.over)];
export const HALL_LINE: Point[] = [WEST_EDGE[0], c, d, WEST_EDGE[1]];

/** The old platform's wall beside its west track: how far it stands from the platform's edge. */
const [i0, i1, i2] = STATION.island, OFF = 3.4;
export const WALL = sideOf(STATION.island, 0).map((p, _, w) => out(w[0], w[1], p, OFF)) as [Point, Point];
/** Its roof goes from the wall to the platform's far edge. The numbers are heights over 0. */
export const OLD = { sill: 7.95, glass: 10.95, roof: 11.75, ridge: 12.05, deep: OFF + long(i1, i2) + 0.25, long: long(i0, i1) };
/** The hoops stand on the outside of the wall, by metres along it. */
export const HOOPS: readonly number[] = Array.from({ length: 9 }, (_, i) => 1.4 + (OLD.long - 2.8) * i / 8);
/** The line of a hoop's outer tubes, as metres out from the wall and metres over 0: from the guideway's beam, round, up, and over the roof. */
export const HOOP: readonly [d: number, y: number][] = (() => {
  const R = 1.55, top = 13.25, far = 1.1, low = WAY.under + 0.35, arc = (cx: number, cy: number, r0: number, r1: number, from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [cx + r0 * Math.cos(t), cy + r1 * Math.sin(t)]; });
  const up = 3, run = 11;
  return [
    ...arc(far - R, low + R, R, R, -90, 0, 5),
    ...Array.from({ length: up }, (_, i): [number, number] => [far, low + R + (top - 2 * R - low) * (i + 1) / (up + 1)]),
    ...arc(far - R, top - R, R, R, 0, 90, 5),
    ...Array.from({ length: run }, (_, i): [number, number] => [far - R - (OLD.deep - 0.9 + far - R) * (i + 1) / run, top]),
  ];
})();
/** How far the inner tube lies from the outer two, and how far those two stand apart. */
export const TUBES = { deep: 0.72, apart: 0.56 };
