// Saturn's bands as numbers: the winds and the colours by latitude.
// Winds after Cassini's cloud tracking (García-Melendo and others, 2011), smoothed.
// Colours after Cassini's natural-colour mosaics, read by eye.
// Latitudes are planetographic, in degrees, north positive.

// Saturn's equatorial radius in km.
export const R_KM = 60268;
// One flow phase, in true seconds: eddies move a few degrees in it.
export const PHASE_S = 3 * 86400;
// The texels of the profile, pole to pole.
export const PROFILE_N = 2048;

// The east wind at a latitude, in km/s, relative to the planet's turn.
// The equatorial jet reaches 0.42 and spans about 35 degrees each side.
// Poleward, jets peak at 47, 61, 75 and 89 degrees; 75 is the hexagon's.
export function wind(lat: number): number {
  const a = Math.abs(lat);
  const eq = 0.42 * Math.exp(-((a / 26) ** 4));
  const ramp = Math.min(1, Math.max(0, (a - 28) / 12));
  const jets = ramp * ramp * (3 - 2 * ramp) * (0.035 + 0.075 * Math.cos(2 * Math.PI * (a - 47) / 14));
  return eq + jets;
}

// The turn of the flow at a latitude, in radians a true second.
export function spinOf(lat: number): number {
  const c = Math.max(Math.cos(lat * Math.PI / 180), 0.05);
  return wind(lat) / (R_KM * c);
}

// Colour stops, north: latitude, then sRGB 0 to 255.
// The equatorial zone is pale cream; belts are tan; the pole is blue-grey.
const NORTH: [number, number, number, number][] = [
  [0, 232, 217, 176], [6, 228, 211, 166], [10, 217, 193, 143], [14, 200, 168, 115], [18, 191, 158, 104],
  [22, 211, 188, 138], [27, 220, 199, 150], [32, 201, 176, 124], [36, 190, 166, 118], [41, 205, 184, 138],
  [46, 194, 174, 130], [52, 185, 167, 126], [58, 173, 158, 124], [64, 163, 154, 128], [70, 153, 143, 122],
  [74, 138, 133, 119], [77, 125, 122, 114], [80, 143, 142, 134], [85, 127, 130, 136], [90, 108, 112, 118],
];
// The south pole is warmer: golden-brown, not grey.
const SOUTH_POLE: [number, number, number, number][] = [
  [64, 168, 154, 124], [70, 160, 143, 114], [74, 150, 134, 106], [77, 140, 125, 99], [80, 150, 134, 108], [85, 138, 122, 98], [90, 120, 104, 84],
];
const SOUTH = [...NORTH.filter(s => s[0] < 64), ...SOUTH_POLE];

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

function stops(list: [number, number, number, number][], a: number): [number, number, number] {
  let i = 1;
  while (i < list.length - 1 && list[i][0] < a) i++;
  const [l0, ...c0] = list[i - 1], [l1, ...c1] = list[i];
  const t = Math.min(1, Math.max(0, (a - l0) / (l1 - l0)));
  const s = t * t * (3 - 2 * t);
  return [0, 1, 2].map(k => c0[k] + (c1[k] - c0[k]) * s) as [number, number, number];
}

// Fine bands: a fixed hash per tenth of a degree, smoothed over its neighbours.
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function fine(lat: number): number {
  const x = lat * 10, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const n = (k: number) => hash(k) * 2 - 1;
  const a = n(i) + (n(i + 1) - n(i)) * s;
  const y = lat * 2.3, j = Math.floor(y), g = y - j, u = g * g * (3 - 2 * g);
  const b = n(j + 900) + (n(j + 901) - n(j + 900)) * u;
  return 0.035 * a + 0.05 * b;
}

// The albedo at a latitude, in linear light.
export function colourAt(lat: number): [number, number, number] {
  const c = stops(lat >= 0 ? NORTH : SOUTH, Math.abs(lat));
  const k = 1 + fine(lat);
  return c.map(v => lin(v) * k) as [number, number, number];
}

// The profile, south to north: albedo in RGB, the east wind in km/s in A.
export function profileData(n = PROFILE_N): Float32Array {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const lat = -90 + 180 * (i + 0.5) / n;
    out.set([...colourAt(lat), wind(lat)], i * 4);
  }
  return out;
}
