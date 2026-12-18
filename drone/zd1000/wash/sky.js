// Wash sky in TSL: the shared palette's dusk ramp, as shared/sky.js skDusk.
import { Fn, vec2, vec3, float, max, pow, exp, mix, normalize, uniform } from 'three/tsl';

/**
 * @param {{zen:number[], mid:number[], band:number[], anti:number[]}} P A skyAt() palette.
 * @param {import('three').Vector3} sun Unit direction to the sun.
 */
export function skyNode(P, sun) {
  const zen = uniform(vec3(...P.zen)), mid = uniform(vec3(...P.mid)), band = uniform(vec3(...P.band)), anti = uniform(vec3(...P.anti));
  const sunU = uniform(sun);
  return Fn(([d]) => {
    const up = max(d.y, 0.0);
    const az = normalize(d.xz.add(vec2(1e-5))).dot(normalize(sunU.xz));
    const sw = pow(max(az.mul(0.5).add(0.5), 0.0), 3.0);
    const hor = mix(anti, band, sw), m = mix(anti, mid, sw);
    const col = mix(zen, m, exp(up.mul(-3.2))).toVar();
    col.assign(mix(col, hor, exp(up.mul(-11.0))));
    // The afterglow hugs the horizon above the sun.
    return col.add(band.mul(0.8).mul(pow(sw, 8.0)).mul(exp(up.mul(-28.0))));
  });
}
