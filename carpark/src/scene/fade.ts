// A fade for instanced parts, so the cutaway can hide one box.
import { InstancedBufferAttribute } from 'three';
import { type N, T } from '../gpu.ts';

/** One level an instance, for a mesh that can fade: 0 is solid and 1 is gone. */
export const levels = (n: number) => new InstancedBufferAttribute(new Float32Array(n), 1);

/** Lets a material fade by a level node. Grain stands for glass, so nothing needs a sort. */
export function fades(m: N, gone: N) {
  const at = T.screenCoordinate.xy.floor();
  const grain = T.fract(T.fract(T.dot(at, T.vec2(0.06711056, 0.00583715))).mul(52.9829189));
  m.maskNode = gone.lessThanEqual(0).or(grain.greaterThanEqual(gone));
  // A box that fades keeps its whole shadow.
  m.maskShadowNode = T.bool(true);
}
