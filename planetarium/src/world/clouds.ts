// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Earth's clouds from NASA's Blue Marble cloud map, in Earth's own material.
// The map's grey is the clouds' brightness as MODIS saw them.
// The winds carry the map: cloud gives the moved map's grey at a map point.
// p is a point on the unit sphere in the globe's own space.
import { PI2, dot, float, max, min, sqrt, uniform, uv, vec2 } from 'three/tsl';
import type { EarthFlow } from './earthflow.ts';

// The droplets' forward lobe: a slab reflects tau (1 - g) / (2 + tau (1 - g)).
const K = 1 - 0.85;
// The clouds stand twice as thick as NASA's map: thicker and whiter.
const THICK = 2;
// The cloud deck for the shadows: 6 km up, on a unit Earth.
const HEIGHT = 6 / 6371;

export function makeClouds(cloud: EarthFlow['cloud']) {
  // amount scales the clouds' optical depth; 1 is the house depth.
  const amount = uniform(1);

  // The clouds' reflectance at map point q, 0 to 0.9.
  const at = q => {
    const R = min(cloud(q), 0.9);
    const tau = R.mul(2).div(float(1).sub(R).mul(K)).mul(amount).mul(THICK);
    return tau.mul(K).div(tau.mul(K).add(2));
  };

  // The clouds toward the Sun from p shade p.
  // The step toward the Sun becomes a step on the map: u is longitude, v is latitude.
  const shadow = (p, sun) => {
    const o = sun.mul(float(HEIGHT).div(max(dot(p, sun), 0.05)));
    const r2 = max(p.x.mul(p.x).add(p.z.mul(p.z)), 1e-4);
    const du = p.z.mul(o.x).sub(p.x.mul(o.z)).div(r2.mul(PI2));
    const dv = o.y.div(sqrt(r2).mul(Math.PI));
    return at(uv().add(vec2(du, dv)));
  };

  return { amount, cover: () => at(uv()), shadow };
}
