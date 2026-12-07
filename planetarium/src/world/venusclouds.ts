// Venus's cloud tops as numbers: the winds and the colours by latitude.
// Winds after Venus Express VMC (Khatuntsev and others, 2013), smoothed.
// Colours: the pale cream of true colour, the polar hoods whiter.
// Latitudes are in degrees.

// Venus's mean radius in km, and the cloud tops' height over it.
export const R_KM = 6051.8, TOP_KM = 70;
// The wind at the equator's cloud tops, in m/s.
export const U0 = 100;
// One streak phase, in true seconds; two phases cross-fade.
export const PHASE_S = 1.5 * 86400;
// The texels of the profile, pole to pole.
export const PROFILE_N = 512;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The globe turns with the equator's cloud tops, in true hours, backward.
export const LAP_H = 2 * Math.PI * (R_KM + TOP_KM) * 1000 / U0 / 3600;

// The wind at a latitude, in m/s, the way the world turns.
// Near even to 50 degrees, a weak jet near 48, then calm toward the poles.
export function wind(lat: number): number {
  const a = Math.abs(lat);
  const jet = 8 * Math.exp(-(((a - 48) / 9) ** 2));
  return (U0 + jet) * (1 - smooth(52, 90, a));
}

// The clouds' turn against the globe at a latitude, in radians a true day.
// Even wind on a smaller circle laps faster, so mid-latitudes run ahead.
export function driftOf(lat: number): number {
  const c = Math.max(Math.cos(lat * Math.PI / 180), 0.05), r = (R_KM + TOP_KM) * 1000;
  return (wind(lat) / (r * c) - U0 / r) * 86400;
}

// Colour stops: latitude, then sRGB 0 to 255.
// The polar hoods are whiter; a bright collar rings each near 64 degrees.
const STOPS: [number, number, number, number][] = [
  [0, 238, 228, 200], [12, 236, 225, 195], [24, 233, 221, 189], [36, 235, 224, 193], [46, 231, 219, 186],
  [54, 236, 227, 200], [60, 242, 235, 214], [64, 246, 240, 222], [68, 240, 233, 212], [76, 236, 229, 207], [90, 238, 232, 212],
];

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

// The albedo at a latitude, in linear light; both halves match.
export function colourAt(lat: number): [number, number, number] {
  const a = Math.abs(lat);
  let i = 1;
  while (i < STOPS.length - 1 && STOPS[i][0] < a) i++;
  const [l0, ...c0] = STOPS[i - 1], [l1, ...c1] = STOPS[i];
  const s = smooth(l0, l1, a);
  return [0, 1, 2].map(k => lin(c0[k] + (c1[k] - c0[k]) * s)) as [number, number, number];
}

// The profile, south to north: albedo in RGB, the drift in radians a day in A.
export function profileData(n = PROFILE_N): Float32Array {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const lat = -90 + 180 * (i + 0.5) / n;
    out.set([...colourAt(lat), driftOf(lat)], i * 4);
  }
  return out;
}

// The dark Y: its stem on the equator, its arms ahead of it, to 38 degrees.
// x: degrees along the flow from the fork; lat: degrees. Gives 0 to 1.
export const Y_ARM = 38, Y_LEN = 105, Y_STEM = 80, Y_W = 12;
export function yDark(x: number, lat: number): number {
  const along = Math.min(1, Math.max(0, x / Y_LEN));
  const arm = Y_ARM * along ** 0.7;
  const d = x >= 0 ? Math.abs(Math.abs(lat) - arm) : Math.abs(lat);
  const env = smooth(-Y_STEM, -Y_STEM + 30, x) * (1 - smooth(Y_LEN - 25, Y_LEN, x));
  return Math.exp(-((d / Y_W) ** 2)) * env;
}
