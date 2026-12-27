// The ways of the buses: in from both ends, round the bus station, through one of 17 stops, and out. Buses keep right. Pure: no three.js here.
// The layout is a guess: the plan only gives the number of stops, and the road at a slant under the station.
import { pen, poseOn } from '../../../shared/trafficsim.js';
import type { Chain, Pose } from '../../../shared/trafficsim.js';
import type { Point } from '../lines.ts';
import { BLOCK, BOXES, BUSES, SLANT_AT, stops } from './dims.ts';

export type End = 'west' | 'east';
/** A bus stops here before it joins others, unless nobody comes. s is its front, and clear the length of way that it needs free. */
export interface Give { key: 'join' | 'stop' | 'loop'; s: number; clear: number }
/** One way through: its line, the front's place at the stop, where the bay is clear again, and where it gives way. */
export interface Route { from: End; stop: number; to: End; line: Chain; halt: number; past: number; gives: Give[]; spots: Float32Array }

/** Half the space between the two lanes of the slanted road, the bends, and the lanes of the bus station by their z: in to the left, then to the right along the stops' front, then out behind them, and the one that leaves the block. */
const HALF = 1.65, WIDE = 14, TIGHT = 8.5, BAY = 12, LOOP = 9, { back: BACK, away: AWAY, front: FRONT, out: OUT } = BUSES.lanes;
/** The ways start and end in the dark, past the block. */
const DARK = { west: -170, east: 182 };
const { x: PX, z: PZ, dx: DX, dz: DZ } = SLANT_AT, TURN = Math.atan2(DZ, DX);
type Pen = ReturnType<typeof pen>;
/** Goes straight on by long metres, on any heading. */
function go({ segs, at }: Pen, long: number) {
  if (long < 0) throw new Error(`a way of buses goes back by ${long}`);
  segs.push({ ...at, long, r: 0, turn: 1 });
  Object.assign(at, { x: at.x + at.dx * long, z: at.z + at.dz * long, s: at.s + long });
}
/** Goes on to x along a level lane, and puts the pen on it with no error. */
const level = (p: Pen, x: number, z: number, dx: 1 | -1) => { Object.assign(p.at, { z, dx, dz: 0 }); go(p, (x - p.at.x) * dx); };
/** How far along the slanted road its lane at off metres to the right of the way in crosses the height z. */
const cross = (off: number, z: number) => (z - PZ - off * DX) / DZ;
const xOn = (off: number, t: number) => PX - off * DZ + t * DX;
const tangent = (r: number, a: number) => r * Math.tan(a / 2);

/** The middle of a bus that stands at a stop: on the left of the stop's kerb. */
export function bay(i: number): Point {
  const [x, z] = stops()[i], side = (BUSES.wide + BOXES.bus.wide) / 2 + 0.15;
  return [x + side * Math.sin(BUSES.turn), z - side * Math.cos(BUSES.turn)];
}
/** The front stands this far past the middle of the stop. */
const NOSE = 5;
function draw(from: End, stop: number, to: End): Route {
  const gives: Give[] = [], p = from === 'west' ? pen(DARK.west, SLANT_AT.level + HALF, 1, 0) : pen(DARK.east, BACK, -1, 0);
  if (from === 'west') {
    // Down the slanted road, then a tight turn to the right.
    const t0 = cross(HALF, SLANT_AT.level + HALF), t1 = cross(HALF, BACK), hard = Math.PI - TURN;
    level(p, xOn(HALF, t0) - tangent(WIDE - HALF, TURN), SLANT_AT.level + HALF, 1);
    p.bend(1, WIDE - HALF, TURN);
    go(p, t1 - t0 - tangent(WIDE - HALF, TURN) - tangent(TIGHT, hard));
    gives.push({ key: 'join', s: p.at.s, clear: 34 });
    p.bend(1, TIGHT, hard);
  }
  level(p, BUSES.turnX, BACK, -1);
  p.bend(-1, (FRONT - BACK) / 2, Math.PI);
  // Into the bay with a bend to the left, and out of it with one to the right.
  const a = -BUSES.turn, [cx, cz] = bay(stop), drop = BAY * (1 - Math.cos(a)), reach = BAY * Math.sin(a), before = (FRONT - drop - cz) / Math.sin(a), after = (cz - AWAY - drop) / Math.sin(a);
  level(p, cx - before * Math.cos(a) - reach, FRONT, 1);
  p.bend(-1, BAY, a);
  const halt = p.at.s + before + NOSE;
  gives.push({ key: 'stop', s: halt, clear: 30 });
  go(p, before + after);
  p.bend(1, BAY, a);
  const past = p.at.s + 4;
  // Both ways out swing to the right. The one to the right end goes round the outside of the loop, so the two never cross.
  const deep = 2 * LOOP - (AWAY - BACK), lean = Math.acos(1 - deep / (2 * WIDE));
  level(p, BUSES.loopX, AWAY, 1);
  p.bend(1, WIDE, lean);
  if (to === 'east') {
    go(p, (OUT - BACK - 2 * LOOP) / Math.sin(lean));
    p.bend(-1, WIDE, lean);
    level(p, DARK.east, OUT, 1);
  } else {
    p.bend(-1, WIDE, lean);
    // A bus waits near the end of the loop, so that it leaves the way out free.
    p.bend(-1, LOOP, Math.PI * 0.7);
    gives.push({ key: 'loop', s: p.at.s, clear: 26 });
    p.bend(-1, LOOP, Math.PI * 0.3);
    const t1 = cross(-HALF, BACK), t0 = cross(-HALF, SLANT_AT.level - HALF);
    level(p, xOn(-HALF, t1) + tangent(WIDE, TURN), BACK, -1);
    p.bend(1, WIDE, TURN);
    go(p, t1 - t0 - tangent(WIDE, TURN) - tangent(WIDE + HALF, TURN));
    p.bend(-1, WIDE + HALF, TURN);
    level(p, DARK.west, SLANT_AT.level - HALF, -1);
  }
  const line = p.chain(), spots = new Float32Array(2 * (Math.ceil(line.long) + 1)), at: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
  for (let s = 0; 2 * s < spots.length; s++) { poseOn(line, s, at); spots[2 * s] = at.x; spots[2 * s + 1] = at.z; }
  return { from, stop, to, line, halt, past, gives, spots };
}
const ENDS: End[] = ['west', 'east'];
/** All the ways: each end, each stop, each end. */
export const ROUTES: Route[] = ENDS.flatMap(from => ENDS.flatMap(to => stops().map((_, i) => draw(from, i, to))));
/** How far a point lies from the nearest way of a bus. */
export function offBuses([x, z]: Point): number {
  let least = Infinity;
  for (const { spots } of ROUTES) for (let k = 0; k < spots.length; k += 2) least = Math.min(least, (spots[k] - x) ** 2 + (spots[k + 1] - z) ** 2);
  return Math.sqrt(least);
}
/** True where a way of a bus lies on the block. */
export const onBlock = (x: number) => x > BLOCK.x0 && x < BLOCK.x1;
