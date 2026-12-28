// The place's heights and lines, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the street beside the lower station. A guess from photographs says so.
import { flight } from '../../../shared/diorama/flights.js';
import { BLOCK, DECKS, PLANE, ROADS, STATION, TRACKS, TRENCH } from './map.ts';
import type { Point } from './map.ts';

export { BLOCK };
/** The foot of the soil under the block. */
export const BASE = -23;
/** The lines run on past the block by this much, and fade. */
export const MORE = 42;
/** The street's height. */
export const street = (x: number, z: number) => PLANE[0] + PLANE[1] * x + PLANE[2] * z;
/** The rail tops of the lower line and of the freight line. Both climb with the trench's floor. The lower line's height is read from photographs: about 7 m under the hall. */
export const lowerRail = (x: number) => -7.4 + 0.009 * x, freightRail = (x: number) => -17.15 + 0.009 * x;
/** The wall that holds the lower line's ledge, along z. At both ends it bends with the tracks. */
export const LEDGE = -55.1, ledgeAt = (x: number) => LEDGE + 1.9 * Math.min(1, Math.max(0, (-96 - x) / 30)) - 1.6 * Math.min(1, Math.max(0, (x - 20) / 85));
/** The trench across x: its edges in z, the floor's height, and the height of the ledge with the lower line. floorNorth is where the ledge meets the north side. */
export function trench(x: number) {
  const i = Math.max(1, Math.min(TRENCH.length - 1, TRENCH.findIndex(r => r[0] >= x) + (x > TRENCH[TRENCH.length - 1][0] ? TRENCH.length : 0))), a = TRENCH[i - 1], b = TRENCH[i];
  const t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))), at = (k: 1 | 2 | 3 | 4 | 5) => a[k] + (b[k] - a[k]) * t;
  const north = at(1), floor = at(5), ledge = lowerRail(x) - 0.75;
  return { north, floorNorth: at(2) + (north - at(2)) * (ledge - floor) / (street(x, north) - floor), floorSouth: at(3), south: at(4), floor, ledge };
}
/** The ground's height at x and z: the street, the banks, the ledge or the trench's floor. */
export function ground(x: number, z: number): number {
  const { north, floorNorth, floorSouth, south, floor, ledge } = trench(x), top = street(x, z);
  if (z <= north || z >= south) return top;
  if (z >= floorNorth && z <= floorSouth) return z < ledgeAt(x) ? ledge : floor;
  return z < floorNorth ? ledge + (street(x, north) - ledge) * (floorNorth - z) / (floorNorth - north) : floor + (street(x, south) - floor) * (z - floorSouth) / (south - floorSouth);
}

