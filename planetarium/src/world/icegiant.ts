// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// An ice giant's clouds: a profile by latitude, faint streaks drifting on its winds.
// Two streak phases cross-fade, as Saturn's flow maps; no render targets.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, MeshStandardNodeMaterial, RGBAFormat } from 'three/webgpu';
import { abs, asin, cos, float, floor, fract, mix, mx_fractal_noise_float, normalize, positionLocal, sin, texture, uniform, vec2, vec3 } from 'three/tsl';

const DEG = 180 / Math.PI;

export type IceGiantSpec = {
  // The profile, south to north: albedo in RGB, the wind in km/s in A.
  data: Float32Array;
  // The profile's texels.
  n: number;
  // The equatorial radius in km.
  rKm: number;
  // One streak phase, in true seconds.
  phaseS: number;
  // 1 or -1, the way the world turns about its north pole.
  turn: number;
  // The streaks change brightness by about this share.
  streak?: number;
};

function profileTexture(data: Float32Array, n: number) {
  const u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, n, 1, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export type IceGiant = ReturnType<typeof makeIceGiant>;

// colour is the lit albedo node; a world may lay its own features over it.
export function makeIceGiant(g: IceGiantSpec) {
  const profile = profileTexture(g.data, g.n);
  // t: the world's true clock, in seconds.
  const t = uniform(0);
  const p = normalize(positionLocal);
  const lat = asin(p.y);
  const row = texture(profile).sample(vec2(lat.mul(DEG).div(180).add(0.5), 0.5));
  // The wind's turn here, in radians a true second, the way the world turns.
  const om = row.a.div(cos(lat).max(0.05).mul(g.rKm)).mul(g.turn);
  // One phase: the point carried back by the wind, then stretched east to west.
  // Each new phase takes a new seed, so a reset shows no jump.
  const streaks = (k: number) => {
    const ph = t.div(g.phaseS).add(k);
    const a = om.mul(fract(ph)).mul(g.phaseS), c = cos(a), s = sin(a);
    const q = vec3(p.x.mul(c).sub(p.z.mul(s)), p.y.mul(6), p.x.mul(s).add(p.z.mul(c)));
    return mx_fractal_noise_float(q.mul(5).add(floor(ph).mod(61).mul(7.31).add(k * 13)), 3, 2, 0.5);
  };
  // Each phase shows most at its middle.
  const ns = mix(streaks(0), streaks(0.5), abs(fract(t.div(g.phaseS)).mul(2).sub(1)));
  const colour = row.rgb.mul(float(1).add(ns.mul(g.streak ?? 0.03)));
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  material.colorNode = colour;

  return {
    material, colour, at: { p, lat }, u: { t },
    // Moves the clouds on to true time s, in seconds.
    update(s: number) { t.value = s; },
    dispose() { profile.dispose(); material.dispose(); },
  };
}
