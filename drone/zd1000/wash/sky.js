// Wash sky in TSL: the shared palette's dusk ramp, as shared/sky.js skDusk.
import { Fn, vec2, vec3, float, max, pow, exp, mix, normalize, uniform, smoothstep } from 'three/tsl';

/**
 * @param {{zen:number[], mid:number[], band:number[], anti:number[]}} P A skyAt() palette.
 * @param {import('three').Vector3} sun Unit direction to the sun.
 * @param {{ disc?: boolean }} [o] disc: draw the sun itself, for the mirrors (HDR, it glints and blooms).
 */
export function skyNode(P, sun, { disc = false } = {}) {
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
    const out = col.add(band.mul(0.8).mul(pow(sw, 8.0)).mul(exp(up.mul(-28.0))));
    if (!disc) return out;
    const c = d.dot(sunU);
    return out.add(vec3(1.0, 0.9, 0.75).mul(smoothstep(0.99998, 0.999993, c).mul(90.0).add(pow(max(c, 0.0), 600.0).mul(0.8))));
  });
}
