// Earth's clouds as numbers: two fields that cross-fade, and the storms.
// Time is in days.

type V3 = [number, number, number];

// Each field lives PERIOD days; each storm lives LIFE days.
export const PERIOD = 3, LIFE = 6;
const SLOTS = 6, DEG = Math.PI / 180;

// A hash of an integer to 0 to 1.
function hash(n: number) {
  let x = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}
const rand = (n: number, k: number) => hash(n * 7919 + k);

// The two fields: a seed, the days since the seed, and a weight.
// The fields are half a period apart, so one is at full weight while the other changes.
export function layers(t: number) {
  return [0, 0.5].map((o, i) => {
    const x = t / PERIOD + o, c = Math.floor(x), tau = x - c, id = c * 2 + i;
    const seed: V3 = [rand(id, 0) * 64, rand(id, 1) * 64, rand(id, 2) * 64];
    return { seed, days: tau * PERIOD, w: 1 - Math.abs(2 * tau - 1) };
  });
}

// A point on the unit sphere; longitude grows to the east.
const at = (lat: number, lon: number): V3 => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)];

// The storms: a centre, the sample's turn at the centre in radians, and a radius in radians.
// Tropical storms are small and tight; they drift west and to the pole.
// Storms of the middle latitudes are wide and drift east.
export function storms(t: number) {
  return Array.from({ length: SLOTS }, (_, k) => {
    const x = t / LIFE + k / SLOTS, m = Math.floor(x), age = x - m, id = m * SLOTS + k;
    const tropical = rand(id, 0) < 0.35, side = rand(id, 1) < 0.5 ? -1 : 1;
    const days = age * LIFE;
    const lat = (tropical ? 10 + 12 * rand(id, 2) + days * 1.2 : 38 + 20 * rand(id, 2) + days * 0.8) * side * DEG;
    const lon = rand(id, 3) * 2 * Math.PI + days * (tropical ? -0.08 : 0.2);
    // A storm grows and dies away smoothly.
    const env = Math.sin(Math.PI * age) ** 2;
    // The flow turns counterclockwise in the north, so the sample turns clockwise.
    const spin = (tropical ? 2.5 : 1.4) * env * -side;
    return { at: at(lat, lon), spin, radius: tropical ? 0.09 : 0.2, env };
  });
}
