// The two bus stops before the old station: where the doors open, and where the sign stands. Pure: no three.js here.
import type { Point } from '../lines.ts';
import { LANES, pose, ROUTES, STOPS } from './lanes.ts';
import type { StopId } from './lanes.ts';
import { pastKerb } from './wires.ts';

const p = { x: 0, z: 0, dx: 1, dz: 0 };
/** The first point to the right of a way that lies far metres past the kerb. */
function besideKerb({ x, z, dx, dz }: typeof p, far: number): Point {
  let off = 1;
  while (off < 9 && pastKerb([x - dz * off, z + dx * off]) < far) off += 0.05;
  return [x - dz * off, z + dx * off];
}
/** The lane and the front's place at each stop. */
export const HALTS = Object.fromEntries(STOPS.map(id => { const r = Object.values(ROUTES).find(r => r.stop === id && r.lane === 'westBus') ?? Object.values(ROUTES).find(r => r.stop === id)!; return [id, r]; })) as Record<StopId, (typeof ROUTES)[keyof typeof ROUTES]>;
/** The point on the kerb behind metres behind the front bumper, and the way of the bus there. */
export function kerbAt(id: StopId, behind: number, far = 0) { const { lane, halt } = HALTS[id]; pose(LANES[lane], halt - behind, p); const [x, z] = besideKerb(p, far); return { x, z, dx: p.dx, dz: p.dz, turn: Math.atan2(p.dz, p.dx) }; }
/** The sign of a stop. */
export const signAt = (id: StopId) => kerbAt(id, 0.4, 0.5);
