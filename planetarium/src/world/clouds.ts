// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Earth's clouds: a cover from noise, drawn in Earth's own material.
// Latitude sets the mean cover: the rain belt, the dry subtropics, the storm tracks.
// Winds carry each field; storms twist it.
// p is a point on the unit sphere in the globe's own space.
import { Vector4 } from 'three/webgpu';
import { abs, asin, clamp, cos, cross, dot, exp, float, max, min, mix, mx_fractal_noise_float, mx_fractal_noise_vec3, normalize, sin, sqrt, uniform, vec3 } from 'three/tsl';
import { layers, storms } from './cloudmath.ts';

const DEG = 180 / Math.PI;
// The cloud deck for the shadows: 6 km up, on a unit Earth.
const HEIGHT = 6 / 6371;
// Fine octaves for the cloud; fewer for its shadow.
export const OCT = 6, OCT_SHADOW = 3;
// Optical depth per unit of noise, and the droplets' forward lobe.
const TAU = 150, G = 0.85;
// The base frequency on the unit sphere, and the stretch.
const FREQ = 5, STRETCH = vec3(1, 1.8, 1);
// Each octave: the frequency step and the gain.
const LAC = 2.1, DIM = 0.55;

const sq = x => x.mul(x);
const bell = (x, at, w) => exp(sq(x.sub(at).div(w)).negate());
// q turned by angle a about the unit axis c (Rodrigues).
const turn = (q, c, a) => {
  const ca = cos(a);
  return q.mul(ca).add(cross(c, q).mul(sin(a))).add(c.mul(dot(c, q).mul(float(1).sub(ca))));
};

// season is 0 in mid-January and 1 in mid-July.
export function makeClouds(season) {
  const amount = uniform(1);
  const F = [0, 1].map(() => ({ s: uniform(new Vector4()), w: uniform(0.5) }));
  const S = storms(0).map(() => ({ c: uniform(new Vector4()), r: uniform(0.1) }));

  // The wind to the east in radians per day, from latitude in degrees.
  const wind = lat => {
    const u = bell(abs(lat), 45, 15).mul(12).sub(bell(lat, 0, 15).mul(7));
    return u.mul(0.01356).div(max(cos(lat.div(DEG)), 0.2));
  };

  // The mean cover; land is 1 on land, blurred.
  // The rain belt follows the Sun north in July.
  const mean = (lat, land) => {
    const a = abs(lat);
    const f = float(0.35).add(bell(lat, mix(float(-3), float(8), season), 7).mul(0.3)).add(bell(a, 55, 12).mul(0.35))
      .sub(bell(a, 25, 8).mul(0.15)).sub(bell(a, 22, 10).mul(land).mul(0.3));
    return clamp(f.mul(amount), 0, 0.95);
  };

  // The cloud's reflectance at p, 0 to about 0.85.
  function cover(p, land, oct = OCT) {
    const lat = asin(clamp(p.y, -1, 1)).mul(DEG);
    let q = p, boost = float(0);
    for (const s of S) {
      const d2 = float(1).sub(dot(p, s.c.xyz)).mul(2);
      q = turn(q, s.c.xyz, s.c.w.mul(exp(d2.div(sq(s.r)).negate())));
      // A storm's core is thick cloud.
      boost = boost.add(abs(s.c.w).mul(exp(d2.div(sq(s.r.mul(0.7))).negate())).mul(0.05));
    }
    const th = wind(lat);
    let n = float(0);
    for (const f of F) {
      const a = th.mul(f.s.w), ca = cos(a), sa = sin(a);
      // Turn west by the field's drift, so the clouds move east.
      // Clouds stretch east to west, so the latitude scale is tighter.
      const drift = v => vec3(v.x.mul(ca).sub(v.z.mul(sa)), v.y, v.x.mul(sa).add(v.z.mul(ca))).mul(STRETCH);
      const qi = drift(q), pi = drift(p);
      const w = mx_fractal_noise_vec3(qi.mul(2).add(f.s.xyz), 3).mul(0.7).add(f.s.xyz.mul(1.7));
      // Storms twist the coarse octaves only; twisted fine octaves smear to streaks.
      let v = mx_fractal_noise_float(qi.mul(FREQ).add(w), Math.min(oct, 3), LAC, DIM);
      if (oct > 3) v = v.add(mx_fractal_noise_float(pi.mul(FREQ).add(w).mul(LAC ** 3), oct - 3, LAC, DIM).mul(DIM ** 3));
      n = n.add(v.mul(f.w));
    }
    // The root sum of squares keeps one field's spread.
    n = n.div(sqrt(sq(F[0].w).add(sq(F[1].w))));
    const thr = float(0.5).sub(mean(lat, land)).mul(0.6);
    // Noise past the threshold is optical depth tau.
    // A slab reflects tau (1 - g) / (2 + tau (1 - g)).
    const tau = max(n.add(boost).sub(thr), 0).mul(TAU).mul(min(amount.mul(5), 1));
    return tau.mul(1 - G).div(tau.mul(1 - G).add(2));
  }

  // The cloud over p toward the Sun: it shades p.
  const shadow = (p, sun, land) => cover(normalize(p.add(sun.mul(float(HEIGHT).div(max(dot(p, sun), 0.05))))), land, OCT_SHADOW);

  // t is in days.
  function update(t: number) {
    layers(t).forEach((l, i) => { F[i].s.value.set(...l.seed, l.days); F[i].w.value = l.w; });
    storms(t).forEach((s, i) => { S[i].c.value.set(...s.at, s.spin); S[i].r.value = s.radius; });
  }
  update(0);

  return { amount, cover, shadow, update };
}
