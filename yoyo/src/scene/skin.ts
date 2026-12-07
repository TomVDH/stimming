// A smooth surface round rounded cones, by surface nets. No three.js import.
export type Vec = [number, number, number];
// A segment with a radius at each end; flat squashes it in depth.
export interface Bone { a: Vec; b: Vec; ra: number; rb: number; flat?: number }

export function distance(bones: Bone[], k: number, x: number, y: number, z: number): number {
  let d = 1e9;
  for (const { a, b, ra, rb, flat = 1 } of bones) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / flat;
    const px = x - a[0], py = y - a[1], pz = (z - a[2]) / flat;
    const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
    const e = (Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t)) * Math.min(1, flat);
    // A smooth union melts the joints into one skin.
    const h = Math.max(0, k - Math.abs(d - e)) / k;
    d = Math.min(d, e) - h * h * k / 4;
  }
  return d;
}

export interface Net { positions: number[]; indices: number[] }

export function surfaceNets(f: (x: number, y: number, z: number) => number, min: Vec, max: Vec, cell: number): Net {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell) + 1);
  const step = [1, n[0], n[0] * n[1]];
  const v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0, o = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, o++) {
    v[o] = f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  }
  const positions: number[] = [], indices: number[] = [];
  const at = new Int32Array(v.length).fill(-1);
  // One vertex in each cell the surface crosses, at the mean crossing.
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const o = i + j * step[1] + k * step[2];
    let x = 0, y = 0, z = 0, hits = 0;
    for (let c = 0; c < 8; c++) for (let d = 0; d < 3; d++) {
      if (c & (1 << d)) continue;
      const p = o + (c & 1) * step[0] + ((c >> 1) & 1) * step[1] + ((c >> 2) & 1) * step[2];
      const a = v[p], b = v[p + step[d]];
      if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      x += (c & 1) + (d === 0 ? t : 0);
      y += ((c >> 1) & 1) + (d === 1 ? t : 0);
      z += ((c >> 2) & 1) + (d === 2 ? t : 0);
      hits++;
    }
    if (!hits) continue;
    at[o] = positions.length / 3;
    positions.push(min[0] + (i + x / hits) * cell, min[1] + (j + y / hits) * cell, min[2] + (k + z / hits) * cell);
  }
  // One quad round each grid edge that crosses the surface.
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const g = [i, j, k], o = i + j * step[1] + k * step[2];
    for (let d = 0; d < 3; d++) {
      const u = (d + 1) % 3, w = (d + 2) % 3;
      if (g[d] >= n[d] - 1 || g[u] < 1 || g[w] < 1 || g[u] >= n[u] - 1 || g[w] >= n[w] - 1) continue;
      const inside = v[o] < 0;
      if (inside === v[o + step[d]] < 0) continue;
      const q = [at[o - step[u] - step[w]], at[o - step[w]], at[o], at[o - step[u]]];
      if (!inside) q.reverse();
      indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  return { positions, indices };
}
