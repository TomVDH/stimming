// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A cool giant's giant cells: they heave the limb and light the surface.
// K: ../../render.ts SKY, uLump and lumpAt.
import type { SkyFeatureMaker } from './feature.ts';

export const lump: SkyFeatureMaker = (THREE, TSL, N) => {
  const { length, max, uniform, vec3 } = TSL;
  // Limb heave, lobe scale, churn phase, cell light.
  const uLump = uniform(new THREE.Vector4());
  // The cells as slow lobes on the sphere, from about -0.3 to 0.3.
  const lumpAt = (d) => {
    const p = d.mul(uLump.y).add(vec3(0, 0, uLump.z));
    return N.vn(p).mul(0.65).add(N.vn(p.mul(2.1).add(vec3(5.2, 1.3, uLump.z.mul(0.6)))).mul(0.35)).sub(0.5);
  };
  return {
    id: 'uLump',
    frame(v) { uLump.value.fromArray(v.lump); },
    // The plane warps along each ray, so the disk and its glow move as one.
    pre(c) {
      const dl = c.P.div(max(length(c.P), 1e-4));
      c.P.divAssign(uLump.x.mul(2).mul(lumpAt(c.U.uToSun.mul(vec3(dl, 0)))).add(1));
    },
    // A rising cell is hot and bulges; a sinking one is cool and falls back.
    tex(c) { c.tex.mulAssign(uLump.w.mul(2).mul(lumpAt(c.q)).add(1)); },
  };
};
