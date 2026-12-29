// Where the shaft lamps hang, how far each is on, and their light level at any point.
// Each level has a tube on each side of the lift. Row 0 is the cabin; row r is level r - 1.
import { type N, T } from '../gpu.ts';
import { BAY, CUT, DEEP, INNER, LEVELS, levelY, MID, SHAFTS } from './dims.ts';

export const ROWS = LEVELS + 1, LAMPS = SHAFTS * ROWS * 2;
/** Lamp i is side e, row r in shaft s: i = (s * ROWS + r) * 2 + e. */
export const lampOf = (s: number, r: number, e: number) => (s * ROWS + r) * 2 + e;
/** A tube's half length along z, its place beside the lift, and its height over the floor. */
export const TUBE = { half: 1.7, out: 1.42, high: BAY.H - 0.27 };
/** How far each tube is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
const lampOn = T.uniformArray(ON, 'float');

const { abs, clamp, float, floor, int, length, max, mix, smoothstep, step, vec2 } = T;
/** The shaft's number at p, and its middle. */
export const shaftAt = (p: N) => step(0, p.x);
export const midAt = (p: N) => mix(float(MID[0]), float(MID[1]), step(0, p.x));
// The line between the cabin and the first level.
const CAP = levelY(0) + BAY.H;
export const rowAt = (y: N) => mix(clamp(floor(float(CAP).sub(y).div(BAY.H)), 0, LEVELS - 1).add(1), 0, step(CAP, y));
/** The floor of row r. */
export const floorOf = (r: N) => mix(float(CAP).sub(r.mul(BAY.H)), 0, step(r, 0.5));
/** How far the lamp of a shaft, a row and a side is on. */
export const lampAt = (s: N, r: N, e: N) => lampOn.element(int(s.mul(ROWS).add(r).mul(2).add(e).add(0.5)));
/** How much row r lights a point at height y. Two rows meet at the same level on their border. */
export const reaches = (r: N, y: N) => smoothstep(BAY.H / 2, BAY.H, abs(y.sub(floorOf(r)).sub(BAY.H / 2))).oneMinus();

/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const s = shaftAt(p).toVar(), r = rowAt(p.y).toVar(), e = smoothstep(-1.2, 1.2, p.x.sub(midAt(p))).toVar();
  const at = (row: N) => mix(lampAt(s, row, float(0)), lampAt(s, row, float(1)), e).mul(reaches(row, p.y));
  const next = clamp(r.add(step(floorOf(r).add(BAY.H / 2), p.y).mul(-2).add(1)), 0, LEVELS).toVar();
  return max(at(r), at(next).mul(step(0.5, abs(next.sub(r)))));
});
/** 1 in a shaft or in a cabin. */
export const inside = T.Fn(([p]: N[]) => {
  const x = p.x.sub(midAt(p)).toVar();
  const under = smoothstep(INNER + 0.05, INNER + 0.25, length(vec2(x, p.z))).oneMinus().mul(step(p.y, CAP + 0.35)).mul(step(DEEP - 0.05, p.y));
  const cabin = step(abs(x), 1.62).mul(step(CAP + 0.35, p.y)).mul(step(p.y, 2.8)).mul(step(-3.2, p.z)).mul(step(p.z, CUT));
  return max(under, cabin);
});
