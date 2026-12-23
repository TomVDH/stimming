// Where the silo's lamps hang, how far each is on, and their light level at any point.
// Each cell has a tube along its middle. The lift carries one more tube over its platform.
import { type N, T } from '../gpu.ts';
import { ARM, BAY, GLASS, GROUND, LEVELS, levelY, PIT, RING, STEP, TOP } from './dims.ts';
import { LAMPS } from './sensors.ts';

/** A cell's tube: its ends from the middle, and its height over the floor. */
export const TUBE = { from: 7.7, to: 11.7, high: BAY.H - 0.3 };
/** The lift's tube: its ends from the middle, and its height over the platform. */
export const HEAD = { from: ARM - 1.9, to: ARM + 1.9, high: 2.42 };
/** How far each tube is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
const lampOn = T.uniformArray(ON, 'float');
/** The lift: its way out in x and z, its height, and how far its tube is on. */
export const lift = { x: T.uniform(0), z: T.uniform(1), y: T.uniform(0), on: T.uniform(0) };

const { abs, atan, clamp, cos, dot, float, floor, int, length, max, mix, mod, round, sign, sin, smoothstep, step, vec2, vec3 } = T;
export const rowAt = (y: N) => mix(clamp(floor(y.sub(GROUND).div(BAY.H)), 0, LEVELS - 1).add(1), 0, step(y, GROUND));
/** The floor of row r. */
export const floorOf = (r: N) => mix(r.sub(1).mul(BAY.H).add(GROUND), 0, step(r, 0.5));
/** The row that is second nearest to height y. */
export const nextRow = (r: N, y: N) => clamp(r.add(step(floorOf(r).add(BAY.H / 2), y).mul(2).sub(1)), 0, LEVELS);
/** How much row r lights a point at height y. Two rows meet at the same level on their border. */
export const reaches = (r: N, y: N) => smoothstep(BAY.H / 2, BAY.H, abs(y.sub(floorOf(r)).sub(BAY.H / 2))).oneMinus();
/** The bay at p: its number, the bay beside it, and how much that one counts. It counts in full on the border. */
export function bayAt(p: N) {
  const a = atan(p.x, p.z).div(STEP).toVar(), k = round(a).toVar(), off = a.sub(k).toVar();
  return { k, beside: k.add(sign(off)).toVar(), share: smoothstep(0, 0.5, abs(off)).toVar() };
}
/** How far the lamp of row r and bay k is on. */
export const lampAt = (r: N, k: N) => lampOn.element(int(r.mul(RING).add(mod(k.add(RING * 2), RING)).add(0.5)));
/** The way out along bay k, in x and z. */
export const wayOf = (k: N) => vec2(sin(k.mul(STEP)), cos(k.mul(STEP)));
/** The cell lamps do not reach the lift's own space. */
export const ring = (p: N) => smoothstep(4.5, 7.2, length(p.xz));
/** From p to the nearest point of the lift's tube. */
export const toLift = (p: N) => {
  const way = vec2(lift.x, lift.z), t = clamp(dot(p.xz, way), HEAD.from, HEAD.to);
  return vec3(way.x.mul(t).sub(p.x), lift.y.add(HEAD.high).sub(p.y), way.y.mul(t).sub(p.z));
};

/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const r = rowAt(p.y).toVar(), { k, beside, share } = bayAt(p);
  const at = (row: N) => max(lampAt(row, k), lampAt(row, beside).mul(share)).mul(reaches(row, p.y));
  const next = nextRow(r, p.y).toVar();
  const cells = max(at(r), at(next).mul(step(0.5, abs(next.sub(r))))).mul(ring(p));
  return max(cells, smoothstep(2.5, 8, length(toLift(p))).oneMinus().mul(lift.on));
});
/** 1 behind the glass and in the cut. */
export const inside = T.Fn(([p]: N[]) => smoothstep(GLASS + 0.08, GLASS + 0.16, length(p.xz)).oneMinus().mul(step(p.y, TOP + 0.02)).mul(step(PIT - 0.05, p.y)));
