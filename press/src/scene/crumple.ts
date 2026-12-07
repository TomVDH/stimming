// Crumple tools for things that fold: noise, fold waves, bent geometry.
import { BoxGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

function hash(x: number, y: number, z: number, s: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const ease = (t: number) => t * t * (3 - 2 * t);
export const smooth = (a: number, b: number, x: number) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
// Value noise in three axes, from 0 to 1.
function vnoise(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = ease(x - xi), fy = ease(y - yi), fz = ease(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz, s);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy), l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
// Two octaves, from -1 to 1: big dents and fine creases.
export const crumple = (x: number, y: number, z: number, s: number) => (vnoise(x * 6, y * 6, z * 6, s) * 2 - 1) * 0.7 + (vnoise(x * 13, y * 13, z * 13, s + 9) * 2 - 1) * 0.3;
// The fold depth of a strip of length L pressed to l, in n folds.
export const amp = (L: number, l: number, n: number) => L / (2 * n) * Math.sqrt(Math.max(0, 1 - (l / L) ** 2));
// A fold wave with sharp creases, in step with sin(2 pi p).
export const fold = (p: number) => 4 * Math.abs((((p - 0.25) % 1) + 1) % 1 - 0.5) - 1;

// A geometry that bends: its rest shape, rest normals, crumple per vertex.
// f scales the crumple frequency; a coarse mesh needs a low f.
export interface Bend { geo: BufferGeometry; rest: Float32Array; nrm: Float32Array; cx: Float32Array; cz: Float32Array }
export function bend(geo: BufferGeometry, f = 1): Bend {
  const rest = (geo.attributes.position.array as Float32Array).slice(), nrm = (geo.attributes.normal.array as Float32Array).slice();
  const n = rest.length / 3, cx = new Float32Array(n), cz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2];
    cx[i] = crumple(x * f, y * f, z * f, 1);
    cz[i] = crumple(x * f, y * f, z * f, 2);
  }
  return { geo, rest, nrm, cx, cz };
}
// After a bend: rest normals while still, else fresh ones.
export function settle(b: Bend, still: boolean) {
  b.geo.attributes.position.needsUpdate = true;
  if (still) (b.geo.attributes.normal.array as Float32Array).set(b.nrm);
  else b.geo.computeVertexNormals();
  b.geo.attributes.normal.needsUpdate = true;
  b.geo.computeBoundingSphere();
}

// A box with all edges rounded to radius r, with smooth normals.
export function roundBox(w: number, h: number, d: number, r: number, nx: number, ny: number, nz: number) {
  const g = new BoxGeometry(w, h, d, nx, ny, nz);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const a = g.attributes.position.array as Float32Array, hx = w / 2, hy = h / 2, hz = d / 2;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2];
    const cx = Math.max(-hx + r, Math.min(hx - r, x)), cy = Math.max(-hy + r, Math.min(hy - r, y)), cz = Math.max(-hz + r, Math.min(hz - r, z));
    const dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz);
    if (l > 1e-9) { a[i] = cx + dx / l * r; a[i + 1] = cy + dy / l * r; a[i + 2] = cz + dz / l * r; }
  }
  const m = mergeVertices(g);
  m.computeVertexNormals();
  return m;
}
