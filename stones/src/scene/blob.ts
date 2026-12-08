// Turns tapered bones into one smooth skin, with surface nets.

export type Point = [number, number, number];
// A bone runs from a to b; its radius runs from ra to rb.
export interface Bone { a: Point; b: Point; ra: number; rb: number }

// Bones closer than BLEND flow into each other.
const BLEND = 0.007;

function boneAt(p: Bone, x: number, y: number, z: number) {
  const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], dz = p.b[2] - p.a[2];
  const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2];
  const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - p.ra - (p.rb - p.ra) * t;
}
// Signed distance to the skin; negative inside.
function distance(bones: Bone[], x: number, y: number, z: number) {
  let d = 1;
  for (const bone of bones) {
    const e = boneAt(bone, x, y, z);
    const h = Math.max(0, BLEND - Math.abs(d - e)) / BLEND;
    d = Math.min(d, e) - h * h * BLEND / 4;
  }
  return d;
}

export function skin(bones: Bone[], cell: number) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const bone of bones) {
    const r = Math.max(bone.ra, bone.rb) + BLEND;
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], bone.a[i] - r, bone.b[i] - r);
      hi[i] = Math.max(hi[i], bone.a[i] + r, bone.b[i] + r);
    }
  }
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 2);
  const field = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    field[at(i, j, k)] = distance(bones, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  }

  // One vertex in each cell that the skin crosses.
  const ids = new Int32Array(nx * ny * nz).fill(-1);
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let c = 0; c < 8; c++) {
      for (let bit = 1; bit < 8; bit <<= 1) {
        if (c & bit) continue;
        const d = c | bit;
        const u = field[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))];
        const v = field[at(i + (d & 1), j + (d >> 1 & 1), k + (d >> 2))];
        if (u < 0 === v < 0) continue;
        const t = u / (u - v);
        sx += (c & 1) + (bit === 1 ? t : 0);
        sy += (c >> 1 & 1) + (bit === 2 ? t : 0);
        sz += (c >> 2) + (bit === 4 ? t : 0);
        n++;
      }
    }
    if (!n) continue;
    const x = lo[0] + (i + sx / n) * cell, y = lo[1] + (j + sy / n) * cell, z = lo[2] + (k + sz / n) * cell;
    ids[at(i, j, k)] = positions.length / 3;
    positions.push(x, y, z);
    const e = cell / 2;
    const gx = distance(bones, x + e, y, z) - distance(bones, x - e, y, z);
    const gy = distance(bones, x, y + e, z) - distance(bones, x, y - e, z);
    const gz = distance(bones, x, y, z + e) - distance(bones, x, y, z - e);
    const len = Math.hypot(gx, gy, gz) || 1;
    normals.push(gx / len, gy / len, gz / len);
  }

  // One quad round each grid edge that the skin crosses.
  const step = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = at(i, j, k);
    for (let axis = 0; axis < 3; axis++) {
      const inside = field[here] < 0;
      if (inside === field[here + step[axis]] < 0) continue;
      const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3];
      const a = ids[here - u - v], b = ids[here - v], c = ids[here], d = ids[here - u];
      // The winding faces out of the solid.
      if (inside) indices.push(a, b, c, a, c, d);
      else indices.push(a, c, b, a, d, c);
    }
  }
  return { positions, normals, indices };
}
