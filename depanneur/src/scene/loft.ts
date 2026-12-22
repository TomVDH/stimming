// Smooth skins: a grid of points becomes one surface, split by material.
import { BufferGeometry, Float32BufferAttribute, Vector3, type Material, type Object3D } from 'three/webgpu';
import type { Site } from '../snow/crystals.ts';
import { M, put } from './kit.ts';

export type Point = [number, number, number];

/** Snow rolls over a ledge. The footprint can taper round a bend. */
export function snowCap(g: Object3D, at: (u: number, v: number, depth: number) => Point, high: number, seed = 0, worn = false) {
  const rows = Array.from({ length: 9 }, (_, i) => {
    const v = Math.cos(Math.PI * i / 8);
    return Array.from({ length: 13 }, (_, j) => {
      const u = -Math.cos(Math.PI * j / 12);
      const lip = Math.sqrt(Math.max(0, (1 - u ** 8) * (1 - v ** 6)));
      const drift = 1 + .15 * Math.sin(seed + u * 4 - v) + .09 * Math.cos(9 * u + 4 * v - seed);
      const wear = worn ? Math.min(1, .18 + 1.75 * (u + .11 * Math.sin(seed)) ** 2) : 1;
      return at(u * (1 - .055 * v ** 6), v * (1 - .13 * u ** 8), high * lip * drift * wear - .003);
    });
  });
  skin(g, rows, () => M.snow);
  return rows;
}

/** The outer three rows of the snow cap face the wind. */
export function sillSnow(g: Object3D, sites: Site[], at: (u: number, v: number, depth: number) => Point, high: number, seed: number) {
  const rows = snowCap(g, at, high, seed);
  g.updateWorldMatrix(true, false);
  const sill = new Vector3(...at(0, 0, 0)).applyMatrix4(g.matrixWorld);
  const point = new Vector3();
  for (const row of rows.slice(0, 3)) {
    for (const p of row.slice(1, -1)) {
      const { x, y, z } = point.set(...p).applyMatrix4(g.matrixWorld);
      sites.push({ x, y: y + .006, z, cell: -1, sill });
    }
  }
}

/** A smooth line through points, sorted by x. It never overshoots a point. */
export function line(pts: [number, number][]): (x: number) => number {
  const n = pts.length, d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const w = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / w, a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t), c = t * t * (t - 1);
    return pts[i][1] * (1 - a) + pts[i + 1][1] * a + (b * m[i] + c * m[i + 1]) * w;
  };
}

/**
 * Puts a skin over rows of points, all rows the same length.
 * pick gives the material of the cell after row i and point j; null leaves a hole.
 * Seen from outside, each row's points run left to right, the next row above.
 */
export function skin(to: Object3D, rows: Point[][], pick: (i: number, j: number) => Material | null) {
  const n = rows.length, m = rows[0].length, whole = new BufferGeometry(), index: number[] = [];
  const cells = new Map<Material, number[]>();
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, quad = [a, a + 1, a + m, a + m, a + 1, a + m + 1];
    index.push(...quad);
    const mat = pick(i, j);
    if (mat) { const list = cells.get(mat) ?? []; list.push(...quad); cells.set(mat, list); }
  }
  whole.setAttribute('position', new Float32BufferAttribute(rows.flat(2), 3));
  whole.setIndex(index);
  // The normals come from the whole skin: no crease where the material changes.
  whole.computeVertexNormals();
  const p = whole.attributes.position, q = whole.attributes.normal;
  for (const [mat, list] of cells) {
    const g = new BufferGeometry(), at = new Float32Array(list.length * 3), way = new Float32Array(list.length * 3);
    list.forEach((v, k) => {
      at.set([p.getX(v), p.getY(v), p.getZ(v)], k * 3);
      way.set([q.getX(v), q.getY(v), q.getZ(v)], k * 3);
    });
    g.setAttribute('position', new Float32BufferAttribute(at, 3));
    g.setAttribute('normal', new Float32BufferAttribute(way, 3));
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(list.length * 2), 2));
    put(to, g, mat);
  }
  whole.dispose();
}
