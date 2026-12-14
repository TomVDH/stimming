// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Beta Lyrae's partner: its disc and stream are gas in the volume pass.
// Here only the jets from the disc's faces, and the hidden star's soft glow.
// K: ../../render.ts SKY, uBin, uBinD and uBinN.
import type { SkyFeatureMaker } from './feature.ts';

export const bin: SkyFeatureMaker = (THREE, TSL, N) => {
  const { abs, dot, exp, float, length, normalize, pow, select, smoothstep, step, uniform, vec2, vec3 } = TSL;
  const uBin = uniform(new THREE.Vector4()), uBinD = uniform(new THREE.Vector4()), uBinN = uniform(new THREE.Vector4());
  return {
    id: 'uBin',
    frame(v) { uBin.value.fromArray(v.bin); uBinD.value.fromArray(v.binD); uBinN.value.fromArray(v.binN); },
    front(c) {
      const { U, R, P, r } = c;
      const dq = P.div(R).sub(uBin.xy).toVar();
      const nx = select(length(uBinN.xy).greaterThan(1e-3), normalize(uBinN.xy), vec2(0, 1)).toVar();
      const u = dot(dq, vec2(nx.y, nx.x.negate())), jy = abs(dot(dq, nx)).toVar();
      // The donor hides the jets behind it.
      const vis = select(uBin.z.greaterThan(0), float(1), step(R, r)).toVar();
      const jet = exp(pow(u.div(jy.mul(0.05).add(0.05)), 2).negate()).mul(smoothstep(uBinD.y, uBinD.y.add(0.5), jy)).mul(exp(jy.div(-2.5)));
      c.cool.addAssign(uBinD.z.mul(U.uDisk.x).mul(U.uOff).mul(0.7).mul(jet).mul(vis).mul(N.fbm(vec3(jy.mul(2).sub(U.uTime.mul(0.5)), u.mul(5), 1)).add(0.5)));
      // The hidden star shows only as a soft glow through the gas.
      const dd = length(dq);
      c.cool.addAssign(vis.mul(U.uDisk.x).mul(U.uOff).mul(0.5).mul(exp(dd.mul(dd).div(-0.3))));
    },
  };
};
