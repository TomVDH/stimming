// Where the Carousel's lamps hang, how far each is on, and their light level at any point.
// Each lamp is an arc over the middle of a ring. The lift carries one straight tube over its car.
import { type N, T } from '../gpu.ts';
import { APART, HIGH, HOLE, LEVELS, levelY, NEAR, PIT, RINGS } from './dims.ts';
import { LAMPS, LEVEL } from './sensors.ts';

/** An arc's height over its level. The top level's lamps hang on light arms. */
export const ARC = 2.2;
/** The lift's tube: half its length, and its height over the disc. */
export const HEAD = { half: 1.9, high: 2.5 };
/** How far each arc is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
const lampOn = T.uniformArray(ON, 'float');
/** The lift: its way out in x and z, its height, and how far its tube is on. */
export const lift = { x: T.uniform(0), z: T.uniform(1), y: T.uniform(0), on: T.uniform(0) };

const { abs, atan, clamp, dot, float, floor, int, length, max, mix, mod, round, sign, smoothstep, step, vec2, vec3 } = T;
const rowAt = (y: N) => clamp(floor(float(levelY(0) + ARC + 0.1).sub(y).div(HIGH)), 0, LEVELS - 1);
// How far arc sector a of ring i in a row is on. Two arcs meet at the same level on their border.
function arcOn(row: N, i: N, turn: N) {
  const n = i.add(1).mul(6).toVar(), s = turn.mul(n).toVar(), k = round(s).toVar(), off = s.sub(k).toVar();
  const get = (j: N) => lampOn.element(int(row.mul(LEVEL).add(i.mul(i.add(1)).mul(3)).add(mod(j.add(n.mul(2)), n)).add(0.5)));
  return mix(get(k), get(k.add(sign(off.add(1e-5)))), smoothstep(0.36, 0.5, abs(off)).mul(0.5));
}
/** The two arcs nearest to p: the nearest point of each, and how much it counts. */
export function arcsBy(p: N): { at: N; on: N }[] {
  const r = max(length(p.xz), 1e-3).toVar(), way = p.xz.div(r).toVar(), turn = atan(p.x, p.z).div(2 * Math.PI).toVar(), row = rowAt(p.y).toVar();
  const i = clamp(floor(r.sub(NEAR - APART / 2).div(APART)), 0, RINGS - 1).toVar(), off = r.sub(i.mul(APART).add(NEAR)).div(APART).toVar(), j = i.add(sign(off.add(1e-5))).toVar();
  const y = float(levelY(0) + ARC).sub(row.mul(HIGH)).toVar();
  // The arcs do not reach the lift's own space.
  const well = smoothstep(2.4, 4.4, r).toVar();
  const get = (n: N, share: N) => { const out = n.mul(APART).add(NEAR); return { at: vec3(way.x.mul(out), y, way.y.mul(out)).toVar(), on: arcOn(row, clamp(n, 0, RINGS - 1), turn).mul(share).mul(well).toVar() }; };
  return [get(i, float(1)), get(j, smoothstep(0, 0.5, abs(off)).mul(step(-0.5, j)).mul(step(j, RINGS - 0.5)))];
}
/** From p to the nearest point of the lift's tube. */
export const toLift = (p: N) => {
  const way = vec2(lift.x, lift.z), t = clamp(dot(p.xz, way), -HEAD.half, HEAD.half);
  return vec3(way.x.mul(t).sub(p.x), lift.y.add(HEAD.high).sub(p.y), way.y.mul(t).sub(p.z));
};
/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const [a, b] = arcsBy(p);
  return max(max(a.on, b.on), smoothstep(2.2, 6, length(toLift(p))).oneMinus().mul(lift.on));
});
/** 1 in the pit, and over the lift at the street. */
export const inside = T.Fn(([p]: N[]) => {
  const r = length(p.xz).toVar();
  const pit = smoothstep(HOLE + 0.3, HOLE + 0.5, r).oneMinus().mul(smoothstep(-0.35, -0.2, p.y).oneMinus()).mul(step(PIT - 0.05, p.y));
  return max(pit, smoothstep(3.2, 3.5, r).oneMinus().mul(step(PIT - 0.05, p.y)).mul(step(p.y, HEAD.high + 0.4)));
});
