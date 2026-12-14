// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A pulsing star swells and shrinks, and its light swells with it.
// K: ../../render.ts SKY, uBeat.
import type { SkyFeatureMaker } from './feature.ts';

export const beat: SkyFeatureMaker = (THREE, TSL) => {
  const { uniform } = TSL;
  // Radius swell, light swell, unused, on.
  const uBeat = uniform(new THREE.Vector4());
  return {
    id: 'uBeat',
    frame(v) { uBeat.value.fromArray(v.beat); },
    // The plane scales, so the glow moves with the disk.
    pre(c) { c.P.divAssign(uBeat.x.add(1)); },
    out(c) { c.hot.mulAssign(uBeat.y.add(1)); c.cool.mulAssign(uBeat.y.add(1)); },
  };
};
