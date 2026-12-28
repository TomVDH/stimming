// The trolley wires over Cordova Street and Seymour Street, on the city's own street poles. Pure: no three.js here.
import { nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { lineOver, spansOver, WIRE } from '../trolley.ts';
import type { Line, Span } from '../trolley.ts';
import { BLOCK, ROAD, street } from './dims.ts';
import { CORDOVA, HALF, LANES, pose, SEYMOUR, WIRED } from './lanes.ts';
import type { LaneId } from './lanes.ts';
import { POLES } from './map.ts';

/** How far a point lies past the kerb of the two streets. It is less than 0 on a street. */
export const pastKerb = (p: Point) => Math.min(nearest(CORDOVA, p).d - HALF.cordova, nearest(SEYMOUR, p).d - HALF.seymour);
/** A place on the road moves out to the kerb of its street. */
function offRoad(p: Point): Point {
  const way = path(SEYMOUR), { s, d } = nearest(SEYMOUR, p), far = HALF.seymour + 0.6;
  if (d >= far || d < 0.1 || nearest(CORDOVA, p).d < HALF.cordova + 0.6) return p;
  const f = way.at(s);
  return [f.x + (p[0] - f.x) * far / d, f.z + (p[1] - f.z) * far / d];
}
/** The posts. One that the map puts on Seymour Street stands at its kerb. */
export const HOLDERS: readonly Point[] = POLES.map(offRoad);
const holder = (x: number, z: number) => HOLDERS.reduce((m, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? p : m);
/** The cross wires. One post at the corner holds two: over Seymour Street and over Cordova Street. */
export const SPANS: Span[] = [...spansOver(HOLDERS, [CORDOVA, SEYMOUR]), [holder(29.4, 109.9), holder(32.1, 88.5)]];
const onBlock = (x: number, z: number) => x > BLOCK.x0 && x < BLOCK.x1 && z < BLOCK.front;
/** The line over each lane that trolleybuses use, as far as the block goes. */
export const LINES = Object.fromEntries(WIRED.map(id => {
  const l = LANES[id], p = { x: 0, z: 0, dx: 1, dz: 0 }, on = Array.from({ length: l.long }, (_, s) => s).filter(s => { pose(l, s, p); return onBlock(p.x - p.dz * WIRE.off, p.z + p.dx * WIRE.off); });
  return [id, lineOver({ long: l.long, pose: (s, out) => pose(l, s, out), street: (x, z) => street(x, z) + ROAD, spans: SPANS, from: on[0], upTo: on[on.length - 1] })];
})) as Partial<Record<LaneId, Line>>;
