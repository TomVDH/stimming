// Where the cabins' lamps hang, how far each is on, and their light level at any point.
// The lamps ride with the cabins, so the CPU sends each cabin's place.
import { Vector4 } from 'three';
import { type N, T } from '../gpu.ts';
import { APART, CABINS, LOOPS, loopX, LOW, OUT, PIN, ROUND, SIDE, STEP, SWING, TALL, TOP, FACE, WHEEL } from './dims.ts';
import { LAMPS } from './sensors.ts';

/** A cabin's tube: its height over the pallet, and half its length. */
export const TUBE = { high: 2.24, half: 2.1 };
/** Each cabin: its pallet's x and y, and how far its lamp is on. */
export const cabins = Array.from({ length: LAMPS }, () => new Vector4());
/** Each loop's place in cabins. */
export const turned = Array.from({ length: LOOPS }, () => new Vector4());
const cabinAt = T.uniformArray(cabins, 'vec4'), turnAt = T.uniformArray(turned, 'vec4');

const { abs, clamp, float, floor, int, max, mix, mod, round, sign, smoothstep, step, vec3 } = T;
// A cabin's middle lies this high over its pallet.
const MID = 1.2;
// The height of a cabin's middle over the lowest one, where the arms lie level.
const LEVEL = SWING - Math.PI * WHEEL / 2 + LOW - PIN;
/** The two cabins nearest to p: each one's x, y and lamp level. */
export function cabinsBy(p: N): [N, N] {
  const g = clamp(floor(p.x.add(SIDE).div(APART)), 0, LOOPS - 1).toVar(), off = p.x.sub(g.mul(APART).add(loopX(0))).toVar();
  // The metres of chain from the nearer end to the point.
  const y = p.y.sub(MID).toVar(), high = float(TOP + OUT - PIN), up = step(high.div(2), y).toVar(), end = mix(y, high.sub(y), up).max(0).toVar();
  const v = mix(end.mul(SWING / LEVEL), end.sub(LEVEL).add(SWING), step(LEVEL, end)).toVar();
  const u = mix(v, float(ROUND / 2).sub(v), up).mul(mix(-1, 1, step(0, off)));
  const at = u.div(STEP).add(turnAt.element(int(g.add(0.5))).x).toVar(), n = round(at).toVar();
  const get = (k: N) => cabinAt.element(int(g.mul(CABINS).add(mod(k.add(4 * CABINS), CABINS)).add(0.5))).toVar();
  return [get(n), get(n.add(sign(at.sub(n).add(1e-4))))];
}
/** From p to the nearest point of a cabin's tube. */
export const toTube = (p: N, c: N) => vec3(c.x.sub(p.x), c.y.add(TUBE.high).sub(p.y), clamp(p.z, -TUBE.half, TUBE.half).sub(p.z));
/** The lamps' level at p, 0 to 1. A lamp fills its own cabin. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const own = cabinsBy(p).map(c => {
    const up = p.y.sub(c.y).toVar();
    return c.z.mul(smoothstep(1.3, 2.1, abs(p.x.sub(c.x))).oneMinus()).mul(smoothstep(-0.7, 0.1, up)).mul(smoothstep(2.3, 3, up).oneMinus());
  });
  return max(own[0], own[1]);
});
/** 1 between the doors of the garage. */
export const inside = T.Fn(([p]: N[]) => step(abs(p.x), SIDE + 0.25).mul(step(abs(p.z), FACE + 0.02)).mul(step(-0.05, p.y)).mul(step(p.y, TALL)));
