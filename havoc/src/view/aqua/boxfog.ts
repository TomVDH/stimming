// Box fog: fog that lives only in the air over the slice.
// A short raymarch sums a soft-edged density along the view ray.
import { Fn, Loop, Break, If, float, vec3, min, max, abs, exp, smoothstep, length, cameraPosition, positionWorld, screenCoordinate, interleavedGradientNoise } from 'three/tsl';
import type { F, V3 } from '../tsl.ts';
import type { SeaUniforms } from './sea.ts';

// Uses U.uHalf, U.uFog, U.uFogEdge (m), U.uFogSteps and U.uFogTop (m), passed in as arguments.
// The march is a real WGSL function: an inline loop breaks the fog stage.
type March = (ro: V3, wp: V3, j: F, half: F, fog: F, edge: F, steps: F, top: F) => F;
const cache = new WeakMap<SeaUniforms, March>();
export function boxFogFactor(U: SeaUniforms): F {
  let march = cache.get(U);
  if (!march) {
    march = Fn(([ro, wp, j, H, F, E, N, T]: [V3, V3, F, F, F, F, F, F]) => {
      // Density: full inside, eased to zero over the edge width at each side and the top.
      const w = max(E, 0.5);
      const soft = (p: V3) => smoothstep(0, w, H.sub(abs(p.x))).mul(smoothstep(0, w, H.sub(abs(p.z)))).mul(smoothstep(0, w, T.sub(p.y)));
      const rd = wp.sub(ro);
      const L = length(rd), dir = rd.div(max(L, 1e-3));
      // Clip the ray to the box, so every step lands where fog can be.
      const lo = vec3(H.negate(), -2, H.negate()), hi = vec3(H, T, H);
      const inv = vec3(1).div(dir.add(vec3(1e-6)));
      const ta = lo.sub(ro).mul(inv), tb = hi.sub(ro).mul(inv);
      const tn = max(max(min(ta.x, tb.x), min(ta.y, tb.y)), min(ta.z, tb.z)).clamp(0, L);
      const tf = min(min(max(ta.x, tb.x), max(ta.y, tb.y)), max(ta.z, tb.z)).clamp(0, L);
      const seg = max(tf.sub(tn), 0);
      // At most 32 steps, whatever the uniform holds; NaN never hangs the loop.
      const n = N.clamp(1, 32), ds = seg.div(n);
      const sum = float(0).toVar();
      Loop<'int'>({ start: 0, end: 32 }, ({ i }) => {
        If(float(i).greaterThanEqual(n), () => { Break(); });
        sum.addAssign(soft(ro.add(dir.mul(tn.add(float(i).add(j).mul(ds))))));
      });
      return float(1).sub(exp(sum.mul(ds).mul(F).mul(-0.0045)));
    }).setLayout({ name: 'boxFogMarch', type: 'float', inputs: [{ name: 'ro', type: 'vec3' }, { name: 'wp', type: 'vec3' }, { name: 'j', type: 'float' }, ...['H', 'F', 'E', 'N', 'T'].map((name) => ({ name, type: 'float' }))] });
    cache.set(U, march);
  }
  // A per-pixel offset hides the steps as fine grain.
  return march(cameraPosition, positionWorld, interleavedGradientNoise(screenCoordinate.xy), U.uHalf, U.uFog, U.uFogEdge, U.uFogSteps, U.uFogTop);
}