/** The guideway: the beam's foot is a guess from photographs, about 5 m over the street. */
export const WAY = { under: 5.6, deck: 7.1, rail: 7.3, half: 1.45, wall: 0.7, every: 30, column: 0.75 };
/** The upper platforms stand this high, with the train's floor. */
export const UPPER = WAY.rail + 0.8;
/** The lower platform: the train's floor over the rail. */
export const lower = (x: number) => lowerRail(x) + 0.8;
/** The lower platform's ends and its middle. */
export const LOWER = { x0: -54.4, x1: 34.8, mid: -64 };
const depth = (line: readonly Point[], x: number) => { const i = line.findIndex((p, k) => k > 0 && (p[0] - x) * (line[k - 1][0] - x) <= 0), [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
/** The lower platform's two edges at x. They lie along the tracks, as near as a train allows. */
export const edges = (x: number) => ({ north: depth(TRACKS.lowerNorth, x) + 1.42, south: depth(TRACKS.lowerSouth, x) - 1.42 });
/** The hall over the lower platform stands at street level. */
export const HALL = { x0: -47.5, x1: -32.8, north: -67.5, y: 0.4, roof: 5.2 };
/** The stairs from that hall to the platform. */
export const DOWN = flight(HALL.x1, HALL.y, lower(-20), 1, LOWER.mid, 2.4);
/** How wide and how high over the rail a train is. */
export const CAR = { wide: 2.65, high: 3.28 };

const sum = (l: readonly Point[]) => l.reduce<number[]>((s, p, i) => [...s, i ? s[i - 1] + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0], []);
/** A line that gives the point and the way at each distance from its start. */
export function path(line: readonly Point[]) {
  const far = sum(line), long = far[far.length - 1];
  function at(s: number) {
    // The first point at s or past it. The bends have many points.
    let i = 1, last = far.length - 1;
    while (i < last) { const m = (i + last) >> 1; if (far[m] >= s) last = m; else i = m + 1; }
    const a = line[i - 1], b = line[i], t = (s - far[i - 1]) / (far[i] - far[i - 1]);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, turn: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  return { long, at };
}
/** The points beside a line, off metres to its right. */
export function beside(line: readonly Point[], off: number): Point[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], u: Point = [p[0] - a[0], p[1] - a[1]], v: Point = [b[0] - p[0], b[1] - p[1]];
    const n = [u, v].filter(q => Math.hypot(...q) > 1e-6).map(q => { const d = Math.hypot(...q); return [-q[1] / d, q[0] / d]; });
    const x = n.reduce((s, q) => s + q[0], 0) / n.length, z = n.reduce((s, q) => s + q[1], 0) / n.length, k = off / Math.max(0.3, x * x + z * z);
    return [p[0] + x * k, p[1] + z * k];
  });
}
/** A line that runs straight on at both ends, until it has faded. */
export function full(line: readonly Point[]): Point[] {
  const on = (a: Point, b: Point): Point[] => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    // The way from b to the end of the fade on each axis.
    const way = [[u[0], b[0], BLOCK.x0, BLOCK.x1], [u[1], b[1], BLOCK.back, BLOCK.front]].map(([v, at, lo, hi]) => v ? ((v > 0 ? hi + MORE : lo - MORE) - at) / v : Infinity), t = Math.min(...way);
    return t > 0.5 ? [[b[0] + u[0] * t, b[1] + u[1] * t]] : [];
  };
  return [...on(line[1], line[0]), ...line, ...on(line[line.length - 2], line[line.length - 1])];
}
/** The distance along a line that lies nearest to a point, and how near it is. */
export function nearest(line: readonly Point[], [x, z]: Point) {
  let best = { s: 0, d: Infinity }, from = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], u = b[0] - a[0], v = b[1] - a[1], long = Math.hypot(u, v), t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (long * long))), d = Math.hypot(a[0] + u * t - x, a[1] + v * t - z);
    if (d < best.d) best = { s: from + t * long, d };
    from += long;
  }
  return best;
}
/** True for a point inside an outline. */
export function within([x, z]: Point, line: readonly Point[]): boolean {
  let odd = false;
  line.forEach((b, i) => { const a = line[(i || line.length) - 1]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd; });
  return odd;
}
/** Where a line across at z crosses an outline, from low to high x. */
export const crossings = (line: readonly Point[], z: number) => line.flatMap((b, i) => { const a = line[(i || line.length) - 1]; return a[1] > z !== b[1] > z ? [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])] : []; }).sort((a, b) => a - b);

const HOUSES = [STATION.houseEast, STATION.houseWest, STATION.overTrench, STATION.lower];
/** True where a column of the guideway may stand: off the streets, the tracks, the bridges and the halls. */
export function free(p: Point, r = WAY.column): boolean {
  return !ROADS.some(q => nearest(q.line, p).d < q.wide / 2 + r + 0.4) && !Object.values(DECKS).some(d => within(p, d))
    && ![TRACKS.lowerNorth, TRACKS.lowerSouth, TRACKS.freight].some(t => nearest(t, p).d < 2.2 + r) && !HOUSES.some(h => within(p, h));
}
/** The columns of one track of the guideway: about every 30 m, each moved to the nearest free spot. */
export function columns(line: readonly Point[]): { x: number; z: number; turn: number }[] {
  const way = path(line), out: { x: number; z: number; turn: number }[] = [];
  for (let s = 8; s < way.long; s += WAY.every) for (let k = 0; k < 30; k++) {
    const p = way.at(s + (k % 2 ? 1 : -1) * Math.ceil(k / 2));
    if (free([p.x, p.z])) { out.push(p); break; }
  }
  return out;
}
