// What grows here: the city's own street trees, trees on the south bank, and undergrowth on both sides of the trench. Pure: no three.js here.
import { BLOCK, columns, crossings, ground, HALL, nearest, street, trench, within } from './dims.ts';
import { poleOf } from './lanes.ts';
import { BUILDINGS, DECKS, STATION, TRACKS, TREES } from './map.ts';
import type { Point } from './map.ts';
import { STORE } from './store.ts';
import { HOLDERS, offRoad } from './wires.ts';

export type Kind = typeof TREES[number][3];
/** One tree: its place, the ground's height there, its own height and its shape. back is true on the strip behind the trench, which sinks. */
export interface Plant { x: number; z: number; foot: number; high: number; kind: Kind; back: boolean }
const UPPER = [TRACKS.upperWest, TRACKS.upperEast], HOUSES = [STATION.houseEast, STATION.houseWest, ...STORE], far = (line: readonly Point[], p: Point) => nearest([...line, line[0]], p).d;
/** True where nothing stands within r metres: no building, no house of the station, no post. */
const open = (p: Point, r: number) => ![...BUILDINGS.map(b => b.line), ...HOUSES].some(l => within(p, l) || far(l, p) < r)
  && ![...HOLDERS, ...[-1, 1].flatMap(u => [-1, 1].map(v => poleOf(u, v)))].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.2);
/** The street trees. The map puts some on the road, as its streets are a little too wide: those move to the kerb. */
export const STREET: Plant[] = TREES.flatMap(([x, z, high, kind]): Plant[] => {
  const back = z < trench(x).north, p = back ? [x, z] as Point : offRoad([x, z], 0.9);
  if (!back && (p[1] < trench(p[0]).south + 0.5 || !open(p, 0.7))) return [];
  // No crown grows into the guideway.
  const under = Math.min(...UPPER.map(l => nearest(l, p).d)) < 5;
  return [{ x: p[0], z: p[1], foot: street(...p), high: under ? Math.min(high, 4.4) : high, kind, back }];
});

