// Jupiter's bands as numbers: the winds and the colours by latitude.
// Winds after Voyager and Hubble cloud tracking (Limaye 1986; Tollefson and others 2017), smoothed.
// Colours after Cassini's and Hubble's natural-colour pictures, read by eye.
// Latitudes are planetographic, in degrees, north positive.

// Jupiter's equatorial radius in km, as Wikipedia gives it.
export const R_KM = 71488;
// One flow phase, in true seconds: the two copies of the map stand half of it apart.
// One day keeps the fastest jet's copies within 6 degrees.
export const PHASE_S = 86400;
// The texels of the profile, pole to pole.
export const PROFILE_N = 2048;

// The jets' peaks, south to north: latitude, then the east wind in m/s.
// The fastest jet is 23.7 degrees north; the Great Red Spot sits between the jets at 19 and 26.5 south.
const JETS: [number, number][] = [
  [-90, 0], [-71, 10], [-67.5, -6], [-64, 18], [-60.5, -8], [-57, 22], [-53.5, -10], [-50, 25], [-46.5, -10],
  [-43, 30], [-39, -20], [-36, 35], [-30, -25], [-26.5, 45], [-19, -60], [-6.5, 130], [0, 70], [7, 115],
  [17.5, -30], [23.7, 155], [27.5, -15], [31.5, 25], [34, -12], [36.5, 35], [39.5, -15], [43, 25], [46.5, -10],
  [49.5, 25], [53, -10], [56.5, 22], [60, -8], [63.5, 18], [67, -6], [70.5, 12], [90, 0],
];

const ease = (t: number) => t * t * (3 - 2 * t);

// The east wind at a latitude, in km/s, relative to the planet's turn.
// Between two peaks the wind eases, so each peak is a jet's core.
export function wind(lat: number): number {
  let i = 1;
  while (i < JETS.length - 1 && JETS[i][0] < lat) i++;
  const [l0, u0] = JETS[i - 1], [l1, u1] = JETS[i];
  const t = Math.min(1, Math.max(0, (lat - l0) / (l1 - l0)));
  return (u0 + (u1 - u0) * ease(t)) / 1000;
}

// The turn of the flow at a latitude, in radians a true second.
export function spinOf(lat: number): number {
  const c = Math.max(Math.cos(lat * Math.PI / 180), 0.05);
  return wind(lat) / (R_KM * c);
}

// Colour stops, north: latitude, then sRGB 0 to 255.
// Zones are pale cream; belts are red-brown; the poles are grey-blue.
const NORTH: [number, number, number, number][] = [
  [0, 230, 218, 196], [4, 226, 210, 182], [6.5, 205, 180, 150], [8, 162, 114, 84], [12, 150, 102, 74], [16, 168, 122, 90],
  [18, 206, 186, 160], [21, 228, 214, 190], [23.5, 214, 194, 164], [25, 176, 140, 108], [29, 182, 149, 116], [31, 214, 197, 171],
  [34, 211, 193, 167], [35.5, 186, 161, 131], [38.5, 189, 166, 136], [40, 209, 191, 165], [43, 205, 187, 161], [45, 182, 160, 132],
  [48, 177, 157, 131], [52, 170, 155, 134], [60, 154, 145, 131], [70, 139, 135, 129], [80, 124, 123, 124], [90, 114, 116, 121],
];
// The south: the broad SEB, the pale tropical zone of the Great Red Spot, then narrower belts.
const SOUTH: [number, number, number, number][] = [
  [0, 230, 218, 196], [4, 226, 212, 186], [6.5, 204, 179, 147], [8, 166, 119, 87], [12, 173, 129, 95], [15, 158, 112, 82],
  [18.5, 171, 129, 97], [20, 221, 205, 181], [24, 231, 219, 199], [27, 211, 193, 165], [28, 178, 145, 112], [32, 182, 152, 120],
  [33.5, 215, 199, 175], [37, 211, 195, 171], [38.5, 186, 162, 134], [41, 190, 168, 140], [43, 207, 189, 165], [46, 183, 163, 137],
  [50, 169, 153, 131], [60, 151, 141, 127], [70, 137, 131, 123], [80, 123, 121, 121], [90, 113, 113, 117],
];

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

