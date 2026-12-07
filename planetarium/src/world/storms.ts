// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Lightning in Earth's thunderstorms: flashes light thick clouds from inside.
// Storm cells sit on the map; each storm flashes in short flickering bursts.
// Most storms fall in the tropics and over land, as the climatology shows.
import { abs, exp, float, floor, fract, length, mix, mod, mx_cell_noise_float, smoothstep, step, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { Texture } from 'three/webgpu';

// Cells of 3 degrees: 120 round the globe, 60 from pole to pole.
const NU = 120, NV = 60, CELL = 3;
// A storm lives about 40 s of screen time; then other cells take over.
const LIFE = 40;
// Lightning seen through cloud tops is blue-white, in linear light.
const FLASH = [0.55, 0.72, 1];

// A gaussian of x over w.
const bell = (x, w) => { const u = x.div(w); return exp(u.mul(u).negate()); };

// relief holds land in alpha; clouds is the cloud map.
// Level 5 of relief and level 4 of clouds are near one cell a texel.
export function makeStorms(relief: Texture, clouds: Texture) {
  const strength = uniform(1), pace = uniform(1), time = uniform(0);

  // p is the unit point in globe space; cover is the cloud reflectance there.
  const glow = (p, cover) => {
    const g = uv().mul(vec2(NU, NV));
    // The 2x2 block of cells nearest the pixel.
    const corner = floor(g).add(step(0.5, fract(g)).sub(1)).toVar();
    // A degree of longitude shrinks toward the poles.
    const squash = length(vec2(p.x, p.z));
    let light = float(0);
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const c = corner.add(vec2(i, j));
      // The hash wraps at the date line.
      const id = vec2(mod(c.x, NU), c.y);
      const hash = k => mx_cell_noise_float(vec3(id.add(0.5), float(k).add(0.5)));
      // Storms take cloudy cells in the tropics and over land.
      // The sea and the high latitudes get few.
      const lat = abs(c.y.add(0.5).div(NV).sub(0.5)).mul(180);
      const mid = id.add(0.5).div(vec2(NU, NV));
      const land = texture(relief, mid).level(5).a;
      const cloudy = smoothstep(0.03, 0.18, texture(clouds, mid).level(4).r);
      const share = smoothstep(58, 25, lat).mul(mix(0.15, 0.6, land)).mul(cloudy);
      const era = floor(time.div(LIFE).add(hash(0)));
      const on = step(float(1).sub(share), hash(era.mul(4).add(100)));
      // Bursts come every 1.5 to 6 s; each lands on a new spot in the cell.
      const period = hash(1).mul(4.5).add(1.5);
      const s = time.div(period).add(hash(2));
      const burst = floor(s), ph = fract(s).mul(period);
      const at = c.add(vec2(hash(burst.mul(3).add(200)), hash(burst.mul(3).add(201))).mul(0.7).add(0.15));
      // Return strokes flicker the glow every 50 ms or so as it dies.
      const flick = step(0.45, hash(floor(ph.mul(20)).add(burst.mul(16)).add(300))).mul(0.7).add(0.3);
      const env = exp(ph.mul(-6)).mul(flick);
      // The glow: a bright core near 35 km wide, a halo near 100 km.
      const d = length(g.sub(at).mul(vec2(squash.mul(CELL), CELL)));
      light = light.add(on.mul(env).mul(bell(d, 0.3).add(bell(d, 0.9).mul(0.3))));
    }
    // Only cloud shows the flash; the map's tropical cloud is mostly under 0.3.
    return vec3(...FLASH).mul(light.mul(smoothstep(0.04, 0.3, cover)).mul(strength).mul(pace).mul(6));
  };

  return { glow, strength, pace, time };
}
