// Uranus as numbers: the winds and the colours by latitude, in the 2020s season.
// Winds after Sromovsky and others (2015), the symmetric fit, smoothed.
// Colours after Irwin and others (2024), Uranus's true colour, read by eye.
// Latitudes are in degrees; north is the IAU north pole, now in summer.

// Uranus's equatorial radius in km.
export const R_KM = 25559;
// One streak phase, in true seconds; two phases cross-fade.
export const PHASE_S = 3 * 86400;
// The texels of the profile, pole to pole.
export const PROFILE_N = 512;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The wind at a latitude, in km/s, positive with the turn.
// The equator runs against the turn; jets near 58 degrees run with it.
export function wind(lat: number): number {
  const a = Math.abs(lat);
  const jet = 0.255 * Math.exp(-(((a - 58) / 20) ** 2));
  const eq = 0.08 * Math.exp(-((a / 17) ** 2));
  return (jet - eq) * (1 - smooth(78, 90, a));
}

// The wind's turn at a latitude, in radians a true second.
export function spinOf(lat: number): number {
  const c = Math.max(Math.cos(lat * Math.PI / 180), 0.05);
  return wind(lat) / (R_KM * c);
}

// Colour stops: latitude, then sRGB 0 to 255.
// The north cap is summer haze: paler and greener than the cyan disc.
const NORTH: [number, number, number, number][] = [
  [0, 170, 209, 215], [8, 172, 211, 216], [16, 168, 208, 214], [24, 171, 210, 215], [32, 166, 206, 212],
  [40, 160, 201, 209], [46, 172, 210, 213], [54, 190, 222, 219], [62, 199, 228, 222], [75, 203, 230, 223], [90, 205, 231, 224],
];
// The south is in winter: a faint collar near 48 degrees, a dimmer pole.
const SOUTH: [number, number, number, number][] = [
  ...NORTH.filter(s => s[0] < 40),
  [40, 164, 204, 211], [48, 174, 211, 215], [56, 166, 205, 212], [70, 158, 199, 208], [90, 154, 196, 206],
];

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

function stops(list: [number, number, number, number][], a: number): [number, number, number] {
  let i = 1;
  while (i < list.length - 1 && list[i][0] < a) i++;
  const [l0, ...c0] = list[i - 1], [l1, ...c1] = list[i];
  const s = smooth(l0, l1, a);
  return [0, 1, 2].map(k => c0[k] + (c1[k] - c0[k]) * s) as [number, number, number];
}

// Faint bands: a fixed hash per half degree, smoothed over its neighbours.
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function fine(lat: number): number {
  const x = lat * 2, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const n = (k: number) => hash(k) * 2 - 1;
  return 0.012 * (n(i) + (n(i + 1) - n(i)) * s);
}

// The albedo at a latitude, in linear light.
export function colourAt(lat: number): [number, number, number] {
  const c = stops(lat >= 0 ? NORTH : SOUTH, Math.abs(lat));
  const k = 1 + fine(lat);
  return c.map(v => lin(v) * k) as [number, number, number];
}

// The profile, south to north: albedo in RGB, the wind in km/s in A.
export function profileData(n = PROFILE_N): Float32Array {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const lat = -90 + 180 * (i + 0.5) / n;
    out.set([...colourAt(lat), wind(lat)], i * 4);
  }
  return out;
}
