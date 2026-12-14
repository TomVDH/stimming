// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A pulsar's magnetic poles: hot caps, and a flare when a beam faces the eye.
// K: ../../render.ts SKY, uBeam.
import type { SkyFeatureMaker } from './feature.ts';

export const beam: SkyFeatureMaker = (THREE, TSL, N) => {
  const { abs, dot, exp, float, max, pow, uniform, vec2 } = TSL;
  // The magnetic axis in the view frame, and the caps' light.
  const uBeam = uniform(new THREE.Vector4());
  // Above 2.5 flashes a second the flare blends to a steady glow.
  const uFlashW = uniform(1);
  return {
    id: 'uBeam',
    frame(v) { uBeam.value.fromArray(v.beam); uFlashW.value = v.flashW; },
    // A white cap in a soft ring.
    disk(c) {
      const pc = float(1).sub(abs(dot(c.n, uBeam.xyz)));
      c.hot.addAssign(uBeam.w.mul(exp(pc.div(-0.006)).mul(5).add(exp(pc.div(-0.05)).mul(1.2))));
    },
    // A beam aimed at the eye: the pole flares in a tight burst.
    post(c) {
      const { R, P, r } = c;
      for (const sg of [1, -1]) {
        const b = uBeam.xyz.mul(sg);
        const face = pow(max(b.z, 0), 60).mul(uFlashW);
        const d = P.sub(b.xy.mul(R));
        c.hot.addAssign(uBeam.w.mul(face).mul(exp(dot(d, d).div(-2 * 140 * 140)).mul(6).add(exp(max(r.sub(R), 0).div(-260)).mul(0.6))));
      }
    },
  };
};
