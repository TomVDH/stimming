// The far worlds as numbers: heat across a locked world, light from a near star.
// Units: light is balanced() black-body radiance, so the Sun's surface is 1.
import { balanced } from './stars.ts';

// The hottest point's temperature, from the day side's mean and the night side's.
// The day side's mean weights each point by its share of the disc, as a telescope sees it.
// Heat falls as T⁴ = Tn⁴ + (Ts⁴ − Tn⁴) μ, so the disc's mean takes 2/3 of the step.
export const hotTemp = (day: number, night: number) => (night ** 4 + 1.5 * (day ** 4 - night ** 4)) ** 0.25;

// The temperature where the star stands at cos(angle) mu from the zenith.
export const tempAt = (mu: number, hot: number, night: number) => (night ** 4 + (hot ** 4 - night ** 4) * Math.max(mu, 0)) ** 0.25;

// The star's light on a flat surface, over its light at the zenith, times mu.
// A near star is a wide disc, sin(a) its angular radius: it sets over a band, not a line.
export function penumbra(mu: number, sinA: number) {
  if (mu >= sinA) return mu;
  if (mu <= -sinA) return 0;
  return (mu + sinA) ** 2 / (4 * sinA);
}

// Black-body light from t0 to t1 kelvin, n steps, as RGBA rows for a texture.
export function thermalData(t0: number, t1: number, n: number) {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const c = balanced(t0 + (t1 - t0) * i / (n - 1));
    out.set([c[0], c[1], c[2], 1], i * 4);
  }
  return out;
}
