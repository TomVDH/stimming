// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Neptune's clouds: the ice giant shader with Neptune's profile.
// Over it: Hubble's 2026 clouds and bright methane clouds on the winds, and the dark spot.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, Texture } from 'three/webgpu';
import { abs, atan, cos, float, floor, fract, length, max, min, mix, mx_fractal_noise_float, sin, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl';
import { fillMap } from './maps.ts';
import { makeIceGiant } from './icegiant.ts';
import { CARRIERS, CARRIER_EASE, PHASE_S, PROFILE_N, R_KM, SPOT, cloudData, profileData, spinOf } from './neptunebands.ts';

const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

function bandTexture(data: Float32Array, n: number) {
  const u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, n, 1, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// The OPAL map of 31 August 2026: the cloud excess in R, the good data in B.
// The toy doc says how the map is made.
function cloudMap() {
  const t = new Texture();
  t.colorSpace = NoColorSpace;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.wrapT = ClampToEdgeWrapping;
  // No mipmaps: the map is soft, and the seam then shows no line.
  t.generateMipmaps = false;
  return t;
}

export type Neptune = ReturnType<typeof makeNeptune>;

// turn: 1 or -1, the way the world turns about its north pole.
export function makeNeptune(turn: number) {
  const g = makeIceGiant({ data: profileData(), n: PROFILE_N, rKm: R_KM, phaseS: PHASE_S, turn, streak: 0.05 });
  const { p, lat } = g.at;
  const t = g.u.t;
  const bands = bandTexture(cloudData(), PROFILE_N);
  const row = texture(bands).sample(vec2(lat.mul(DEG).div(180).add(0.5), 0.5));
  const om = row.g.div(cos(lat).max(0.05).mul(R_KM)).mul(turn);

  // Bright clouds: noise carried on the wind, as the streaks are, kept where clouds form.
  const puff = (k: number) => {
    const ph = t.div(PHASE_S).add(k);
    const a = om.mul(fract(ph)).mul(PHASE_S), c = cos(a), s = sin(a);
    const q = vec3(p.x.mul(c).sub(p.z.mul(s)), p.y.mul(9), p.x.mul(s).add(p.z.mul(c)));
    return mx_fractal_noise_float(q.mul(7).add(floor(ph).mod(61).mul(5.17).add(k * 29 + 3)), 4, 2, 0.5);
  };
  const nb = mix(puff(0), puff(0.5), abs(fract(t.div(PHASE_S)).mul(2).sub(1)));
  const cloud = smoothstep(0.2, 0.45, nb).mul(row.r);

  // Hubble's clouds ride the winds from the day of the map, with no reset.
  // Each cloud turns whole, at the wind of its carrier band.
  let cDeg = lat.mul(DEG);
  const latDeg = cDeg;
  for (const [l, lo, hi] of CARRIERS) {
    const b = smoothstep(lo - CARRIER_EASE, lo, latDeg).mul(float(1).sub(smoothstep(hi, hi + CARRIER_EASE, latDeg)));
    cDeg = cDeg.add(float(l).sub(latDeg).mul(b));
  }
  // The wind is the fit itself here: the half-float profile is too coarse for long times.
  const aDeg = abs(cDeg);
  const u = float(-398).add(aDeg.mul(aDeg).mul(0.188)).sub(aDeg.pow(4).mul(1.2e-5)).div(1000).mul(float(1).sub(smoothstep(70, 90, aDeg)));
  const drift = u.div(cos(cDeg.mul(RAD)).max(0.05).mul(R_KM)).mul(turn).mul(t);
  const dc = cos(drift), ds = sin(drift);
  const m = vec3(p.x.mul(dc).sub(p.z.mul(ds)), p.y, p.x.mul(ds).add(p.z.mul(dc)));
  // The sphere's own map frame: u grows to the east, v to the north.
  const map = cloudMap();
  const seen = texture(map).sample(vec2(fract(atan(m.z, m.x.negate()).div(2 * Math.PI)), lat.div(Math.PI).add(0.5)));
  // The map is flat where Hubble's stretch clips.
  // A streaky grain fixed to the cloud breaks it up, as the bright clouds are.
  const grain = mx_fractal_noise_float(vec3(m.x, m.y.mul(9), m.z).mul(7), 4, 2, 0.5);
  const real = smoothstep(0.2, 0.5, grain.mul(0.8).add(seen.r.mul(0.7)).sub(0.25)).mul(smoothstep(0.02, 0.15, seen.r));

  // The spot rides the wind at its latitude: spotA turns it.
  const spotA = uniform(0);
  const c = cos(spotA), s = sin(spotA);
  const lon = atan(p.x.mul(s).add(p.z.mul(c)), p.x.mul(c).sub(p.z.mul(s)));
  const dx = lon.mul(Math.cos(SPOT.lat * RAD) * R_KM / SPOT.a);
  const dy = lat.sub(SPOT.lat * RAD).mul(R_KM / SPOT.b);
  const dark = float(1).sub(smoothstep(0.55, 1.05, length(vec2(dx, dy))));
  // A bright companion cloud trails along the spot's south edge.
  const comp = float(1).sub(smoothstep(0.35, 1, length(vec2(dx.mul(1.6), dy.add(1.3).mul(3)))));

  const deep = g.colour.mul(mix(vec3(1), vec3(0.55, 0.62, 0.78), dark));
  const white = vec3(0.8, 0.86, 0.92);
  const lift = min(max(max(cloud.mul(0.85), real.mul(0.9)), comp.mul(smoothstep(-0.2, 0.3, nb)).mul(0.8)), 1);
  g.material.colorNode = mix(deep, white, lift);

  const omSpot = spinOf(SPOT.lat) * turn;
  return {
    ...g,
    u: { ...g.u, spotA },
    // Fills Hubble's cloud map, on the first visit.
    load: () => fillMap(map, 'neptune-clouds'),
    // Moves the clouds and the spot on to true time s, in seconds.
    update(sec: number) { g.update(sec); spotA.value = (omSpot * sec) % (2 * Math.PI); },
    dispose() { g.dispose(); bands.dispose(); map.dispose(); },
  };
}
