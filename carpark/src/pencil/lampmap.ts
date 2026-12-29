// Where the lamps of the Pencil towers hang, how far each is on, and their light level at any point.
// A tube hangs along each place, and one rides on each lift.
import { Vector4 } from 'three';
import { type N, T } from '../gpu.ts';
import { ALL, APART, BASE, FACE, FIRST, FLOORS, HIGH, RACK, roofY, TOWERS, WIDE } from './dims.ts';
import { LAMPS } from './sensors.ts';

/** A tube's height over the pallet, and half its length. */
export const TUBE = { high: 2.2, half: 2.1 };
/** How far each lamp is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
/** Each lift: its height in x. */
export const cabs = Array.from({ length: TOWERS }, () => new Vector4());
const lampOn = T.uniformArray(ON, 'float'), cabAt = T.uniformArray(cabs, 'vec4');
const first = T.uniformArray(FIRST, 'float'), floors = T.uniformArray(FLOORS, 'float'), roofs = T.uniformArray(FLOORS.map((_, t) => roofY(t)), 'float');

const { abs, clamp, dot, floor, int, max, mix, round, smoothstep, step, vec3 } = T;
const at = (a: N, i: N) => a.element(int(i.add(0.5)));
// The tower nearest to p, and p's place across it.
const towerBy = (p: N) => { const t = clamp(round(p.x.div(APART).add((TOWERS - 1) / 2)), 0, TOWERS - 1).toVar(); return { t, x: p.x.sub(t.sub((TOWERS - 1) / 2).mul(APART)).toVar() }; };
/** From p to the lamp of its own place and to the lamp of the lift: the way, and how much each one counts. */
export function lampsBy(p: N): { to: N; on: N }[] {
  const { t, x } = towerBy(p), l = clamp(floor(p.y.sub(BASE - 0.08).div(HIGH)), 0, at(floors, t).sub(1)).toVar(), right = step(0, x).toVar();
  const z = clamp(p.z, -TUBE.half, TUBE.half).sub(p.z), high = (y: N) => y.add(TUBE.high).sub(p.y);
  // The two sides change over in the middle of the shaft, where both are weak.
  const own = at(lampOn, at(first, t).add(l.mul(2)).add(right)).mul(smoothstep(0, 0.9, abs(x))).mul(step(BASE - 0.1, p.y));
  const cab = at(lampOn, t.add(ALL)), y = at(cabAt, t).x;
  return [{ to: vec3(mix(-RACK, RACK, right).sub(x), high(l.mul(HIGH).add(BASE)), z).toVar(), on: own.toVar() }, { to: vec3(x.negate(), high(y), z).toVar(), on: cab.mul(smoothstep(-0.6, 0.1, p.y.sub(y))).toVar() }];
}
/** 1 in the towers. */
export const inside = T.Fn(([p]: N[]) => { const { t, x } = towerBy(p); return step(abs(x), WIDE + 0.03).mul(step(abs(p.z), FACE + 0.02)).mul(step(-0.05, p.y)).mul(step(p.y, at(roofs, t))); });
/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const [a, b] = lampsBy(p), near = (o: { to: N; on: N }) => o.on.mul(smoothstep(1.6, 2.7, max(dot(o.to, o.to).sqrt(), 1e-3)).oneMinus());
  return max(near(a), near(b));
});
