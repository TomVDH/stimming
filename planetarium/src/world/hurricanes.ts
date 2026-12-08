// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Hurricanes: three at a time, born in the warm-sea basins, carried on their tracks.
// Each spins the clouds round it and feeds its own: a bright core, an eye, two spiral bands.
// A storm drifts west in the trades, turns poleward, then recurves east in the westerlies.
// Positions are map units: u from the date line eastward, v from the south pole.
import { Vector4 } from 'three/webgpu';
import { atan, cos, exp, float, floor, length, log, max, mx_noise_float, smoothstep, uniform, vec2, vec3 } from 'three/tsl';

// Storms at once.
export const N_STORMS = 3;
// The wind's peak: 25 m/s at 300 km, a hurricane's broad circulation at grid scale.
const V_MAX = 0.025, R_MAX = 300;
// The bright core's edge, the eye's edge and the bands' reach, in km.
const CORE = 260, EYE = 35, REACH = 1100;
// The bands wind inward this tightly, per e-fold of radius.
const WIND_UP = 2.2;
// A storm's life, in true seconds; it grows over the first 1.5 days, fades over the last 2.
const LIFE = 8 * 86400, RISE = 1.5 * 86400, FALL = 2 * 86400;
// Breeding grounds: latitude and longitude in degrees, east positive.
const BASINS: [number, number][] = [
  [14, -45], [16, -62], [14, 140], [17, 128], [13, -105], [-12, 72], [-14, 125], [-15, 160],
];
const DAY = 86400;

type Storm = { basin: number; lat: number; lon: number; born: number; spin: number; turn: number };

// A hash of n, 0 to 1.
const lcg = (n: number) => { let h = Math.imul(Math.floor(n * 1000) ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

// The storm's own drift, east and north, in m/s, by latitude.
function drift(lat: number): [number, number] {
  const a = Math.abs(lat), n = Math.sign(lat);
  if (a < 22) return [-5, 1.6 * n];
  // Past 22 degrees the steering turns: north, then east.
  const k = Math.min(1, (a - 22) / 8);
  return [-5 + 13 * k, (1.6 + 2 * k) * n];
}

// rKm: the planet's radius in km.
export function makeHurricanes(rKm: number) {
  // Per storm: u, v, strength 0 to 1, and its spin sign.
  const S = Array.from({ length: N_STORMS }, () => uniform(new Vector4(0, 0.5, 0, 1)));
  // Per storm: the pattern's turn, in radians.
  const T = Array.from({ length: N_STORMS }, () => uniform(0));
  const list: Storm[] = [];
  let count = 0;

  const spawn = (t: number, ageS: number): Storm => {
    // Each storm takes a basin no other storm holds.
    const free = BASINS.map((_, k) => k).filter(k => !list.some(o => o.basin === k));
    const basin = free[Math.floor(lcg(++count) * free.length)];
    const [lat, lon] = BASINS[basin];
    const st = { basin, lat: lat + (lcg(count + 0.3) - 0.5) * 6, lon: lon + (lcg(count + 0.7) - 0.5) * 20, born: t - ageS, spin: Math.sign(lat), turn: lcg(count + 0.9) * 6.28 };
    // An old storm walks its track up to now.
    for (let a = 0; a < ageS; a += 3600) move(st, 3600);
    return st;
  };
  const move = (st: Storm, s: number) => {
    const [u, v] = drift(st.lat);
    st.lat += v * s / 1000 / rKm * 180 / Math.PI;
    st.lon += u * s / 1000 / (rKm * Math.max(Math.cos(st.lat * Math.PI / 180), 0.2)) * 180 / Math.PI;
    st.lon = ((st.lon + 540) % 360) - 180;
    // The pattern turns at the peak wind's rate.
    st.turn += st.spin * V_MAX / R_MAX * s;
  };
  const strength = (st: Storm, t: number) => {
    const a = t - st.born;
    const cold = Math.min(1, Math.max(0, (42 - Math.abs(st.lat)) / 10));
    return Math.min(1, a / RISE, (LIFE - a) / FALL) * cold;
  };
  const sync = (t: number) => {
    list.forEach((st, i) => {
      S[i].value.set((st.lon + 180) / 360, (st.lat + 90) / 180, Math.max(0, strength(st, t)), st.spin);
      T[i].value = st.turn;
    });
  };

  // East and north offsets from storm i, in km; q is a map point.
  const offset = (i, q) => {
    const s = S[i], lat = q.y.sub(0.5).mul(Math.PI);
    const du = q.x.sub(s.x), dx = du.sub(floor(du.add(0.5)));
    return vec2(dx.mul(cos(lat)).mul(2 * Math.PI * rKm), q.y.sub(s.y).mul(Math.PI * rKm));
  };

  // The storms' wind at q, east and north, in km/s.
  const wind = q => {
    let w = vec2(0);
    for (let i = 0; i < N_STORMS; i++) {
      const d = offset(i, q), r = length(d).add(1e-3), x = r.div(R_MAX);
      const v = x.mul(exp(float(1).sub(x))).mul(V_MAX).mul(S[i].z).mul(S[i].w);
      w = w.add(vec2(d.y.negate(), d.x).div(r).mul(v));
    }
    return w;
  };

  // The storms' clouds at q, reflectance 0 to 0.85.
  const clouds = q => {
    let c = float(0);
    for (let i = 0; i < N_STORMS; i++) {
      const d = offset(i, q), r = length(d).add(1e-3), th = atan(d.y, d.x);
      // Along a band the angle grows inward with the spin.
      const phase = th.add(S[i].w.mul(WIND_UP).mul(log(r.div(R_MAX)))).sub(T[i]).mul(2);
      const lumpy = mx_noise_float(vec3(d.x, d.y, float(i * 17)).div(60)).mul(0.35);
      const bands = smoothstep(0.3, 0.75, cos(phase).mul(0.5).add(0.5).add(lumpy)).mul(smoothstep(REACH, R_MAX, r));
      const core = smoothstep(CORE, CORE * 0.55, r.mul(float(1).sub(lumpy.mul(0.4))));
      const eye = smoothstep(EYE * 0.6, EYE * 1.4, r);
      c = max(c, max(core.mul(0.85), bands.mul(0.75)).mul(eye).mul(S[i].z));
    }
    return c;
  };

  return {
    wind, clouds,
    // Starts three storms of staggered ages.
    start(t: number) {
      list.length = 0;
      for (let i = 0; i < N_STORMS; i++) list.push(spawn(t, DAY * (1 + 2.3 * i)));
      sync(t);
    },
    // Moves the storms on by s true seconds to time t; a spent storm gives way to a new one.
    step(t: number, s: number) {
      list.forEach((st, i) => {
        move(st, s);
        if (strength(st, t) <= 0 && t - st.born > RISE) { st.basin = -1; list[i] = spawn(t, 0); }
      });
      sync(t);
    },
    list,
  };
}
