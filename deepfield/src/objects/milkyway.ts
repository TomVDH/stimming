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
      // The Sagittarius gap is about 2 kpc across at the kink.
      if (arm === 'sagittarius') k *= 0.16 + 0.84 * ramp(Math.abs(b - 24) / 12);
      tracks.push({ mid: fit.mid, k, spread: spreadOf(fit) });
    }
  }
  return tracks;
}

export type ArmMap = { data: Uint8Array; width: number; height: number; radius: number };

export function milkyWay(width: number, height: number, radius: number): ArmMap {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width; i++) {
    const angle = (i + 0.5) * TAU / width, c = Math.cos(angle), s = Math.sin(angle);
    const tracks = tracksAt((angle / DEG + BAR_ANGLE) % 360);
    for (let j = 0; j < height; j++) {
      const r = (j + 0.5) * radius / height;
      if (r < 0.4 || r >= 16.8) continue;
      const x = c * r, z = s * r;
      // Stretch the smaller clouds along the local orbit.
      const warp = noise(x * 0.51, z * 0.51) * 0.36 + noise(8 + x * 1.6, z * 1.6) * 0.14;
      const u = x * 0.82 - z * 0.41, v = z * 0.82 + x * 0.41;
      const big = noise(u + 30, v), small = noise(2.8 * x, 2.8 * z + 10);
      const grit = noise(7.4 * u, 7.4 * v), fine = noise(16 * x + 4, 16 * z);
      const bend = warp + small * 0.06 + grit * 0.033 + fine * 0.015;
      const cloud = big * 0.52 + small * 0.31 + grit * 0.21 + fine * 0.14;
      let old = 0, young = 0, dust = 0;
      for (const { mid, k, spread } of tracks) {
        const d = (r - mid) / spread + bend * 1.25;
        if (Math.abs(d) > 4) continue;
        const strand = noise(3 * d + 2, u * 1.7 + v * 0.61);
        const breadth = 1 + 0.29 * big + 0.19 * strand;
        old += 0.72 * k * bell(d * 0.56);
        young += k * (0.72 * bell(d / breadth) + 0.19 * bell((d - 1.16 - small * 0.43) * 1.5))
          * (0.34 + 0.82 * ramp(0.44 + 1.6 * cloud + 0.42 * strand));
        // The lane doubles back in thin filaments along the inner edge.
        const lane = d + 0.59 + 0.24 * cloud;
        dust += k * (0.88 * bell(lane * 3.1) + 0.39 * bell((lane + 0.72 + big * 0.37) * 4.7)
          + 0.48 * bell(d * 0.68) * ramp(0.29 + strand + cloud));
      }
      const end = ramp((16.8 - r + warp) / 3.6);
      // Place the two dust lanes on the leading sides of the rotating bar.
      const bar = z * Math.sign(x) - 0.84 + 0.036 * x * x + bend * 0.65;
      const lane = bell(bar / 0.19) * ramp((Math.abs(x) - 0.45) / 1.1) * ramp((5.1 - r) / 1.4);
      const offset = (j * width + i) * 4;
      data[offset] = 255 * clamp(old * end * (0.76 + cloud * 0.32));
      data[offset + 1] = 255 * clamp(young * end * (0.87 + cloud * 0.84));
      data[offset + 2] = 255 * clamp((dust * (0.68 + 0.46 * small) + lane * (0.36 + 0.29 * big)
        + (0.085 + 0.16 * cloud) * ramp((r - 0.8) / 2)) * end);
      data[offset + 3] = 255 * ramp(0.91 - 1.4 * cloud);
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
