// Where the lamps of the Autostacker hang, how far each is on, and their light level at any point.
// A tube hangs over each bay, and one over each street belt. The rooms at the back of the street floor have their own.
import { type N, T } from '../gpu.ts';
import { BASE, BAYS, CELL, cellX, COLS, FLOORS, HIGH, HOUSE, STREET } from './dims.ts';
import { LAMPS } from './sensors.ts';

/** A tube's half length, its height over the tyres and its place across: on the floors, and over the street belts. */
export const TUBE = { half: 1.75, high: 2.12, z: -0.55 }, FRONT = { y: BASE - 0.62, z: HOUSE.cut - 0.05 };
/** The rooms: the glass at their front, and their tubes. */
export const ROOM = { front: -1.5, y: BASE - 0.75, z: -2.9 };
/** The top of the street floor's space. */
export const CEIL = BASE - 0.34;
/** How far each tube is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
const lampOn = T.uniformArray(ON, 'float');

const { abs, clamp, dot, float, floor, int, max, mix, round, sign, smoothstep, step, vec3 } = T;
const get = (i: N) => lampOn.element(int(i.add(0.5)));

/** 1 on the floors. */
export const onFloors = T.Fn(([p]: N[]) => step(abs(p.x), HOUSE.x + 0.02).mul(step(HOUSE.back - 0.02, p.z)).mul(step(p.z, HOUSE.cut + 0.06)).mul(step(CEIL, p.y)).mul(step(p.y, HOUSE.top + 0.05)));
/** 1 in the rooms at the back of the street floor. */
export const inRooms = T.Fn(([p]: N[]) => step(abs(p.x), HOUSE.x).mul(step(HOUSE.back - 0.02, p.z)).mul(step(p.z, ROOM.front + 0.02)).mul(step(p.y, CEIL)).mul(step(STREET - 0.05, p.y)));
/** 1 near the street belts, less further to the front. */
export const atBelts = T.Fn(([p]: N[]) => smoothstep(HOUSE.x - 0.5, HOUSE.x + 2, abs(p.x)).oneMinus().mul(step(ROOM.front, p.z)).mul(smoothstep(6, 10, p.z).oneMinus()).mul(step(p.y, CEIL)).mul(step(STREET - 0.05, p.y)));

/** The tube nearest to p: its nearest point, and how far it is on. Two tubes meet at the same level on their border. */
export function tubeBy(p: N): { at: N; on: N } {
  const up = step(CEIL, p.y).toVar(), f = clamp(floor(p.y.sub(BASE - 0.2).div(HIGH)), 0, FLOORS - 1).toVar();
  const x = p.x.div(CELL).add((COLS - 1) / 2).toVar(), c = clamp(round(x), 0, COLS - 1).toVar(), off = x.sub(c).toVar(), beside = clamp(c.add(sign(off.add(1e-5))), 0, COLS - 1).toVar();
  const first = mix(float(BAYS), f.mul(COLS), up).toVar(), mid = c.sub((COLS - 1) / 2).mul(CELL).toVar();
  const at = vec3(clamp(p.x, mid.sub(TUBE.half), mid.add(TUBE.half)), mix(float(FRONT.y), f.mul(HIGH).add(BASE + TUBE.high), up), mix(float(FRONT.z), float(TUBE.z), up)).toVar();
  return { at, on: mix(get(first.add(c)), get(first.add(beside)), smoothstep(0.36, 0.5, abs(off)).mul(0.5)).toVar() };
}
/** The point nearest to p on the tubes of the rooms. */
export const roomTube = (p: N) => vec3(clamp(p.x, -cellX(COLS - 1), cellX(COLS - 1)), ROOM.y, ROOM.z);

/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const { at, on } = tubeBy(p), q = at.sub(p).toVar();
  return max(on.mul(onFloors(p)), on.mul(atBelts(p)).mul(smoothstep(2.5, 7, max(dot(q, q).sqrt(), 1e-3)).oneMinus())).add(inRooms(p).mul(0.6)).clamp();
});