/** Chance from a seed, 0 to 1. */
const dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** The top of a field of round bushes of about size metres: 0 between them, and 1 on top of one. */
function bushes(x: number, z: number, size: number): number {
  const u = x / size, v = z / size, i = Math.floor(u), k = Math.floor(v);
  let best = 0;
  for (let a = i - 1; a <= i + 1; a++) for (let b = k - 1; b <= k + 1; b++) {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5, g = Math.sin(a * 269.5 + b * 183.3) * 24634.6, dx = u - a - (h - Math.floor(h)), dz = v - b - (g - Math.floor(g));
    best = Math.max(best, 1 - (dx * dx + dz * dz) / 0.85);
  }
  return Math.sqrt(best);
}
/** How high the leaves stand on a side of the trench, in metres: big bushes, small ones on them, and slow drifts. w is the way up the slope. */
export function leaves(x: number, w: number, north: boolean): number {
  const drift = 0.75 + 0.25 * Math.sin(x * 0.19 + 1.3 * Math.sin(w * 0.23));
  return (north ? 0.7 : 0.6) * drift * bushes(x, w, north ? 2.6 : 2.1) + 0.25 * bushes(x + 40, w, 0.95);
}
/** A point on a side of the trench. u runs from 0 at the floor to 1 at the street, w is the way up in metres, and ny and nz point out of the slope. */
export function slopeAt(x: number, u: number, north: boolean) {
  const t = trench(x), [a, b] = north ? [t.floorNorth, t.north] : [t.floorSouth, t.south], low = north ? t.ledge : t.floor, rise = street(x, b) - low, long = Math.hypot(rise, b - a);
  return { z: a + u * (b - a), y: low + u * rise, w: u * long, long, ny: Math.abs(b - a) / long, nz: -Math.sign(b - a) * rise / long };
}
/** The leaves' share near the two edges of a side, which stay in place. */
export const edge = (u: number) => Math.min(1, 9 * u, 9 * (1 - u));
const COLUMNS = UPPER.flatMap(columns);
/** True where a bank lies free: off both bridges, the hall and the houses of the station, by r metres. */
function clear(p: Point, r: number) {
  const [x, z] = p;
  if (x > HALL.x0 - r && x < HALL.x1 + r && z > HALL.north) return false;
  if (Object.values(DECKS).some(d => { const c = crossings(d, z); return c.length > 1 && x > c[0] - r && x < c[c.length - 1] + r; })) return false;
  return !HOUSES.some(h => within(p, h) || far(h, p) < r) && !COLUMNS.some(c => Math.hypot(c.x - x, c.z - z) < r + 1);
}
/** The trees on the south bank. They stand in its upper part, and keep the view of the tracks open. */
export const BANK: Plant[] = (() => {
  const next = dice(29), out: Plant[] = [];
  for (let i = 0; i < 900 && out.length < 46; i++) {
    const x = BLOCK.x0 + 3 + next() * (BLOCK.x1 - BLOCK.x0 - 6), t = trench(x), u = 0.42 + 0.5 * next(), z = t.floorSouth + u * (t.south - t.floorSouth), high = 4.5 + 5 * next() ** 1.4;
    const over = Math.min(...UPPER.map(l => nearest(l, [x, z]).d)) < 6;
    if (!clear([x, z], 0.32 * high + 0.8) || out.some(p => Math.hypot(p.x - x, p.z - z) < 0.3 * (p.high + high))) continue;
    out.push({ x, z, foot: ground(x, z) - 0.1, high: over ? Math.min(high, 5) : high, kind: next() < 0.7 ? 'round' : 'spread', back: false });
  }
  return out;
})();
/** Shrubs on both sides, in drifts: thick on the steep north side, and low at the foot of the trees on the south bank. */
export const SHRUBS: Plant[] = [true, false].flatMap(north => {
  const next = dice(north ? 61 : 67), out: Plant[] = [];
  for (let i = 0; i < 1400 && out.length < (north ? 40 : 45); i++) {
    const x = BLOCK.x0 + 2 + next() * (BLOCK.x1 - BLOCK.x0 - 4), { y, z } = slopeAt(x, north ? 0.1 + 0.8 * next() : 0.05 + 0.45 * next(), north), high = (north ? 1.3 : 0.9) + 1.3 * next() ** 2;
    // A slow wave leaves gaps between the drifts.
    if (Math.sin(x * 0.13 + 1) + Math.sin(x * 0.31 + z * 0.4) < -0.5 + next() || !clear([x, z], high) || out.some(p => Math.hypot(p.x - x, p.foot + 0.35 - y, p.z - z) < 0.6 * (p.high + high))) continue;
    out.push({ x, z, foot: y - 0.35, high, kind: 'laurel', back: north });
  }
  return out;
});
/** One place of undergrowth: the ground, the way out of it, and the size of its leaves. */
export interface Tuft { x: number; y: number; z: number; nx: number; ny: number; nz: number; size: number }
/** The undergrowth of one side. per is how many square metres one place covers. */
export function undergrowth(north: boolean, per: number): Tuft[] {
  const next = dice(north ? 41 : 43), count = Math.round((BLOCK.x1 - BLOCK.x0) * (north ? 9 : 28) / per), out: Tuft[] = [];
  for (let i = 0; i < count; i++) {
    const x = BLOCK.x0 + 0.6 + next() * (BLOCK.x1 - BLOCK.x0 - 1.2), u = 0.02 + 0.96 * next(), { y, z, w, ny, nz } = slopeAt(x, u, north), h = leaves(x, w, north) * edge(u), e = 0.3;
    if (!north && !clear([x, z], 0.3)) continue;
    // The bushes' own round tops turn the leaves on them.
    const dx = (leaves(x + e, w, north) - leaves(x - e, w, north)) / (2 * e), dw = (leaves(x, w + e, north) - leaves(x, w - e, north)) / (2 * e), long = Math.hypot(1, dx, dw);
    // The way up the slope is (0, |nz|, -sign(nz) ny).
    out.push({ x, y: y + ny * h, z: z + nz * h, nx: -dx / long, ny: (ny - dw * Math.abs(nz)) / long, nz: (nz + dw * Math.sign(nz) * ny) / long, size: 0.17 + 0.2 * next() ** 2 });
  }
  return out;
}
/** Grass and weeds on the trench's floor, beside the freight line and along the foot of the north side. */
export function weeds(): Tuft[] {
  const next = dice(57), out: Tuft[] = [];
  for (let i = 0; i < 900; i++) {
    const x = BLOCK.x0 + 0.6 + next() * (BLOCK.x1 - BLOCK.x0 - 1.2), t = trench(x), south = next() < 0.72, z = south ? t.floorSouth - 4.2 * next() ** 1.6 : t.floorNorth + 0.9 * next();
    if ([TRACKS.freight, TRACKS.lowerSouth, TRACKS.lowerNorth].some(l => nearest(l, [x, z]).d < 2.1) || !clear([x, z], 0)) continue;
    out.push({ x, y: south ? t.floor : t.ledge, z, nx: 0, ny: 1, nz: 0, size: 0.16 + 0.2 * next() });
  }
  return out;
}
