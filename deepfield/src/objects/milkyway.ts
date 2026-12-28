import { breathe } from '../build.ts';

// Distances in kpc. The renderer measures angle from the near bar end.
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
// Reid et al. (2019) place the Sun at beta = 0. Beta increases with rotation.
// Wegg et al. (2015) put the near end of the bar at beta = 28 to 33 degrees.
export const BAR_ANGLE = 30;
export const SUN_RADIUS = 8.15;
export const SUN_ANGLE = -BAR_ANGLE * DEG;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (x: number) => smooth(clamp(x));
const bell = (x: number) => Math.exp(-x * x);

// A fixed lattice keeps the same cloud boundaries across visits.
const lattice = new Float32Array(256 * 256);
for (let i = 0, s = 2471; i < lattice.length; i++) {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  lattice[i] = s / 2147483648 - 1;
}
function noise(x: number, y: number) {
  const u = Math.floor(x), v = Math.floor(y);
  const a = smooth(x - u), b = smooth(y - v);
  const l = u & 255, r = (u + 1) & 255, p = (v & 255) << 8, q = ((v + 1) & 255) << 8;
  const top = lattice[p + l] * (1 - a) + lattice[p + r] * a;
  const bottom = lattice[q + l] * (1 - a) + lattice[q + r] * a;
  return top * (1 - b) + bottom * b;
}

// Reid et al. (2019), Table 2. Range of parallax data, kink azimuth and
// radius, pitches on either side (degrees), perpendicular width (1 sigma).
const fits = {
  norma:       [  5,  54, 18,  4.46, -1.0, 19.5, 0.14],
  scutum:      [  0, 104, 23,  4.91, 14.1, 12.1, 0.23],
  sagittarius: [  2,  97, 24,  6.04, 17.1,  1.0, 0.27],
  local:       [ -8,  34,  9,  8.26, 11.4, 11.4, 0.31],
  perseus:     [-23, 115, 40,  8.87, 10.3,  8.7, 0.35],
  outer:       [-16,  71, 18, 12.24,  3.0,  9.4, 0.65],
} as const;
type Arm = keyof typeof fits;

export function armAt(arm: Arm, beta: number) {
  const [lo, hi, kink, radius, before, after, width] = fits[arm];
  let pitch: number = beta <= kink ? before : after;
  let mid = radius * Math.exp((kink - beta) * DEG * Math.tan(pitch * DEG));
  // Reconstructed continuations. Anchor each change of pitch on the fit.
  // Carina turns past the fourth-quadrant tangent (Reid, section 3.2).
  const extend = (from: number, to: number) => {
    mid = radius * Math.exp(DEG * ((kink - from) * Math.tan(pitch * DEG) + (from - beta) * Math.tan(to * DEG)));
    pitch = to;
  };
  if (arm === 'sagittarius' && beta < -33) extend(-33, 10);
  if (arm === 'sagittarius' && beta > hi) extend(hi, 10);
  if (arm === 'scutum' && beta < -45) extend(-45, 12.5);
  if (arm === 'perseus' && beta > hi) extend(hi, 14);
  // Extend the Local Arm into quadrant III (Poggio et al. 2026).
  if (arm === 'local' && beta < lo) extend(lo, 16);
  const sigma = width + 0.042 * (mid - radius);
  return { mid, sigma, pitch, extrapolated: beta < lo || beta > hi };
}

// Visible spans, end fades in degrees and relative light are illustrative.
// Scutum continues for more than one turn. Norma joins Outer below.
const spans: [Arm, number, number, number, number][] = [
  ['norma', -60, 65, 12, 0.88],
  ['scutum', -306, 116, 18, 1],
  ['sagittarius', -177, 226, 20, 0.92],
  ['local', -45, 43, 10, 0.86],
  ['perseus', -54, 269, 28, 0.94],
  ['outer', -46, 71, 20, 0.77],
];
const outer = armAt('outer', 71), norma = armAt('norma', -60);
// bell() uses exp(-d²). Convert perpendicular sigma to radial scale.
const spreadOf = ({ sigma, pitch }: ReturnType<typeof armAt>) => Math.SQRT2 * sigma / Math.cos(pitch * DEG);

function tracksAt(beta: number) {
  const tracks = [];
  // A possible far-side link from Outer at 71 degrees to Norma at 300.
  if (beta > 71 && beta < 300) {
    const t = (beta - 71) / 229;
    const mid = outer.mid * (norma.mid / outer.mid) ** t;
    const spread = spreadOf(outer) * (1 - t) + spreadOf(norma) * t;
    tracks.push({ mid, k: 0.77 + 0.11 * t, spread });
  }
  for (const [arm, start, end, fade, gain] of spans) {
    for (let b = beta; b >= start; b -= 360) {
      if (b > end) continue;
      const fit = armAt(arm, b);
      let k = gain;
      if (arm !== 'norma') k *= ramp((b - start) / fade);
      if (arm !== 'outer') k *= ramp((end - b) / fade);
      tracks.push({ mid: fit.mid, k, spread: spreadOf(fit) });
    }
  }
  return tracks;
}

export type ArmMap = { data: Uint8Array; width: number; height: number; radius: number };

