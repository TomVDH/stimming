// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// XX Trianguli: dark caps round the poles and one spot wider than the Sun.
// They sit in the star's frame, so they turn with it.
// K: ../../render.ts SKY, uStarspot and uSpotSz.
import type { SkyFeatureMaker } from './feature.ts';

export const starspot: SkyFeatureMaker = (THREE, TSL, N) => {
  const { abs, acos, asin, clamp, cos, dot, float, max, sin, smoothstep, uniform, vec3 } = TSL;
  // Weight, the caps' edge latitude, the big spot's latitude and longitude.
  const uStarspot = uniform(new THREE.Vector4()), uSpotSz = uniform(1);
  return {
    id: 'uStarspot',
    frame(v) { uStarspot.value.fromArray(v.band.starspot); uSpotSz.value = v.band.spotSz ?? 1; },
    disk(c) {
      const { U, q } = c;
      const lat = asin(clamp(dot(q, U.uGrav.xyz), -1, 1));
      const rag = N.fbm(q.mul(6).add(2)).sub(0.5).mul(0.12);
      const cap = smoothstep(uStarspot.y.sub(0.1), uStarspot.y.add(0.05), abs(lat).add(rag));
      const sc = vec3(cos(uStarspot.z).mul(cos(uStarspot.w)), sin(uStarspot.z), cos(uStarspot.z).mul(sin(uStarspot.w)));
      const sa = acos(clamp(dot(q, sc), -1, 1)).add(N.fbm(q.mul(9).add(5)).sub(0.5).mul(0.15));
      // A dark umbra in a ragged penumbra.
      const sz = uSpotSz;
      const spot = max(smoothstep(sz.mul(0.3), sz.mul(0.22), sa).mul(0.9), smoothstep(sz.mul(0.5), sz.mul(0.36), sa).mul(0.5));
      c.shade.mulAssign(float(1).sub(uStarspot.x.mul(max(cap.mul(0.9), spot))));
    },
  };
};
