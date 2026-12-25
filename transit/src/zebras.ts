// The crossings of the square: where people walk over a road or over the tram tracks. Pure: no three.js here.
import { AVENUE, CYCLE, RING, SQUARE } from './dims.ts';
import { IDS, lengthOf, pose, TRACK_IDS, WAYS } from './lanes.ts';
import type { PathId, TrackId } from './lanes.ts';
import type { FloorId } from './routes.ts';

type Point = readonly [number, number];
/** The part of a path that lies on a crossing. A front stops before at; a rear is clear at past. */
export interface Part<Id> { id: Id; at: number; past: number }
/** One crossing. rides is true for the one that only cyclists use. People stand at a and b, on the floors of ends. half is half its width. paths are the lanes on it, tracks the trams' ways. */
export interface Zebra { rides?: boolean; a: Point; b: Point; half: number; ends: [FloorId, FloorId]; paths: Part<PathId>[]; tracks: Part<TrackId>[] }
/** People stand this far behind the kerb. */
export const BEHIND = 0.8;

/** The lengths of a path where it lies between two corners. */
function part<Id extends PathId | TrackId>(id: Id, x0: number, x1: number, z0: number, z1: number): Part<Id>[] {
  let at = Infinity, past = 0;
  for (let s = 0; s < lengthOf(WAYS[id]); s += 0.05) {
    const { x, z } = pose(id, s);
    if (x > x0 && x < x1 && z > z0 && z < z1) { at = Math.min(at, s); past = s; }
  }
  return past ? [{ id, at, past }] : [];
}
/** A crossing with its middle line at c. along is the way that people go; it leads from u to v. */
function zebra(along: 'x' | 'z', c: number, half: number, u: number, v: number, ends: [FloorId, FloorId], room: [number, number] = [BEHIND, BEHIND]): Zebra {
  const d = Math.sign(v - u), lo = Math.min(u, v), hi = Math.max(u, v);
  const area = along === 'x' ? [lo, hi, c - half, c + half] as const : [c - half, c + half, lo, hi] as const;
  const at = (w: number): Point => along === 'x' ? [w, c] : [c, w];
  return { a: at(u - d * room[0]), b: at(v + d * room[1]), half, ends, paths: IDS.flatMap(id => part(id, ...area)), tracks: TRACK_IDS.flatMap(id => part(id, ...area)) };
}
const { busOut, busIn, trams, cross, short, west, walk } = SQUARE, WIDE = 1.7, W = RING.x - RING.half, E = RING.x + RING.half;
export const ZEBRAS: Zebra[] = [
  ...[...cross, short].flatMap(x => [
    zebra('z', x, WIDE, busOut[0], busOut[1], ['hall', 'standNear']),
    zebra('z', x, WIDE, busIn[0], busIn[1], ['standFar', 'plaza']),
  ]),
  ...cross.map(x => zebra('z', x, WIDE, trams[0], trams[1], ['standNear', 'standFar'])),
  zebra('z', west, WIDE, busOut[0], busOut[1], ['westBack', 'refuge']),
  zebra('z', west, WIDE, busIn[0], busIn[1], ['refuge', 'westPlaza']),
  // The avenue is wide, so people cross it in two parts and may wait in the median.
  ...walk.flatMap((z, i) => {
    const [left, mid, right] = ([['westBack', 'medianFront', 'hall'], ['westPlaza', 'medianBack', 'plaza']] as const)[i];
    return [zebra('x', z, 1.3, W, RING.x, [left, mid], [BEHIND, 0]), zebra('x', z, 1.3, RING.x, E, [mid, right], [0, BEHIND])];
  }),
];
// The cycle path over the avenue. Only the cars that turn right share its green, so only they give way.
const RIDES = zebra('x', (CYCLE.cross[0] + CYCLE.cross[1]) / 2, (CYCLE.cross[1] - CYCLE.cross[0]) / 2 + 0.3, ...AVENUE.kerb, ['westFront', 'pavement']);
ZEBRAS.push({ ...RIDES, rides: true, paths: RIDES.paths.filter(p => p.id === 'eastRight'), tracks: [] });
/** The place of the cycle path in the list. */
export const CYCLING = ZEBRAS.length - 1;
/** The crossings on each path, the last one first. */
export const ON = Object.fromEntries(IDS.map(id => [id, ZEBRAS.flatMap((c, i) => c.paths.filter(p => p.id === id).map(p => ({ i, at: p.at, past: p.past }))).sort((a, b) => b.at - a.at)])) as Record<PathId, { i: number; at: number; past: number }[]>;
export const lengthOver = ({ a, b }: Zebra) => Math.hypot(b[0] - a[0], b[1] - a[1]);
