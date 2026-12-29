// The park on the square's back edge: angular lawns, a knoll with flowers, and trees.
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, OctahedronGeometry, Vector3 } from 'three';
import { FLOOR, PARK } from '../dims.ts';
import type { Lawn } from '../dims.ts';
import { add } from './grey.ts';
import type { Tone } from './grey.ts';

type Point = [number, number];
type Height = (x: number, z: number) => number;
let seed = 11;
const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/** A convex block with a free top. Its foot is the pavement. */
function prism(tone: Tone, line: Point[], top: Height) {
  const at: number[] = [], [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const cx = line.reduce((s, p) => s + p[0], 0) / line.length, cz = line.reduce((s, p) => s + p[1], 0) / line.length;
  // Each triangle turns its face to the way out.
  const tri = (p: number[], q: number[], r: number[], out: Vector3) => {
    n.crossVectors(b.fromArray(q).sub(a.fromArray(p)), c.fromArray(r).sub(a));
    at.push(...p, ...(n.dot(out) > 0 ? [...q, ...r] : [...r, ...q]));
  };
  const up = new Vector3(0, 1, 0), high = ([x, z]: Point) => [x, top(x, z), z], low = ([x, z]: Point) => [x, FLOOR.pavement, z];
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length], out = new Vector3((p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz);
    if (i && i < line.length - 1) tri(high(line[0]), high(p), high(q), up);
    tri(low(p), low(q), high(q), out);
    tri(low(p), high(q), high(p), out);
  });
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  add(g, tone);
}
// How far a point lies inside each edge of a convex outline.
function depths(line: readonly Point[], x: number, z: number): number[] {
  const mx = line.reduce((s, p) => s + p[0], 0) / line.length, mz = line.reduce((s, p) => s + p[1], 0) / line.length;
  return line.map(([ax, az], i) => {
    const [bx, bz] = line[(i + 1) % line.length], long = Math.hypot(bx - ax, bz - az);
    const off = (px: number, pz: number) => ((bx - ax) * (pz - az) - (bz - az) * (px - ax)) / long;
    return off(x, z) * Math.sign(off(mx, mz));
  });
}
// The outline moved in by w on each side.
function inset(line: readonly Point[], w: number): Point[] {
  return line.map(([x, z], i) => {
    const unit = (p: Point) => { const d = Math.hypot(p[0] - x, p[1] - z); return [(p[0] - x) / d, (p[1] - z) / d]; };
    const [ux, uz] = unit(line[(i + 1) % line.length]), [vx, vz] = unit(line[(i + line.length - 1) % line.length]);
    const k = w / Math.abs(ux * vz - uz * vx);
    return [x + (ux + vx) * k, z + (uz + vz) * k];
  });
}
/** A lawn in a pale kerb. It rises evenly from its back edge to its front edge. */
function lawn({ line, low, high }: Lawn): Height {
  const zs = line.map(p => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const rise: Height = (_, z) => low + (high - low) * (z - z0) / (z1 - z0);
  prism('pale', [...line], rise);
  prism('grass', inset(line, 0.3), (x, z) => rise(x, z) + 0.05);
  return rise;
}

/** The knoll fills its lawn and falls to nothing at the kerb. */
function knoll() {
  const { line, low } = PARK.corner, own = inset(line, 0.3), N = 26, [A, B, C] = own;
  const reach = Math.max(...Array.from({ length: 900 }, () => {
    const u = next(), v = next() * (1 - u);
    return Math.min(...depths(own, A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v));
  }));
  const hill: Height = (x, z) => {
    // A soft least depth rounds the ridges.
    const d = -Math.log(depths(own, x, z).reduce((s, e) => s + Math.exp(-1.4 * e), 0)) / 1.4, t = Math.min(1, Math.max(0, d / (reach - 0.75)));
    return low + 0.05 + PARK.knoll * t * t * (3 - 2 * t);
  };
  const at: number[] = [], index: number[] = [], row = (i: number) => i * (N + 1) - i * (i - 1) / 2;
  for (let i = 0; i <= N; i++) for (let k = 0; k <= N - i; k++) {
    const x = A[0] + ((B[0] - A[0]) * i + (C[0] - A[0]) * k) / N, z = A[1] + ((B[1] - A[1]) * i + (C[1] - A[1]) * k) / N;
    at.push(x, hill(x, z), z);
    if (i + k < N) index.push(row(i) + k, row(i + 1) + k, row(i) + k + 1);
    if (i + k < N - 1) index.push(row(i + 1) + k, row(i + 1) + k + 1, row(i) + k + 1);
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(index.reverse()); g.computeVertexNormals(); }
  add(g, 'grass');
  // The flowers stand in drifts, one colour a drift, with grass between.
  const TONES: Tone[] = ['cream', 'ochre', 'lilac'];
  for (let i = 0; i < 2600; i++) {
    const u = next(), v = next(), k = u + v > 1 ? [1 - u, 1 - v] : [u, v];
    const x = A[0] + (B[0] - A[0]) * k[0] + (C[0] - A[0]) * k[1], z = A[1] + (B[1] - A[1]) * k[0] + (C[1] - A[1]) * k[1];
    const wave = (x * 0.62 + z * 0.8) / 2.3 + 0.45 * Math.sin(x * 0.7 - z * 0.35), band = Math.floor(wave), in01 = wave - band;
    if (Math.min(...depths(own, x, z)) < 0.35 || in01 > 0.45 + 0.35 * next()) continue;
    const r = 0.07 + 0.06 * next();
    add(new OctahedronGeometry(r).translate(x, hill(x, z) + 0.12, z), TONES[((band % 3) + 3) % 3]);
  }
}

/** A tree: a trunk and three round clumps of leaves. */
function tree(x: number, z: number, foot: number, size: number) {
  add(new CylinderGeometry(0.09 * size, 0.14 * size, 2.6 * size, 7, 1).translate(x, foot + 1.3 * size, z), 'bark');
  for (const [dx, dy, dz, r] of [[0, 3.7, 0, 1.45], [0.85, 3, 0.4, 1.05], [-0.7, 3.1, -0.55, 1.1]]) {
    const g = new IcosahedronGeometry(r * size, 1), p = g.attributes.position;
    // The same corner moves the same way in each face.
    for (let i = 0; i < p.count; i++) {
      const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + 0.13 * Math.sin(a * 5.1 + x) * Math.sin(b * 4.3 + z) * Math.sin(c * 4.7 + 1);
      p.setXYZ(i, a * k, b * k, c * k);
    }
    g.computeVertexNormals();
    add(g.rotateY(next() * 6.28).translate(x + dx * size, foot + dy * size, z + dz * size), 'leaf');
  }
}

/** Adds the park to the square. */
export function park() {
  prism('pale', [...PARK.corner.line], () => PARK.corner.low);
  knoll();
  for (const l of PARK.lawns) {
    const rise = lawn(l);
    for (const [x, z, size] of l.trees) tree(x, z, rise(x, z), size);
  }
}
