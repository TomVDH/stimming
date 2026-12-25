// Packs solver fields into the water texture array: surface, depth, u, v per cell.
// Pure: no three, so node tests load it.
import { DRY } from '../sim/water.ts';
import type { Fluid } from '../sim/water.ts';

// Dry cells sink this far under the ground, so the surface never pokes through.
export const SINK = 0.5;

// Writes rows z0 to z1 only; velocity averages the two faces of each cell.
// flow false skips the velocity; its channels keep their old values.
export function packWater(f: Fluid, out = new Float32Array(f.n * f.n * 4), z0 = 0, z1 = f.n - 1, flow = true) {
  const { d, bed, qx, qz, n: N } = f;
  for (let iz = z0; iz <= z1; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const i = iz * N + ix;
      const depth = d[i], o = i * 4;
      out[o] = depth > DRY ? bed[i] + depth : bed[i] - SINK;
      out[o + 1] = depth;
      if (!flow) continue;
      const h = Math.max(depth, 0.05);
      const u = 0.5 * (qx[iz * (N + 1) + ix] + qx[iz * (N + 1) + ix + 1]) / h;
      const v = 0.5 * (qz[iz * N + ix] + qz[(iz + 1) * N + ix]) / h;
      out[o + 2] = depth > DRY ? u : 0;
      out[o + 3] = depth > DRY ? v : 0;
    }
  }
  return out;
}