export async function milkyWay(width: number, height: number, radius: number): Promise<ArmMap> {
  const data = new Uint8Array(width * height * 4);
  const shear = Array.from({ length: height }, (_, j) => {
    const a = 3.1 * Math.log1p((j + 0.5) * radius / height);
    return { c: Math.cos(a), s: Math.sin(a) };
  });
  let deadline = performance.now() + 8;
  for (let i = 0; i < width; i++) {
    if (performance.now() >= deadline) {
      await breathe();
      deadline = performance.now() + 8;
    }
    const angle = (i + 0.5) * TAU / width, c = Math.cos(angle), s = Math.sin(angle);
    const beta = (angle / DEG + BAR_ANGLE) % 360;
    const tracks = tracksAt(beta);
    // The Sagittarius gap also interrupts the spurs near the kink.
    const gap = 0.9 * (1 - ramp(Math.abs(beta - 24) / 12));
    const sag = armAt('sagittarius', beta);
    for (let j = 0; j < height; j++) {
      const r = (j + 0.5) * radius / height;
      if (r < 0.4 || r >= 16.8) continue;
      const x = c * r, z = s * r;
      // Offset the clouds across scales without moving the fitted ridges.
      const warp = noise(x * 0.51, z * 0.51) * 0.36 + noise(8 + x * 1.6, z * 1.6) * 0.14;
      const u = x * 0.82 - z * 0.41, v = z * 0.82 + x * 0.41;
      const big = noise(u + 30, v), small = noise(2.8 * x, 2.8 * z + 10);
      const grit = noise(7.4 * u, 7.4 * v), fine = noise(16 * x + 4, 16 * z);
      const bend = warp + small * 0.11 + grit * 0.065 + fine * 0.028;
      const cloud = big * 0.52 + small * 0.31 + grit * 0.21 + fine * 0.14;
      // Broken associations share a parent cloud across several strands.
      const complex = noise(0.89 * x + 41, 0.89 * z - 12);
      const nursery = ramp(0.37 + complex * 0.7 + cloud * 1.28 + fine * 0.34);
      let old = 0, young = 0, dust = 0;
      for (const { mid, k, spread } of tracks) {
        const d = (r - mid) / spread + bend * 1.5;
        if (Math.abs(d) > 4) continue;
        const strand = noise(3 * d + 2, u * 1.7 + v * 0.61 + small * 0.5);
        const breadth = 1.18 + 0.36 * big + 0.28 * strand;
        // Spurs cross the main lane and dissolve into the older disc.
        const spur = bell((d - 1.05 - 0.92 * complex - 0.48 * small) * 1.65);
        old += k * bell(d * 0.51);
        young += k * (0.78 * bell(d / breadth) + 0.41 * spur)
          * (0.22 + 0.91 * nursery + 0.31 * ramp(0.42 + strand + grit));
        const lane = d + 0.55 + 0.43 * cloud + 0.17 * strand;
        const split = lane + 0.63 + big * 0.57 + complex * 0.34;
        dust += k * (0.94 * bell(lane * 4.2) + 0.57 * bell(split * 6.1)
          + 0.62 * bell(d * 0.64) * ramp(0.18 + strand + cloud + grit * 0.48));
      }
      // Shear a faint field of broken clouds between the main arms.
      // Cartesian coordinates keep the field continuous across zero azimuth.
      const { c: cos, s: sin } = shear[j];
      const cs = cos - 0.024 * bend * sin, sn = sin + 0.024 * bend * cos;
      const along = x * cs - z * sn, across = z * cs + x * sn;
      const thread = noise(1.8 * along + 6, 1.8 * across + 0.45 * cloud);
      const wisp = noise(4.3 * along + 0.32 * small, 4.3 * across + 31);
      const fray = 0.55 * thread + 0.34 * wisp + 0.26 * grit;
      const fringe = ramp((r - 2.5) / 2.2) * ramp((15.6 - r) / 3.5);
      const spurLight = ramp(0.22 + fray + 0.34 * complex) * fringe;
      const formation = gap ? 1 - gap * ramp(2.5 - Math.abs(r - sag.mid) / sag.sigma) : 1;
      const end = ramp((16.8 - r + warp) / 3.6);
      // Place the two dust lanes on the leading sides of the rotating bar.
      const bar = z * Math.sign(x) - 0.83 + 0.032 * x * x + bend * 0.43;
      const lane = (bell(bar / 0.115) + 0.36 * bell((bar - 0.27 - 0.16 * small) / 0.083))
        * ramp((Math.abs(x) - 0.32) / 0.82) * ramp((5.2 - r) / 1.1);
      const offset = (j * width + i) * 4;
      data[offset] = 255 * clamp((old * (0.55 + cloud * 0.3 + fine * 0.13) + spurLight * 0.56) * end);
      data[offset + 1] = 255 * clamp((young * (0.76 + cloud * 0.66 + grit * 0.27 + fray * 0.46)
        + spurLight * (0.14 + 0.25 * nursery)) * end * formation);
      data[offset + 2] = 255 * clamp((dust * (0.52 + 0.37 * small + 0.26 * complex + 0.32 * thread)
        + lane * (0.5 + 0.28 * big + 0.18 * grit) + fringe * 0.38 * ramp(-fray - 0.09)
        + (0.056 + 0.13 * cloud) * ramp((r - 0.8) / 2)) * end);
      // Ionised gas occupies the densest parts of scattered associations.
      data[offset + 3] = 255 * ramp((nursery + 0.56 * grit + 0.36 * fine - 1.35) * 3);
    }
  }
  return { data, width, height, radius };
}

// Weight cluster births by young light, area and disc falloff.
export function birthplace(map: ArmMap, random: () => number) {
  const { data, width, height, radius } = map;
  for (let attempt = 0; attempt < 1024; attempt++) {
    const u = random(), v = random(), r = radius * v;
    const i = Math.floor(v * height) * width + Math.floor(u * width);
    if (random() * 255 < data[i * 4 + 1] * (r / 6) * Math.exp(1 - r / 6)) {
      return { r, angle: TAU * u };
    }
  }
  throw new Error('No star-forming region in the arm map.');
}
