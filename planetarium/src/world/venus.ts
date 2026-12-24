// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Venus's cloud deck: cream haze, the dark Y, streaks, white polar hoods.
// The globe turns with the equator's cloud tops; streaks drift on the rest.
// Two streak phases cross-fade, as Uranus's do.
// In the near infrared the hot ground glows through the night side.
// Under radar the clouds go and Magellan's radar map shows, day and night.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, MeshStandardNodeMaterial, RGBAFormat, RepeatWrapping, Texture, type Vector3 } from 'three/webgpu';
import { abs, asin, atan, cameraPosition, cos, dot, exp, float, floor, fract, max, min, mix, mx_fractal_noise_float, normalWorld, normalize, positionLocal, positionWorld, pow, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { WORLDS } from './bodies.ts';
import { fillMap } from './maps.ts';
import { PHASE_S, PROFILE_N, Y_ARM, Y_LEN, Y_STEM, Y_W, profileData } from './venusclouds.ts';

const DEG = 180 / Math.PI;
// The ochre of the dark markings, in linear light.
const OCHRE = [0.62, 0.48, 0.27];
// Magellan's heights: the map's grey runs from H0 to H1 metres over 6051 km.
const H0 = -3000, H1 = 11800;
// The ground at the mean radius, 6051.8 km, is near 737 K; it cools 8 K a kilometre.
const T0 = 737, LAPSE = 8;
// Planck's law at 1.01 µm: c2 over the wavelength, in kelvin.
const C2L = 14246;
// The ground turns once in 243.02 days; the globe turns with the cloud tops.
const GROUND_D = 243.0226;
// The night glow's strength at the mean radius.
const GLOW = 0.025;
// The radar map's light: its grey, made linear, times RADAR.
const RADAR = 1.4;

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
// sun: the Sun's direction.
export function makeVenus(turn: number, sun: Vector3) {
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
  const radar = uniform(0);
  material.colorNode = mix(mix(deck, vec3(0.86, 0.82, 0.72), light.mul(0.3)), vec3(0), radar);

  // The ground's heights, blurred as the clouds blur its glow.
  const relief = new Texture();
  relief.wrapS = RepeatWrapping;
  const see = uniform(0), glow = uniform(GLOW), shift = uniform(0);
  // The ground lags the globe; its map turns back by the shift.
  // A fixed level keeps the wrap of the map from a seam.
  const g = texture(relief, vec2(fract(uv().x.sub(shift.div(2 * Math.PI))), uv().y), 1);
  const km = g.r.mul((H1 - H0) / 1000).add(H0 / 1000);
  // Highlands are cooler, so they glow less: Planck's law at 1.01 µm.
  const T = float(T0).sub(km.sub(0.8).mul(LAPSE));
  const heat = exp(float(C2L).mul(float(1 / T0).sub(float(1).div(T))));
  // Sunlit cloud outshines the glow a thousandfold: only the night side shows it.
  // The glow holds full to the terminator, so no dark seam shows.
  const night = float(1).sub(smoothstep(0, 0.25, dot(normalWorld, uniform(sun))));
  // A slant path through the clouds dims the glow toward the limb.
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0);
  // The radar map loads on the first pick of the band.
  const echo = new Texture();
  echo.wrapS = RepeatWrapping;
  let fetched = false;
  const r = texture(echo, vec2(fract(uv().x.sub(shift.div(2 * Math.PI))), uv().y), 0).r;
  material.emissiveNode = vec3(1, 0.35, 0.1).mul(see.mul(glow).mul(heat).mul(night).mul(mu.mul(0.6).add(0.4)))
    .add(vec3(pow(r, 2.2).mul(RADAR)).mul(radar));
  // The rates of the globe and the ground, in radians a second, the way they turn.
  const globe = turn * 2 * Math.PI / (Math.abs(WORLDS.venus.dayH) * 3600);
  const ground = turn * 2 * Math.PI / (GROUND_D * 86400);

  return {
    material, u: { t, contrast, glow },
    // Fills the ground's heights, on the first visit.
    load: () => fillMap(relief, 'venus-relief'),
    // Moves the clouds on to true time s, in seconds; the ground lags.
    update(s: number) { t.value = s; shift.value = ((ground - globe) * s) % (2 * Math.PI); },
    // The ground glows only in the near-infrared band.
    see: (band: string) => {
      see.value = band === 'nir' ? 1 : 0;
      radar.value = band === 'radar' ? 1 : 0;
      if (band !== 'radar' || fetched) return;
      fetched = true;
      fillMap(echo, 'venus-radar').catch(err => console.warn('Planetarium: Venus radar map', err));
    },
    dispose() { profile.dispose(); relief.dispose(); echo.dispose(); material.dispose(); },
  };
}