function stops(list: [number, number, number, number][], a: number): [number, number, number] {
  let i = 1;
  while (i < list.length - 1 && list[i][0] < a) i++;
  const [l0, ...c0] = list[i - 1], [l1, ...c1] = list[i];
  const s = ease(Math.min(1, Math.max(0, (a - l0) / (l1 - l0))));
  return [0, 1, 2].map(k => c0[k] + (c1[k] - c0[k]) * s) as [number, number, number];
}

// Fine bands: a fixed hash per tenth of a degree, smoothed over its neighbours.
const hash = (n: number) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
function fine(lat: number): number {
  const n = (k: number) => hash(k) * 2 - 1;
  const x = lat * 10, i = Math.floor(x), a = n(i) + (n(i + 1) - n(i)) * ease(x - i);
  const y = lat * 1.7, j = Math.floor(y), b = n(j + 500) + (n(j + 501) - n(j + 500)) * ease(y - j);
  return 0.03 * a + 0.045 * b;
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

// A vortex the fluid spins up: an oval on the Cassini map.
export type Vortex = {
  name: string;
  // Planetocentric latitude and longitude on the map, in degrees.
  // The map's longitude runs from its left edge, east to the right.
  lat: number; lon: number;
  // Semi-axes, east and north, in degrees of arc.
  a: number; b: number;
  // The fastest wind round the rim, in m/s.
  v: number;
  // 1 turns counterclockwise, seen from outside, north up.
  spin: 1 | -1;
};

// Anticyclones turn counterclockwise in the south, clockwise in the north; cyclones the other way.
// Places and sizes are read off the map by eye.
const oval = (name: string, lat: number, lon: number, a: number, b: number, v: number, spin: 1 | -1): Vortex => ({ name, lat, lon, a, b, v, spin });
export const VORTICES: Vortex[] = [
  // The Great Red Spot in December 2000; its rim wind is 120 m/s and more.
  oval('Great Red Spot', -19.7, 131.5, 8.5, 5.3, 120, 1),
  // White ovals near 37 degrees south: the ones that merged into Oval BA in 2000.
  oval('White oval', -37, 53.6, 1.7, 1.3, 90, 1),
  oval('White oval', -37, 72.4, 1.7, 1.3, 90, 1),
  oval('White oval', -37, 86.4, 1.7, 1.3, 90, 1),
  oval('White oval', -36.6, 170, 1.7, 1.3, 90, 1),
  oval('White oval', -37, 187.6, 1.7, 1.3, 90, 1),
  oval('Small oval', -37, 111.6, 1.2, 1, 60, 1),
  oval('Small oval', -37.4, 240.4, 1, 0.9, 50, 1),
  oval('White oval', -46.6, 206, 1.6, 1.2, 70, 1),
  // Small ovals in the south tropical zone.
  oval('Small oval', -29.4, 17, 1.4, 1.1, 60, 1),
  oval('Small oval', -30, 284.4, 1.4, 1.1, 60, 1),
  oval('Small oval', -29.4, 302, 1.6, 1.3, 60, 1),
  // A dark cyclone south of the white ovals' belt: clockwise.
  oval('Dark barge', -34, 196.4, 2.2, 1, 40, -1),
  // White ovals in the north: anticyclones, so clockwise.
  oval('North oval', 37, 101.6, 1.6, 1.3, 80, -1),
  oval('North oval', 37.8, 294, 1.6, 1.3, 80, -1),
  oval('North oval', 41.4, 66, 1.4, 1.2, 60, -1),
  // Brown ovals in the north: cyclones, so counterclockwise.
  oval('Brown oval', 57.4, 278, 1.6, 1.2, 40, 1),
  oval('Brown oval', 50.6, 209.6, 1.6, 1.2, 40, 1),
];
