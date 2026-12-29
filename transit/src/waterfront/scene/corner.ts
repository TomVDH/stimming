// The streets' paint, the round kerbs at Seymour Street, the crossings, the traffic lights, and the signs at the bus stops.
import { BoxGeometry, CylinderGeometry } from 'three';
import { fine, nearest, path } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { makeHeads } from '../../scene/heads.ts';
import { WIRE } from '../../trolley.ts';
import { ROAD, street, YARD } from '../dims.ts';
import { atCorner, CORDOVA, CORNER, HALF, HARBOUR, KERBS, kerbArc, LANE, MASTS, OVER, SEYMOUR, STAND, STOPS, ZEBRA } from '../lanes.ts';
import type { Group } from '../lanes.ts';
import { signAt } from '../stops.ts';
import { lamp } from '../traffic.ts';
import { drape, level, pieces } from './drape.ts';
import { bar, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { scene } from './world.ts';

const PAINT = ROAD + 0.02, middle = path(CORDOVA), mid = nearest(CORDOVA, CORNER).s, up = path(SEYMOUR);
const at = atCorner;
/** The same as atCorner(), beside Seymour Street: metres before the corner, and metres to the right of the way to it. */
const on = (s: number, off: number): Point => { const { x, z, turn } = up.at(up.long - s); return [x - Math.sin(turn) * off, z + Math.cos(turn) * off]; };
type At = typeof at;
const run = (at: At, from: number, upTo: number, off: number): Point[] => fine([at(from, off), ...Array.from({ length: Math.max(0, Math.ceil(Math.abs(upTo - from) / 6) - 1) }, (_, i, l = Math.ceil(Math.abs(upTo - from) / 6)) => at(from + (upTo - from) * (i + 1) / l, off)), at(upTo, off)], 6);
const strip = (tone: Tone, line: readonly Point[], wide: number, lift = PAINT) => drape(tone, pieces(line, -wide / 2, wide / 2), lift);
// Dashes are 3 m long, and 6 m lie between two.
const DASH = 3, EVERY = 9;
/** One full line for full metres, then dashes. */
function dashes(at: At, from: number, upTo: number, off: number, full = 0) {
  const d = Math.sign(upTo - from);
  if (full) strip('paint', run(at, from, from + d * full, off), 0.12);
  for (let s = full + 6; s + DASH < Math.abs(upTo - from); s += EVERY) strip('paint', run(at, from + d * s, from + d * (s + DASH), off), 0.12);
}
function marks() {
  const [west, east] = [0, 1].map(i => nearest(CORDOVA, OVER[i].at).s - mid), south = up.long - nearest(SEYMOUR, OVER[2].at).s, edge = ZEBRA + STAND, C = LANE.cordova, S = LANE.seymour, W = west - edge, E = east + edge, N = south + edge, kerb = 0.35;
  for (const o of [-0.13, 0.13]) { strip('yellow', run(at, W, 5 - mid, o), 0.11); strip('yellow', run(at, E, middle.long - mid - 20, o), 0.11); }
  dashes(at, W, 5 - mid, C, 20); dashes(at, W, 5 - mid, -C);
  dashes(at, E, middle.long - mid - 20, -C, 20); dashes(at, E, middle.long - mid - 20, C);
  for (const o of [-S, 0, S]) dashes(on, N, up.long, o, 14);
  // The stop lines, each across the lanes that come in.
  const stop = (a: Point, b: Point) => strip('paint', [a, b], 0.45);
  stop(at(W, kerb), at(W, HALF.cordova - kerb)); stop(at(E, -kerb), at(E, kerb - HALF.cordova)); stop(on(N, kerb - HALF.seymour), on(N, HALF.seymour - kerb));
  // The crossings: bars along the way of the cars.
  for (const [along, m, half] of [[at, west, HALF.cordova], [at, east, HALF.cordova], [on, south, HALF.seymour]] as const) {
    const n = Math.round(2 * (half - 0.6) / 1.2);
    for (let i = 0; i <= n; i++) { const o = (half - 0.6) * (2 * i / n - 1); strip('paint', [along(m - ZEBRA, o), along(m + ZEBRA, o)], 0.6); }
  }
  // The harbour road has one dashed line in its middle.
  const quay = path(HARBOUR);
  for (let s = 14; s < quay.long - 14; s += EVERY) { const p = quay.at(s), q = quay.at(s + DASH); level('yellow', pieces([[p.x, p.z], [q.x, q.z]], -0.06, 0.06), YARD + PAINT); }
}
/** The road goes on to the round kerbs. */
const kerbs = () => { for (const side of KERBS) { const { corner, arc } = kerbArc(side); drape('road', arc.slice(1).map((p, i): Point[] => [corner, arc[i], p]), ROAD); } };

/** An arm over the lanes, over the buses' wires, and the small head at the drivers' eyes. */
const ARM = WIRE.high + 1, LOW = 3.3, HEADS = makeHeads<Group>(PARTS);
export const lightUp = (t: number) => HEADS.light(g => lamp(g, t));
export const dimSignals = HEADS.dim;
/** A post with an arm. heads lie on the arm, as metres from the post. turn is the way of the drivers. */
function mast([x, z]: Point, [ex, ez]: Point, heads: number[], turn: number, group: Group) {
  const y = street(x, z), long = Math.hypot(ex - x, ez - z), rod = (r: number, a: number, b: number) => PARTS.add(new CylinderGeometry(r * 0.8, r, b - a, 12).translate(x, y + (a + b) / 2, z), 'steel');
  rod(0.13, 0, ARM + 0.3);
  rod(0.24, 0, 0.35);
  bar('steel', [x, z], [ex, ez], y + ARM + 0.08, y + ARM + 0.08, 0.14, 0.16);
  const back: Point = [-Math.cos(turn) * 0.12, -Math.sin(turn) * 0.12];
  for (const s of heads) HEADS.head(x + (ex - x) * s / long + back[0], y + ARM, z + (ez - z) * s / long + back[1], turn, group);
  HEADS.head(x + back[0] * 1.5, y + LOW, z + back[1] * 1.5, turn, group);
}
function lights() {
  const turn = middle.at(mid).turn, go = up.at(up.long - 1).turn, far = HALF.cordova + 1.4;
  // Both ways of Cordova Street look at the far side, on their right.
  mast(MASTS[0], at(13, 1.4), [far - 5.2, far - 1.8], turn, 'cordova');
  mast(MASTS[1], at(-12, -1.4), [far - 5.2, far - 1.8], turn + Math.PI, 'cordova');
  // Seymour Street looks at the pavement of the station.
  mast(MASTS[2], at(-1.5, -far + 0.9), [4, 8.4], go, 'seymour');
  HEADS.into(scene);
}
/** A sign on a post at the front door of each stop. */
function signs() {
  for (const id of STOPS) {
    const { x, z, turn } = signAt(id), y = street(x, z);
    PARTS.add(new CylinderGeometry(0.035, 0.035, 3, 8).translate(x, y + 1.5, z), 'steel');
    PARTS.add(new BoxGeometry(0.04, 0.62, 0.42).translate(0, 0, -0.24).rotateY(-turn).translate(x, y + 2.65, z), 'blue');
  }
}
/** Builds all of it. Call it once, after the streets. */
export function corner() { kerbs(); marks(); lights(); signs(); }
