// One row per host star: Star Chart's star rows, picked by spectral type.
// K: starchart/sun.js STARS rows (disk, disk2, tex) and its hash.
// The star's own frame: y is the spin axis.
import type { StarId } from '../stars.ts';

type V3 = [number, number, number];
type V4 = [number, number, number, number];

export interface StarRow {
  // Star Chart's base light, texture, limb mix and corona at the limb.
  disk: V4;
  // Star Chart's corona scale height, chromosphere, moss and region haze.
  disk2: V4;
  // Star Chart's granule scale, swirl scale, network weight and limb power.
  tex: V4;
  // 1 for a convecting surface: granules and the network; 0 for a smooth face.
  cells: number;
  // Star Chart's weight on the cool channel: the chromosphere.
  coolW: number;
  // Sunspot size; 0 has none.
  spots: number;
  // Active regions on the face.
  regions: number;
  // The spin period, in days.
  day: number;
  // The spin axis's tilt from the orbit's pole, in degrees.
  tilt: number;
}

// The Sun's row in Star Chart: a G star's face.
const SUN = { disk: [3, 0.7, 0.12, 0.35] as V4, disk2: [55, 0.9, 0.5, 0.12] as V4, tex: [170, 16, 0.15, 0.55] as V4, cells: 1, coolW: 1.15 };

// One camera for all far worlds: every face takes one base light, 3.
// It shows the face's mean near white, as Star Chart's Sun.
export const ROWS: Record<StarId, StarRow> = {
  // G0, 5,850 K: the Sun's row. Old and quiet: few small spots.
  // Spin: about a month, from v sin i near 2 km/s. Aligned to the orbit (Winn 2008).
  tres2: { ...SUN, spots: 0.6, regions: 4, day: 28, tilt: 0 },
  // G7, 5,443 K: the Sun's row; a cooler face darkens more to its limb.
  // Spin: about 45 days (Jenkins 2020). Its tilt is not measured.
  ltt9779: { ...SUN, tex: [170, 16, 0.15, 0.62], spots: 0.5, regions: 3, day: 45, tilt: 0 },
  // F, 6,265 K: Procyon's row. Finer, fainter cells; few spots.
  // Spin: about 53 days, from v sin i 1.6 km/s; tilt 59 degrees (Albrecht 2012).
  wasp12: { disk: [3, 0.6, 0.1, 0.38], disk2: [60, 0.7, 0.4, 0.1], tex: [150, 14, 0.12, 0.55], cells: 1, coolW: 1.05, spots: 0.3, regions: 2, day: 53, tilt: 59 },
  // A0, 9,270 K: Sirius's row. No convection: a smooth, bright face and no spots.
  // No chromosphere; a faint corona.
  // Spin: about a day, from v sin i 111 km/s (Gaudi 2017); tilt 87 degrees (Ahlers 2020).
  kelt9: { disk: [3, 0.1, 0.1, 0.4], disk2: [70, 0, 0.3, 0.06], tex: [120, 10, 0.05, 0.5], cells: 0, coolW: 1, spots: 0, regions: 0, day: 1.1, tilt: 87 },
};

// The shader takes this many regions.
export const NR = 8;

// A hash in 0 to 1 for integer keys.
function hash(a: number, b = 0, c = 0) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export interface Region {
  // The centre on the unit sphere, in the star's frame.
  c: V3;
  // The bipole's axis, along the surface.
  e: V3;
  // The plage's weight.
  moss: number;
  // The spots' size; 0 is plage only.
  spot: number;
}

// The regions of one star: in belts 5 to 35 degrees from the equator.
// The bipole tilts toward the equator by half the latitude (Joy's law).
export function regionsOf(id: StarId, row: StarRow): Region[] {
  const seed = [...id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7);
  const out: Region[] = [];
  for (let k = 0; k < row.regions; k++) {
    const h = (j: number) => hash(seed, k, j);
    const lat = (h(1) < 0.5 ? -1 : 1) * (5 + 30 * h(2)) * Math.PI / 180, lon = 2 * Math.PI * h(3);
    const c: V3 = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
    const east = unit(cross([0, 1, 0], c)), north = cross(c, east), j = Math.abs(lat) / 2;
    const e = unit([0, 1, 2].map(i => east[i] * Math.cos(j) - Math.sign(lat) * north[i] * Math.sin(j)) as V3);
    // About one region in three holds plage only.
    const spotted = h(4) > 0.35;
    out.push({ c, e, moss: 0.4 + 0.6 * h(5), spot: spotted ? row.spots * (0.5 + 0.5 * h(6)) : 0 });
  }
  return out;
}
