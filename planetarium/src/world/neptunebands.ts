// Neptune as numbers: the winds and the colours by latitude, the dark spot.
// Winds: the Voyager 2 fit of Sromovsky and others (1993).
// Colours after Irwin and others (2024), Neptune's true colour, read by eye.
// The south is in late summer; the north is in winter.

// Neptune's equatorial radius in km.
export const R_KM = 24764;
// One streak phase, in true seconds; two phases cross-fade.
export const PHASE_S = 2 * 86400;
// The texels of the profile, pole to pole.
export const PROFILE_N = 512;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The wind at a latitude, in km/s, positive with the turn.
// The equator runs 0.4 km/s against the turn, the fastest in the Solar System.
// Jets near 72 degrees run with it.
export function wind(lat: number): number {
  const a = Math.abs(lat);
  const u = -398 + 0.188 * a * a - 1.2e-5 * a ** 4;
  // The fit holds to about 70 degrees; past it the wind eases to the pole.
  return u / 1000 * (1 - smooth(70, 90, a));
}

// The wind's turn at a latitude, in radians a true second.
export function spinOf(lat: number): number {
  const c = Math.max(Math.cos(lat * Math.PI / 180), 0.05);
  return wind(lat) / (R_KM * c);
}

// The bands that carry Hubble's clouds whole: the centre, then the rows it holds, in degrees.
// A cloud rides its centre's wind, so the jets do not shear it into a ring.
export const CARRIERS: [number, number, number][] = [[42.9, 34, 51], [7.6, 4, 11.5], [-45.7, -49.5, -42]];
// The carrier's edge eases over this many degrees.
export const CARRIER_EASE = 3;

// The latitude whose wind carries a row: inside a band, the band's centre.
export function carrier(lat: number): number {
  let c = lat;
  for (const [l, lo, hi] of CARRIERS) c += (l - lat) * smooth(lo - CARRIER_EASE, lo, lat) * (1 - smooth(hi, hi + CARRIER_EASE, lat));
  return c;
}

// The dark spot, after Voyager 2's Great Dark Spot in 1989.
// Latitude in degrees; half-axes in km, east-west then north-south.
export const SPOT = { lat: -22, a: 6500, b: 3300 };

// Colour stops: latitude, then sRGB 0 to 255.
// A blue disc; a dark belt where the spot sits; the summer pole is brighter.
const SOUTH: [number, number, number, number][] = [
  [0, 128, 172, 214], [10, 123, 167, 211], [16, 127, 171, 213], [24, 112, 155, 204], [32, 126, 170, 213],
  [44, 136, 179, 218], [52, 126, 170, 213], [62, 110, 152, 201], [70, 118, 161, 206], [80, 142, 183, 219], [90, 148, 188, 221],
];
// The winter north: the same disc, a dimmer pole.
const NORTH: [number, number, number, number][] = [
  ...SOUTH.filter(s => s[0] < 24),
  [28, 133, 176, 216], [40, 125, 169, 212], [60, 114, 157, 204], [90, 104, 146, 198],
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
const hash = (n: number) => { const s = Math.sin(n * 91.7 + 173.3) * 43758.5453; return s - Math.floor(s); };
function fine(lat: number): number {
  const x = lat * 2, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const n = (k: number) => hash(k) * 2 - 1;
  return 0.015 * (n(i) + (n(i + 1) - n(i)) * s);
}

// The albedo at a latitude, in linear light.
export function colourAt(lat: number): [number, number, number] {
  const c = stops(lat >= 0 ? NORTH : SOUTH, Math.abs(lat));
  const k = 1 + fine(lat);
  return c.map(v => lin(v) * k) as [number, number, number];
}

// Where bright methane clouds form, 0 to 1 by latitude.
export function cloudBand(lat: number): number {
  const g = (c: number, w: number) => Math.exp(-(((lat - c) / w) ** 2));
  return Math.min(1, g(-44, 5) + 0.6 * g(28, 6) + 0.4 * g(-68, 4));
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

// The cloud bands in R and the wind in km/s in G, south to north.
export function cloudData(n = PROFILE_N): Float32Array {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const lat = -90 + 180 * (i + 0.5) / n;
    out.set([cloudBand(lat), wind(lat), 0, 1], i * 4);
  }
  return out;
}
