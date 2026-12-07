// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A hot world locked face to its star: its own heat glows, and its star lights it.
// The heat map stays fixed toward the star, so the globe's turn does not move it.
// Winds carry the heat's grain east; two phases cross-fade, as Uranus's streaks.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, MeshStandardNodeMaterial, RGBAFormat, Vector3 } from 'three/webgpu';
import { Fn, abs, asin, cameraPosition, clamp, cos, cross, dot, float, floor, fract, max, mix, modelWorldMatrix, modelWorldMatrixInverse, mx_fractal_noise_float, normalize, positionGeometry, positionWorld, pow, sin, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { hotTemp, thermalData } from './farmath.ts';
import { balanced, starAngle, type Star } from './stars.ts';

// The heat table spans these temperatures, in kelvin.
const T0 = 1000, T1 = 6000, N = 256;
// Luminance weights for linear sRGB.
const LUM = vec3(0.2126, 0.7152, 0.0722);

export interface LockedLook {
  star: Star;
  // The distance from the star, in AU.
  au: number;
  // The day side's mean and the night side's temperature, in kelvin.
  day: number;
  night: number;
  // The share of the star's light the world reflects.
  albedo: number;
  // The equatorial radius in km, for the winds.
  rKm: number;
  // The jet's speed at the equator, in km/s.
  jet: number;
  // A tidal egg's axes over the mean radius: toward the star, along the orbit, along the axis.
  egg?: [number, number, number];
}

function thermalTexture() {
  const data = thermalData(T0, T1, N), u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, N, 1, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// sunDir: the star's direction in the scene; axis: the world's axis.
export function makeLocked(look: LockedLook, sunDir: Vector3, axis: [number, number, number]) {
  const table = thermalTexture();
  const a = starAngle(look.star, look.au), sA = Math.sin(a), sc = balanced(look.star.tK);
  const u = {
    // t: the world's true clock, in seconds.
    t: uniform(0),
    hot: uniform(hotTemp(look.day, look.night)), night: uniform(look.night),
    albedo: uniform(look.albedo), grain: uniform(0.025),
    // Exposure: the light's scale, and its power, which pulls the night side up.
    // A white card in full starlight shows near gain.
    gain: uniform(1.12), power: uniform(0.6),
    // How far the glow dims toward the limb.
    limb: uniform(0.3),
    // The white: each channel's light is over this; 1, 1, 1 takes the Sun's light as white.
    white: uniform(new Vector3(1, 1, 1)),
  };
  const sun = vec3(sunDir.x, sunDir.y, sunDir.z), ax = vec3(...axis);
  const star = vec3(sc[0], sc[1], sc[2]).mul(sA * sA);
  // The starlight on a white card: the exposure's unit.
  const W = (0.2126 * sc[0] + 0.7152 * sc[1] + 0.0722 * sc[2]) * sA * sA;
  // The world's centre; the point's direction from it, in the scene.
  const centre = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz;
  // An egg's frame in the globe's own space: the star's line, the orbit's line, the axis.
  const e3 = vec3(0, 1, 0), s3 = modelWorldMatrixInverse.mul(vec4(sun, 0)).xyz;
  const e1 = normalize(s3.sub(e3.mul(dot(s3, e3)))), e2 = cross(e3, e1);
  const g = normalize(positionGeometry), k = look.egg;
  // An egg's surface normal, in the scene.
  const eggNormal = () => normalize(modelWorldMatrix.mul(vec4(
    e1.mul(dot(g, e1).div(k[0])).add(e2.mul(dot(g, e2).div(k[1]))).add(e3.mul(dot(g, e3).div(k[2]))), 0)).xyz);
  const p = k ? eggNormal() : normalize(positionWorld.sub(centre));
  const v = normalize(cameraPosition.sub(positionWorld));

  // The star's light on the ground, over its light at the zenith: the wide disc sets over a band.
  const mu = dot(p, sun), q = clamp(mu, -sA, sA);
  const lit = q.add(sA).mul(q.add(sA)).div(4 * sA).add(max(mu.sub(sA), 0));

  // The jet's turn, in radians a true second: v cos² φ over R cos φ.
  const om = cos(asin(dot(p, ax))).mul(look.jet / look.rKm);
  const PH = 8 * 3600;
  // One phase: the point carried back west by the jet, then a noise.
  const grain = (k: number) => {
    const ph = u.t.div(PH).add(k), ang = om.mul(fract(ph)).mul(-PH), c = cos(ang), s = sin(ang);
    const r = p.mul(c).add(cross(ax, p).mul(s)).add(ax.mul(dot(ax, p)).mul(float(1).sub(c)));
    return mx_fractal_noise_float(r.mul(6).add(floor(ph).mod(61).mul(7.31).add(k * 13)), 4, 2, 0.5);
  };
  const n = mix(grain(0), grain(0.5), abs(fract(u.t.div(PH)).mul(2).sub(1)));

  const shade = Fn(() => {
    // T⁴ steps from the night side's to the hottest point's with the star's light.
    const T4 = pow(u.night, 4).add(pow(u.hot, 4).sub(pow(u.night, 4)).mul(lit));
    const T = pow(T4, 0.25).mul(n.mul(u.grain).add(1));
    const x = T.sub(T0).div(T1 - T0).mul((N - 1) / N).add(0.5 / N);
    const glow = texture(table).sample(vec2(x, 0.5)).rgb.mul(float(1).sub(u.limb.mul(float(1).sub(max(dot(p, v), 0)))));
    const light = glow.add(star.mul(u.albedo).mul(lit)).div(u.white).div(W);
    // The eye's range: a power of the light's luminance keeps its hue.
    const L = max(dot(light, LUM), 1e-6);
    return vec4(light.mul(u.gain).mul(pow(L, u.power.sub(1))), 1);
  });
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  material.colorNode = vec3(0);
  material.outputNode = shade();
  // The egg stretches the globe along its frame; the egg stays toward the star as the globe turns.
  if (k) material.positionNode = e1.mul(dot(g, e1).mul(k[0])).add(e2.mul(dot(g, e2).mul(k[1]))).add(e3.mul(dot(g, e3).mul(k[2])));

  return {
    material, u,
    // Moves the winds on to true time s, in seconds.
    update(s: number) { u.t.value = s; },
    dispose() { table.dispose(); material.dispose(); },
  };
}

export type Locked = ReturnType<typeof makeLocked>;
