import type { Disc } from '../objects.ts';

// Reflection symmetry reduces the bar to one octant.
// Units: kpc along the bar, across it and above it.
export const BAR_SIZE = [120, 64, 52] as const;
export const BAR_STEP = [0.05, 0.05, 0.04] as const;
const sq = (x: number) => x * x;

// Wegg & Gerhard (2013): inner red-clump scales, in kpc.
// The shoulders thicken away from the minor axis.
// Relative luminosities and the transition between components are illustrative.
export function centralLight(g: Disc, x: number, z: number, h: number) {
  const shoulder = Math.exp(-sq((x - 1.15) / 0.98));
  const height = 0.18 + 0.118 * shoulder;
  const plane = Math.sqrt(sq(x / 0.70) + sq(z / 0.44));
  const box = Math.sqrt(Math.sqrt(sq(sq(plane)) + sq(sq(h / height))));
  const bulge = 5.1 * g.bulge.L * Math.exp(-box);

  // Wegg et al. (2015): the thin bar flattens near its ends.
  const end = Math.max(0, Math.min(1, (g.bar.len + 0.55 - x) / 1.1));
  const width = g.bar.w * (1 - 0.38 * sq(x / g.bar.len));
  const profile = Math.exp(-sq(z / width) - x / 4.2);
  const thin = Math.exp(-h / 0.18);
  const tip = Math.exp(-sq((x - 4.35) / 0.86) - h / 0.045);
  const bar = g.bar.L * profile * (thin + 0.95 * tip) * end * end * (3 - 2 * end);
  return bulge + bar;
}

export function bakeBar(g: Disc) {
  const [nx, nz, nh] = BAR_SIZE;
  const [dx, dz, dh] = BAR_STEP;
  const data = new Uint8Array(nx * nz * nh);
  let i = 0;
  for (let h = 0; h < nh; h++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    // Clamp sampling needs zero light on the three outer faces.
    if (x < nx - 1 && z < nz - 1 && h < nh - 1) {
      const light = centralLight(g, x * dx, z * dz, h * dh);
      data[i] = Math.round(255 * Math.sqrt(light) / 2.5);
    }
    i++;
  }
  return data;
}
