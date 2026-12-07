// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Venus's cloud deck: cream haze, the dark Y, streaks, white polar hoods.
// The globe turns with the equator's cloud tops; streaks drift on the rest.
// Two streak phases cross-fade, as Uranus's do.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, MeshStandardNodeMaterial, RGBAFormat } from 'three/webgpu';
import { abs, asin, atan, cos, exp, float, floor, fract, max, min, mix, mx_fractal_noise_float, normalize, positionLocal, pow, sin, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl';
import { PHASE_S, PROFILE_N, Y_ARM, Y_LEN, Y_STEM, Y_W, profileData } from './venusclouds.ts';

const DEG = 180 / Math.PI;
// The ochre of the dark markings, in linear light.
const OCHRE = [0.62, 0.48, 0.27];

function profileTexture() {
  const data = profileData(), u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, PROFILE_N, 1, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export type Venus = ReturnType<typeof makeVenus>;

// turn: 1 or -1, the way the world turns about its north pole.
export function makeVenus(turn: number) {
  const profile = profileTexture();
  // t: Venus's true clock, in seconds; contrast scales the markings.
  const t = uniform(0), contrast = uniform(1);
  const p = normalize(positionLocal);
  const lat = asin(p.y), latD = lat.mul(DEG);
  const row = texture(profile).sample(vec2(latD.div(180).add(0.5), 0.5));
  // The drift here, in radians a true second, the way the world turns.
  const om = row.a.div(86400).mul(turn);
  // Slow, large warps keep the shapes from looking drawn.
  const warp = mx_fractal_noise_float(p.mul(1.6), 3, 2, 0.5);
  // Degrees along the flow from the Y's fork; the flow runs toward larger x.
  const lon = atan(p.z, p.x).mul(-turn * DEG).add(warp.mul(14));
  const yl = latD.add(warp.mul(7));
  // The Y at a fork's longitude, as yDark() in venusclouds.ts.
  const yAt = (fork: number) => {
    const x = fract(lon.sub(fork).div(360).add(0.5)).sub(0.5).mul(360);
    const along = min(max(x.div(Y_LEN), 0), 1);
    const arm = pow(along, 0.7).mul(Y_ARM);
    const d = mix(abs(yl), abs(abs(yl).sub(arm)), smoothstep(-2, 2, x));
    const env = smoothstep(-Y_STEM, -Y_STEM + 30, x).mul(float(1).sub(smoothstep(Y_LEN - 25, Y_LEN, x)));
    return exp(d.div(Y_W).pow(2).negate()).mul(env);
  };
  // A fainter second Y on the far side keeps no face blank.
  const y = yAt(0).add(yAt(180).mul(0.45));
  // One streak phase: the point carried back by the drift, then stretched east to west.
  // Each new phase takes a new seed, so a reset shows no jump.
  // The streaks lean poleward against the flow, so they bow into chevrons.
  const streaks = (k: number) => {
    const ph = t.div(PHASE_S).add(k);
    const a = om.mul(fract(ph)).mul(PHASE_S).add(abs(p.y).mul(-turn * 1.3)), c = cos(a), s = sin(a);
    const q = vec3(p.x.mul(c).sub(p.z.mul(s)), p.y.mul(4), p.x.mul(s).add(p.z.mul(c)));
    return mx_fractal_noise_float(q.mul(2.6).add(floor(ph).mod(61).mul(7.31).add(k * 13)), 5, 2.1, 0.55);
  };
  const n = mix(streaks(0), streaks(0.5), abs(fract(t.div(PHASE_S)).mul(2).sub(1)));
  // The markings fade into the white polar hoods.
  const low = float(1).sub(smoothstep(50, 66, abs(latD)));
  // Broad soft mottling under the streaks, fixed to the cloud tops.
  const broad = mx_fractal_noise_float(p.mul(3.2).add(warp), 3, 2, 0.5);
  // The tone darkens toward ochre above 0 and lightens below it.
  const tone = y.mul(0.8).add(n.mul(0.45).mul(low.mul(0.7).add(0.3))).add(broad.mul(0.25).mul(low)).mul(contrast);
  const dark = tone.clamp(0, 1), light = tone.negate().clamp(0, 1);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const deck = mix(row.rgb, row.rgb.mul(vec3(...OCHRE)).mul(1.35), dark.mul(0.55));
  material.colorNode = mix(deck, vec3(0.86, 0.82, 0.72), light.mul(0.3));

  return {
    material, u: { t, contrast },
    // Moves the clouds on to true time s, in seconds.
    update(s: number) { t.value = s; },
    dispose() { profile.dispose(); material.dispose(); },
  };
}

